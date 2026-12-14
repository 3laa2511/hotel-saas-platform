import {describe,it,expect,vi} from "vitest";
import {handleDailyRoomBoardRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/daily-room-board",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const day="2026-12-14";
const room={room_id:id(3),room_code:"101",room_type:"STD",inventory_status:"active",type_active:true,readiness:"ready",occupant_id:null,occupant_departure:null,booked_allocation_id:null,booked_reservation_id:null,booking_status:null,expired_hold:false,urgent_maintenance:false,scheduled_arrivals:0,scheduled_departures:0,state:"readyVacant",departure_review:false};
const board={businessDate:day,date:day,totals:{rooms:1,blocked:0,urgentReview:0,allocated:0,occupied:0,notReady:0,readyVacant:1,unallocated:0,actualOccupied:0,departureReview:0,scheduledArrivals:0,scheduledDepartures:0},items:[room],nextCursor:null};
describe("daily room board",()=>{
 it("loads the hotel's current date without trusting a browser timezone",async()=>{
  const f=provider(Response.json({...board,items:[{...room,guest_name:"hidden"}]}));
  const r=await handleDailyRoomBoardRequest(request({...scope,date:null,cursor:null}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual(board);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_daily_room_board",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,day:null,after_code:null,after_id:null})}));
 });
 it("forwards the selected date and keyset cursor",async()=>{
  const f=provider(Response.json(board));
  expect((await handleDailyRoomBoardRequest(request({...scope,date:day,cursor:{code:"100",id:id(4)}}),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_daily_room_board",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,day,after_code:"100",after_id:id(4)})}));
 });
 it("rejects malformed cursors and unexpected inputs",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...scope,date:null,cursor:{code:"101",id:id(3)}},{...scope,date:day,cursor:{code:"101"}},{...scope,date:day,cursor:null,role:"frontDesk"}])expect((await handleDailyRoomBoardRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects unreconciled totals, wrong dates and misleading cursors",async()=>{
  for(const b of [{...board,totals:{...board.totals,rooms:2}},{...board,date:"2026-12-15"},{...board,nextCursor:{code:"101",id:id(3)}}])expect((await handleDailyRoomBoardRequest(request({...scope,date:day,cursor:null}),config,provider(Response.json(b)))).status).toBe(503);
 });
 it("preserves permission denial",async()=>{
  expect((await handleDailyRoomBoardRequest(request({...scope,date:day,cursor:null}),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});
