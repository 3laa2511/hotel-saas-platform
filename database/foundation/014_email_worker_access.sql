-- B1.3i: isolated direct-DB worker capability; no login/password provisioned here.
begin;
create role hotel_email_worker nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create schema hotel_delivery;
revoke all on schema hotel_delivery from public,anon,authenticated;
grant usage on schema hotel_delivery to hotel_email_worker;
-- Only worker-role members can execute these fixed, private operations.
-- Never expose hotel_delivery through PostgREST or give the worker direct access to hotel_private/auth tables.
create function hotel_delivery.prepare()
returns integer language sql security definer set search_path='' as $$
 select hotel_private.prepare_customer_email_outbox(100)
$$;
create function hotel_delivery.lease_booking()
returns table(job_id uuid,token uuid) language sql security definer set search_path='' as $$
 select * from hotel_private.lease_email_jobs(1,'booking')
$$;
create function hotel_delivery.begin_booking(job uuid,token uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c uuid; p uuid; payload jsonb;
begin
 select q.company_id,q.property_id into c,p from hotel_private.customer_email_outbox q where q.id=job and q.category='booking';
 if not found then return null; end if;
 payload:=hotel_private.begin_email_dispatch(job,token);
 if payload is null then return null; end if;
 return payload||jsonb_build_object('companyId',c,'propertyId',p);
end $$;
create function hotel_delivery.finish_booking(job uuid,token uuid,outcome text,reference text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from hotel_private.customer_email_outbox q where q.id=job and q.category='booking') then return false; end if;
 return hotel_private.finish_email_dispatch(job,token,outcome,reference);
end $$;
revoke all on function hotel_delivery.prepare(),hotel_delivery.lease_booking(),hotel_delivery.begin_booking(uuid,uuid),hotel_delivery.finish_booking(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_delivery.prepare(),hotel_delivery.lease_booking(),hotel_delivery.begin_booking(uuid,uuid),hotel_delivery.finish_booking(uuid,uuid,text,text) to hotel_email_worker;
commit;
