-- B1.3q: scoped group inventory discovery, base-rate quote and recent group register.
begin;
create function hotel_private.group_room_options(c uuid,p uuid,a date,b date,ad integer,ch integer)
returns table(room_id uuid,room_code text,capacity integer,plan_id uuid,plan_name text,currency text,total_minor bigint)
language plpgsql security definer set search_path='' as $$
declare item record; q jsonb;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 for item in
 select r.id as rid,r.code as rcode,least(r.capacity,t.max_occupancy) as cap,rp.id as pid,rp.name as pname
 from hotel_private.rooms r join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id
 join hotel_private.rate_plans rp on rp.company_id=r.company_id and rp.property_id=r.property_id and rp.room_type_id=t.id
 join public.hotel_properties pr on pr.company_id=r.company_id and pr.id=r.property_id
 where r.company_id=c and r.property_id=p and r.inventory_status='active' and t.active and rp.active and rp.currency=pr.currency
 and ad+ch<=least(r.capacity,t.max_occupancy) and a>=rp.valid_from and b-1<=rp.valid_to and b-a between rp.min_nights and rp.max_nights
 and not exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=r.id and n.night>=a and n.night<b)
 order by r.code,r.id,rp.name,rp.id limit 100
 loop
  q:=hotel_private.calculate_price_internal(c,p,item.rid,a,b,ad,ch,item.pid,null);
  room_id:=item.rid;room_code:=item.rcode;capacity:=item.cap;plan_id:=item.pid;plan_name:=item.pname;currency:=q->>'currency';total_minor:=(q->>'totalMinor')::bigint;
  return next;
 end loop;
end $$;
create function hotel_private.list_reservation_groups(c uuid,p uuid)
returns table(group_id uuid,group_name text,channel text,currency text,initial_total_minor bigint,active_total_minor bigint,member_count bigint,active_count bigint,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select g.id,g.name,g.channel,g.currency,g.initial_total_minor,
 coalesce(sum(q.total_minor) filter(where r.status in ('hold','confirmed')),0)::bigint,count(r.id),count(r.id) filter(where r.status in ('hold','confirmed')),g.created_at
 from hotel_private.reservation_groups g join hotel_private.reservation_group_members m on m.group_id=g.id
 join hotel_private.reservations r on r.id=m.reservation_id join hotel_private.reservation_prices q on q.reservation_id=r.id
 where g.company_id=c and g.property_id=p group by g.id order by g.created_at desc,g.id limit 50;
end $$;
revoke all on function hotel_private.group_room_options(uuid,uuid,date,date,integer,integer),hotel_private.list_reservation_groups(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.group_room_options(uuid,uuid,date,date,integer,integer),hotel_private.list_reservation_groups(uuid,uuid) to authenticated;
create function public.hotel_group_room_options(c uuid,p uuid,a date,b date,ad integer,ch integer)
returns table(room_id uuid,room_code text,capacity integer,plan_id uuid,plan_name text,currency text,total_minor bigint)
language sql security invoker set search_path='' as $$ select * from hotel_private.group_room_options(c,p,a,b,ad,ch) $$;
create function public.hotel_list_reservation_groups(c uuid,p uuid)
returns table(group_id uuid,group_name text,channel text,currency text,initial_total_minor bigint,active_total_minor bigint,member_count bigint,active_count bigint,created_at timestamptz)
language sql stable security invoker set search_path='' as $$ select * from hotel_private.list_reservation_groups(c,p) $$;
revoke all on function public.hotel_group_room_options(uuid,uuid,date,date,integer,integer),public.hotel_list_reservation_groups(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_group_room_options(uuid,uuid,date,date,integer,integer),public.hotel_list_reservation_groups(uuid,uuid) to authenticated;
commit;
