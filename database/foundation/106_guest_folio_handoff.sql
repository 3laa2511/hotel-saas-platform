begin;
-- A consumption event is a source document for the future authoritative stock ledger.
-- It is not a stock balance or a warehouse movement and never fabricates availability.
create table hotel_private.guest_consumption_events(
 ticket uuid primary key references hotel_private.guest_tickets(id),
 company_id uuid not null,property_id uuid not null,reservation_id uuid not null,menu_item uuid not null references hotel_private.guest_menu(id),
 qty int not null check(qty>0),occurred_at timestamptz not null,
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id)
);
alter table hotel_private.guest_consumption_events enable row level security;
revoke all on hotel_private.guest_consumption_events from public,anon,authenticated;
create function hotel_private.capture_guest_consumption() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (new.kind='cafe' and new.state in ('delivered','done')) or (new.kind='supply' and not new.returnable and new.state='done') then
 insert into hotel_private.guest_consumption_events(ticket,company_id,property_id,reservation_id,menu_item,qty,occurred_at)
 select new.id,s.company_id,s.property_id,s.reservation_id,new.item,new.qty,clock_timestamp() from hotel_private.reservation_stays s where s.reservation_id=new.res
 on conflict(ticket) do nothing;
 end if;
 return new;
end $$;
revoke all on function hotel_private.capture_guest_consumption() from public,anon,authenticated;
create trigger capture_guest_consumption after insert or update of state on hotel_private.guest_tickets for each row execute function hotel_private.capture_guest_consumption();
-- Historical delivery timestamps were not retained independently; retain established paid timestamp or creation timestamp.
insert into hotel_private.guest_consumption_events(ticket,company_id,property_id,reservation_id,menu_item,qty,occurred_at)
 select t.id,s.company_id,s.property_id,s.reservation_id,t.item,t.qty,coalesce(t.paid_at,t.created)
 from hotel_private.guest_tickets t join hotel_private.reservation_stays s on s.reservation_id=t.res
 where (t.kind='cafe' and t.state in ('delivered','done')) or (t.kind='supply' and not t.returnable and t.state='done')
 on conflict(ticket) do nothing;

-- A balanced service source register. Source amounts are operational and exclude statutory posting.
create view hotel_private.guest_service_posting_sources as
 select t.id as source_id,'cafe_charge'::text as kind,s.company_id,s.property_id,t.res as reservation_id,t.currency,t.total as amount_minor,
 'guest_service_receivable'::text as debit_account,'guest_service_sales'::text as credit_account,
 coalesce(e.occurred_at,t.paid_at,t.created) as occurred_at
 from hotel_private.guest_tickets t join hotel_private.reservation_stays s on s.reservation_id=t.res
 left join hotel_private.guest_consumption_events e on e.ticket=t.id
 where t.kind='cafe' and t.state in ('delivered','done')
 union all
 select t.id,'cafe_collection',s.company_id,s.property_id,t.res,t.currency,t.total,
 case when t.method='cash' then 'cash_clearing' else 'card_clearing' end,'guest_service_receivable',t.paid_at
 from hotel_private.guest_tickets t join hotel_private.reservation_stays s on s.reservation_id=t.res
 where t.kind='cafe' and t.state='done' and t.paid_at is not null;
revoke all on hotel_private.guest_service_posting_sources from public,anon,authenticated;
create function hotel_private.guest_folio_snapshot(c uuid,p uuid,res uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('room',hotel_private.settlement_summary_internal(c,p,res),
 'services',coalesce((select jsonb_agg(jsonb_build_object('currency',v.currency,'charged',v.charged,'collected',v.collected,'due',greatest(v.charged-v.collected,0)) order by v.currency)
 from (select j.currency,coalesce(sum(j.amount_minor) filter(where j.kind='cafe_charge'),0) as charged,coalesce(sum(j.amount_minor) filter(where j.kind='cafe_collection'),0) as collected from hotel_private.guest_service_posting_sources j where j.company_id=c and j.property_id=p and j.reservation_id=res group by j.currency) v),'[]'::jsonb),
 'outstandingItems',coalesce((select sum(t.qty-t.returned_qty) from hotel_private.guest_tickets t where t.res=$3 and t.kind='supply' and t.returnable and t.state='done'),0),
 'pendingOrders',coalesce((select count(*) from hotel_private.guest_tickets t where t.res=$3 and t.kind='cafe' and t.state in ('open','exception','sent','delivered')),0),
 'consumptionSources',(select count(*) from hotel_private.guest_consumption_events e where e.company_id=c and e.property_id=p and e.reservation_id=res))
$$;
revoke all on function hotel_private.guest_folio_snapshot(uuid,uuid,uuid) from public,anon,authenticated;
create function hotel_private.guest_folio(c uuid,p uuid,res uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.branch_session(c,p,null) or not (hotel_private.can_manage_stays(c,p) or hotel_private.can_record_settlement(c,p) or hotel_private.owns_booking(c,p,res)) then raise insufficient_privilege;end if;
 if not exists(select from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.reservation_id=res) then return null;end if;
 return hotel_private.guest_folio_snapshot(c,p,res);
end $$;
create function public.hotel_guest_folio(c uuid,p uuid,res uuid) returns jsonb
language sql stable security invoker set search_path='' as $$select hotel_private.guest_folio(c,p,res)$$;
revoke all on function hotel_private.guest_folio(uuid,uuid,uuid),public.hotel_guest_folio(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.guest_folio(uuid,uuid,uuid),public.hotel_guest_folio(uuid,uuid,uuid) to authenticated;
-- Project view augments existing authorized per-stay register. No customer can read another stay.
alter function hotel_private.guest_services(uuid,uuid,jsonb) rename to guest_services_v102;
revoke all on function hotel_private.guest_services_v102(uuid,uuid,jsonb) from public,anon,authenticated;
create function hotel_private.guest_services(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 result:=hotel_private.guest_services_v102(c,p,d);
 if d->>'op'='view' then
 return result||jsonb_build_object('stays',coalesce((select jsonb_agg(j||jsonb_build_object('folio',hotel_private.guest_folio_snapshot(c,p,(j->>'id')::uuid)) order by j->>'arrived' desc) from jsonb_array_elements(result->'stays') j),'[]'::jsonb));
 end if;
 return result;
end $$;
create or replace function public.hotel_guest_services(c uuid,p uuid,d jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.guest_services(c,p,d)$$;
revoke all on function hotel_private.guest_services(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.guest_services(uuid,uuid,jsonb) to authenticated;
commit;
