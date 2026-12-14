import {describe,it,expect,vi} from "vitest";
import {handleHousekeepingRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/housekeeping",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const record={...scope,action:"record",roomId:id(3),requestId:id(4),expectedVersion:0,target:"cleaned",reason:"Cleaned"};
describe("housekeeping boundary",()=>{
 it("forwards a versioned room update with the stable request key",async()=>{
  const f=provider(Response.json(id(6)));
  const r=await handleHousekeepingRequest(request(record),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({eventId:id(6)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_room_readiness",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,r:id(3),req:id(4),expected_version:0,target:"cleaned",why:"Cleaned"})}));
 });
 it("rejects forged approvers, invalid versions and blank reasons",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...record,expectedVersion:-1},{...record,role:"housekeepingManager"},{...record,reason:" "},{...record,target:"occupied"}])expect((await handleHousekeepingRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns the scoped worklist without personal guest data",async()=>{
  const room={room_id:id(3),room_code:"101",inventory_status:"active",state:"dirty",version:3,changed_at:"2026-12-14T10:00:00Z",occupied:false,priority:0};
  const r=await handleHousekeepingRequest(request({...scope,action:"list"}),config,provider(Response.json({items:[{...room,guest_name:"hidden"}],canEdit:true,canInspect:false,roomCount:1})));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({items:[room],canEdit:true,canInspect:false,roomCount:1});
 });
 it("preserves authorization and stale version conflicts",async()=>{
  for(const status of [403,409])expect((await handleHousekeepingRequest(request(record),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
 it("rejects inconsistent returned permissions",async()=>{
  expect((await handleHousekeepingRequest(request({...scope,action:"list"}),config,provider(Response.json({items:[],canEdit:false,canInspect:true,roomCount:0})))).status).toBe(503);
 });
});
