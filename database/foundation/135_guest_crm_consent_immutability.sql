-- 135: Keep guest consent decisions append-only while allowing a merge-only profile reassociation.
begin;

create or replace function hotel_private.guard_guest_consent_history()
returns trigger
language plpgsql security definer set search_path=''
as $$
begin
  if tg_op='DELETE' then
    raise exception 'guest_consent_history_is_append_only' using errcode='55000';
  end if;
  if (to_jsonb(new)-'profile_id') is distinct from (to_jsonb(old)-'profile_id')
     or new.profile_id=old.profile_id then
    raise exception 'guest_consent_decision_is_immutable' using errcode='55000';
  end if;
  return new;
end
$$;

drop trigger if exists guest_profile_consents_append_only
  on hotel_private.guest_profile_consents;
create trigger guest_profile_consents_append_only
before update or delete on hotel_private.guest_profile_consents
for each row execute function hotel_private.guard_guest_consent_history();

revoke all on function hotel_private.guard_guest_consent_history()
  from public,anon,authenticated,service_role;

comment on table hotel_private.guest_profile_consents is
  'Append-only marketing consent decision history. Only profile_id may be reassociated when merging canonical guest profiles; decision, channel, contact, source, actor and time are immutable.';

commit;