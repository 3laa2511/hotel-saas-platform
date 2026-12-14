import {describe,it,expect,vi} from "vitest";
import {handleGroupOperationRequest} from "@/server/identity.server";
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const scope={companyId:id(1),propertyId:id(2),groupId:id(3)};
const operation={...scope,operation:"amend",arrival:"2027-01-01",departure:"2027-01-04",dropOffer:false};
const members=[4,5].map(n=>({reservationId:id(n),roomId:id(n+10),allocationId:id(n+20),arrival:"2027-01-01",departure:"2027-01-03",planId:id(30),previousOfferId:null,offerId:null,previousTotalMinor:23000,totalMinor:34500}));
const quote={groupId:scope.groupId,action:"amend",arrival:operation.arrival,departure:operation.departure,dropOffer:false,currency:"SAR",previousTotalMinor:46000,activeTotalMinor:69000,members};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/group-operations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(40),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
describe("group operations",()=>{
 it("returns a validated group amendment quote",async()=>{
  const f=provider(Response.json(quote));
  const r=await handleGroupOperationRequest(request({...operation,action:"quote"}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({quote});
 });
 it("forwards the accepted snapshot and stable operation key",async()=>{
  const f=provider(Response.json(id(50)));
  const r=await handleGroupOperationRequest(request({...operation,action:"apply",requestId:id(50),quote,reason:"Extend"}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({operationId:id(50)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_apply_group_operation",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,g:scope.groupId,op:"amend",a:operation.arrival,b:operation.departure,drop_offer:false,req:id(50),accepted:quote,why:"Extend"})}));
 });
 it("rejects mismatched quotes and cancellation with dates",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleGroupOperationRequest(request({...operation,action:"apply",requestId:id(50),quote:{...quote,groupId:id(99)},reason:"Extend"}),config,f)).status).toBe(400);
  expect((await handleGroupOperationRequest(request({...operation,action:"quote",operation:"cancel"}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("preserves quote conflicts and access denial",async()=>{
  for(const status of [403,409]){
   expect((await handleGroupOperationRequest(request({...operation,action:"apply",requestId:id(50),quote,reason:"Extend"}),config,provider(Response.json({}, {status})))).status).toBe(status);
  }
 });
});
