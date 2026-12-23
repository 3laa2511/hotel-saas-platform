begin;
-- Extend the same scope guard and the same permission predicates as the group RPCs.
alter function hotel_private.operations_capabilities(uuid,uuid) rename to operations_capabilities_v109;
revoke all on function hotel_private.operations_capabilities_v109(uuid,uuid) from public,anon,authenticated,service_role;
create function hotel_private.operations_capabilities(c uuid,p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb:=hotel_private.operations_capabilities_v109(c,p);
begin
 return result || jsonb_build_object(
 'groups',coalesce(hotel_private.can_allocate_room(auth.uid(),c,p),false),
 'receivables',coalesce(hotel_private.can_record_settlement(c,p),false),
 'offers',coalesce(hotel_private.can_publish_offer(c,p),false));
end $$;
revoke all on function hotel_private.operations_capabilities(uuid,uuid) from public,anon,service_role;
grant execute on function hotel_private.operations_capabilities(uuid,uuid) to authenticated;
commit;
