-- 136: Expose guest CRM scope explicitly in the authenticated management directory.
begin;

create or replace function hotel_private.workspace_directory()
returns jsonb
language plpgsql stable security definer set search_path=''
as $$
declare result jsonb;
begin
 if not hotel_private.current_session_exists() then
  raise exception 'scope_forbidden' using errcode='42501';
 end if;
 with eligible as materialized (
  select
   h.company_id,
   h.id property_id,
   h.name property_name,
   h.code property_code,
   co.name company_name,
   hotel_private.workforce_manager(co.id,h.id) can_manage,
   hotel_private.workforce_eligible(co.id,h.id,auth.uid()) can_self,
   hotel_private.supplier_operator(co.id,h.id) can_intake,
   hotel_private.supplier_governor(co.id) can_master,
   hotel_private.can_manage_guest_crm(co.id,h.id) can_guest_crm
  from public.hotel_memberships m
  join public.hotel_companies co on co.id=m.company_id
  join public.hotel_properties h on h.company_id=co.id
  where m.user_id=auth.uid() and m.active and co.active and h.active
 ),
 allowed as (
  select * from eligible
  where can_manage or can_self or can_intake or can_master or can_guest_crm
 )
 select jsonb_build_object(
   'count',(select count(*) from allowed),
   'items',coalesce(jsonb_agg(to_jsonb(s)
     order by s.company_name,s.property_name,s.property_id),'[]'::jsonb)
 ) into result
 from (select * from allowed order by company_name,property_name,property_id limit 200) s;
 return result;
end
$$;

comment on function hotel_private.workspace_directory() is
 'Authenticated scoped workspaces with explicit guest CRM capability; access remains independently enforced by each domain RPC.';

commit;