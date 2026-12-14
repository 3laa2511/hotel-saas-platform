-- B1.3w: immutable operational corporate billing documents.
-- These documents reference existing postings. They are NOT tax invoices or tax credit notes.
begin;
create table hotel_private.group_billing_documents(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,group_id uuid not null,
 request_id uuid not null,issued_by uuid not null,document_no bigint not null check(document_no>0),
 kind text not null check(kind in ('initialDemand','debitAdjustment','creditAdjustment')),
 initial_document_id uuid,
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object'),
 total_minor bigint not null check(total_minor>=0),currency text not null,
 issued_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),unique(company_id,property_id,document_no),
 foreign key(company_id,property_id,group_id) references hotel_private.reservation_groups(company_id,property_id,id),
 foreign key(company_id,property_id,initial_document_id) references hotel_private.group_billing_documents(company_id,property_id,id),
 check((kind='initialDemand')=(initial_document_id is null))
);
create unique index group_initial_demand_once on hotel_private.group_billing_documents(group_id) where kind='initialDemand';
create table hotel_private.group_document_sources(
 company_id uuid not null,property_id uuid not null,document_id uuid not null,posting_id uuid primary key references hotel_private.reservation_subledger(id),
 foreign key(company_id,property_id,document_id) references hotel_private.group_billing_documents(company_id,property_id,id)
);
create table hotel_private.group_document_counters(
 company_id uuid not null,property_id uuid not null,last_no bigint not null check(last_no>0),
 primary key(company_id,property_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.group_billing_documents enable row level security;
alter table hotel_private.group_document_sources enable row level security;
alter table hotel_private.group_document_counters enable row level security;
revoke all on hotel_private.group_billing_documents,hotel_private.group_document_sources,hotel_private.group_document_counters from public,anon,authenticated;

create function hotel_private.quote_group_document(c uuid,p uuid,g uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare info record; first_id uuid; first_kind text; rows jsonb; amount bigint; member record;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select x.name as group_name,x.currency,a.id as account_id,a.name as account_name,pr.name as property_name,t.due_date
 into info from hotel_private.reservation_groups x join hotel_private.group_corporate_payers payer on payer.group_id=x.id
 join hotel_private.corporate_accounts a on a.id=payer.account_id
 join hotel_private.group_payment_terms t on t.group_id=x.id
 join public.hotel_properties pr on pr.company_id=x.company_id and pr.id=x.property_id
 where x.company_id=c and x.property_id=p and x.id=g and x.channel='corporate' and a.currency=x.currency;
 if not found then raise exception 'approved_payer_and_terms_required' using errcode='22023'; end if;
 for member in select r.id,r.status from hotel_private.reservation_group_members m join hotel_private.reservations r on r.id=m.reservation_id
 where m.company_id=c and m.property_id=p and m.group_id=g loop
  if member.status<>'confirmed' or (hotel_private.reservation_financial_statement(c,p,member.id)->>'reconciled')::boolean is distinct from true then raise exception 'group_financial_review_required' using errcode='22023'; end if;
 end loop;
 select d.id into first_id from hotel_private.group_billing_documents d where d.company_id=c and d.property_id=p and d.group_id=g and d.kind='initialDemand';
 if first_id is null then
  first_kind:='initialDemand';
  select coalesce(jsonb_agg(jsonb_build_object('postingId',j.id,'reservationId',j.reservation_id,'amountMinor',j.amount_minor,'occurredAt',j.occurred_at) order by j.occurred_at,j.id),'[]'::jsonb),coalesce(sum(j.amount_minor),0)::bigint
  into rows,amount from hotel_private.reservation_subledger j join hotel_private.reservation_group_members m on m.reservation_id=j.reservation_id
  where j.company_id=c and j.property_id=p and m.group_id=g and j.source_kind='initial_charge' and j.currency=info.currency
  and not exists(select 1 from hotel_private.group_document_sources s where s.posting_id=j.id);
  if jsonb_array_length(rows)<>(select count(*) from hotel_private.reservation_group_members m where m.group_id=g) then raise exception 'initial_document_sources_incomplete' using errcode='22023'; end if;
 else
  -- Consume consecutive same-sign unissued adjustment postings, in chronological order.
  with pending as (
   select j.id,j.reservation_id,j.amount_minor,j.occurred_at,case when j.debit_account='booking_receivable' then 'debitAdjustment' else 'creditAdjustment' end as kind
   from hotel_private.reservation_subledger j join hotel_private.reservation_group_members m on m.reservation_id=j.reservation_id
   where j.company_id=c and j.property_id=p and m.group_id=g and j.source_kind='date_adjustment' and j.currency=info.currency and j.amount_minor>0
   and not exists(select 1 from hotel_private.group_document_sources s where s.posting_id=j.id)
  ), ordered as (
   select x.*,first_value(x.kind) over(order by x.occurred_at,x.id) as initial_kind from pending x
  ), runs as (
   select x.*,sum(case when x.kind<>x.initial_kind then 1 else 0 end) over(order by x.occurred_at,x.id) as breaks from ordered x
  ), selected as (select * from runs where breaks=0 order by occurred_at,id limit 100)
  select min(x.kind),coalesce(jsonb_agg(jsonb_build_object('postingId',x.id,'reservationId',x.reservation_id,'amountMinor',x.amount_minor,'occurredAt',x.occurred_at) order by x.occurred_at,x.id),'[]'::jsonb),coalesce(sum(x.amount_minor),0)::bigint
  into first_kind,rows,amount from selected x;
  if first_kind is null then return null; end if;
 end if;
 return jsonb_build_object('documentType','operationalBilling','groupId',g,'kind',first_kind,'initialDocumentId',first_id,
 'groupName',info.group_name,'propertyName',info.property_name,'accountId',info.account_id,'accountName',info.account_name,'dueDate',info.due_date,
 'currency',info.currency,'totalMinor',amount,'lines',rows);
end $$;

create function hotel_private.issue_group_document(c uuid,p uuid,g uuid,req uuid,accepted jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.group_billing_documents%rowtype; q jsonb; seq bigint; result uuid;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or g is null or jsonb_typeof(accepted) is distinct from 'object' or accepted->>'groupId' is distinct from g::text then raise exception 'invalid_document_quote' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('group-document:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.group_billing_documents d where d.company_id=c and d.property_id=p and d.request_id=req;
 if found then
  if prior.group_id<>g or prior.issued_by<>auth.uid() or prior.snapshot<>accepted then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return prior.id;
 end if;
 perform 1 from hotel_private.reservation_groups x where x.company_id=c and x.property_id=p and x.id=g for update;
 if not found then raise exception 'group_unavailable' using errcode='22023'; end if;
 perform 1 from hotel_private.reservations r join hotel_private.reservation_group_members m on m.reservation_id=r.id where m.company_id=c and m.property_id=p and m.group_id=g order by r.id for update of r;
 q:=hotel_private.quote_group_document(c,p,g);
 if q is null or q is distinct from accepted then raise exception 'document_quote_changed' using errcode='22023'; end if;
 insert into hotel_private.group_document_counters as d(company_id,property_id,last_no) values(c,p,1)
 on conflict(company_id,property_id) do update set last_no=d.last_no+1 returning last_no into seq;
 insert into hotel_private.group_billing_documents(company_id,property_id,group_id,request_id,issued_by,document_no,kind,initial_document_id,snapshot,total_minor,currency)
 values(c,p,g,req,auth.uid(),seq,q->>'kind',(q->>'initialDocumentId')::uuid,q,(q->>'totalMinor')::bigint,q->>'currency') returning id into result;
 insert into hotel_private.group_document_sources(company_id,property_id,document_id,posting_id)
 select c,p,result,(v->>'postingId')::uuid from jsonb_array_elements(q->'lines') v;
 return result;
end $$;
create function hotel_private.list_group_documents(c uuid,p uuid,g uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if not exists(select 1 from hotel_private.reservation_groups x where x.company_id=c and x.property_id=p and x.id=g) then return null; end if;
 return (select coalesce(jsonb_agg(to_jsonb(x) order by x.document_no desc),'[]'::jsonb) from
 (select d.id,d.document_no,d.kind,d.total_minor,d.currency,d.issued_at,d.initial_document_id from hotel_private.group_billing_documents d
 where d.company_id=c and d.property_id=p and d.group_id=g order by d.document_no desc limit 100) x);
end $$;
create function hotel_private.read_group_document(c uuid,p uuid,g uuid,doc uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return (select jsonb_build_object('id',d.id,'documentNo',d.document_no,'issuedAt',d.issued_at,'snapshot',d.snapshot)
 from hotel_private.group_billing_documents d where d.company_id=c and d.property_id=p and d.group_id=g and d.id=doc);
end $$;
revoke all on function hotel_private.quote_group_document(uuid,uuid,uuid),hotel_private.issue_group_document(uuid,uuid,uuid,uuid,jsonb),hotel_private.list_group_documents(uuid,uuid,uuid),hotel_private.read_group_document(uuid,uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.quote_group_document(uuid,uuid,uuid),hotel_private.issue_group_document(uuid,uuid,uuid,uuid,jsonb),hotel_private.list_group_documents(uuid,uuid,uuid),hotel_private.read_group_document(uuid,uuid,uuid,uuid) to authenticated;
create function public.hotel_quote_group_document(c uuid,p uuid,g uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.quote_group_document(c,p,g) $$;
create function public.hotel_issue_group_document(c uuid,p uuid,g uuid,req uuid,accepted jsonb) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.issue_group_document(c,p,g,req,accepted) $$;
create function public.hotel_list_group_documents(c uuid,p uuid,g uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.list_group_documents(c,p,g) $$;
create function public.hotel_read_group_document(c uuid,p uuid,g uuid,doc uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.read_group_document(c,p,g,doc) $$;
revoke all on function public.hotel_quote_group_document(uuid,uuid,uuid),public.hotel_issue_group_document(uuid,uuid,uuid,uuid,jsonb),public.hotel_list_group_documents(uuid,uuid,uuid),public.hotel_read_group_document(uuid,uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_quote_group_document(uuid,uuid,uuid),public.hotel_issue_group_document(uuid,uuid,uuid,uuid,jsonb),public.hotel_list_group_documents(uuid,uuid,uuid),public.hotel_read_group_document(uuid,uuid,uuid,uuid) to authenticated;
commit;
