import {describe,it,expect,vi} from "vitest";
import {handleGroupBillingRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2),groupId:id(3)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/group-billing",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const receipt={...scope,action:"receipt",requestId:id(4),amountMinor:30000,expectedDueMinor:46000,currency:"SAR",method:"cash",reference:"GROUP-1"};
describe("group billing API",()=>{
 it("forwards one scoped receipt with exact expected balance",async()=>{
  const f=provider(Response.json(id(6)));
  const r=await handleGroupBillingRequest(request(receipt),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({receiptId:id(6)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_group_receipt",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,g:scope.groupId,req:id(4),amount:30000,expected_due:46000,entry_currency:"SAR",entry_method:"cash",reference:"GROUP-1"})}));
 });
 it("rejects excessive, fractional or spoofed receipts before provider access",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...receipt,amountMinor:46001},{...receipt,amountMinor:1.5},{...receipt,recordedBy:id(7)}])expect((await handleGroupBillingRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns scoped statement without hidden receipt references",async()=>{
  const summary={currency:"SAR",totalMinor:23000,recordedReceiptsMinor:0,recordedRefundsMinor:0,recordedNetMinor:0,dueMinor:23000,creditMinor:0,reviewRequired:false};
  const statement={groupId:scope.groupId,currency:"SAR",accountId:id(8),contractedTotalMinor:46000,recordedNetMinor:0,dueMinor:46000,creditMinor:0,reviewRequired:false,members:[{reservationId:id(9),summary},{reservationId:id(10),summary}],receipts:[]};
  const r=await handleGroupBillingRequest(request({...scope,action:"statement"}),config,provider(Response.json({...statement,external_reference:"private"})));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({statement});
 });
 it("preserves authorization and stale-balance errors",async()=>{
  for(const status of [403,409])expect((await handleGroupBillingRequest(request(receipt),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
});
