import {describe,it,expect,vi} from "vitest";
import {handleWorkforceRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const req=(body:unknown)=>new Request("https://hotel.example/api/reservation/workforce",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const shift={id:id(6),worker_id:id(5),display_name:"Worker A",starts_at:"2026-12-14T09:00:00Z",ends_at:"2026-12-14T17:00:00Z",version:1,cancelled:false,checked_in_at:null,checked_out_at:null,state:"scheduled"};
const list={asOf:"2026-12-14T09:00:00Z",timeZone:"Asia/Riyadh",managerView:false,items:[shift],shiftCount:1,workers:[],workerCount:0};
const query={...scope,action:"selfList"};
const punch={...scope,action:"punch",shiftId:id(6),requestId:id(4),kind:"checkIn"};
const publish={...scope,action:"publish",workerId:id(5),requestId:id(4),startsAt:shift.starts_at,endsAt:shift.ends_at,reason:"Day shift"};
describe("workforce boundary",()=>{
 it("loads self-only shifts with exact scope",async()=>{
  const f=provider(Response.json(list));const r=await handleWorkforceRequest(req(query),config,f);expect(r.status).toBe(200);expect(await r.json()).toEqual(list);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_workforce_register",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,self_only:true})}));
 });
 it("rejects manager leakage, foreign worker and inconsistent state",async()=>{
  for(const q of [{...list,managerView:true},{...list,items:[{...shift,worker_id:id(9)}]},{...list,items:[{...shift,state:"checkedIn"}]},{...list,workerCount:1}])expect((await handleWorkforceRequest(req(query),config,provider(Response.json(q)))).status).toBe(503);
 });
 it("publishes exact instants and records the authenticated punch",async()=>{
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(publish),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_publish_workforce_shift",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,w:id(5),req:id(4),start_at:shift.starts_at,end_at:shift.ends_at,why:"Day shift"})}));
  const g=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(punch),config,g)).status).toBe(200);
  expect(g).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_workforce_punch",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,shift:id(6),req:id(4),op:"checkIn"})}));
 });
 it("rejects supplied identity, timestamps and invalid intervals",async()=>{
  const f=vi.fn<typeof fetch>();for(const b of [{...punch,workerId:id(9)},{...punch,occurredAt:shift.starts_at},{...publish,endsAt:shift.starts_at},{...publish,endsAt:"2026-12-16T09:00:00Z"}])expect((await handleWorkforceRequest(req(b),config,f)).status).toBe(400);expect(f).not.toHaveBeenCalled();
 });
 it("preserves permission denial and checks returned shift identity",async()=>{
  expect((await handleWorkforceRequest(req(punch),config,provider(Response.json({}, {status:403})))).status).toBe(403);
  expect((await handleWorkforceRequest(req(punch),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});

describe("shift amendments",()=>{
 const change={...scope,action:"change",shiftId:id(6),requestId:id(4),expectedVersion:1,kind:"cancel",startsAt:null,endsAt:null,reason:"Schedule change"};
 it("records exact versioned cancellation",async()=>{
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(change),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_change_workforce_shift",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,shift:id(6),req:id(4),expected_version:1,op:"cancel",start_at:null,end_at:null,why:"Schedule change"})}));
  expect((await handleWorkforceRequest(req(change),config,provider(Response.json(id(9))))).status).toBe(503);
 });
 it("rejects inconsistent change and cancelled attendance state",async()=>{
  const f=vi.fn<typeof fetch>();for(const b of [{...change,startsAt:shift.starts_at},{...change,kind:"reschedule"},{...change,expectedVersion:0}])expect((await handleWorkforceRequest(req(b),config,f)).status).toBe(400);expect(f).not.toHaveBeenCalled();
  const cancelled={...shift,version:2,cancelled:true,state:"cancelled"};
  expect((await handleWorkforceRequest(req(query),config,provider(Response.json({...list,items:[cancelled]})))).status).toBe(200);
  expect((await handleWorkforceRequest(req(query),config,provider(Response.json({...list,items:[{...cancelled,checked_in_at:shift.starts_at}]})))).status).toBe(503);
 });
 it("enforces history identity and permission",async()=>{
  const q={...scope,action:"history",shiftId:id(6)},h={shiftId:id(6),changeCount:0,items:[]};
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(h)))).status).toBe(200);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...h,shiftId:id(9)})))).status).toBe(503);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});

