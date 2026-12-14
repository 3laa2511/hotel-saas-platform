import {describe,it,expect,vi} from "vitest";
import {handleRoomHistoryRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const req=(body:unknown)=>new Request("https://hotel.example/api/reservation/room-history",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const day="2026-12-14";
const totals={rooms:1,neverUsed:1,unusedInPeriod:1,roomsRepairedInPeriod:0,roomsRepeatedRepair:0,roomsWithUnrepaired:0,roomsAwaitingApproval:0,entriesPeriod:0,faultsPeriod:0,repairsPeriod:0};
const room={room_id:id(3),room_code:"101",inventory_status:"active",entries_all:0,entries_period:0,bookings_period:0,last_entry_at:null,faults_all:0,faults_period:0,unrepaired_now:0,awaiting_approval_now:0,open_now:0,urgent_now:0,repairs_all:0,repairs_period:0,last_repair_at:null};
const report={businessDate:day,from:day,to:day,totals,items:[room],nextCursor:null};
const query={...scope,action:"report",from:day,to:day,cursor:null};
describe("room history report API",()=>{
 it("returns actual usage and maintenance counts for the scoped period",async()=>{
  const f=provider(Response.json(report));
  const r=await handleRoomHistoryRequest(req(query),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual(report);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_room_history_report",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,from_day:day,to_day:day,after_code:null,after_id:null})}));
 });
 it("rejects invalid periods and partial cursors",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...query,from:"2024-01-01"},{...query,from:null},{...query,cursor:{code:"101"}},{...query,role:"propertyManager"}])expect((await handleRoomHistoryRequest(req(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects inconsistent count data",async()=>{
  for(const body of [{...report,totals:{...totals,neverUsed:2}},{...report,items:[{...room,repairs_all:1}]},{...report,from:"2026-12-13"}])expect((await handleRoomHistoryRequest(req(query),config,provider(Response.json(body)))).status).toBe(503);
 });
 it("loads repair history only for the requested room",async()=>{
  const h={roomId:id(3),roomCode:"101",items:[],nextCursor:null};
  const q={...scope,action:"history",roomId:id(3),cursor:null};
  const r=await handleRoomHistoryRequest(req(q),config,provider(Response.json(h)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual(h);
  expect((await handleRoomHistoryRequest(req(q),config,provider(Response.json({...h,roomId:id(9)})))).status).toBe(503);
 });
 it("preserves permission denial",async()=>{
  expect((await handleRoomHistoryRequest(req(query),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});
