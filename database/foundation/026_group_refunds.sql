-- B1.3u: conservative, receipt-linked external group refund recording.
begin;
create table hotel_private.group_refunds(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,group_id uuid not null,
 original_receipt_id uuid not null,request_id uuid not null,recorded_by uuid not null,currency text not null,
 amount_minor bigint not null check(amount_minor between 1 and 560000000000),
 expected_refundable_minor bigint not null check(expected_refundable_minor>=amount_minor),
 method text not null check(method in ('cash','bankTransfer','externalCard')),
 external_reference text not null check(external_reference ~ '^[A-Za-z0-9_.:-]{1,120}$'),
 reason text not null check(length(btrim(reason)) between 1 and 500),
 recorded_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),
 foreign key(company_id,property_id,group_id) references hotel_private.reservation_groups(company_id,property_id,id),
 foreign key(company_id,property_id,original_receipt_id) references hotel_private.group_receipts(company_id,property_id,id)
);
alter table hotel_private.group_refunds enable row level security;
revoke all on hotel_private.group_refunds from public,anon,authenticated;
alter table hotel_private.reservation_settlement_entries add column group_refund_id uuid,
 add foreign key(company_id,property_id,group_refund_id) references hotel_private.group_refunds(company_id,property_id,id),
 add check(group_refund_id is null or (kind='refund' and group_receipt_id is null));
create unique index group_refund_member_once on hotel_private.reservation_settlement_entries(group_refund_id,reservation_id) where group_refund_id is not null;
create or replace function hotel_private.claim_payment_reference()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='reservation_settlement_entries' then
  if new.group_refund_id is not null then
   if not exists(select 1 from hotel_private.group_refunds h
    join hotel_private.reservation_settlement_entries e on e.group_receipt_id=h.original_receipt_id and e.reservation_id=new.reservation_id
    where h.id=new.group_refund_id and h.company_id=new.company_id and h.property_id=new.property_id
    and h.currency=new.currency and h.method=new.method and h.external_reference=new.external_reference and h.recorded_by=new.recorded_by and new.kind='refund')
   then raise exception 'invalid_group_refund_allocation' using errcode='22023'; end if;
   return new;
  end if;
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

create trigger claim_group_refund_reference before insert on hotel_private.group_refunds for each row execute function hotel_private.claim_payment_reference();

