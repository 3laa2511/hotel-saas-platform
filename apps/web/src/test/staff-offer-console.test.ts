import {describe,it,expect,vi} from "vitest";
import {handleStaffOfferRequest} from "@/server/identity.server";
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const scope={companyId:"10000000-0000-4000-8000-000000000001",propertyId:"20000000-0000-4000-8000-000000000001"};
const user={id:"00000000-0000-4000-8000-000000000001",is_anonymous:false};
const offerId="30000000-0000-4000-8000-000000000001",planId="40000000-0000-4000-8000-000000000001";
const request=(body:unknown)=>new Request("https://hotel.example/api/staff/offers",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(response:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(response);
describe("staff offer publication API",()=>{
 it("returns scoped catalog without leaking recipient information",async()=>{
  const f=provider(Response.json({plans:[],offers:[],subscribers:3,emails:["hidden@example.test"]}));
  const r=await handleStaffOfferRequest(request({...scope,action:"catalog"}),config,f);
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual({catalog:{plans:[],offers:[],subscribers:3}});
 });
 it("forwards exact publication request and caller credentials",async()=>{
  const f=provider(Response.json(offerId));
  const endsAt="2027-01-02T10:00:00Z";
  const r=await handleStaffOfferRequest(request({...scope,action:"publish",offerId,planId,title:"Weekend",description:"Special",discountBps:2000,endsAt}),config,f);
  expect(r.status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_publish_offer",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,plan:planId,offer:offerId,heading:"Weekend",details:"Special",bps:2000,expiry:endsAt}),headers:expect.objectContaining({Authorization:"Bearer abc.def.ghi"})}));
 });
 it("rejects injected recipient lists and unauthorized publication",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleStaffOfferRequest(request({...scope,action:"catalog",recipients:["other@example.test"]}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
  expect((await handleStaffOfferRequest(request({...scope,action:"withdraw",offerId}),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});
