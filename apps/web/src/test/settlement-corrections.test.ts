import {describe,it,expect,vi} from "vitest";
import {handleSettlementCorrectionRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2)},reservationId=id(3);
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/settlement-corrections",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const submit={...scope,action:"request",reservationId,entryId:id(4),requestId:id(6),reason:"Incorrect recording"};
describe("settlement correction boundary",()=>{
 it("forwards scoped correction with stable request key",async()=>{
  const f=provider(Response.json(id(7)));
  const r=await handleSettlementCorrectionRequest(request(submit),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({correctionId:id(7)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_request_settlement_correction",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,res:reservationId,eid:id(4),req:id(6),why:submit.reason})}));
 });
 it("rejects spoofed approvers and amounts and blank reasons",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...submit,amountMinor:100},{...submit,approvedBy:id(5)},{...submit,reason:" "}])expect((await handleSettlementCorrectionRequest(request(body),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns scoped history without leaking extra fields",async()=>{
  const register={reservationId,entries:[],requests:[]};
  const r=await handleSettlementCorrectionRequest(request({...scope,action:"list",reservationId}),config,provider(Response.json({...register,private_note:"hidden"})));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({register});
  expect((await handleSettlementCorrectionRequest(request({...scope,action:"list",reservationId}),config,provider(Response.json({...register,reservationId:id(99)})))).status).toBe(503);
 });
 it("preserves independent approval denial and validates decision identity",async()=>{
  const decision={...scope,action:"decide",correctionId:id(7),decision:"approved",reason:"Evidence verified"};
  for(const status of [403,409])expect((await handleSettlementCorrectionRequest(request(decision),config,provider(Response.json({}, {status})))).status).toBe(status);
  expect((await handleSettlementCorrectionRequest(request(decision),config,provider(Response.json(id(7))))).status).toBe(200);
  expect((await handleSettlementCorrectionRequest(request(decision),config,provider(Response.json(id(99))))).status).toBe(503);
 });
});
