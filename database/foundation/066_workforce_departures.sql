-- Scoped ordinary-employee departure and fresh invitation-based reinstatement.
begin;
create or replace function hotel_private.issue_staff_invite(c uuid,p uuid,d uuid,r text,email text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); secret text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''); inv uuid; stamp timestamptz;expiry timestamptz; recipient text:=lower(btrim(email));
begin
 if not hotel_private.current_session_exists() or not coalesce(hotel_private.can_issue_staff_invite(actor,c,p,d,r),false)
 or recipient is null or length(recipient)>254 or recipient !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 then raise exception 'invitation_not_allowed' using errcode='42501'; end if;
 stamp:=clock_timestamp();expiry:=stamp+interval '24 hours';
 insert into hotel_private.employee_invitations(company_id,property_id,department_id,recipient_email,assigned_role,token_hash,issued_by,issued_at,expires_at)
 values(c,p,d,recipient,r,sha256(convert_to(secret,'UTF8')),actor,stamp,expiry) returning id into inv;
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) values(c,p,actor,inv,'invitation_issued');
 return jsonb_build_object('invitationId',inv,'token',secret,'expiresAt',expiry);
end $$;


create or replace function hotel_private.accept_staff_invite(inv uuid,secret text)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); row_inv hotel_private.employee_invitations%rowtype; affected integer;
begin
 if not hotel_private.current_session_exists() or secret is null or secret !~ '^[0-9a-f]{64}$' then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||actor::text,0));
 select * into row_inv from hotel_private.employee_invitations i where i.id=inv and i.token_hash=sha256(convert_to(secret,'UTF8')) for update;
 if not found or row_inv.accepted_at is not null or row_inv.revoked_at is not null or row_inv.expires_at<=clock_timestamp() or row_inv.issued_by=actor then return false; end if;
 if not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null and lower(btrim(u.email))=row_inv.recipient_email)
 or not coalesce(hotel_private.can_issue_staff_invite(row_inv.issued_by,row_inv.company_id,row_inv.property_id,row_inv.department_id,row_inv.assigned_role),false) then return false; end if;
 insert into public.hotel_memberships(company_id,user_id) values(row_inv.company_id,actor) on conflict do nothing;
 if not exists(select 1 from public.hotel_memberships m where m.company_id=row_inv.company_id and m.user_id=actor and m.active for update) then return false; end if;
 insert into public.hotel_department_grants as g(company_id,property_id,department_id,user_id,role) values(row_inv.company_id,row_inv.property_id,row_inv.department_id,actor,row_inv.assigned_role) on conflict(company_id,property_id,department_id,user_id,role) do update set revoked_at=null,starts_at=clock_timestamp(),ends_at=null where g.revoked_at is not null and row_inv.issued_at>g.revoked_at and exists(select 1 from hotel_private.workforce_grant_revocations v where v.company_id=g.company_id and v.property_id=g.property_id and v.department_id=g.department_id and v.worker_id=g.user_id and v.role=g.role and v.occurred_at>=g.revoked_at);
 get diagnostics affected=row_count;
 if affected<>1 then return false; end if;
 update hotel_private.employee_invitations set accepted_by=actor,accepted_at=clock_timestamp() where id=inv;
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) values(row_inv.company_id,row_inv.property_id,actor,inv,'invitation_accepted');
 return true;
end $$;


create table hotel_private.workforce_departures(
 company_id uuid not null,property_id uuid not null,worker_id uuid not null,request_id uuid not null,actor_id uuid not null,
 reason text not null check(length(btrim(reason)) between 1 and 500),occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id),check(worker_id<>actor_id)
);
alter table hotel_private.workforce_departures enable row level security;
revoke all on hotel_private.workforce_departures from public,anon,authenticated;
create function hotel_private.depart_workforce_staff(c uuid,p uuid,w uuid,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.workforce_departures%rowtype;g record;clean text:=nullif(btrim(why),'');n int:=0;
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or clean is null or length(clean)>500 then raise exception 'invalid_departure' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-departure:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_departures x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.worker_id<>w or prior.actor_id<>auth.uid() or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 -- Do not claim full departure if any elevated, group, or non-department work grants remain.
 if exists(select 1 from public.hotel_company_grants x where x.company_id=c and x.user_id=w and x.revoked_at is null and (x.ends_at is null or x.ends_at>now()))
 or exists(select 1 from public.hotel_group_grants x join public.hotel_group_properties gp on gp.company_id=x.company_id and gp.group_id=x.group_id where x.company_id=c and gp.property_id=p and x.user_id=w and x.revoked_at is null and (x.ends_at is null or x.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants x where x.company_id=c and x.property_id=p and x.user_id=w and x.revoked_at is null and (x.ends_at is null or x.ends_at>now()))
 or exists(select 1 from public.hotel_limited_grants x where x.company_id=c and x.property_id=p and x.user_id=w and x.role in ('maintenance','employee') and x.revoked_at is null and (x.ends_at is null or x.ends_at>now()))
 or exists(select 1 from public.hotel_department_grants x where x.company_id=c and x.property_id=p and x.user_id=w and x.revoked_at is null and (x.ends_at is null or x.ends_at>now()) and (x.role not in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations') or x.starts_at>now())) then raise exception 'special_access_requires_review' using errcode='22023';end if;
 for g in select x.department_id,x.role from public.hotel_department_grants x where x.company_id=c and x.property_id=p and x.user_id=w and x.revoked_at is null and x.starts_at<=now() and (x.ends_at is null or x.ends_at>now()) order by x.department_id,x.role loop
  perform hotel_private.revoke_workforce_department_grant(c,p,g.department_id,w,g.role,gen_random_uuid(),clean);n:=n+1;
 end loop;
 if n=0 then raise exception 'departure_requires_review' using errcode='22023';end if;
 with cancelled as (update hotel_private.employee_invitations i set revoked_at=clock_timestamp() where i.company_id=c and i.property_id=p and i.accepted_at is null and i.revoked_at is null and i.recipient_email=(select lower(btrim(u.email)) from auth.users u where u.id=w) returning i.id)
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) select c,p,auth.uid(),x.id,'invitation_revoked' from cancelled x;
 update hotel_private.push_devices d set active=false where d.company_id=c and d.property_id=p and d.user_id=w and d.hr_enabled;
 insert into hotel_private.workforce_departures(company_id,property_id,worker_id,request_id,actor_id,reason) values(c,p,w,req,auth.uid(),clean);
 return w;
end $$;
revoke all on function hotel_private.depart_workforce_staff(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.depart_workforce_staff(uuid,uuid,uuid,uuid,text) to authenticated;
create function public.hotel_depart_workforce_staff(c uuid,p uuid,w uuid,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.depart_workforce_staff(c,p,w,req,why) $$;
revoke all on function public.hotel_depart_workforce_staff(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_depart_workforce_staff(uuid,uuid,uuid,uuid,text) to authenticated;
commit;
