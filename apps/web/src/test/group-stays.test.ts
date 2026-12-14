import {describe,it,expect,vi} from "vitest";
import {handleGroupStayRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2),groupId:id(3),operation:"checkIn"};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/group-stays",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const member=(n:number)=>({reservation_id:id(n),allocation_id:id(n+10),room_id:id(n+20),room_code:String(n),guest_name:"Test",arrival:"2026-12-14",departure:"2026-12-16",state:"notArrived",blocker:null});
const quote={groupId:scope.groupId,operation:scope.operation,businessDate:"2026-12-14",ready:true,members:[member(6),member(7)]};
const apply={...scope,action:"apply",requestId:id(8),quote,reason:"Verified all guests",confirmed:true};
describe("group stay boundary",()=>{
 it("forwards the exact reviewed group and operation",async()=>{
  const f=provider(Response.json(id(9)));
  const r=await handleGroupStayRequest(request(apply),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({actionId:id(9)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_apply_group_stay_action",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,g:scope.groupId,op:scope.operation,req:id(8),accepted:quote,why:apply.reason,confirmed:true})}));
 });
 it("rejects blocked, duplicate, mismatched and unconfirmed group requests",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...apply,confirmed:false},{...apply,quote:{...quote,ready:false,members:[{...member(6),blocker:"notReady"},member(7)]}},{...apply,quote:{...quote,members:[member(6),member(6)]}},{...apply,quote:{...quote,groupId:id(99)}}])expect((await handleGroupStayRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns the readiness review and rejects inconsistent provider quotes",async()=>{
  const blocked={...quote,ready:false,members:[{...member(6),blocker:"notReady"},member(7)]};
  const r=await handleGroupStayRequest(request({...scope,action:"quote"}),config,provider(Response.json(blocked)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({quote:blocked});
  expect((await handleGroupStayRequest(request({...scope,action:"quote"}),config,provider(Response.json({...blocked,ready:true})))).status).toBe(503);
 });
 it("preserves authorization and conflict errors",async()=>{
  for(const status of [403,409])expect((await handleGroupStayRequest(request(apply),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
});
