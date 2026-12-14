import {describe,it,expect,vi} from "vitest";
import {handleInHouseMoveRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2),reservationId:id(3),allocationId:id(4)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/in-house-moves",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const move={...scope,action:"move",targetRoomId:id(6),effectiveDate:"2026-12-14",requestId:id(7),reason:"Guest relocated",confirmed:true};
describe("in-house move boundary",()=>{
 it("forwards confirmed transfer with expected allocation and date",async()=>{
  const f=provider(Response.json(id(8)));
  const r=await handleInHouseMoveRequest(request(move),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({moveId:id(8)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_move_in_house_room",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,res:scope.reservationId,expected_alloc:scope.allocationId,target:id(6),expected_date:move.effectiveDate,req:id(7),why:move.reason,confirmed:true})}));
 });
 it("rejects unconfirmed moves, forged price or role and blank reasons",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...move,confirmed:false},{...move,totalMinor:0},{...move,role:"frontDesk"},{...move,reason:" "}])expect((await handleInHouseMoveRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("validates scoped options without hidden data",async()=>{
  const options={reservationId:scope.reservationId,allocationId:scope.allocationId,effectiveDate:"2026-12-14",departure:"2026-12-15",items:[{room_id:id(6),room_code:"104"}]};
  const r=await handleInHouseMoveRequest(request({...scope,action:"options"}),config,provider(Response.json({...options,items:[{...options.items[0],guest_name:"hidden"}]})));
  expect(r.status).toBe(200);expect(await r.json()).toEqual(options);
  expect((await handleInHouseMoveRequest(request({...scope,action:"options"}),config,provider(Response.json({...options,allocationId:id(99)})))).status).toBe(503);
 });
 it("preserves scope denial and inventory conflicts",async()=>{
  for(const status of [403,409])expect((await handleInHouseMoveRequest(request(move),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
});