describe("workforce time off",()=>{
 const submit={...scope,action:"timeOffSubmit",requestId:id(4),kind:"leave",startsAt:shift.starts_at,endsAt:shift.ends_at,reason:"Leave"};
 const decision={...scope,action:"timeOffDecide",itemId:id(6),requestId:id(4),decision:"approved",reason:"Coverage arranged"};
 const off={id:id(6),worker_id:id(5),kind:"leave",starts_at:shift.starts_at,ends_at:shift.ends_at,reason:"Leave",status:"pending",created_at:shift.starts_at,decided_by:null,decided_at:null,decision_reason:null};
 it("routes submission and decision to exact RPC arguments",async()=>{
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(submit),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_submit_workforce_time_off",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,req:id(4),k:"leave",a:shift.starts_at,b:shift.ends_at,why:"Leave"})}));
  const g=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(decision),config,g)).status).toBe(200);
  expect(g).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_decide_workforce_time_off",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(6),req:id(4),decision:"approved",why:"Coverage arranged"})}));
  expect((await handleWorkforceRequest(req(decision),config,provider(Response.json(id(9))))).status).toBe(503);
 });
 it("isolates self lists and rejects foreign workers",async()=>{
  const q={...scope,action:"timeOffList",selfOnly:true},result={managerView:false,count:1,items:[off]};
  const f=provider(Response.json(result));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_workforce_time_off_register",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,self_only:true})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,items:[{...off,worker_id:id(9)}]})))).status).toBe(503);
 });
});

