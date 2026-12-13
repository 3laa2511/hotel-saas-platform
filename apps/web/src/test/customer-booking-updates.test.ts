import { describe,it,expect,vi } from "vitest";
import { handleCustomerBookingRequest,handleStaffBookingRequest } from "@/server/identity.server";
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const scope={companyId:"10000000-0000-4000-8000-000000000001",propertyId:"20000000-0000-4000-8000-000000000001"};
const user={id:"00000000-0000-4000-8000-000000000001",is_anonymous:false};
const reservationId="30000000-0000-4000-8000-000000000001",allocationId="40000000-0000-4000-8000-000000000001",requestId="50000000-0000-4000-8000-000000000001";
const dateInput={reservationId,allocationId,arrival:"2027-01-01",departure:"2027-01-04",dropOffer:false};
const request=(body:unknown,auth="Bearer abc.def.ghi")=>new Request("https://hotel.example/api/customer/bookings",{method:"POST",headers:{"Content-Type":"application/json",Authorization:auth},body:JSON.stringify(body)});
const provider=(payload:unknown)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(payload));
describe("customer booking API",()=>{
 it("rejects injected identity and staff actions on the customer endpoint",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleCustomerBookingRequest(request({...scope,action:"bookings",userId:user.id}),config,f)).status).toBe(400);
  expect((await handleCustomerBookingRequest(request({...scope,action:"decide",requestId,approve:true}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns only validated notification data using caller bearer",async()=>{
  const event={event_key:"dates:"+requestId,reservation_id:reservationId,kind:"dates_changed",event_at:"2026-12-13T10:00:00+00:00",arrival:dateInput.arrival,departure:dateInput.departure,currency:"SAR",total_minor:34500,is_read:false};
  const f=provider([{...event,guest_email:"private@example.test"}]);
  const response=await handleCustomerBookingRequest(request({...scope,action:"events"}),config,f);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({items:[event]});
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_customer_booking_feed",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId}),headers:expect.objectContaining({Authorization:"Bearer abc.def.ghi"})}));
 });
 it("forwards explicit price consent and idempotency key",async()=>{
  const f=provider(requestId);
  const response=await handleCustomerBookingRequest(request({...scope,...dateInput,action:"request",requestId,expectedTotal:34500}),config,f);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({requestId});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_request_customer_dates",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,res:reservationId,expected_allocation:allocationId,a:dateInput.arrival,b:dateInput.departure,drop_offer:false,expected_total:34500,req:requestId})}));
 });
 it("rejects removed sessions before accessing bookings",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(false));
  expect((await handleCustomerBookingRequest(request({...scope,action:"bookings"}),config,f)).status).toBe(401);
  expect(f).toHaveBeenCalledTimes(2);
 });
 it("normalizes domain conflicts without leaking SQL messages",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json({message:"private data"},{status:400}));
  const response=await handleCustomerBookingRequest(request({...scope,...dateInput,action:"quote"}),config,f);
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({error:"booking_action_unavailable"});
 });
 it("staff decisions remain scoped to the verified user's database permissions",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json({message:"denied"},{status:403}));
  expect((await handleStaffBookingRequest(request({...scope,action:"decide",requestId,approve:true,reason:"Reviewed"}),config,f)).status).toBe(403);
  const ok=provider("approved");
  expect(await (await handleStaffBookingRequest(request({...scope,action:"decide",requestId,approve:true,reason:"Reviewed"}),config,ok)).json()).toEqual({status:"approved"});
  expect(ok).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_decide_customer_dates",expect.objectContaining({headers:expect.objectContaining({Authorization:"Bearer abc.def.ghi"})}));
 });
});
