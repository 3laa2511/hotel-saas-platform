-- B1.3o: prevent new monetary records if the existing operational ledger does not reconcile.
begin;
create function hotel_private.guard_settlement_reconciliation()
returns trigger language plpgsql security definer set search_path='' as $$
declare s jsonb; net numeric;
begin
 perform 1 from hotel_private.reservations b where b.id=new.reservation_id and b.company_id=new.company_id and b.property_id=new.property_id for update;
 if not found then raise exception 'settlement_unavailable' using errcode='22023'; end if;
 s:=hotel_private.settlement_summary_internal(new.company_id,new.property_id,new.reservation_id);
 if s is null then raise exception 'settlement_unavailable' using errcode='22023'; end if;
 select coalesce(sum(case when j.debit_account='booking_receivable' then j.amount_minor when j.credit_account='booking_receivable' then -j.amount_minor else 0 end),0) into net
 from hotel_private.reservation_subledger j where j.company_id=new.company_id and j.property_id=new.property_id and j.reservation_id=new.reservation_id;
 if net<>(s->>'totalMinor')::numeric-(s->>'recordedNetMinor')::numeric or exists(
 select 1 from
 (select * from hotel_private.reservation_posting_sources x where x.company_id=new.company_id and x.property_id=new.property_id and x.reservation_id=new.reservation_id) src
 full join
 (select * from hotel_private.reservation_subledger x where x.company_id=new.company_id and x.property_id=new.property_id and x.reservation_id=new.reservation_id) j
 on j.source_kind=src.source_kind and j.source_id=src.source_id
 where src.source_id is null or j.id is null or (j.currency,j.debit_account,j.credit_account,j.amount_minor,j.occurred_at) is distinct from (src.currency,src.debit_account,src.credit_account,src.amount_minor,src.occurred_at))
 then raise exception 'settlement_reconciliation_required' using errcode='22023'; end if;
 return new;
end $$;
revoke all on function hotel_private.guard_settlement_reconciliation() from public,anon,authenticated;
create trigger guard_settlement_reconciliation before insert on hotel_private.reservation_settlement_entries for each row execute function hotel_private.guard_settlement_reconciliation();
commit;
