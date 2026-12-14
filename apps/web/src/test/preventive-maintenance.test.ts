import {describe,it,expect,vi} from "vitest";
import {handlePreventiveMaintenanceRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)},day="2026-12-14";
const req=(body:unknown)=>new Request("https://hotel.example/api/reservation/preventive-maintenance",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const asset={id:id(3),code:"AC-101",name:"Room AC",category:"hvac",room_id:id(6),room_code:"101",interval_days:30,next_due:day,version:1,last_result:null,order_id:null,order_status:null,state:"dueSoon"};
const list={businessDate:day,items:[asset],totals:{assets:1,needsRepair:0,overdue:0,dueSoon:1,scheduled:0},rooms:[{id:id(6),code:"101"}],workers:[{user_id:id(7),display_name:"Technician A"}]};
const register={...scope,action:"register",roomId:id(6),requestId:id(4),code:"AC-101",name:"Room AC",category:"hvac",intervalDays:30,firstDue:day};
const inspect={...scope,action:"inspect",assetId:id(3),requestId:id(4),expectedVersion:1,result:"needsRepair",notes:"Weak cooling",kind:"external",workerId:null,provider:"Vendor",technician:"Tech"};
describe("preventive maintenance boundary",()=>{
 it("loads scoped assets and consistent due counts",async()=>{
  const f=provider(Response.json(list)),r=await handlePreventiveMaintenanceRequest(req({...scope,action:"list"}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual(list);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_preventive_worklist",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId})}));
 });
 it("records a reviewed asset and external inspection",async()=>{
  const f=provider(Response.json(id(3)));
  expect((await handlePreventiveMaintenanceRequest(req(register),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_register_preventive_asset",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,r:id(6),req:id(4),asset_code:"AC-101",asset_name:"Room AC",category:"hvac",interval_days:30,first_due:day})}));
  const g=provider(Response.json(id(8)));
  expect((await handlePreventiveMaintenanceRequest(req(inspect),config,g)).status).toBe(200);
  expect(g).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_preventive_inspection",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,asset:id(3),req:id(4),expected_version:1,outcome:"needsRepair",notes:"Weak cooling",kind:"external",worker:null,provider:"Vendor",technician:"Tech"})}));
 });
 it("rejects ambiguous performer, invalid interval or forged actor",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const b of [{...inspect,workerId:id(7)},{...inspect,kind:"internal"},{...register,intervalDays:366},{...inspect,actor:id(9)}])expect((await handlePreventiveMaintenanceRequest(req(b),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects mismatched status and history scope",async()=>{
  for(const b of [{...list,totals:{...list.totals,assets:2}},{...list,items:[{...asset,state:"scheduled"}]}])expect((await handlePreventiveMaintenanceRequest(req({...scope,action:"list"}),config,provider(Response.json(b)))).status).toBe(503);
  const h={assetId:id(3),items:[],inspectionCount:0,orders:[],orderCount:0},q={...scope,action:"history",assetId:id(3)};
  expect((await handlePreventiveMaintenanceRequest(req(q),config,provider(Response.json(h)))).status).toBe(200);
  expect((await handlePreventiveMaintenanceRequest(req(q),config,provider(Response.json({...h,assetId:id(9)})))).status).toBe(503);
 });
 it("preserves permission denial",async()=>{
  expect((await handlePreventiveMaintenanceRequest(req(inspect),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});

describe("preventive repair lifecycle boundary",()=>{
 const repair={...scope,action:"repair",assetId:id(3),orderId:id(9),requestId:id(4),notes:"Replaced part",kind:"external",workerId:null,provider:"Vendor",technician:"Tech"};
 it("records repair for the exact order and authenticated scope",async()=>{
  const f=provider(Response.json(id(9)));const r=await handlePreventiveMaintenanceRequest(req(repair),config,f);
  expect(r.status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_preventive_repair",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,asset:id(3),repair_order:id(9),req:id(4),notes:"Replaced part",kind:"external",worker:null,provider:"Vendor",technician:"Tech"})}));
  expect((await handlePreventiveMaintenanceRequest(req(repair),config,provider(Response.json(id(8))))).status).toBe(503);
 });
 it("rejects an unlinked fault or an unexpected actor",async()=>{
  const q={...scope,action:"list"};const faulty={...list,totals:{assets:1,needsRepair:1,overdue:0,dueSoon:0,scheduled:0},items:[{...asset,last_result:"needsRepair",state:"needsRepair"}]};
  expect((await handlePreventiveMaintenanceRequest(req(q),config,provider(Response.json(faulty)))).status).toBe(503);
  const linked={...faulty,items:[{...faulty.items[0],order_id:id(9),order_status:"repaired"}]};
  expect((await handlePreventiveMaintenanceRequest(req(q),config,provider(Response.json(linked)))).status).toBe(200);
  const f=vi.fn<typeof fetch>();expect((await handlePreventiveMaintenanceRequest(req({...repair,actor:id(5)}),config,f)).status).toBe(400);expect(f).not.toHaveBeenCalled();
 });
});