describe("workforce swap and correction boundaries",()=>{
 it("sends bilateral swap and manager decision through scoped RPCs",async()=>{
  const body={...scope,action:"swapSubmit",requestId:id(4),ownShift:id(6),otherShift:id(7),expectedVersion:1,reason:"Swap"};
  const f=provider(Response.json(id(8)));expect((await handleWorkforceRequest(req(body),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_submit_workforce_swap",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,req:id(4),own_shift:id(6),other_shift:id(7),expected_version:1,why:"Swap"})}));
  const g=provider(Response.json(id(8)));expect((await handleWorkforceRequest(req({...scope,action:"swapDecide",itemId:id(8),requestId:id(4),stage:"manager",decision:"approved",reason:"Coverage"}),config,g)).status).toBe(200);
  expect(g).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_decide_workforce_swap",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(8),req:id(4),stage:"manager",decision:"approved",why:"Coverage"})}));
 });
 it("routes corrections and prevents returned identity mismatch",async()=>{
  const body={...scope,action:"correctionSubmit",requestId:id(4),shiftId:id(6),startsAt:shift.starts_at,endsAt:shift.ends_at,reason:"Missed punch"};
  const f=provider(Response.json(id(8)));expect((await handleWorkforceRequest(req(body),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_submit_workforce_correction",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,req:id(4),shift:id(6),a:shift.starts_at,b:shift.ends_at,why:"Missed punch"})}));
  expect((await handleWorkforceRequest(req({...scope,action:"correctionDecide",itemId:id(8),requestId:id(4),decision:"approved",reason:"Verified"}),config,provider(Response.json(id(9))))).status).toBe(503);
 });
 it("validates the returned hours report date range",async()=>{
  const q={...scope,action:"hoursReport",fromDay:"2026-12-01",toDay:"2026-12-14"},result={fromDay:q.fromDay,toDay:q.toDay,timeZone:"Asia/Riyadh",count:0,items:[]};
  const f=provider(Response.json(result));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_workforce_hours_report",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,from_day:q.fromDay,to_day:q.toDay})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,toDay:"2026-12-15"})))).status).toBe(503);
 });
});

describe("workforce scope discovery",()=>{
 it("discovers authorized hotels without a caller-supplied company or property",async()=>{
  const result={count:1,items:[{company_id:id(1),property_id:id(2),company_name:"Company",property_name:"Hotel",property_code:"H1",can_manage:false,can_self:true}]};
  const f=provider(Response.json(result));expect((await handleWorkforceRequest(req({action:"scopes"}),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_workforce_scopes",expect.objectContaining({body:JSON.stringify({})}));
  expect((await handleWorkforceRequest(req({action:"scopes"}),config,provider(Response.json({...result,items:[{...result.items[0],can_self:false}]})))).status).toBe(503);
 });
});

describe("approved time off cancellation",()=>{
 it("routes cancellation with exact scope and verifies the result",async()=>{
  const q={...scope,action:"timeOffCancel",itemId:id(6),requestId:id(4),reason:"Return to work"};
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_cancel_workforce_time_off",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(6),req:id(4),why:"Return to work"})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});

describe("named shift templates",()=>{
 it("passes scoped creation parameters and validates listing",async()=>{
  const q={...scope,action:"templateCreate",requestId:id(4),name:"Night",startMinute:1320,durationMinutes:480};
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_create_workforce_template",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,req:id(4),heading:"Night",start_minute:1320,duration_minutes:480})}));
  const result={count:1,items:[{id:id(6),name:"Night",start_minute:1320,duration_minutes:480,created_by:id(5),created_at:shift.starts_at}]};
  expect((await handleWorkforceRequest(req({...scope,action:"templateList"}),config,provider(Response.json(result)))).status).toBe(200);
  expect((await handleWorkforceRequest(req({...scope,action:"templateList"}),config,provider(Response.json({...result,items:[{...result.items[0],duration_minutes:1441}]})))).status).toBe(503);
 });
});

describe("workforce inbox",()=>{
 it("routes scoped notification list and read without trusting a supplied user",async()=>{
  const q={...scope,action:"notificationList",selfOnly:true},result={managerView:false,count:1,unread:1,items:[{event_key:"shiftPublished:"+id(6),kind:"shiftPublished",item_id:id(6),occurred_at:shift.starts_at,read_at:null}]};
  const f=provider(Response.json(result));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_workforce_notification_register",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,self_only:true})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,unread:0})))).status).toBe(503);
  const g=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req({...scope,action:"notificationRead",selfOnly:true,eventKey:result.items[0]!.event_key}),config,g)).status).toBe(200);
 });
});

describe("live staff directory",()=>{
 it("validates scoped staff results and label mutations",async()=>{
  const q={...scope,action:"staffList"},result={count:1,items:[{user_id:id(5),display_name:"Worker",roles:["housekeeping"]}]};
  const f=provider(Response.json(result));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_workforce_staff_register",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,count:0})))).status).toBe(503);
  const change={...scope,action:"staffLabel",workerId:id(5),requestId:id(4),expectedName:"Worker",newName:"New name",reason:"Verified name"};
  const g=provider(Response.json(id(5)));expect((await handleWorkforceRequest(req(change),config,g)).status).toBe(200);
  expect(g).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_set_workforce_staff_label",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,w:id(5),req:id(4),expected_name:"Worker",new_name:"New name",why:"Verified name"})}));
  expect((await handleWorkforceRequest(req(change),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});

describe("staff access boundaries",()=>{
 it("issues an ordinary scoped invitation and accepts with a verified bearer",async()=>{
  const issued={invitationId:id(6),token:"a".repeat(64),expiresAt:shift.ends_at};
  const q={...scope,action:"inviteIssue",departmentId:id(7),role:"housekeeping",email:"worker@example.test"};
  const f=provider(Response.json(issued));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_issue_staff_invite",expect.objectContaining({body:JSON.stringify({company_id:scope.companyId,property_id:scope.propertyId,department_id:id(7),assigned_role:"housekeeping",recipient_email:"worker@example.test"})}));
  expect((await handleWorkforceRequest(req({...q,role:"propertyManager"}),config,provider(Response.json(issued)))).status).toBe(400);
  const g=provider(Response.json(true));expect((await handleWorkforceRequest(req({action:"inviteAccept",invitationId:id(6),code:issued.token}),config,g)).status).toBe(200);
  expect(g).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_accept_staff_invite",expect.objectContaining({body:JSON.stringify({invitation_id:id(6),token:issued.token})}));
 });
 it("pins revocation to the selected property and checks the worker result",async()=>{
  const f=provider(Response.json(true));expect((await handleWorkforceRequest(req({...scope,action:"inviteRevoke",invitationId:id(6)}),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_revoke_scoped_workforce_invite",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,inv:id(6)})}));
  const q={...scope,action:"grantRevoke",departmentId:id(7),workerId:id(5),role:"housekeeping",requestId:id(4),reason:"Departure"};
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(5))))).status).toBe(200);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});

describe("ordinary staff departure",()=>{
 it("routes only a scoped departure and validates the returned worker",async()=>{
  const q={...scope,action:"staffDepart",workerId:id(5),requestId:id(4),reason:"Departure"};
  const f=provider(Response.json(id(5)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_depart_workforce_staff",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,w:id(5),req:id(4),why:"Departure"})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
  expect((await handleWorkforceRequest(req({...q,role:"propertyManager"}),config,vi.fn<typeof fetch>())).status).toBe(400);
 });
});

describe("live recruitment",()=>{
 it("scopes requisition submission and independent decision",async()=>{
  const q={...scope,action:"requisitionSubmit",departmentId:id(7),requestId:id(4),title:"Reception",positions:2,reason:"Coverage"};
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_hr_requisition_submit",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,d:id(7),req:id(4),heading:"Reception",n:2,why:"Coverage"})}));
  const d={...scope,action:"requisitionDecide",itemId:id(6),requestId:id(4),decision:"approved",reason:"Coverage"};
  expect((await handleWorkforceRequest(req(d),config,provider(Response.json(id(9))))).status).toBe(503);
 });
 it("requires candidate consent and validates an empty register",async()=>{
  const q={...scope,action:"candidateAdd",itemId:id(6),requestId:id(4),name:"Candidate",email:"candidate@example.test",consent:false};
  expect((await handleWorkforceRequest(req(q),config,vi.fn<typeof fetch>())).status).toBe(400);
  expect((await handleWorkforceRequest(req({...scope,action:"recruitmentList"}),config,provider(Response.json({departments:[],requisitions:[],candidates:[],interviews:[]})))).status).toBe(200);
 });
});

describe("development records",()=>{
 it("rejects cross-worker self records and routes scoped changes",async()=>{
  const f=provider(Response.json({managerView:false,items:[]}));expect((await handleWorkforceRequest(req({...scope,action:"developmentList",selfOnly:true}),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_hr_development_register",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,self_only:true})}));
  const q={...scope,action:"developmentChange",itemId:id(6),requestId:id(4),expectedVersion:1,decision:"submitted",reason:"Self review"};
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(6))))).status).toBe(200);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});

describe("HR document metadata",()=>{
 it("validates own shared records and scoped changes",async()=>{
  const result={managerView:false,count:1,items:[{id:id(6),worker_id:id(5),display_name:"Worker",title:"Training",category:"training",issued_day:"2026-12-01",expiry_day:null,shared:true,legal_hold:false,archived:false,version:2,created_at:shift.starts_at,status:"current"}]};
  const q={...scope,action:"hrDocumentList",selfOnly:true};
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(result)))).status).toBe(200);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,items:[{...result.items[0],shared:false}]})))).status).toBe(503);
  const d={...scope,action:"hrDocumentChange",itemId:id(6),requestId:id(4),expectedVersion:2,operation:"archive",reason:"Archive"};
  expect((await handleWorkforceRequest(req(d),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});

describe("HR development followups",()=>{
 it("scopes appeals and certificates and rejects a foreign self record",async()=>{
  const f=provider(Response.json({managerView:false,items:[]}));expect((await handleWorkforceRequest(req({...scope,action:"followupList",selfOnly:true}),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_hr_followup_register",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,self_only:true})}));
  const row={id:id(6),record_id:id(7),worker_id:id(9),title:"Review",kind:"appeal",status:"submitted",note:"Review",created_at:shift.starts_at,decided_at:null,decision_note:null,can_decide:false};
  expect((await handleWorkforceRequest(req({...scope,action:"followupList",selfOnly:true}),config,provider(Response.json({managerView:false,items:[row]})))).status).toBe(503);
  expect((await handleWorkforceRequest(req({...scope,action:"followupDecide",itemId:id(6),requestId:id(4),decision:"upheld",reason:"Review"}),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});

describe("workforce closure",()=>{
 it("validates correction candidates and scoped withdrawal",async()=>{
  const q={...scope,action:"correctionCandidates"},result={count:1,items:[{id:id(6),worker_id:id(5),starts_at:shift.starts_at,ends_at:shift.ends_at}]};
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(result)))).status).toBe(200);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,items:[{...result.items[0]!,worker_id:id(9)}]})))).status).toBe(503);
  const d={...scope,action:"swapWithdraw",itemId:id(6),requestId:id(4),reason:"Changed plans"};
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(d),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_withdraw_workforce_swap",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(6),req:id(4),why:"Changed plans"})}));
 });
});

describe("pending time off withdrawal",()=>{
 const q={...scope,action:"timeOffWithdraw",itemId:id(6),requestId:id(4),reason:"Plans changed"};
 it("routes only the requested item and preserves authorization",async()=>{
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_withdraw_workforce_time_off",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(6),req:id(4),why:"Plans changed"})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({}, {status:403})))).status).toBe(403);
  const bad=vi.fn<typeof fetch>();expect((await handleWorkforceRequest(req({...q,workerId:id(9)}),config,bad)).status).toBe(400);expect(bad).not.toHaveBeenCalled();
 });
 it("requires withdrawal evidence without a fabricated manager decision",async()=>{
  const query={...scope,action:"timeOffList",selfOnly:true},off={id:id(6),worker_id:id(5),kind:"leave",starts_at:shift.starts_at,ends_at:shift.ends_at,reason:"Leave",status:"withdrawn",created_at:shift.starts_at,decided_by:null,decided_at:null,decision_reason:null,withdrawn_at:shift.starts_at,withdrawal_reason:"Plans changed"};
  const payload=(x:object)=>({managerView:false,count:1,items:[x]});
  expect((await handleWorkforceRequest(req(query),config,provider(Response.json(payload(off))))).status).toBe(200);
  for(const x of [{...off,withdrawn_at:null},{...off,decided_by:id(9)},{...off,worker_id:id(9)}])expect((await handleWorkforceRequest(req(query),config,provider(Response.json(payload(x))))).status).toBe(503);
 });
});

describe("candidate withdrawal",()=>{it("pins the withdrawal to the selected property and candidate",async()=>{const q={...scope,action:"candidateWithdraw",itemId:id(6),requestId:id(4),reason:"Verified withdrawal"};const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_hr_candidate_withdraw",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(6),req:id(4),why:"Verified withdrawal"})}));expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);});});

describe("workforce template retirement",()=>{
 const q={...scope,action:"templateArchive",itemId:id(6),requestId:id(4),reason:"New schedule"};
 it("routes archive and checks returned identity",async()=>{
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_archive_workforce_template",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(6),req:id(4),why:"New schedule"})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
 it("requires complete archival evidence",async()=>{
  const q={...scope,action:"templateList"},row={id:id(6),name:"Night",start_minute:1320,duration_minutes:480,created_by:id(5),created_at:shift.starts_at,archived_by:id(5),archived_at:shift.ends_at,archive_reason:"Old schedule"};
  const result=(r:object)=>Response.json({count:1,items:[r]});
  expect((await handleWorkforceRequest(req(q),config,provider(result(row)))).status).toBe(200);
  for(const r of [{...row,archive_reason:null},{...row,archived_at:null},{...row,archived_by:null}])expect((await handleWorkforceRequest(req(q),config,provider(result(r)))).status).toBe(503);
 });
});

describe("attendance correction withdrawal",()=>{
 const q={...scope,action:"correctionWithdraw",itemId:id(6),requestId:id(4),reason:"Wrong times"};
 it("routes withdrawal and validates returned identity",async()=>{
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_withdraw_workforce_correction",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(6),req:id(4),why:"Wrong times"})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
 it("rejects fabricated decisions on withdrawn corrections",async()=>{
  const q={...scope,action:"correctionList",selfOnly:true},x={id:id(6),shift_id:id(7),worker_id:id(5),old_in:null,old_out:null,new_in:shift.starts_at,new_out:shift.ends_at,reason:"Missed",status:"withdrawn",created_at:shift.ends_at,decided_by:null,decided_at:null,decision_reason:null,withdrawn_at:shift.ends_at,withdrawal_reason:"Wrong times"};
  const payload=(row:object)=>Response.json({managerView:false,count:1,items:[row]});
  expect((await handleWorkforceRequest(req(q),config,provider(payload(x)))).status).toBe(200);
  for(const row of [{...x,withdrawn_at:null},{...x,decided_by:id(9)},{...x,worker_id:id(9)}])expect((await handleWorkforceRequest(req(q),config,provider(payload(row)))).status).toBe(503);
 });
});

describe("ordinary department transfer",()=>{
 it("pins both departments and original grant timestamp; rejects elevated roles and wrong result",async()=>{
  const q={...scope,action:"staffTransfer",workerId:id(5),sourceDepartmentId:id(7),sourceRole:"frontDesk",expectedStart:"2026-12-01T00:00:00Z",targetDepartmentId:id(8),targetRole:"housekeeping",requestId:id(4),reason:"Coverage"};
  const f=provider(Response.json(id(5)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_transfer_workforce_staff",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,w:id(5),src:id(7),sr:"frontDesk",expected_start:q.expectedStart,dst:id(8),dr:"housekeeping",req:id(4),why:"Coverage"})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
  expect((await handleWorkforceRequest(req({...q,targetRole:"housekeepingManager"}),config,vi.fn<typeof fetch>())).status).toBe(400);
 });
});

describe("job title history",()=>{
 it("routes scoped title recording and rejects a wrong worker result",async()=>{
  const q={...scope,action:"jobTitleRecord",workerId:id(6),requestId:id(4),expectedVersion:1,title:"Supervisor",kind:"titleChange",reason:"Approved title"};
  const f=provider(Response.json(id(6)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_workforce_job_title",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,w:id(6),req:id(4),expected:1,new_title:"Supervisor",k:"titleChange",why:"Approved title"})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
 });
 it("requires the actual signed-in employee for self profile and rejects leaked reasons",async()=>{
  const q={...scope,action:"jobProfile",workerId:null,selfOnly:true};
  const row={version:1,title:"Receptionist",kind:"initial",occurred_at:"2026-12-01T00:00:00Z",reason:null,actor_id:null};
  const result={workerId:id(5),managerView:false,version:1,canEdit:false,items:[row]};
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(result)))).status).toBe(200);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,workerId:id(6)})))).status).toBe(503);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,items:[{...row,reason:"Private"}]})))).status).toBe(503);
  expect((await handleWorkforceRequest(req({...q,workerId:id(6)}),config,vi.fn<typeof fetch>())).status).toBe(400);
 });
});

describe("independent personnel promotion",()=>{
 it("routes submission and approval to separate RPCs and denies direct promotion records",async()=>{
  const q={...scope,action:"promotionSubmit",workerId:id(6),requestId:id(4),expectedVersion:1,title:"Supervisor",reason:"Performance"};
  const f=provider(Response.json(id(8)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_submit_workforce_promotion",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,w:id(6),req:id(4),expected:1,new_title:"Supervisor",why:"Performance"})}));
  expect((await handleWorkforceRequest(req({...q,action:"jobTitleRecord",kind:"promotion"}),config,vi.fn<typeof fetch>())).status).toBe(400);
  const d={...scope,action:"promotionDecide",itemId:id(8),requestId:id(9),decision:"approved",reason:"Independent review"};
  const g=provider(Response.json(id(8)));expect((await handleWorkforceRequest(req(d),config,g)).status).toBe(200);
  expect(g).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_decide_workforce_promotion",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,item:id(8),req:id(9),decision:"approved",why:"Independent review"})}));
  expect((await handleWorkforceRequest(req(d),config,provider(Response.json(id(6))))).status).toBe(503);
 });
});

describe("same-company property transfer",()=>{
 it("pins source and destination scope and fails closed on a wrong returned worker",async()=>{
  const q={...scope,action:"propertyTransfer",workerId:id(5),sourceDepartmentId:id(7),sourceRole:"frontDesk",expectedStart:"2026-12-01T00:00:00Z",targetPropertyId:id(10),targetDepartmentId:id(8),targetRole:"housekeeping",requestId:id(4),reason:"Coverage"};
  const f=provider(Response.json(id(5)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_transfer_workforce_property",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,w:id(5),src:id(7),sr:"frontDesk",expected_start:q.expectedStart,dst_property:id(10),dst:id(8),dr:"housekeeping",req:id(4),why:"Coverage"})}));
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(id(9))))).status).toBe(503);
  expect((await handleWorkforceRequest(req({...q,targetPropertyId:scope.propertyId}),config,vi.fn<typeof fetch>())).status).toBe(400);
  expect((await handleWorkforceRequest(req({...q,targetRole:"propertyManager"}),config,vi.fn<typeof fetch>())).status).toBe(400);
 });
 it("rejects current-property destinations from the catalog",async()=>{
  const q={...scope,action:"propertyTransferCatalog"},result={destinations:[{property_id:id(10),property_name:"Sibling",department_id:id(8),department_name:"Housekeeping",role:"housekeeping"}],history:[]};
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json(result)))).status).toBe(200);
  expect((await handleWorkforceRequest(req(q),config,provider(Response.json({...result,destinations:[{...result.destinations[0],property_id:scope.propertyId}]})))).status).toBe(503);
 });
});

describe("independent supervisor access",()=>{
 it("routes fixed ordinary role and decision; rejects unrestricted role and wrong results",async()=>{
  const q={...scope,action:"supervisorSubmit",workerId:id(6),departmentId:id(7),ordinaryRole:"frontDesk",operation:"grant",expectedStart:"2026-12-01T00:00:00Z",requestId:id(4),reason:"Coverage"};
  const f=provider(Response.json(id(8)));expect((await handleWorkforceRequest(req(q),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_submit_workforce_supervisor",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,w:id(6),d:id(7),r:"frontDesk",op:"grant",expected_start:q.expectedStart,req:id(4),why:"Coverage"})}));
  expect((await handleWorkforceRequest(req({...q,ordinaryRole:"propertyManager"}),config,vi.fn<typeof fetch>())).status).toBe(400);
  const d={...scope,action:"supervisorDecide",itemId:id(8),requestId:id(9),decision:"approved",reason:"Independent review"};
  expect((await handleWorkforceRequest(req(d),config,provider(Response.json(id(8))))).status).toBe(200);
  expect((await handleWorkforceRequest(req(d),config,provider(Response.json(id(6))))).status).toBe(503);
 });
});
