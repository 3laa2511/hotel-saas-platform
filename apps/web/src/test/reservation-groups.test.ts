import {describe,it,expect,vi} from "vitest";
import {handleReservationGroupRequest} from "@/server/identity.server";
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const scope={companyId:"10000000-0000-4000-8000-000000000001",propertyId:"20000000-0000-4000-8000-000000000001"};
const id="30000000-0000-4000-8000-000000000001",planId="40000000-0000-4000-8000-000000000001";
const first={roomId:"50000000-0000-4000-8000-000000000001",planId,adults:2,children:0,guestName:"Guest A",email:"guest@example.test",expectedTotal:23000};
const second={...first,roomId:"50000000-0000-4000-8000-000000000002",guestName:"Guest B"};
const create={...scope,action:"create",requestId:id,name:"Corporate group",channel:"corporate",arrival:"2027-01-01",departure:"2027-01-03",lines:[first,second],expectedTotal:46000};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/groups",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id,is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
describe("group booking API",()=>{
 it("forwards all room quotes in one caller-scoped transaction",async()=>{
  const f=provider(Response.json(id));
  const r=await handleReservationGroupRequest(request(create),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({groupId:id});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_create_reservation_group",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,req:id,label:create.name,channel:create.channel,a:create.arrival,b:create.departure,lines:create.lines,expected_total:46000})}));
 });
 it("rejects duplicate rooms and inconsistent totals before contacting provider",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const data of [{...create,lines:[first,first]},{...create,expectedTotal:1},{...create,lines:[first,{...second,role:"propertyManager"}]}])expect((await handleReservationGroupRequest(request(data),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("preserves scope denial and inventory conflicts",async()=>{
  expect((await handleReservationGroupRequest(request(create),config,provider(Response.json({}, {status:403})))).status).toBe(403);
  expect((await handleReservationGroupRequest(request(create),config,provider(Response.json({}, {status:409})))).status).toBe(409);
 });
 it("returns only validated group member data",async()=>{
  const members=[first,second].map((x,i)=>({reservationId:i===0?id:planId,roomId:x.roomId,status:"confirmed",arrival:create.arrival,departure:create.departure,totalMinor:23000}));
  const group={id,name:create.name,channel:"corporate",currency:"SAR",initialTotalMinor:46000,activeTotalMinor:46000,members};
  const r=await handleReservationGroupRequest(request({...scope,action:"read",groupId:id}),config,provider(Response.json({...group,initial_lines:create.lines})));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({group});
 });
});

describe("group discovery API",()=>{
 it("returns scoped room-rate options without hidden guest information",async()=>{
  const option={room_id:first.roomId,room_code:"101",capacity:2,plan_id:planId,plan_name:"Standard",currency:"SAR",total_minor:23000};
  const f=provider(Response.json([{...option,guest_email:"hidden@example.test"}]));
  const r=await handleReservationGroupRequest(request({...scope,action:"options",arrival:create.arrival,departure:create.departure,adults:2,children:0}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({items:[option]});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_group_room_options",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,a:create.arrival,b:create.departure,ad:2,ch:0})}));
 });
 it("rejects over-capacity requests and spoofed access roles",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleReservationGroupRequest(request({...scope,action:"options",arrival:create.arrival,departure:create.departure,adults:30,children:1}),config,f)).status).toBe(400);
  expect((await handleReservationGroupRequest(request({...scope,action:"list",role:"propertyManager"}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns the scoped group register and preserves access denial",async()=>{
  const row={group_id:id,group_name:"Corporate group",channel:"corporate",currency:"SAR",initial_total_minor:46000,active_total_minor:46000,member_count:2,active_count:2,created_at:"2026-12-14T10:00:00Z"};
  const f=provider(Response.json([row]));
  const r=await handleReservationGroupRequest(request({...scope,action:"list"}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({items:[row]});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_list_reservation_groups",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId})}));
  expect((await handleReservationGroupRequest(request({...scope,action:"list"}),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});
