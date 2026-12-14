-- B1.3l: reservation price adjustment journal and verified offline settlement records.
-- These are reservation-level records, not general-ledger postings or payment-provider commands.
begin;
create table hotel_private.reservation_price_adjustments(
 amendment_id uuid primary key references hotel_private.reservation_date_changes(id),
 company_id uuid not null, property_id uuid not null,reservation_id uuid not null,
 currency text not null, previous_total bigint not null check(previous_total>=0),
 revised_total bigint not null check(revised_total>=0),
 delta_minor bigint generated always as (revised_total-previous_total) stored,
 recorded_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id)
);
alter table hotel_private.reservation_price_adjustments enable row level security;
revoke all on hotel_private.reservation_price_adjustments from public,anon,authenticated;
insert into hotel_private.reservation_price_adjustments(amendment_id,company_id,property_id,reservation_id,currency,previous_total,revised_total)
select id,company_id,property_id,reservation_id,next_price->>'currency',(previous_price->>'total_minor')::bigint,(next_price->>'total_minor')::bigint
from hotel_private.reservation_date_changes;
create function hotel_private.capture_price_adjustment()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.previous_price->>'currency' is distinct from new.next_price->>'currency' then raise exception 'currency_mismatch' using errcode='22023'; end if;
 insert into hotel_private.reservation_price_adjustments(amendment_id,company_id,property_id,reservation_id,currency,previous_total,revised_total)
 values(new.id,new.company_id,new.property_id,new.reservation_id,new.next_price->>'currency',(new.previous_price->>'total_minor')::bigint,(new.next_price->>'total_minor')::bigint);
 return new;
end $$;
revoke all on function hotel_private.capture_price_adjustment() from public,anon,authenticated;
create trigger capture_reservation_price_adjustment after insert on hotel_private.reservation_date_changes
for each row execute function hotel_private.capture_price_adjustment();

