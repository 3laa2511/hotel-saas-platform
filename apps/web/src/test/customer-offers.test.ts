import { describe,it,expect,vi } from "vitest";
import { handleOfferRequest } from "@/server/identity.server";
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const scope={companyId:"10000000-0000-4000-8000-000000000001",propertyId:"20000000-0000-4000-8000-000000000001"};
const user={id:"00000000-0000-4000-8000-000000000001",is_anonymous:false};
const offer={offer_id:"30000000-0000-4000-8000-000000000001",title:"Weekend",description:"Discount",discount_bps:2000,published_at:"2026-12-01T12:00:00+00:00",ends_at:"2026-12-31T12:00:00+00:00",is_read:false};
const request=(body:unknown,auth="Bearer abc.def.ghi")=>new Request("https://hotel.example/api/customer/offers",{method:"POST",headers:{"Content-Type":"application/json",Authorization:auth},body:JSON.stringify(body)});
const provider=(payload:unknown)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(payload));
describe("customer offer API",()=>{
 it("rejects missing identity and injected user fields",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleOfferRequest(request({...scope,action:"feed"},""),config,f)).status).toBe(401);
  expect((await handleOfferRequest(request({...scope,action:"feed",userId:user.id}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns scoped feed using the verified bearer",async()=>{
  const f=provider([offer]);
  const r=await handleOfferRequest(request({...scope,action:"feed"}),config,f);
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual({offers:[offer]});
  expect(r.headers.get("cache-control")).toContain("no-store");
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_offer_feed",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId}),headers:expect.objectContaining({Authorization:"Bearer abc.def.ghi"})}));
 });
 it("rejects revoked session before reading the feed",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(false));
  expect((await handleOfferRequest(request({...scope,action:"feed"}),config,f)).status).toBe(401);
  expect(f).toHaveBeenCalledTimes(2);
 });
 it("supports unsubscribe and read receipts without target identities",async()=>{
  const f=provider(false);
  const r=await handleOfferRequest(request({...scope,action:"subscribe",enabled:false}),config,f);
  expect(await r.json()).toEqual({subscribed:false});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_set_offer_subscription",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,enabled:false})}));
  expect((await handleOfferRequest(request({...scope,action:"read",offerId:offer.offer_id}),config,provider(false))).status).toBe(404);
 });
 it("fails closed on invalid provider response",async()=>{
  expect((await handleOfferRequest(request({...scope,action:"feed"}),config,provider([{...offer,discount_bps:10001}]))).status).toBe(503);
 });
});
