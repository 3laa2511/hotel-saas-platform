import {describe,it,expect,vi} from "vitest";
import {handleFrontOfficeRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)},reservationId=id(3),allocationId=id(4);
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/front-office",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const record={...scope,action:"record",reservationId,allocationId,requestId:id(6),operation:"checkIn",confirmed:true};
describe("front office boundary",()=>{
 it("forwards a confirmed arrival with allocation version and request key",async()=>{
  const stay={reservationId,status:"inHouse",checkedInAt:"2026-12-14T10:00:00Z",checkedOutAt:null};
  const f=provider(Response.json(stay));
  const r=await handleFrontOfficeRequest(request(record),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({stay});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_stay_action",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,res:reservationId,alloc:allocationId,req:id(6),op:"checkIn",confirmed:true})}));
 });
 it("rejects unconfirmed operations and spoofed timestamps or roles",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...record,confirmed:false},{...record,checkedInAt:"2026-12-14"},{...record,role:"frontDesk"}])expect((await handleFrontOfficeRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns a scoped worklist without hidden contact information",async()=>{
  const item={reservation_id:reservationId,allocation_id:allocationId,room_id:id(7),room_code:"101",guest_name:"Test guest",arrival:"2026-12-14",departure:"2026-12-16",status:"arrivalDue",checked_in_at:null,checked_out_at:null,priority:3,pending_date_request:false};
  const r=await handleFrontOfficeRequest(request({...scope,action:"list"}),config,provider(Response.json({businessDate:"2026-12-14",items:[{...item,email:"hidden@example.test"}]})));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({businessDate:"2026-12-14",items:[item]});
 });
 it("preserves scope denial and occupancy conflicts",async()=>{
  for(const status of [403,409])expect((await handleFrontOfficeRequest(request(record),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
 it("rejects inconsistent checkout results",async()=>{
  const stay={reservationId,status:"inHouse",checkedInAt:"2026-12-14T10:00:00Z",checkedOutAt:null};
  expect((await handleFrontOfficeRequest(request({...record,operation:"checkOut"}),config,provider(Response.json(stay)))).status).toBe(503);
 });
});
