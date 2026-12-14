import {describe,it,expect,vi} from "vitest";
import {handleStayChangeRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2),reservationId:id(3),allocationId:id(4)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/stay-changes",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const quote={reservationId:scope.reservationId,allocationId:scope.allocationId,departure:"2026-12-17",previousDeparture:"2026-12-16",effectiveDate:"2026-12-14",currency:"SAR",previousTotalMinor:23000,totalMinor:34500,nights:3,subtotalMinor:30000,taxMinor:4500};
const extend={...scope,action:"extend",requestId:id(6),quote,reason:"Guest accepted extension"};
describe("stay changes boundary",()=>{
 it("returns and validates a scoped quote",async()=>{
  const r=await handleStayChangeRequest(request({...scope,action:"quote",departure:quote.departure}),config,provider(Response.json(quote)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({quote});
  expect((await handleStayChangeRequest(request({...scope,action:"quote",departure:quote.departure}),config,provider(Response.json({...quote,allocationId:id(99)})))).status).toBe(503);
 });
 it("forwards accepted price and stable request key",async()=>{
  const f=provider(Response.json(id(7)));
  expect((await handleStayChangeRequest(request(extend),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_apply_stay_extension",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,res:scope.reservationId,alloc:scope.allocationId,req:id(6),accepted:quote,why:extend.reason})}));
 });
 it("rejects altered totals, spoofed approval and unconfirmed releases",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...extend,quote:{...quote,totalMinor:1}},{...extend,actor:id(9)},{...scope,action:"release",requestId:id(6),operation:"noShow",effectiveDate:quote.effectiveDate,reason:"No arrival",confirmed:false}])expect((await handleStayChangeRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("records an explicitly confirmed release without financial instructions",async()=>{
  const f=provider(Response.json(id(7)));
  const r=await handleStayChangeRequest(request({...scope,action:"release",requestId:id(6),operation:"earlyRelease",effectiveDate:quote.effectiveDate,reason:"Guest departed",confirmed:true}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({decisionId:id(7)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_release_stay_inventory",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,res:scope.reservationId,alloc:scope.allocationId,req:id(6),op:"earlyRelease",expected_date:quote.effectiveDate,why:"Guest departed",confirmed:true})}));
 });
});
