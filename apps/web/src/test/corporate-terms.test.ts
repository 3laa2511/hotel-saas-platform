import {describe,it,expect,vi} from "vitest";
import {handleCorporateTermsRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/corporate-terms",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const report={asOf:"2026-12-14",currency:"SAR",totals:{exposureMinor:46000,currentMinor:30000,days1to30Minor:16000,days31to60Minor:0,days61to90Minor:0,daysOver90Minor:0,reviewMinor:0,accountCount:1},accounts:[{id:id(3),code:"CORP",name:"Corporate",payment_days:30,currency:"SAR",exposure_minor:46000,current_minor:30000,days_1_30_minor:16000,days_31_60_minor:0,days_61_90_minor:0,days_over_90_minor:0,review_minor:0}]};
describe("corporate terms API",()=>{
 it("returns aging totals and rejects unreconciled buckets",async()=>{
  const r=await handleCorporateTermsRequest(request({...scope,action:"aging"}),config,provider(Response.json(report)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({report});
  expect((await handleCorporateTermsRequest(request({...scope,action:"aging"}),config,provider(Response.json({...report,totals:{...report.totals,exposureMinor:1}})))).status).toBe(503);
 });
 it("forwards expected prior terms and an idempotency key",async()=>{
  const f=provider(Response.json(id(6)));
  const r=await handleCorporateTermsRequest(request({...scope,action:"setDefault",accountId:id(3),requestId:id(4),expectedDays:null,days:30}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({changeId:id(6)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_set_corporate_payment_terms",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,acct:id(3),req:id(4),expected_days:null,days:30})}));
 });
 it("rejects invalid days and spoofed permissions",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const days of [-1,181,1.5])expect((await handleCorporateTermsRequest(request({...scope,action:"approveGroup",groupId:id(7),days}),config,f)).status).toBe(400);
  expect((await handleCorporateTermsRequest(request({...scope,action:"aging",role:"financeDirector"}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("validates scoped terms and allows missing legacy dates",async()=>{
  const terms={groupId:id(7),accountId:id(3),approvalDate:null,paymentDays:null,dueDate:null};
  const r=await handleCorporateTermsRequest(request({...scope,action:"terms",groupId:id(7)}),config,provider(Response.json(terms)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({terms});
  expect((await handleCorporateTermsRequest(request({...scope,action:"terms",groupId:id(7)}),config,provider(Response.json({...terms,groupId:id(99)})))).status).toBe(503);
 });
 it("preserves authorization and conflict errors",async()=>{
  for(const status of [403,409])expect((await handleCorporateTermsRequest(request({...scope,action:"approveGroup",groupId:id(7),days:30}),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
});
