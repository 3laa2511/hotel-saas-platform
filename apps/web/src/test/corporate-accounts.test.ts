import {describe,it,expect,vi} from "vitest";
import {handleCorporateAccountRequest} from "@/server/identity.server";
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const scope={companyId:id(1),propertyId:id(2)},accountId=id(3),groupId=id(4);
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/corporate",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
describe("corporate accounts API",()=>{
 it("returns bounded credit information without unrelated fields",async()=>{
  const item={account_id:accountId,code:"CORP",name:"Corporate payer",currency:"SAR",credit_limit_minor:60000,exposure_minor:46000,available_minor:14000};
  const r=await handleCorporateAccountRequest(request({...scope,action:"list"}),config,provider(Response.json([{...item,private_note:"hidden"}])));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({items:[item]});
 });
 it("forwards a stable account identifier and checked credit limit",async()=>{
  const f=provider(Response.json(accountId));
  const r=await handleCorporateAccountRequest(request({...scope,action:"create",accountId,code:"CORP",name:"Corporate payer",creditLimitMinor:60000}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({accountId});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_create_corporate_account",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,acct:accountId,account_code:"CORP",account_name:"Corporate payer",credit_limit:60000})}));
 });
 it("rejects invalid limits and caller-selected authorization",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const creditLimitMinor of [-1,1.5,560000000001])expect((await handleCorporateAccountRequest(request({...scope,action:"create",accountId,code:"CORP",name:"Corporate payer",creditLimitMinor}),config,f)).status).toBe(400);
  expect((await handleCorporateAccountRequest(request({...scope,action:"assign",groupId,accountId,role:"financeDirector"}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("preserves credit rejection and finance permission denial",async()=>{
  for(const status of [403,409])expect((await handleCorporateAccountRequest(request({...scope,action:"assign",groupId,accountId}),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
 it("validates payer summary and refuses inconsistent account state",async()=>{
  const payer={groupId,payerType:"corporate",accountId,accountName:"Corporate payer",currency:"SAR"};
  const r=await handleCorporateAccountRequest(request({...scope,action:"payer",groupId}),config,provider(Response.json(payer)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({payer});
  expect((await handleCorporateAccountRequest(request({...scope,action:"payer",groupId}),config,provider(Response.json({...payer,accountId:null})))).status).toBe(503);
 });
});
