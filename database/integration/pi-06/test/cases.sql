\set ON_ERROR_STOP on
set role authenticated;
select set_config('pi06.actor',pi06_test.id(6)::text,false);
do $$
declare a jsonb; source uuid;
begin
 a:=pi06_test.receive(101,jsonb_build_array(pi06_test.line(11,'3','2')));
 if a->>'id'<>pi06_test.id(101)::text then raise exception 'receipt acknowledgement';end if;
 a:=pi06_test.receive(101,jsonb_build_array(pi06_test.line(11,'3','2')));
 if (pi06_test.report(11)->'totals'->>'accepted')::numeric<>3 then raise exception 'duplicate stock';end if;
 source:=(pi06_test.report(11)->'events'->0->>'id')::uuid;
 begin
  perform pi06_test.receive(101,jsonb_build_array(pi06_test.line(11,'4','2')));
  raise exception 'changed payload accepted';
 exception when unique_violation then null;end;
 begin
  perform pi06_test.receive(102,jsonb_build_array(pi06_test.line(11,'8','0')));
  raise exception 'over receipt accepted';
 exception when check_violation then null;end;
 perform pi06_test.return_goods(103,11,source,'return_rejected','2');
 perform pi06_test.return_goods(104,11,source,'return_accepted','1');
 begin
  perform pi06_test.return_goods(105,11,source,'return_accepted','3');
  raise exception 'excess return accepted';
 exception when check_violation then null;end;
 perform pi06_test.receive(106,jsonb_build_array(pi06_test.line(11,'8','0')));
 a:=pi06_test.report(11)->'totals';
 if (a->>'remaining')::numeric<>0 or (a->>'accepted')::numeric<>11
 or (a->>'returnedAccepted')::numeric<>1 or (a->>'returnedRejected')::numeric<>2
 then raise exception 'incorrect totals: %',a;end if;
 begin
  perform pi06_test.receive(107,jsonb_build_array(pi06_test.line(12,'3','0'),pi06_test.line(13,'1','0',99)));
  raise exception 'ledger error swallowed';
 exception when check_violation then null;end;
 if (pi06_test.report(12)->'totals'->>'accepted')::numeric<>0 then raise exception 'partial rollback';end if;
 begin
  perform public.hotel_pi06_report(pi06_test.id(1),pi06_test.id(3),pi06_test.id(10),pi06_test.id(11),0);
  raise exception 'sibling property access';
 exception when insufficient_privilege then null;end;
 begin
  perform public.hotel_pi06_report(pi06_test.id(4),pi06_test.id(5),pi06_test.id(10),pi06_test.id(11),0);
  raise exception 'foreign company access';
 exception when insufficient_privilege then null;end;
 perform set_config('pi06.actor',pi06_test.id(7)::text,false);
 begin
  perform pi06_test.receive(101,jsonb_build_array(pi06_test.line(11,'3','2')));
  raise exception 'cross-actor replay';
 exception when unique_violation then null;end;
 perform set_config('pi06.session','no',false);
 begin
  perform pi06_test.report(11);raise exception 'revoked session access';
 exception when insufficient_privilege then null;end;
end$$;
reset role;
do $$begin
 if (select qty from pi06_test.balances where item=pi06_test.id(41) and location=pi06_test.id(50))<>10
 or (select count(*) from pi06_test.movements)<>3
 or exists(select 1 from hotel_private.pi06_commands where request_id=pi06_test.id(107))
 or exists(select 1 from pi06_test.balances where item in(pi06_test.id(42),pi06_test.id(43)))
 then raise exception 'ledger reconciliation/rollback failed';end if;
end$$;
select 'PI-06 sequential candidate checks passed' as evidence;