create table hotel_private.reservation_settlement_entries(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,reservation_id uuid not null,
 currency text not null,kind text not null check(kind in ('receipt','refund')),
 amount_minor bigint not null check(amount_minor between 1 and 28000000000),
 method text not null check(method in ('cash','bankTransfer','externalCard')),
 external_reference text not null check(external_reference ~ '^[A-Za-z0-9_.:-]{1,120}$'),
 request_id uuid not null, recorded_by uuid not null, recorded_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),
 unique(company_id,property_id,method,external_reference),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id)
);
create index hotel_settlement_booking_idx on hotel_private.reservation_settlement_entries(company_id,property_id,reservation_id);
alter table hotel_private.reservation_settlement_entries enable row level security;
revoke all on hotel_private.reservation_settlement_entries from public,anon,authenticated;
create function hotel_private.can_record_settlement(c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists() and exists(
 select 1 from public.hotel_company_grants g
 join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id
 join public.hotel_companies co on co.id=g.company_id and co.active
 join public.hotel_properties pr on pr.company_id=g.company_id and pr.id=p and pr.active
 where g.company_id=c and g.user_id=auth.uid() and g.role='financeDirector' and m.active
 and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
$$;
revoke all on function hotel_private.can_record_settlement(uuid,uuid) from public,anon,authenticated;
create function hotel_private.settlement_summary_internal(c uuid,p uuid,res uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('currency',q.currency,'totalMinor',q.total_minor,'recordedReceiptsMinor',s.receipts,'recordedRefundsMinor',s.refunds,
 'recordedNetMinor',s.receipts-s.refunds,
 'dueMinor',case when b.status in ('hold','confirmed') then greatest(q.total_minor-s.receipts+s.refunds,0) end,
 'creditMinor',case when b.status in ('hold','confirmed') then greatest(s.receipts-s.refunds-q.total_minor,0) end,
 'reviewRequired',b.status not in ('hold','confirmed'))
 from hotel_private.reservations b join hotel_private.reservation_prices q on q.reservation_id=b.id
 cross join lateral(select coalesce(sum(e.amount_minor) filter(where e.kind='receipt'),0) as receipts,
 coalesce(sum(e.amount_minor) filter(where e.kind='refund'),0) as refunds
 from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res) s
 where b.company_id=c and b.property_id=p and b.id=res
$$;
revoke all on function hotel_private.settlement_summary_internal(uuid,uuid,uuid) from public,anon,authenticated;
create function hotel_private.reservation_settlement_summary(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not (hotel_private.can_record_settlement(c,p) or hotel_private.can_allocate_room(auth.uid(),c,p) or hotel_private.owns_booking(c,p,res)) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return hotel_private.settlement_summary_internal(c,p,res);
end $$;
create function hotel_private.record_reservation_settlement(c uuid,p uuid,res uuid,req uuid,entry_kind text,amount bigint,entry_currency text,entry_method text,reference text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.reservation_settlement_entries%rowtype; summary jsonb; result uuid;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or res is null or entry_kind is null or entry_kind not in ('receipt','refund') or amount is null or amount not between 1 and 28000000000 or entry_currency is null or entry_method is null or entry_method not in ('cash','bankTransfer','externalCard') or reference is null or reference !~ '^[A-Za-z0-9_.:-]{1,120}$' then raise exception 'invalid_settlement' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('settlement:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
 if prior.reservation_id<>res or prior.kind<>entry_kind or prior.amount_minor<>amount or prior.currency<>entry_currency or prior.method<>entry_method or prior.external_reference<>reference or prior.recorded_by<>auth.uid() then raise exception 'idempotency_conflict' using errcode='22023'; end if;
 return prior.id;
 end if;
 perform 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.id=res for update;
 if not found then raise exception 'settlement_unavailable' using errcode='22023'; end if;
 summary:=hotel_private.settlement_summary_internal(c,p,res);
 if summary is null or (summary->>'reviewRequired')::boolean or summary->>'currency' is distinct from entry_currency then raise exception 'settlement_unavailable' using errcode='22023'; end if;
 if (entry_kind='receipt' and amount>(summary->>'dueMinor')::bigint) or (entry_kind='refund' and amount>(summary->>'creditMinor')::bigint) then raise exception 'settlement_exceeds_balance' using errcode='22023'; end if;
 insert into hotel_private.reservation_settlement_entries(company_id,property_id,reservation_id,currency,kind,amount_minor,method,external_reference,request_id,recorded_by)
 values(c,p,res,entry_currency,entry_kind,amount,entry_method,reference,req,auth.uid()) returning id into result;
 return result;
end $$;
revoke all on function hotel_private.reservation_settlement_summary(uuid,uuid,uuid),hotel_private.record_reservation_settlement(uuid,uuid,uuid,uuid,text,bigint,text,text,text) from public,anon,authenticated;
grant execute on function hotel_private.reservation_settlement_summary(uuid,uuid,uuid),hotel_private.record_reservation_settlement(uuid,uuid,uuid,uuid,text,bigint,text,text,text) to authenticated;
create function public.hotel_reservation_settlement_summary(c uuid,p uuid,res uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.reservation_settlement_summary(c,p,res) $$;
create function public.hotel_record_reservation_settlement(c uuid,p uuid,res uuid,req uuid,entry_kind text,amount bigint,entry_currency text,entry_method text,reference text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_reservation_settlement(c,p,res,req,entry_kind,amount,entry_currency,entry_method,reference) $$;
revoke all on function public.hotel_reservation_settlement_summary(uuid,uuid,uuid),public.hotel_record_reservation_settlement(uuid,uuid,uuid,uuid,text,bigint,text,text,text) from public,anon,authenticated;
grant execute on function public.hotel_reservation_settlement_summary(uuid,uuid,uuid),public.hotel_record_reservation_settlement(uuid,uuid,uuid,uuid,text,bigint,text,text,text) to authenticated;
commit;
