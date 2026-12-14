-- B1.3n: balanced reservation subledger and customer financial statement.
-- Operational contracted amounts only; not recognized revenue, a tax invoice, or a statutory GL.
begin;
create table hotel_private.reservation_subledger (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,property_id uuid not null,reservation_id uuid not null,
 source_kind text not null check(source_kind in ('initial_charge','date_adjustment','receipt','refund')),
 source_id uuid not null,currency text not null,
 debit_account text not null check(debit_account in ('booking_receivable','contracted_stay','receipt_clearing')),
 credit_account text not null check(credit_account in ('booking_receivable','contracted_stay','receipt_clearing')),
 amount_minor bigint not null check(amount_minor>=0 and amount_minor<=28000000000),
 occurred_at timestamptz not null,posted_at timestamptz not null default clock_timestamp(),
 unique(source_kind,source_id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 check(debit_account<>credit_account),
 check((source_kind='initial_charge' and debit_account='booking_receivable' and credit_account='contracted_stay')
 or (source_kind='date_adjustment' and ((debit_account='booking_receivable' and credit_account='contracted_stay') or (debit_account='contracted_stay' and credit_account='booking_receivable')))
 or (source_kind='receipt' and debit_account='receipt_clearing' and credit_account='booking_receivable')
 or (source_kind='refund' and debit_account='booking_receivable' and credit_account='receipt_clearing'))
);
create index hotel_subledger_booking_idx on hotel_private.reservation_subledger(company_id,property_id,reservation_id,occurred_at,id);
alter table hotel_private.reservation_subledger enable row level security;
revoke all on hotel_private.reservation_subledger from public,anon,authenticated;
-- Canonical immutable source events. Initial total survives repricing; original creation time comes from reservation.
create view hotel_private.reservation_posting_sources as
 select q.company_id,q.property_id,q.reservation_id,'initial_charge'::text as source_kind,q.reservation_id as source_id,q.currency,
 'booking_receivable'::text as debit_account,'contracted_stay'::text as credit_account,q.initial_total_minor as amount_minor,b.created_at as occurred_at
 from hotel_private.reservation_prices q join hotel_private.reservations b on b.id=q.reservation_id and b.company_id=q.company_id and b.property_id=q.property_id
 union all
 select x.company_id,x.property_id,x.reservation_id,'date_adjustment',x.amendment_id,x.currency,
 case when x.delta_minor>=0 then 'booking_receivable' else 'contracted_stay' end,
 case when x.delta_minor>=0 then 'contracted_stay' else 'booking_receivable' end,abs(x.delta_minor),a.changed_at
 from hotel_private.reservation_price_adjustments x join hotel_private.reservation_date_changes a on a.id=x.amendment_id
 union all
 select e.company_id,e.property_id,e.reservation_id,e.kind,e.id,e.currency,
 case when e.kind='receipt' then 'receipt_clearing' else 'booking_receivable' end,
 case when e.kind='receipt' then 'booking_receivable' else 'receipt_clearing' end,e.amount_minor,e.recorded_at
 from hotel_private.reservation_settlement_entries e;
revoke all on hotel_private.reservation_posting_sources from public,anon,authenticated;
insert into hotel_private.reservation_subledger(company_id,property_id,reservation_id,source_kind,source_id,currency,debit_account,credit_account,amount_minor,occurred_at)
select * from hotel_private.reservation_posting_sources;
create function hotel_private.post_reservation_source()
returns trigger language plpgsql security definer set search_path='' as $$
declare k text; sid uuid;
begin
 if tg_table_name='reservation_prices' then k:='initial_charge';sid:=new.reservation_id;
 elsif tg_table_name='reservation_price_adjustments' then k:='date_adjustment';sid:=new.amendment_id;
 elsif tg_table_name='reservation_settlement_entries' then k:=new.kind;sid:=new.id;
 else raise exception 'unexpected_source'; end if;
 insert into hotel_private.reservation_subledger(company_id,property_id,reservation_id,source_kind,source_id,currency,debit_account,credit_account,amount_minor,occurred_at)
 select * from hotel_private.reservation_posting_sources s where s.source_kind=k and s.source_id=sid;
 if not found then raise exception 'posting_source_missing'; end if;
 return new;
end $$;
revoke all on function hotel_private.post_reservation_source() from public,anon,authenticated;
create trigger post_initial_reservation_charge after insert on hotel_private.reservation_prices for each row execute function hotel_private.post_reservation_source();
create trigger post_reservation_adjustment after insert on hotel_private.reservation_price_adjustments for each row execute function hotel_private.post_reservation_source();
create trigger post_reservation_settlement after insert on hotel_private.reservation_settlement_entries for each row execute function hotel_private.post_reservation_source();
create function hotel_private.reservation_financial_statement(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare balance jsonb; postings jsonb; net numeric; issue_count bigint;
begin
 if not hotel_private.current_session_exists() or not (hotel_private.can_record_settlement(c,p) or hotel_private.can_allocate_room(auth.uid(),c,p) or hotel_private.owns_booking(c,p,res)) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 balance:=hotel_private.settlement_summary_internal(c,p,res);
 if balance is null then return null; end if;
 select coalesce(sum(case when j.debit_account='booking_receivable' then j.amount_minor when j.credit_account='booking_receivable' then -j.amount_minor else 0 end),0)
 into net from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res;
 -- Exact source-to-posting comparison, detects missing/extra/mismatched entries.
 select count(*) into issue_count from
 (select * from hotel_private.reservation_posting_sources x where x.company_id=c and x.property_id=p and x.reservation_id=res) s
 full join
 (select * from hotel_private.reservation_subledger x where x.company_id=c and x.property_id=p and x.reservation_id=res) j
 on j.source_kind=s.source_kind and j.source_id=s.source_id
 where s.source_id is null or j.id is null or (j.currency,j.debit_account,j.credit_account,j.amount_minor,j.occurred_at) is distinct from (s.currency,s.debit_account,s.credit_account,s.amount_minor,s.occurred_at);
 select coalesce(jsonb_agg(to_jsonb(x) order by x.occurred_at,x.id),'[]'::jsonb) into postings from (
 select j.id,j.source_kind,j.amount_minor,j.currency,j.occurred_at,j.debit_account,j.credit_account
 from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res
 order by j.occurred_at desc,j.id desc limit 200) x;
 return jsonb_build_object('summary',balance,'ledgerNetMinor',net,'reconciled',issue_count=0 and net=(balance->>'totalMinor')::numeric-(balance->>'recordedNetMinor')::numeric,'postings',postings,
 'truncated',(select count(*)>200 from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res),'documentType','reservation_statement');
end $$;
revoke all on function hotel_private.reservation_financial_statement(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.reservation_financial_statement(uuid,uuid,uuid) to authenticated;
create function public.hotel_reservation_financial_statement(c uuid,p uuid,res uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.reservation_financial_statement(c,p,res) $$;
revoke all on function public.hotel_reservation_financial_statement(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_reservation_financial_statement(uuid,uuid,uuid) to authenticated;
commit;
