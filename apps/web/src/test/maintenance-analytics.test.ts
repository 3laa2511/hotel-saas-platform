import {describe,it,expect,vi} from "vitest";
import {handleMaintenanceAnalyticsRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/maintenance-analytics",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const day="2026-12-14";
const report={businessDate:day,from:day,to:day,totals:{reported:2,repaired:1,closed:1,unrepairedNow:1,awaitingApprovalNow:0,avgResolutionMinutes:120,avgWorkMinutes:90,resolutionSamples:1,workSamples:1},categories:[{category:"hvac",reported:2,repaired:1,closed:1,unrepaired_now:1,awaiting_approval_now:0,avg_resolution_minutes:120,avg_work_minutes:90,resolution_samples:1,work_samples:1}],repeated:[],repeatCount:0,unclassified:[],unclassifiedCount:0};
const query={...scope,action:"report",from:day,to:day};
const classify={...scope,action:"classify",ticketId:id(3),requestId:id(4),category:"hvac",reason:"Verified"};
describe("maintenance analytics boundary",()=>{
 it("loads scoped analytics",async()=>{
  const f=provider(Response.json(report));
  const r=await handleMaintenanceAnalyticsRequest(request(query),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual(report);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_maintenance_analytics",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,from_day:day,to_day:day})}));
 });
 it("binds the classification to a stable request and exact ticket",async()=>{
  const f=provider(Response.json(id(3)));
  expect((await handleMaintenanceAnalyticsRequest(request(classify),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_classify_maintenance_fault",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,ticket:id(3),req:id(4),category:"hvac",why:"Verified"})}));
 });
 it("rejects invalid categories, partial periods and spoofed roles",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const b of [{...classify,category:"unknown"},{...classify,role:"propertyManager"},{...query,from:null},{...query,from:"2024-01-01"}])expect((await handleMaintenanceAnalyticsRequest(request(b),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects inconsistent metric counts and missing sample evidence",async()=>{
  for(const b of [{...report,totals:{...report.totals,reported:3}},{...report,totals:{...report.totals,resolutionSamples:0}},{...report,from:"2026-12-13"}])expect((await handleMaintenanceAnalyticsRequest(request(query),config,provider(Response.json(b)))).status).toBe(503);
 });
 it("preserves denial and checks returned ticket identity",async()=>{
  expect((await handleMaintenanceAnalyticsRequest(request(classify),config,provider(Response.json({}, {status:403})))).status).toBe(403);
  expect((await handleMaintenanceAnalyticsRequest(request(classify),config,provider(Response.json(id(9))))).status).toBe(503);
 });
});
