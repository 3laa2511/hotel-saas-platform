import {describe,it,expect,vi} from "vitest";
import {handleCleaningDispatchRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const req=(body:unknown)=>new Request("https://hotel.example/api/reservation/cleaning-dispatch",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const item={task_id:id(6),version:1,room_id:id(3),room_code:"101",type_code:"STD",target_minutes:25,created_at:"2026-12-14T10:00:00Z",next_arrival:"2026-12-14",arrival_due:true};
const plan={businessDate:"2026-12-14",items:[item],workers:[{user_id:id(5),display_name:null,active_tasks:0,planned_minutes:0,checked_in_on_shift:true}],roomTypes:[{room_type_id:id(8),type_code:"STD",target_minutes:25,version:1}],roomCount:1,workerCount:1,roomTypeCount:1};
const target={...scope,action:"target",roomTypeId:id(8),requestId:id(4),expectedVersion:1,targetMinutes:30,reason:"New target"};
const assign={...scope,action:"assign",roomId:id(3),taskId:id(6),requestId:id(4),expectedVersion:1,workerId:id(5),reason:"Reviewed"};
describe("cleaning dispatch boundary",()=>{
 it("loads the scoped plan",async()=>{
  const f=provider(Response.json(plan));const r=await handleCleaningDispatchRequest(req({...scope,action:"plan"}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual(plan);
 });
 it("records target and exact assignment",async()=>{
  const f=provider(Response.json(id(8)));expect((await handleCleaningDispatchRequest(req(target),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_set_cleaning_target",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,rt:id(8),req:id(4),expected_version:1,target:30,why:"New target"})}));
  const g=provider(Response.json(id(6)));expect((await handleCleaningDispatchRequest(req(assign),config,g)).status).toBe(200);
  expect(g).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_confirm_cleaning_dispatch",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,r:id(3),task:id(6),req:id(4),expected_version:1,worker:id(5),why:"Reviewed"})}));
 });
 it("rejects invalid targets and spoofed identity",async()=>{
  const f=vi.fn<typeof fetch>();for(const b of [{...target,targetMinutes:4},{...target,targetMinutes:241},{...assign,expectedVersion:0},{...assign,actor:id(9)}])expect((await handleCleaningDispatchRequest(req(b),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects inconsistent priority, load and assignment identity",async()=>{
  for(const x of [{...plan,items:[{...item,arrival_due:false}]},{...plan,workers:[{...plan.workers[0],planned_minutes:10}]}])expect((await handleCleaningDispatchRequest(req({...scope,action:"plan"}),config,provider(Response.json(x)))).status).toBe(503);
  expect((await handleCleaningDispatchRequest(req(assign),config,provider(Response.json(id(9))))).status).toBe(503);
 });
 it("preserves authorization denial",async()=>{
  expect((await handleCleaningDispatchRequest(req(assign),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});
