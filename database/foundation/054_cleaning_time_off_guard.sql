-- B1.5e follow-up: enforce active time off at cleaning assignment and start.
begin;
create function hotel_private.assert_cleaning_worker_available(w uuid) returns void language plpgsql security definer set search_path='' as $$
declare stamp timestamptz;
begin
 if w is null then raise exception 'invalid_assignment' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 stamp:=clock_timestamp();
 if exists(select 1 from hotel_private.workforce_time_off x where x.worker_id=w and x.status='approved' and x.starts_at<=stamp and x.ends_at>stamp) then raise exception 'worker_on_approved_time_off' using errcode='22023';end if;
end $$;
create function hotel_private.guard_cleaning_event_availability() returns trigger language plpgsql security definer set search_path='' as $$
declare w uuid;
begin
 if new.action='assigned' then
  perform hotel_private.assert_cleaning_worker_available(new.assignee_id);
 elsif new.action='started' then
  for w in select distinct u from unnest(hotel_private.current_cleaning_roster(new.task_id)) u order by u loop
   perform hotel_private.assert_cleaning_worker_available(w);
  end loop;
  perform hotel_private.assert_cleaning_worker_available(new.assignee_id);
 end if;
 return new;
end $$;
create function hotel_private.guard_cleaning_team_availability() returns trigger language plpgsql security definer set search_path='' as $$
declare w uuid;
begin
 -- Existing identical roster inserts are idempotent and do not reassign work.
 if tg_op='INSERT' and exists(select 1 from hotel_private.cleaning_team_rosters r where r.assignment_event_id=new.assignment_event_id and r.members=new.members) then return new;end if;
 for w in select distinct u from unnest(new.members) u order by u loop
  perform hotel_private.assert_cleaning_worker_available(w);
 end loop;
 return new;
end $$;
revoke all on function hotel_private.assert_cleaning_worker_available(uuid),hotel_private.guard_cleaning_event_availability(),hotel_private.guard_cleaning_team_availability() from public,anon,authenticated;
create trigger guard_cleaning_event_availability before insert on hotel_private.cleaning_task_events for each row execute function hotel_private.guard_cleaning_event_availability();
create trigger guard_cleaning_team_availability before insert or update on hotel_private.cleaning_team_rosters for each row execute function hotel_private.guard_cleaning_team_availability();
commit;
