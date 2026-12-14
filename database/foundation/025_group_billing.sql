-- B1.3t: one external group receipt allocated atomically to reservation balances.
begin;
create table hotel_private.group_receipts(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,group_id uuid not null,
 request_id uuid not null,recorded_by uuid not null,currency text not null,
 amount_minor bigint not null check(amount_minor between 1 and 560000000000),
 expected_due_minor bigint not null check(expected_due_minor>=amount_minor),
 method text not null check(method in ('cash','bankTransfer','externalCard')),
 external_reference text not null check(external_reference ~ '^[A-Za-z0-9_.:-]{1,120}$'),
 recorded_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),
 foreign key(company_id,property_id,group_id) references hotel_private.reservation_groups(company_id,property_id,id)
);
create table hotel_private.payment_reference_claims(
 company_id uuid not null,property_id uuid not null,method text not null,external_reference text not null,
 primary key(company_id,property_id,method,external_reference),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.group_receipts enable row level security;
alter table hotel_private.payment_reference_claims enable row level security;
revoke all on hotel_private.group_receipts,hotel_private.payment_reference_claims from public,anon,authenticated;
insert into hotel_private.payment_reference_claims select company_id,property_id,method,external_reference from hotel_private.reservation_settlement_entries;
-- Replace the old unique reference constraint with a common reference registry for both receipt paths.
do $$
declare n text;
begin
 select conname into strict n from pg_constraint where conrelid='hotel_private.reservation_settlement_entries'::regclass and contype='u'
 and pg_get_constraintdef(oid)='UNIQUE (company_id, property_id, method, external_reference)';
 execute format('alter table hotel_private.reservation_settlement_entries drop constraint %I',n);
end $$;
alter table hotel_private.reservation_settlement_entries add column group_receipt_id uuid,
 add foreign key(company_id,property_id,group_receipt_id) references hotel_private.group_receipts(company_id,property_id,id),
 add check(group_receipt_id is null or kind='receipt');
create unique index group_receipt_member_once on hotel_private.reservation_settlement_entries(group_receipt_id,reservation_id) where group_receipt_id is not null;
create function hotel_private.claim_payment_reference()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='reservation_settlement_entries' then
  if new.group_receipt_id is not null then
   if not exists(select 1 from hotel_private.group_receipts h join hotel_private.reservation_group_members m on m.group_id=h.group_id and m.company_id=h.company_id and m.property_id=h.property_id
    where h.id=new.group_receipt_id and h.company_id=new.company_id and h.property_id=new.property_id and m.reservation_id=new.reservation_id
    and h.currency=new.currency and h.method=new.method and h.external_reference=new.external_reference and h.recorded_by=new.recorded_by and new.kind='receipt') then raise exception 'invalid_group_receipt_allocation' using errcode='22023'; end if;
   return new;
  end if;
 end if;
 insert into hotel_private.payment_reference_claims values(new.company_id,new.property_id,new.method,new.external_reference);
 return new;
end $$;
revoke all on function hotel_private.claim_payment_reference() from public,anon,authenticated;
create trigger claim_single_payment_reference before insert on hotel_private.reservation_settlement_entries for each row execute function hotel_private.claim_payment_reference();
create trigger claim_group_payment_reference before insert on hotel_private.group_receipts for each row execute function hotel_private.claim_payment_reference();

create function hotel_private.group_billing_statement(c uuid,p uuid,g uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare x hotel_private.reservation_groups%rowtype; items jsonb; due numeric; review boolean; receipts jsonb; total numeric; net numeric; credit numeric; payer uuid;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select * into x from hotel_private.reservation_groups v where v.company_id=c and v.property_id=p and v.id=g;
 if not found then return null; end if;
 select v.account_id into payer from hotel_private.group_corporate_payers v where v.group_id=g;
 select coalesce(jsonb_agg(jsonb_build_object('reservationId',m.reservation_id,'summary',s.balance) order by m.reservation_id),'[]'::jsonb),
 coalesce(sum((s.balance->>'dueMinor')::numeric),0),coalesce(bool_or(s.balance is null or (s.balance->>'reviewRequired')::boolean or s.balance->>'currency' is distinct from x.currency),true),
 coalesce(sum((s.balance->>'totalMinor')::numeric),0),coalesce(sum((s.balance->>'recordedNetMinor')::numeric),0),coalesce(sum((s.balance->>'creditMinor')::numeric),0)
 into items,due,review,total,net,credit
 from hotel_private.reservation_group_members m cross join lateral(select hotel_private.settlement_summary_internal(c,p,m.reservation_id) as balance) s
 where m.company_id=c and m.property_id=p and m.group_id=g;
 review:=review or (x.channel='corporate' and payer is null);
 select coalesce(jsonb_agg(to_jsonb(y) order by y.recorded_at desc,y.id),'[]'::jsonb) into receipts from
 (select h.id,h.amount_minor,h.recorded_at,h.method from hotel_private.group_receipts h where h.company_id=c and h.property_id=p and h.group_id=g order by h.recorded_at desc,h.id limit 100) y;
 return jsonb_build_object('groupId',g,'currency',x.currency,'accountId',payer,'contractedTotalMinor',total,'recordedNetMinor',net,'dueMinor',case when not review then due end,'creditMinor',case when not review then credit end,'reviewRequired',review,'members',items,'receipts',receipts);
end $$;
create function hotel_private.record_group_receipt(c uuid,p uuid,g uuid,req uuid,amount bigint,expected_due bigint,entry_currency text,entry_method text,reference text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.group_receipts%rowtype; s jsonb; item jsonb; remaining bigint:=amount; allocated bigint; h uuid;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or g is null or amount is null or amount not between 1 and 560000000000 or expected_due is null or expected_due<amount or entry_currency is null or entry_method is null or entry_method not in ('cash','bankTransfer','externalCard') or reference is null or reference !~ '^[A-Za-z0-9_.:-]{1,120}$' then raise exception 'invalid_group_receipt' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('group-receipt:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.group_receipts v where v.company_id=c and v.property_id=p and v.request_id=req;
 if found then
  if prior.group_id<>g or prior.amount_minor<>amount or prior.expected_due_minor<>expected_due or prior.currency<>entry_currency or prior.method<>entry_method or prior.external_reference<>reference or prior.recorded_by<>auth.uid() then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return prior.id;
 end if;
 perform 1 from hotel_private.reservation_groups v where v.company_id=c and v.property_id=p and v.id=g for update;
 if not found then raise exception 'group_unavailable' using errcode='22023'; end if;
 perform 1 from hotel_private.reservations r join hotel_private.reservation_group_members m on m.reservation_id=r.id where m.company_id=c and m.property_id=p and m.group_id=g order by r.id for update of r;
 s:=hotel_private.group_billing_statement(c,p,g);
 if s is null or (s->>'reviewRequired')::boolean or s->>'currency' is distinct from entry_currency or (s->>'dueMinor')::numeric is distinct from expected_due::numeric then raise exception 'group_balance_changed_or_review_required' using errcode='22023'; end if;
 insert into hotel_private.group_receipts(company_id,property_id,group_id,request_id,recorded_by,currency,amount_minor,expected_due_minor,method,external_reference)
 values(c,p,g,req,auth.uid(),entry_currency,amount,expected_due,entry_method,reference) returning id into h;
 for item in select value from jsonb_array_elements(s->'members') loop
  allocated:=least(remaining,(item->'summary'->>'dueMinor')::bigint);
  if allocated>0 then
   insert into hotel_private.reservation_settlement_entries(company_id,property_id,reservation_id,currency,kind,amount_minor,method,external_reference,request_id,recorded_by,group_receipt_id)
   values(c,p,(item->>'reservationId')::uuid,entry_currency,'receipt',allocated,entry_method,reference,gen_random_uuid(),auth.uid(),h);
   remaining:=remaining-allocated;
  end if;
  exit when remaining=0;
 end loop;
 if remaining<>0 then raise exception 'allocation_incomplete' using errcode='22023'; end if;
 return h;
end $$;
revoke all on function hotel_private.group_billing_statement(uuid,uuid,uuid),hotel_private.record_group_receipt(uuid,uuid,uuid,uuid,bigint,bigint,text,text,text) from public,anon,authenticated;
grant execute on function hotel_private.group_billing_statement(uuid,uuid,uuid),hotel_private.record_group_receipt(uuid,uuid,uuid,uuid,bigint,bigint,text,text,text) to authenticated;
create function public.hotel_group_billing_statement(c uuid,p uuid,g uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.group_billing_statement(c,p,g) $$;
create function public.hotel_record_group_receipt(c uuid,p uuid,g uuid,req uuid,amount bigint,expected_due bigint,entry_currency text,entry_method text,reference text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_group_receipt(c,p,g,req,amount,expected_due,entry_currency,entry_method,reference) $$;
revoke all on function public.hotel_group_billing_statement(uuid,uuid,uuid),public.hotel_record_group_receipt(uuid,uuid,uuid,uuid,bigint,bigint,text,text,text) from public,anon,authenticated;
grant execute on function public.hotel_group_billing_statement(uuid,uuid,uuid),public.hotel_record_group_receipt(uuid,uuid,uuid,uuid,bigint,bigint,text,text,text) to authenticated;
commit;
