-- The immutable decision is the notice. Only the reader's acknowledgement needs new storage.
begin;
create table hotel_private.requisition_notice_reads(
 company_id uuid not null,property_id uuid not null,department_id uuid not null,
 request_id uuid not null,reader_id uuid not null,read_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,department_id,request_id,reader_id),
 foreign key(company_id,property_id,department_id,request_id)
  references hotel_private.purchase_requisition_events(company_id,property_id,department_id,request_id),
 foreign key(company_id,reader_id) references public.hotel_memberships(company_id,user_id)
);
alter table hotel_private.requisition_notice_reads enable row level security;
revoke all on hotel_private.requisition_notice_reads from public,anon,authenticated;

-- Visible to the definer below only. Historical decisions stay with their original requester.
-- Reviewer tasks disappear on withdrawal, reassignment, expiry, suspension or a new decision.
create function hotel_private.requisition_notice_candidates(c uuid,p uuid,d uuid,actor uuid,cur text,today date)
returns table(event_id uuid,item_id uuid,version integer,operation text,subject text,reason text,occurred_at timestamptz)
language sql stable security invoker set search_path='' as $$
 select e.request_id,q.id,e.version,e.operation,e.snapshot#>>'{payload,justification}',e.snapshot->>'reason',e.occurred_at
 from hotel_private.purchase_requisitions q join hotel_private.purchase_requisition_events e on e.requisition_id=q.id
 where q.company_id=c and q.property_id=p and q.department_id=d and q.requester_id=actor and e.actor_id<>actor
 and e.operation in ('approve','reject','return','approveRelease','denyRelease')
 union all
 select e.request_id,q.id,e.version,e.operation,e.snapshot#>>'{payload,justification}',e.snapshot->>'reason',e.occurred_at
 from hotel_private.purchase_requisitions q join hotel_private.purchase_requisition_events e on e.requisition_id=q.id and e.version=q.version
 join hotel_private.requisition_allocations a on a.company_id=q.company_id and a.property_id=q.property_id and a.department_id=q.department_id
  and a.cost_center_id=(q.payload->>'costCenterId')::uuid
 where q.company_id=c and q.property_id=p and q.department_id=d and q.requester_id<>actor and q.currency=cur
 and a.reviewer_id=actor and a.currency=cur and a.revoked_at is null and a.approved_at<=clock_timestamp()
 and today between a.valid_from and a.valid_until
 and ((e.operation='submit' and q.status='submitted' and q.policy_version=a.policy_version)
   or (e.operation='requestRelease' and q.status='release_pending'))
$$;
revoke all on function hotel_private.requisition_notice_candidates(uuid,uuid,uuid,uuid,text,date) from public,anon,authenticated;

create function hotel_private.requisition_notices(c uuid,p uuid,d uuid,item uuid,expected integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();cur text;today date;target uuid;items jsonb;
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 select h.currency,(clock_timestamp() at time zone h.time_zone)::date into cur,today
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id
 where h.company_id=c and h.id=p and h.active and co.active
 and exists(select 1 from hotel_private.funding_reviewers(c,p,d) member where member.worker_id=actor);
 if cur is null then raise exception 'scope_forbidden' using errcode='42501';end if;
 if (item is null)<>(expected is null) or expected<1 then raise exception 'invalid_notice' using errcode='22023';end if;
 if item is not null then
  select n.event_id into target from hotel_private.requisition_notice_candidates(c,p,d,actor,cur,today) n
  where n.item_id=item and n.version=expected;
  if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
  insert into hotel_private.requisition_notice_reads(company_id,property_id,department_id,request_id,reader_id)
   values(c,p,d,target,actor) on conflict do nothing;
 end if;
 select coalesce(jsonb_agg(to_jsonb(t) order by t.occurred_at desc,t.item_id,t.version desc),'[]') into items from (
  select n.item_id,n.version,n.operation,n.subject,n.reason,n.occurred_at
  from hotel_private.requisition_notice_candidates(c,p,d,actor,cur,today) n
  where not exists(select 1 from hotel_private.requisition_notice_reads r
   where r.company_id=c and r.property_id=p and r.department_id=d and r.request_id=n.event_id and r.reader_id=actor)
  order by n.occurred_at desc,n.item_id,n.version desc limit 100
 ) t;
 return jsonb_build_object('companyId',c,'propertyId',p,'departmentId',d,'items',items);
end $$;
create function public.hotel_requisition_notices(c uuid,p uuid,d uuid,item uuid default null,expected integer default null)
returns jsonb language sql security invoker set search_path='' as $$
 select hotel_private.requisition_notices(c,p,d,item,expected)
$$;
revoke all on function hotel_private.requisition_notices(uuid,uuid,uuid,uuid,integer),
 public.hotel_requisition_notices(uuid,uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function hotel_private.requisition_notices(uuid,uuid,uuid,uuid,integer),
 public.hotel_requisition_notices(uuid,uuid,uuid,uuid,integer) to authenticated;
commit;
