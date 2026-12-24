begin;
grant execute on function hotel_private.provision_owner_account(uuid,uuid,text,text,text,text,text,text,text),
  hotel_private.provision_staff_account(uuid,uuid,text,uuid,uuid,text,text,text) to service_role;
commit;
