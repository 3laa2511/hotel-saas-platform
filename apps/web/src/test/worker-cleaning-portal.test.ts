import {describe,it,expect,vi} from "vitest";
import {handleCleaningTaskRequest,handleOperationalTeamRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/cleaning-tasks",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const item={id:id(6),room_id:id(3),room_code:"101",status:"assigned",assignee_id:id(5),version:2,readiness_version:1,readiness_state:"dirty",updated_at:"2026-12-14T10:00:00Z",assigned_to_me:true,team_members:[id(5)],team_member:true,priority:3};
const list={items:[item],workers:[],candidates:[],canAssign:false,taskCount:1};
const query={...scope,action:"workerList"};
describe("personal worker portal",()=>{
 it("loads only the self-only RPC",async()=>{
  const f=provider(Response.json(list));const r=await handleCleaningTaskRequest(request(query),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual(list);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_worker_cleaning_worklist",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId})}));
 });
 it("rejects manager payloads and forged ownership flags",async()=>{
  for(const b of [{...list,canAssign:true},{...list,workers:[id(8)]},{...list,items:[{...item,assignee_id:id(8)}]},{...list,items:[{...item,assigned_to_me:false,team_members:[id(8)]}]}])expect((await handleCleaningTaskRequest(request(query),config,provider(Response.json(b)))).status).toBe(503);
 });
 it("accepts an actual team member",async()=>{
  const b={...list,items:[{...item,assigned_to_me:false,assignee_id:id(8),team_members:[id(8),id(5)]}]};
  expect((await handleCleaningTaskRequest(request(query),config,provider(Response.json(b)))).status).toBe(200);
 });
 it("rejects supplied identity and uses personal alerts",async()=>{
  const f=vi.fn<typeof fetch>();expect((await handleCleaningTaskRequest(request({...query,workerId:id(9)}),config,f)).status).toBe(400);expect(f).not.toHaveBeenCalled();
  const a={asOf:"2026-12-14T10:00:00Z",managerView:false,items:[],totals:{total:0,newAssignment:0,receiptOverdue:0,startOverdue:0,cleaningOverdue:0}};
  const af=provider(Response.json(a));const q={...scope,action:"workerAlerts"};expect((await handleOperationalTeamRequest(request(q),config,af)).status).toBe(200);
  expect(af).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_worker_cleaning_alerts",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId})}));
  expect((await handleOperationalTeamRequest(request(q),config,provider(Response.json({...a,managerView:true})))).status).toBe(503);
 });
});
