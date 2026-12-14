import {describe,it,expect,vi} from "vitest";
import {handleCleaningTaskRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/cleaning-tasks",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const assign={...scope,action:"assign",roomId:id(3),requestId:id(4),expectedTaskId:id(6),expectedVersion:1,workerId:id(7),reason:"Assign cleaner"};
describe("cleaning task boundary",()=>{
 it("binds assignment to scope, task identity and expected version",async()=>{
  const f=provider(Response.json(id(6)));
  const r=await handleCleaningTaskRequest(request(assign),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({taskId:id(6)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_cleaning_task",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,r:id(3),req:id(4),expected_task:id(6),expected_version:1,op:"assign",worker:id(7),why:"Assign cleaner"})}));
 });
 it("rejects stale creation shape, spoofed roles and blank reasons",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...assign,expectedTaskId:null},{...assign,expectedVersion:0},{...assign,role:"housekeepingManager"},{...assign,reason:" "}])expect((await handleCleaningTaskRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects a non-supervisor worklist containing another worker's task",async()=>{
  const item={id:id(6),room_id:id(3),room_code:"101",status:"assigned",assignee_id:id(7),version:2,readiness_version:1,readiness_state:"dirty",updated_at:"2026-12-14T10:00:00Z",assigned_to_me:false,priority:3};
  const data={items:[item],workers:[],candidates:[],canAssign:false,taskCount:1};
  expect((await handleCleaningTaskRequest(request({...scope,action:"list"}),config,provider(Response.json(data)))).status).toBe(503);
  const own={...data,items:[{...item,assigned_to_me:true}]};
  const r=await handleCleaningTaskRequest(request({...scope,action:"list"}),config,provider(Response.json(own)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual(own);
 });
 it("preserves permission denial and task conflict errors",async()=>{
  for(const status of [403,409])expect((await handleCleaningTaskRequest(request(assign),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
});
