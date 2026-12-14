import {describe,it,expect,vi} from "vitest";
import {handleOperationalTeamRequest,handleTechnicianAssignmentRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/operational-teams",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const team={...scope,action:"teamAssign",roomId:id(3),requestId:id(4),expectedTaskId:id(6),expectedVersion:1,lead:id(5),members:[id(5),id(7)],reason:"Team cleaning"};
describe("operational teams boundary",()=>{
 it("forwards reviewed team and lead",async()=>{
  const f=provider(Response.json(id(6)));
  expect((await handleOperationalTeamRequest(request(team),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_assign_cleaning_team",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,r:id(3),req:id(4),expected_task:id(6),expected_version:1,lead:id(5),members:[id(5),id(7)],why:team.reason})}));
 });
 it("rejects duplicate members, missing lead, forged identities and invalid deadlines",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const b of [{...team,members:[id(5),id(5)]},{...team,members:[id(7)]},{...team,actor:id(9)},{...scope,action:"externalAssign",ticketId:id(6),requestId:id(4),expectedVersion:1,provider:"Vendor",technician:"Tech",hours:169,reason:"Outside"}])expect((await handleOperationalTeamRequest(request(b),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("records an external technician without granting them an account",async()=>{
  const f=provider(Response.json(id(6)));
  const b={...scope,action:"externalAssign",ticketId:id(6),requestId:id(4),expectedVersion:1,provider:"Vendor",technician:"Tech",hours:4,reason:"Outside"};
  expect((await handleOperationalTeamRequest(request(b),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_assign_external_maintenance",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,ticket:id(6),req:id(4),expected_version:1,provider:"Vendor",technician:"Tech",hours:4,why:"Outside"})}));
 });
 it("rejects history with participants inconsistent with immutable IDs",async()=>{
  const e={event_id:id(8),task_id:id(6),room_code:"101",started_at:"2026-12-14T10:00:00Z",finished_at:"2026-12-14T10:30:00Z",elapsed_minutes:30,actual_members:[id(5),id(7)],participants:[{id:id(5),name:"Cleaner A"},{id:id(7),name:"Cleaner B"}],recorded_by:id(5),inspected_by:null,inspector_name:null,inspected_at:null,inspection:"pending"};
  const q={...scope,action:"cleaningHistory"};
  expect((await handleOperationalTeamRequest(request(q),config,provider(Response.json({items:[e],executionCount:1})))).status).toBe(200);
  expect((await handleOperationalTeamRequest(request(q),config,provider(Response.json({items:[{...e,participants:[{id:id(9),name:"Other"},{id:id(7),name:"B"}]}],executionCount:1})))).status).toBe(503);
 });
 it("preserves permission denial and validates internal assignment identity",async()=>{
  expect((await handleOperationalTeamRequest(request(team),config,provider(Response.json({}, {status:403})))).status).toBe(403);
  const b={...scope,action:"assign",ticketId:id(6),requestId:id(4),expectedTicketVersion:1,expectedAssignmentVersion:0,workerId:id(5),targetHours:4,reason:"Assign"};
  expect((await handleTechnicianAssignmentRequest(request(b),config,provider(Response.json(id(6))))).status).toBe(200);
  expect((await handleTechnicianAssignmentRequest(request(b),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});

describe("worker room receipt",()=>{
 it("records a room acknowledgement for the exact task and version",async()=>{
  const body={...scope,action:"acknowledge",roomId:id(3),taskId:id(6),expectedVersion:2,requestId:id(4)};
  const f=provider(Response.json(id(6)));
  expect((await handleOperationalTeamRequest(request(body),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_acknowledge_cleaning_room",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,r:id(3),task:id(6),expected_version:2,req:id(4)})}));
  expect((await handleOperationalTeamRequest(request(body),config,provider(Response.json(id(9))))).status).toBe(503);
 });
 it("rejects a supplied worker identity and an invalid version",async()=>{
  const body={...scope,action:"acknowledge",roomId:id(3),taskId:id(6),expectedVersion:2,requestId:id(4)};
  const f=vi.fn<typeof fetch>();
  expect((await handleOperationalTeamRequest(request({...body,workerId:id(7)}),config,f)).status).toBe(400);
  expect((await handleOperationalTeamRequest(request({...body,expectedVersion:0}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
});

describe("cleaning task alerts",()=>{
 const q={...scope,action:"cleaningAlerts"};
 const alert={task_id:id(6),room_id:id(3),room_code:"101",status:"assigned",version:2,assignee_id:id(5),assignment_id:id(7),assigned_at:"2026-12-14T10:00:00Z",acknowledged_at:null,started_at:null,kind:"receiptOverdue"};
 const data={asOf:"2026-12-14T10:16:00Z",managerView:false,items:[alert],totals:{total:1,newAssignment:0,receiptOverdue:1,startOverdue:0,cleaningOverdue:0}};
 it("returns the scoped alert inbox through a live session",async()=>{
  const f=provider(Response.json(data));
  const r=await handleOperationalTeamRequest(request(q),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual(data);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_cleaning_task_alerts",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId})}));
 });
 it("rejects forged worker scope and malformed counts",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleOperationalTeamRequest(request({...q,workerId:id(9)}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
  for(const b of [{...data,totals:{...data.totals,total:2}},{...data,items:[{...alert,kind:"startOverdue"}]},{...data,items:[alert,alert],totals:{...data.totals,total:2,receiptOverdue:2}}])expect((await handleOperationalTeamRequest(request(q),config,provider(Response.json(b)))).status).toBe(503);
 });
 it("preserves permission denial",async()=>{
  expect((await handleOperationalTeamRequest(request(q),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});
