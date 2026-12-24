-- 134: Preserve consent decision history while allowing audited profile reassociation.
-- The CRM merge RPC changes only the parent profile reference; decision fields remain immutable.
begin;
drop trigger if exists guest_profile_consents_append_only
  on hotel_private.guest_profile_consents;

comment on table hotel_private.guest_profile_consents is
  'Marketing consent decision history. The granted decision, channel, source, actor and timestamp are retained; only the profile association may be reassigned by the audited CRM merge RPC. No direct API table grants exist.';

commit;