create function hotel_private.group_refund_quote(c uuid,p uuid,g uuid,original uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare h hotel_private.group_receipts%rowtype; items jsonb; refundable numeric; review boolean; previously numeric;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select * into h from hotel_private.group_receipts v where v.company_id=c and v.property_id=p and v.group_id=g and v.id=original;
 if not found then return null; end if;
 -- Do not guess attribution of older individual refunds: conservatively subtract all refunds on each member from this receipt's allocation.
 select coalesce(jsonb_agg(jsonb_build_object('reservationId',e.reservation_id,'originalMinor',e.amount_minor,'refundableMinor',x.cap) order by e.reservation_id),'[]'::jsonb),
 coalesce(sum(x.cap),0),coalesce(bool_or(s.balance is null or (s.balance->>'reviewRequired')::boolean or s.balance->>'currency' is distinct from h.currency),true)
 into items,refundable,review
 from hotel_private.reservation_settlement_entries e
 cross join lateral(select hotel_private.settlement_summary_internal(c,p,e.reservation_id) as balance) s
 cross join lateral(select greatest(0,least(e.amount_minor-coalesce((s.balance->>'recordedRefundsMinor')::bigint,0),coalesce((s.balance->>'creditMinor')::bigint,0))) as cap) x
 where e.company_id=c and e.property_id=p and e.group_receipt_id=original;
 select coalesce(sum(v.amount_minor),0) into previously from hotel_private.group_refunds v where v.company_id=c and v.property_id=p and v.original_receipt_id=original;
 review:=review or coalesce((hotel_private.group_billing_statement(c,p,g)->>'reviewRequired')::boolean,true);
 return jsonb_build_object('groupId',g,'receiptId',original,'currency',h.currency,'method',h.method,'originalMinor',h.amount_minor,'previousRefundsMinor',previously,'refundableMinor',case when not review then least(refundable,greatest(h.amount_minor-previously,0)) end,'reviewRequired',review,'members',items);
end $$;
create function hotel_private.record_group_refund(c uuid,p uuid,g uuid,original uuid,req uuid,amount bigint,expected_refundable bigint,reference text,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.group_refunds%rowtype; q jsonb; item jsonb; remaining bigint:=amount; allocated bigint; h uuid; cleaned text:=nullif(btrim(why),'');
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or g is null or original is null or amount is null or amount not between 1 and 560000000000 or expected_refundable is null or expected_refundable<amount or reference is null or reference !~ '^[A-Za-z0-9_.:-]{1,120}$' or cleaned is null or length(cleaned)>500 then raise exception 'invalid_group_refund' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('group-refund:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.group_refunds v where v.company_id=c and v.property_id=p and v.request_id=req;
 if found then
  if prior.group_id<>g or prior.original_receipt_id<>original or prior.amount_minor<>amount or prior.expected_refundable_minor<>expected_refundable or prior.external_reference<>reference or prior.reason<>cleaned or prior.recorded_by<>auth.uid() then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return prior.id;
 end if;
 perform 1 from hotel_private.reservation_groups v where v.company_id=c and v.property_id=p and v.id=g for update;
 if not found then raise exception 'group_unavailable' using errcode='22023'; end if;
 perform 1 from hotel_private.reservations r join hotel_private.reservation_group_members m on m.reservation_id=r.id where m.company_id=c and m.property_id=p and m.group_id=g order by r.id for update of r;
 q:=hotel_private.group_refund_quote(c,p,g,original);
 if q is null or (q->>'reviewRequired')::boolean or (q->>'refundableMinor')::numeric is distinct from expected_refundable::numeric then raise exception 'group_refundable_changed_or_review_required' using errcode='22023'; end if;
 insert into hotel_private.group_refunds(company_id,property_id,group_id,original_receipt_id,request_id,recorded_by,currency,amount_minor,expected_refundable_minor,method,external_reference,reason)
 values(c,p,g,original,req,auth.uid(),q->>'currency',amount,expected_refundable,q->>'method',reference,cleaned) returning id into h;
 for item in select value from jsonb_array_elements(q->'members') loop
  allocated:=least(remaining,(item->>'refundableMinor')::bigint);
  if allocated>0 then
   insert into hotel_private.reservation_settlement_entries(company_id,property_id,reservation_id,currency,kind,amount_minor,method,external_reference,request_id,recorded_by,group_refund_id)
   values(c,p,(item->>'reservationId')::uuid,q->>'currency','refund',allocated,q->>'method',reference,gen_random_uuid(),auth.uid(),h);
   remaining:=remaining-allocated;
  end if;
  exit when remaining=0;
 end loop;
 if remaining<>0 then raise exception 'refund_allocation_incomplete' using errcode='22023'; end if;
 return h;
end $$;
revoke all on function hotel_private.group_refund_quote(uuid,uuid,uuid,uuid),hotel_private.record_group_refund(uuid,uuid,uuid,uuid,uuid,bigint,bigint,text,text) from public,anon,authenticated;
grant execute on function hotel_private.group_refund_quote(uuid,uuid,uuid,uuid),hotel_private.record_group_refund(uuid,uuid,uuid,uuid,uuid,bigint,bigint,text,text) to authenticated;
create function public.hotel_group_refund_quote(c uuid,p uuid,g uuid,original uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.group_refund_quote(c,p,g,original) $$;
create function public.hotel_record_group_refund(c uuid,p uuid,g uuid,original uuid,req uuid,amount bigint,expected_refundable bigint,reference text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_group_refund(c,p,g,original,req,amount,expected_refundable,reference,why) $$;
revoke all on function public.hotel_group_refund_quote(uuid,uuid,uuid,uuid),public.hotel_record_group_refund(uuid,uuid,uuid,uuid,uuid,bigint,bigint,text,text) from public,anon,authenticated;
grant execute on function public.hotel_group_refund_quote(uuid,uuid,uuid,uuid),public.hotel_record_group_refund(uuid,uuid,uuid,uuid,uuid,bigint,bigint,text,text) to authenticated;
commit;
