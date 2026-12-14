import {describe,it,expect,vi} from "vitest";
import {handleReservationSettlementRequest} from "@/server/identity.server";
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const scope={companyId:"10000000-0000-4000-8000-000000000001",propertyId:"20000000-0000-4000-8000-000000000001",reservationId:"30000000-0000-4000-8000-000000000001"};
const requestId="40000000-0000-4000-8000-000000000001";
const user={id:"50000000-0000-4000-8000-000000000001",is_anonymous:false};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/settlements",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const entry={...scope,action:"record",requestId,kind:"receipt",amountMinor:11500,currency:"SAR",method:"cash",reference:"receipt-2"};
describe("reservation settlement API",()=>{
 it("returns recorded balance only without payment references",async()=>{
  const summary={currency:"SAR",totalMinor:34500,recordedReceiptsMinor:23000,recordedRefundsMinor:0,recordedNetMinor:23000,dueMinor:11500,creditMinor:0,reviewRequired:false};
  const r=await handleReservationSettlementRequest(request({...scope,action:"summary"}),config,provider(Response.json({...summary,external_reference:"private"})));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({summary});
 });
 it("forwards exact external settlement evidence to the database",async()=>{
  const f=provider(Response.json(requestId));
  expect((await handleReservationSettlementRequest(request(entry),config,f)).status).toBe(200);
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_record_reservation_settlement",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,res:scope.reservationId,req:requestId,entry_kind:"receipt",amount:11500,entry_currency:"SAR",entry_method:"cash",reference:"receipt-2"})}));
 });
 it("rejects invalid amounts and spoofed actors",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const body of [{...entry,amountMinor:-1},{...entry,amountMinor:1.5},{...entry,recordedBy:user.id}]){
   expect((await handleReservationSettlementRequest(request(body),config,f)).status).toBe(400);
  }
  expect(f).not.toHaveBeenCalled();
 });
 it("does not bypass finance authorization or balance limits",async()=>{
  expect((await handleReservationSettlementRequest(request(entry),config,provider(Response.json({}, {status:403})))).status).toBe(403);
  expect((await handleReservationSettlementRequest(request(entry),config,provider(Response.json({}, {status:400})))).status).toBe(409);
 });
});

describe("finance worklist",()=>{
 it("returns scoped balances without recipient or reference data",async()=>{
  const summary={currency:"SAR",totalMinor:34500,recordedReceiptsMinor:23000,recordedRefundsMinor:0,recordedNetMinor:23000,dueMinor:11500,creditMinor:0,reviewRequired:false};
  const item={reservation_id:scope.reservationId,arrival:"2027-01-01",departure:"2027-01-04",status:"confirmed",summary};
  const {reservationId:unused,...property}=scope;
  const f=provider(Response.json([{...item,external_reference:"private",guest_email:"private@example.test"}]));
  const r=await handleReservationSettlementRequest(request({...property,action:"worklist"}),config,f);
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual({items:[item]});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_finance_settlement_worklist",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId})}));
 });
 it("denies worklist access and rejects caller-supplied finance roles",async()=>{
  const {reservationId:unused,...property}=scope;
  expect((await handleReservationSettlementRequest(request({...property,action:"worklist"}),config,provider(Response.json({}, {status:403})))).status).toBe(403);
  const f=vi.fn<typeof fetch>();
  expect((await handleReservationSettlementRequest(request({...property,action:"worklist",role:"financeDirector"}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
});

describe("reservation financial statement",()=>{
 it("returns reconciled source postings without internal evidence references",async()=>{
  const summary={currency:"SAR",totalMinor:34500,recordedReceiptsMinor:23000,recordedRefundsMinor:0,recordedNetMinor:23000,dueMinor:11500,creditMinor:0,reviewRequired:false};
  const posting={id:requestId,source_kind:"date_adjustment",amount_minor:11500,currency:"SAR",occurred_at:"2026-12-14T10:00:00Z",debit_account:"booking_receivable",credit_account:"contracted_stay"};
  const statement={documentType:"reservation_statement",summary,ledgerNetMinor:11500,reconciled:true,truncated:false,postings:[posting]};
  const f=provider(Response.json({...statement,postings:[{...posting,external_reference:"private"}]}));
  const r=await handleReservationSettlementRequest(request({...scope,action:"statement"}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({statement});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_reservation_financial_statement",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,res:scope.reservationId})}));
 });
 it("keeps a negative booking balance and reports discrepancies",async()=>{
  const summary={currency:"SAR",totalMinor:23000,recordedReceiptsMinor:34500,recordedRefundsMinor:0,recordedNetMinor:34500,dueMinor:0,creditMinor:11500,reviewRequired:false};
  const r=await handleReservationSettlementRequest(request({...scope,action:"statement"}),config,provider(Response.json({documentType:"reservation_statement",summary,ledgerNetMinor:-11500,reconciled:false,truncated:false,postings:[]})));
  expect(r.status).toBe(200);
  expect((await r.json()).statement.reconciled).toBe(false);
 });
 it("denies unauthorized statement access",async()=>{
  expect((await handleReservationSettlementRequest(request({...scope,action:"statement"}),config,provider(Response.json({}, {status:403})))).status).toBe(403);
 });
});
