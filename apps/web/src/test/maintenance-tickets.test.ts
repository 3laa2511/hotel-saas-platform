import {describe,it,expect,vi} from "vitest";
import {handleMaintenanceRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/maintenance",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const block={...scope,action:"block",roomId:id(3),requestId:id(4),ticketId:id(6),expectedVersion:1,reason:"Fault requires isolation",blockTarget:"outOfOrder"};
describe("maintenance boundary",()=>{
 it("binds inventory suspension to an exact ticket and version",async()=>{
  const f=provider(Response.json(id(6)));
  const r=await handleMaintenanceRequest(request(block),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({ticketId:id(6)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_maintenance_action",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,r:id(3),req:id(4),expected_ticket:id(6),expected_version:1,op:"block",why:block.reason,severity:null,block_target:"outOfOrder"})}));
 });
 it("rejects role spoofing, invalid targets and stale versions",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...block,role:"propertyManager"},{...block,blockTarget:"active"},{...block,expectedVersion:0},{...block,reason:" "}])expect((await handleMaintenanceRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns worklist with scoped permissions and no guest identity",async()=>{
  const item={id:id(6),room_id:id(3),room_code:"101",inventory_status:"active",description:"Fault",severity:"urgent",status:"reported",inventory_block:null,version:1,updated_at:"2026-12-14T10:00:00Z",priority:0};
  const expected={items:[item],rooms:[],canManage:true,canControlInventory:false,ticketCount:1};
  const r=await handleMaintenanceRequest(request({...scope,action:"list"}),config,provider(Response.json({...expected,items:[{...item,guest_name:"hidden"}]})));
  expect(r.status).toBe(200);expect(await r.json()).toEqual(expected);
 });
 it("preserves authorization and conflicts and checks returned identity",async()=>{
  for(const status of [403,409])expect((await handleMaintenanceRequest(request(block),config,provider(Response.json({}, {status})))).status).toBe(status);
  expect((await handleMaintenanceRequest(request(block),config,provider(Response.json(id(99))))).status).toBe(503);
 });
});
