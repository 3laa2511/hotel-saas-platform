import {describe,it,expect,vi} from "vitest";
import {handleHousekeepingPerformanceRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)},day="2026-12-14";
const req=(body:unknown)=>new Request("https://hotel.example/api/reservation/housekeeping-performance",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const duration={attempts:1,solo_attempts:0,team_attempts:1,avg_solo_minutes:null,avg_team_elapsed_minutes:25};
const worker={...duration,worker_id:id(3),display_name:"Cleaner A",eligible_now:true,rooms:1,lead_attempts:1,first_inspected:1,first_passed:1,rework_attempts:0,pending_inspection:0,assigned_now:1,in_progress_now:0,inspection_now:0};
const report={businessDate:day,from:day,to:day,totals:{attempts:1,rooms:1,soloAttempts:0,teamAttempts:1,firstInspected:1,firstPassed:1,reworkAttempts:0,pendingInspection:0,approvedAttempts:1,queuedNow:0},workers:[worker,{...worker,worker_id:id(4),lead_attempts:0}],workerCount:2,roomTypes:[{...duration,room_type_id:id(6),type_code:"STD"}],roomTypeCount:1};
const query={...scope,from:day,to:day};
describe("housekeeping performance boundary",()=>{
 it("accepts shared team work without double counting the hotel",async()=>{
  const f=provider(Response.json(report));const r=await handleHousekeepingPerformanceRequest(req(query),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual(report);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_housekeeping_performance",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,from_day:day,to_day:day})}));
 });
 it("rejects incomplete, oversized and spoofed ranges",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const b of [{...query,from:null},{...query,from:"2024-01-01"},{...query,role:"propertyManager"}])expect((await handleHousekeepingPerformanceRequest(req(b),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects inconsistent inspection, duration and room-type evidence",async()=>{
  for(const b of [{...report,totals:{...report.totals,firstPassed:2}},{...report,workers:[{...worker,avg_solo_minutes:10}]},{...report,roomTypes:[],roomTypeCount:0},{...report,workers:[worker,worker]}])expect((await handleHousekeepingPerformanceRequest(req(query),config,provider(Response.json(b)))).status).toBe(503);
 });
 it("preserves permission denial",async()=>{
  expect((await handleHousekeepingPerformanceRequest(req(query),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});
