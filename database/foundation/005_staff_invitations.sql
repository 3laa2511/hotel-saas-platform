-- B1.2f: single-use employee invitations for already verified Auth accounts.
-- No Auth account creation, mail delivery or privileged role provisioning here.
begin;
create table hotel_private.employee_invitations (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 department_id uuid not null,
 recipient_email text not null check(length(recipient_email) between 3 and 254),
 assigned_role text not null check(assigned_role in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations')),
 token_hash bytea not null unique,
 issued_by uuid not null,
 issued_at timestamptz not null default now(),
 expires_at timestamptz not null,
 accepted_by uuid,
 accepted_at timestamptz,
 revoked_at timestamptz,
 foreign key(company_id,property_id,department_id) references public.hotel_departments(company_id,property_id,id),
 check(expires_at>issued_at),
 check((accepted_by is null)=(accepted_at is null)),
 check(accepted_at is null or revoked_at is null)
);
create table hotel_private.security_events (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 actor_id uuid not null,
 invitation_id uuid not null references hotel_private.employee_invitations(id),
 event_type text not null check(event_type in ('invitation_issued','invitation_accepted','invitation_revoked')),
 occurred_at timestamptz not null default now(),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create index hotel_security_events_scope_idx on hotel_private.security_events(company_id,property_id,occurred_at);
alter table hotel_private.employee_invitations enable row level security;
alter table hotel_private.security_events enable row level security;
revoke all on hotel_private.employee_invitations,hotel_private.security_events from public,anon,authenticated;

-- Internal only; privileged caller must first establish current session.
create function hotel_private.can_issue_staff_invite(actor uuid,c uuid,p uuid,d uuid,r text)
returns boolean language sql stable security invoker set search_path='' as $$
 select r in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations')
 and exists(select 1 from public.hotel_companies x join public.hotel_properties y on y.company_id=x.id join public.hotel_departments z on z.company_id=y.company_id and z.property_id=y.id
 where x.id=c and y.id=p and z.id=d and x.active and y.active and z.active and public.hotel_department_role_matches(z.code,r))
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=actor and m.active)
 and (
 exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=actor and g.role in ('companyOwner','headOfficeAdmin','hrManager') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=actor and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 )
$$;
revoke all on function hotel_private.can_issue_staff_invite(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;

create function hotel_private.issue_staff_invite(c uuid,p uuid,d uuid,r text,email text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); secret text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''); inv uuid; expiry timestamptz:=now()+interval '24 hours'; recipient text:=lower(btrim(email));
begin
 if not hotel_private.current_session_exists() or not coalesce(hotel_private.can_issue_staff_invite(actor,c,p,d,r),false)
 or recipient is null or length(recipient)>254 or recipient !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 then raise exception 'invitation_not_allowed' using errcode='42501'; end if;
 insert into hotel_private.employee_invitations(company_id,property_id,department_id,recipient_email,assigned_role,token_hash,issued_by,expires_at)
 values(c,p,d,recipient,r,sha256(convert_to(secret,'UTF8')),actor,expiry) returning id into inv;
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) values(c,p,actor,inv,'invitation_issued');
 return jsonb_build_object('invitationId',inv,'token',secret,'expiresAt',expiry);
end $$;

create function hotel_private.accept_staff_invite(inv uuid,secret text)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); row_inv hotel_private.employee_invitations%rowtype; affected integer;
begin
 if not hotel_private.current_session_exists() or secret is null or secret !~ '^[0-9a-f]{64}$' then return false; end if;
 select * into row_inv from hotel_private.employee_invitations i where i.id=inv and i.token_hash=sha256(convert_to(secret,'UTF8')) for update;
 if not found or row_inv.accepted_at is not null or row_inv.revoked_at is not null or row_inv.expires_at<=now() or row_inv.issued_by=actor then return false; end if;
 if not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null and lower(btrim(u.email))=row_inv.recipient_email)
 or not coalesce(hotel_private.can_issue_staff_invite(row_inv.issued_by,row_inv.company_id,row_inv.property_id,row_inv.department_id,row_inv.assigned_role),false) then return false; end if;
 insert into public.hotel_memberships(company_id,user_id) values(row_inv.company_id,actor) on conflict do nothing;
 if not exists(select 1 from public.hotel_memberships m where m.company_id=row_inv.company_id and m.user_id=actor and m.active for update) then return false; end if;
 insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values(row_inv.company_id,row_inv.property_id,row_inv.department_id,actor,row_inv.assigned_role) on conflict do nothing;
 get diagnostics affected=row_count;
 if affected<>1 then return false; end if;
 update hotel_private.employee_invitations set accepted_by=actor,accepted_at=now() where id=inv;
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) values(row_inv.company_id,row_inv.property_id,actor,inv,'invitation_accepted');
 return true;
end $$;

create function hotel_private.revoke_staff_invite(inv uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); row_inv hotel_private.employee_invitations%rowtype;
begin
 if not hotel_private.current_session_exists() then return false; end if;
 select * into row_inv from hotel_private.employee_invitations i where i.id=inv for update;
 if not found or row_inv.accepted_at is not null or row_inv.revoked_at is not null
 or not coalesce(hotel_private.can_issue_staff_invite(actor,row_inv.company_id,row_inv.property_id,row_inv.department_id,row_inv.assigned_role),false) then return false; end if;
 update hotel_private.employee_invitations set revoked_at=now() where id=inv;
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) values(row_inv.company_id,row_inv.property_id,actor,inv,'invitation_revoked');
 return true;
end $$;

revoke all on function hotel_private.issue_staff_invite(uuid,uuid,uuid,text,text),hotel_private.accept_staff_invite(uuid,text),hotel_private.revoke_staff_invite(uuid) from public,anon,authenticated;
grant execute on function hotel_private.issue_staff_invite(uuid,uuid,uuid,text,text),hotel_private.accept_staff_invite(uuid,text),hotel_private.revoke_staff_invite(uuid) to authenticated;
create function public.hotel_issue_staff_invite(company_id uuid,property_id uuid,department_id uuid,assigned_role text,recipient_email text)
returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.issue_staff_invite(company_id,property_id,department_id,assigned_role,recipient_email) $$;
create function public.hotel_accept_staff_invite(invitation_id uuid,token text)
returns boolean language sql security invoker set search_path='' as $$ select hotel_private.accept_staff_invite(invitation_id,token) $$;
create function public.hotel_revoke_staff_invite(invitation_id uuid)
returns boolean language sql security invoker set search_path='' as $$ select hotel_private.revoke_staff_invite(invitation_id) $$;
revoke all on function public.hotel_issue_staff_invite(uuid,uuid,uuid,text,text),public.hotel_accept_staff_invite(uuid,text),public.hotel_revoke_staff_invite(uuid) from public,anon,authenticated;
grant execute on function public.hotel_issue_staff_invite(uuid,uuid,uuid,text,text),public.hotel_accept_staff_invite(uuid,text),public.hotel_revoke_staff_invite(uuid) to authenticated;
commit;
