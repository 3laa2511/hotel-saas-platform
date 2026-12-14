-- B1.3x: independently approved, append-only full correction of standalone settlement records.
-- A correction cancels an erroneous record; it is not a real payment or refund.
begin;
alter table hotel_private.reservation_settlement_entries add column reversal_of uuid unique references hotel_private.reservation_settlement_entries(id),
 add check(reversal_of is null or (group_receipt_id is null and group_refund_id is null and reversal_of<>id));
create table hotel_private.settlement_correction_requests(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,reservation_id uuid not null,
 original_entry_id uuid not null references hotel_private.reservation_settlement_entries(id),request_id uuid not null,
 requested_by uuid not null,reason text not null check(length(btrim(reason)) between 1 and 500),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 decided_by uuid,decision_reason text,decided_at timestamptz,reversal_entry_id uuid unique references hotel_private.reservation_settlement_entries(id),
 created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 check((status='pending' and decided_by is null and decision_reason is null and decided_at is null and reversal_entry_id is null)
 or (status in ('approved','rejected') and decided_by is not null and decided_by<>requested_by and decision_reason is not null and decided_at is not null and ((status='approved')=(reversal_entry_id is not null))))
);
create unique index one_open_correction_per_entry on hotel_private.settlement_correction_requests(original_entry_id) where status in ('pending','approved');
alter table hotel_private.settlement_correction_requests enable row level security;
revoke all on hotel_private.settlement_correction_requests from public,anon,authenticated;
create or replace function hotel_private.settlement_summary_internal(c uuid,p uuid,res uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('currency',q.currency,'totalMinor',q.total_minor,'recordedReceiptsMinor',s.receipts,'recordedRefundsMinor',s.refunds,
 'recordedNetMinor',s.receipts-s.refunds,
 'dueMinor',case when b.status in ('hold','confirmed') then greatest(q.total_minor-s.receipts+s.refunds,0) end,
 'creditMinor',case when b.status in ('hold','confirmed') then greatest(s.receipts-s.refunds-q.total_minor,0) end,
 'reviewRequired',b.status not in ('hold','confirmed'))
 from hotel_private.reservations b join hotel_private.reservation_prices q on q.reservation_id=b.id
 cross join lateral(select coalesce(sum(e.amount_minor) filter(where e.kind='receipt'),0) as receipts,
 coalesce(sum(e.amount_minor) filter(where e.kind='refund'),0) as refunds
 from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res and e.reversal_of is null and not exists(select 1 from hotel_private.reservation_settlement_entries v where v.reversal_of=e.id)) s
 where b.company_id=c and b.property_id=p and b.id=res
$$;

create or replace view hotel_private.customer_booking_events as
 select e.company_id,e.property_id,e.reservation_id,'booking:'||e.id::text as event_key,e.event_type as kind,e.occurred_at as event_at,null::date as arrival,null::date as departure,null::text as currency,null::bigint as total_minor
 from hotel_private.reservation_events e
 union all select x.company_id,x.property_id,x.reservation_id,'room:'||x.id::text,'room_changed',x.changed_at,null,null,null,null from hotel_private.reservation_room_changes x
 union all select x.company_id,x.property_id,x.reservation_id,'dates:'||x.id::text,'dates_changed',x.changed_at,a.arrival,a.departure,x.next_price->>'currency',(x.next_price->>'total_minor')::bigint from hotel_private.reservation_date_changes x join hotel_private.room_allocations a on a.id=x.next_allocation_id
 union all select x.company_id,x.property_id,x.reservation_id,'request:'||x.id::text||':submitted','date_request_submitted',x.created_at,x.arrival,x.departure,x.currency,x.total_minor from hotel_private.customer_date_requests x
 union all select x.company_id,x.property_id,x.reservation_id,'request:'||x.id::text||':'||x.status,'date_request_'||x.status,x.decided_at,x.arrival,x.departure,x.currency,x.total_minor from hotel_private.customer_date_requests x where x.status<>'pending'
 union all select s.company_id,s.property_id,s.reservation_id,'settlement:'||s.id::text,
 case when s.reversal_of is not null then 'settlement_corrected' when s.kind='receipt' then 'receipt_recorded' else 'refund_recorded' end,
 s.recorded_at,null,null,s.currency,s.amount_minor from hotel_private.reservation_settlement_entries s;

create or replace function hotel_private.reservation_financial_statement(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare balance jsonb; postings jsonb; net numeric; issue_count bigint;
begin
 if not hotel_private.current_session_exists() or not (hotel_private.can_record_settlement(c,p) or hotel_private.can_allocate_room(auth.uid(),c,p) or hotel_private.owns_booking(c,p,res)) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 balance:=hotel_private.settlement_summary_internal(c,p,res);
 if balance is null then return null; end if;
 select coalesce(sum(case when j.debit_account='booking_receivable' then j.amount_minor when j.credit_account='booking_receivable' then -j.amount_minor else 0 end),0)
 into net from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res;
 -- Exact source-to-posting comparison, detects missing/extra/mismatched entries.
 select count(*) into issue_count from
 (select * from hotel_private.reservation_posting_sources x where x.company_id=c and x.property_id=p and x.reservation_id=res) s
 full join
 (select * from hotel_private.reservation_subledger x where x.company_id=c and x.property_id=p and x.reservation_id=res) j
 on j.source_kind=s.source_kind and j.source_id=s.source_id
 where s.source_id is null or j.id is null or (j.currency,j.debit_account,j.credit_account,j.amount_minor,j.occurred_at) is distinct from (s.currency,s.debit_account,s.credit_account,s.amount_minor,s.occurred_at);
 select coalesce(jsonb_agg(to_jsonb(x) order by x.occurred_at,x.id),'[]'::jsonb) into postings from (
 select j.id,j.source_kind,j.amount_minor,j.currency,j.occurred_at,j.debit_account,j.credit_account,exists(select 1 from hotel_private.reservation_settlement_entries e where e.id=j.source_id and e.reversal_of is not null and j.source_kind in ('receipt','refund')) as is_correction
 from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res
 order by j.occurred_at desc,j.id desc limit 200) x;
 return jsonb_build_object('summary',balance,'ledgerNetMinor',net,'reconciled',issue_count=0 and net=(balance->>'totalMinor')::numeric-(balance->>'recordedNetMinor')::numeric,'postings',postings,
 'truncated',(select count(*)>200 from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res),'documentType','reservation_statement');
end $$;

create function hotel_private.correction_candidate(c uuid,p uuid,res uuid,eid uuid)
returns hotel_private.reservation_settlement_entries language plpgsql stable security invoker set search_path='' as $$
declare e hotel_private.reservation_settlement_entries%rowtype; s jsonb;
begin
 select * into e from hotel_private.reservation_settlement_entries v where v.company_id=c and v.property_id=p and v.reservation_id=res and v.id=eid;
 if not found or e.reversal_of is not null or e.group_receipt_id is not null or e.group_refund_id is not null
 or exists(select 1 from hotel_private.reservation_group_members m where m.reservation_id=res)
 or exists(select 1 from hotel_private.reservation_settlement_entries v where v.reversal_of=eid)
 then raise exception 'correction_requires_review' using errcode='22023'; end if;
 s:=hotel_private.settlement_summary_internal(c,p,res);
 if s is null or (s->>'reviewRequired')::boolean or s->>'currency' is distinct from e.currency
 or (e.kind='receipt' and ((s->>'recordedRefundsMinor')::numeric>0 or (s->>'recordedNetMinor')::numeric<e.amount_minor))
 then raise exception 'correction_requires_review' using errcode='22023'; end if;
 return e;
end $$;
revoke all on function hotel_private.correction_candidate(uuid,uuid,uuid,uuid) from public,anon,authenticated;
create function hotel_private.request_settlement_correction(c uuid,p uuid,res uuid,eid uuid,req uuid,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.settlement_correction_requests%rowtype; cleaned text:=nullif(btrim(why),''); result uuid;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if res is null or eid is null or req is null or cleaned is null or length(cleaned)>500 then raise exception 'invalid_correction' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('settlement-correction:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.settlement_correction_requests v where v.company_id=c and v.property_id=p and v.request_id=req;
 if found then
  if prior.reservation_id<>res or prior.original_entry_id<>eid or prior.reason<>cleaned or prior.requested_by<>auth.uid() then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return prior.id;
 end if;
 perform 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.id=res for update;
 if not found then raise exception 'correction_requires_review' using errcode='22023'; end if;
 perform hotel_private.correction_candidate(c,p,res,eid);
 insert into hotel_private.settlement_correction_requests(company_id,property_id,reservation_id,original_entry_id,request_id,requested_by,reason)
 values(c,p,res,eid,req,auth.uid(),cleaned) returning id into result;
 return result;
end $$;
create function hotel_private.decide_settlement_correction(c uuid,p uuid,rid uuid,decision text,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.settlement_correction_requests%rowtype; e hotel_private.reservation_settlement_entries%rowtype; result uuid; cleaned text:=nullif(btrim(why),'');
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if rid is null or decision is null or decision not in ('approved','rejected') or cleaned is null or length(cleaned)>500 then raise exception 'invalid_correction_decision' using errcode='22023'; end if;
 select * into x from hotel_private.settlement_correction_requests v where v.company_id=c and v.property_id=p and v.id=rid for update;
 if not found then raise exception 'correction_unavailable' using errcode='22023'; end if;
 if x.requested_by=auth.uid() or exists(select 1 from hotel_private.reservation_settlement_entries v where v.id=x.original_entry_id and v.recorded_by=auth.uid()) then raise exception 'independent_approver_required' using errcode='42501'; end if;
 if x.status<>'pending' then
  if x.status<>decision or x.decided_by<>auth.uid() or x.decision_reason<>cleaned then raise exception 'decision_conflict' using errcode='22023'; end if;
  return x.id;
 end if;
 if decision='approved' then
  perform 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.id=x.reservation_id for update;
  if not found then raise exception 'correction_requires_review' using errcode='22023'; end if;
  e:=hotel_private.correction_candidate(c,p,x.reservation_id,x.original_entry_id);
  insert into hotel_private.reservation_settlement_entries(company_id,property_id,reservation_id,currency,kind,amount_minor,method,external_reference,request_id,recorded_by,reversal_of)
  values(c,p,e.reservation_id,e.currency,case when e.kind='receipt' then 'refund' else 'receipt' end,e.amount_minor,e.method,'CORRECTION:'||x.id::text,gen_random_uuid(),auth.uid(),e.id) returning id into result;
 end if;
 update hotel_private.settlement_correction_requests v set status=decision,decided_by=auth.uid(),decision_reason=cleaned,decided_at=clock_timestamp(),reversal_entry_id=result where v.id=x.id;
 return x.id;
end $$;
create function hotel_private.settlement_correction_register(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb; requests jsonb;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if not exists(select 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.id=res) then return null; end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.recorded_at desc,x.id),'[]'::jsonb) into items from
 (select e.id,e.kind,e.amount_minor,e.currency,e.recorded_at,e.external_reference,
 exists(select 1 from hotel_private.reservation_settlement_entries v where v.reversal_of=e.id) as reversed
 from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res and e.reversal_of is null and e.group_receipt_id is null and e.group_refund_id is null
 and not exists(select 1 from hotel_private.reservation_group_members m where m.reservation_id=res)
 order by e.recorded_at desc,e.id limit 100) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]'::jsonb) into requests from
 (select v.id,v.original_entry_id,v.status,v.reason,v.decision_reason,v.created_at,v.reversal_entry_id,
 (v.status='pending' and v.requested_by<>auth.uid() and e.recorded_by<>auth.uid()) as can_decide
 from hotel_private.settlement_correction_requests v join hotel_private.reservation_settlement_entries e on e.id=v.original_entry_id
 where v.company_id=c and v.property_id=p and v.reservation_id=res order by v.created_at desc,v.id limit 100) x;
 return jsonb_build_object('reservationId',res,'entries',items,'requests',requests);
end $$;
revoke all on function hotel_private.request_settlement_correction(uuid,uuid,uuid,uuid,uuid,text),hotel_private.decide_settlement_correction(uuid,uuid,uuid,text,text),hotel_private.settlement_correction_register(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.request_settlement_correction(uuid,uuid,uuid,uuid,uuid,text),hotel_private.decide_settlement_correction(uuid,uuid,uuid,text,text),hotel_private.settlement_correction_register(uuid,uuid,uuid) to authenticated;
create function public.hotel_request_settlement_correction(c uuid,p uuid,res uuid,eid uuid,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.request_settlement_correction(c,p,res,eid,req,why) $$;
create function public.hotel_decide_settlement_correction(c uuid,p uuid,rid uuid,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.decide_settlement_correction(c,p,rid,decision,why) $$;
create function public.hotel_settlement_correction_register(c uuid,p uuid,res uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.settlement_correction_register(c,p,res) $$;
revoke all on function public.hotel_request_settlement_correction(uuid,uuid,uuid,uuid,uuid,text),public.hotel_decide_settlement_correction(uuid,uuid,uuid,text,text),public.hotel_settlement_correction_register(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_request_settlement_correction(uuid,uuid,uuid,uuid,uuid,text),public.hotel_decide_settlement_correction(uuid,uuid,uuid,text,text),public.hotel_settlement_correction_register(uuid,uuid,uuid) to authenticated;
commit;
