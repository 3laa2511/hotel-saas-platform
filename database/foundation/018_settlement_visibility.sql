-- B1.3m: customer-visible settlement updates, restricted finance worklist.
begin;
create or replace view hotel_private.customer_booking_events as
 select e.company_id,e.property_id,e.reservation_id,'booking:'||e.id::text as event_key,e.event_type as kind,e.occurred_at as event_at,null::date as arrival,null::date as departure,null::text as currency,null::bigint as total_minor
 from hotel_private.reservation_events e
 union all select x.company_id,x.property_id,x.reservation_id,'room:'||x.id::text,'room_changed',x.changed_at,null,null,null,null from hotel_private.reservation_room_changes x
 union all select x.company_id,x.property_id,x.reservation_id,'dates:'||x.id::text,'dates_changed',x.changed_at,a.arrival,a.departure,x.next_price->>'currency',(x.next_price->>'total_minor')::bigint from hotel_private.reservation_date_changes x join hotel_private.room_allocations a on a.id=x.next_allocation_id
 union all select x.company_id,x.property_id,x.reservation_id,'request:'||x.id::text||':submitted','date_request_submitted',x.created_at,x.arrival,x.departure,x.currency,x.total_minor from hotel_private.customer_date_requests x
 union all select x.company_id,x.property_id,x.reservation_id,'request:'||x.id::text||':'||x.status,'date_request_'||x.status,x.decided_at,x.arrival,x.departure,x.currency,x.total_minor from hotel_private.customer_date_requests x where x.status<>'pending'
 union all select s.company_id,s.property_id,s.reservation_id,'settlement:'||s.id::text,
 case when s.kind='receipt' then 'receipt_recorded' else 'refund_recorded' end,
 s.recorded_at,null,null,s.currency,s.amount_minor from hotel_private.reservation_settlement_entries s;
revoke all on hotel_private.customer_booking_events from public,anon,authenticated;
create function hotel_private.finance_settlement_worklist(c uuid,p uuid)
returns table(reservation_id uuid,arrival date,departure date,status text,summary jsonb)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select b.id,a.arrival,a.departure,b.status,hotel_private.settlement_summary_internal(c,p,b.id)
 from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id and a.company_id=c and a.property_id=p
 join hotel_private.reservation_prices q on q.reservation_id=b.id and q.company_id=c and q.property_id=p
 where b.company_id=c and b.property_id=p
 order by b.created_at desc,b.id limit 100;
end $$;
revoke all on function hotel_private.finance_settlement_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.finance_settlement_worklist(uuid,uuid) to authenticated;
create function public.hotel_finance_settlement_worklist(c uuid,p uuid)
returns table(reservation_id uuid,arrival date,departure date,status text,summary jsonb)
language sql stable security invoker set search_path='' as $$ select * from hotel_private.finance_settlement_worklist(c,p) $$;
revoke all on function public.hotel_finance_settlement_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_finance_settlement_worklist(uuid,uuid) to authenticated;
commit;
