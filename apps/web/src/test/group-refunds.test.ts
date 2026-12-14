import {describe,it,expect,vi} from "vitest";
import {handleGroupRefundRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2),groupId:id(3),receiptId:id(4)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/group-refunds",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const record={...scope,action:"record",requestId:id(6),amountMinor:15000,expectedRefundableMinor:18500,reference:"REFUND-1",reason:"Shorter stay"};
describe("group refund API",()=>{
 it("forwards the original receipt and accepted refundable balance",async()=>{
  const f=provider(Response.json(id(7)));
  const r=await handleGroupRefundRequest(request(record),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({refundId:id(7)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_group_refund",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,g:scope.groupId,original:scope.receiptId,req:id(6),amount:15000,expected_refundable:18500,reference:"REFUND-1",why:"Shorter stay"})}));
 });
 it("rejects overrefunds, missing reasons and caller-selected methods",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...record,amountMinor:18501},{...record,reason:" "},{...record,method:"cash"}])expect((await handleGroupRefundRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("validates refundable quote against the requested receipt",async()=>{
  const quote={groupId:scope.groupId,receiptId:scope.receiptId,currency:"SAR",method:"cash",originalMinor:30000,previousRefundsMinor:0,refundableMinor:18500,reviewRequired:false,members:[{reservationId:id(8),originalMinor:23000,refundableMinor:11500},{reservationId:id(9),originalMinor:7000,refundableMinor:7000}]};
  const r=await handleGroupRefundRequest(request({...scope,action:"quote"}),config,provider(Response.json(quote)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({quote});
  expect((await handleGroupRefundRequest(request({...scope,action:"quote"}),config,provider(Response.json({...quote,receiptId:id(99)})))).status).toBe(503);
 });
 it("preserves authorization and changed balance errors",async()=>{
  for(const status of [403,409])expect((await handleGroupRefundRequest(request(record),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
});
