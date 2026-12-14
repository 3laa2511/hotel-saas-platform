import {describe,it,expect,vi} from "vitest";
import {handleGroupDocumentRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2),groupId:id(3)};
const request=(body:unknown)=>new Request("https://hotel.example/api/reservation/group-documents",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"},body:JSON.stringify(body)});
const provider=(r:Response)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(r);
const quote={documentType:"operationalBilling",groupId:scope.groupId,kind:"initialDemand",initialDocumentId:null,groupName:"Group",propertyName:"Hotel",accountId:id(4),accountName:"Corporate",dueDate:"2027-01-14",currency:"SAR",totalMinor:46000,lines:[{postingId:id(6),reservationId:id(7),amountMinor:23000,occurredAt:"2026-12-14T10:00:00Z"},{postingId:id(8),reservationId:id(9),amountMinor:23000,occurredAt:"2026-12-14T10:00:00Z"}]};
describe("group billing documents API",()=>{
 it("returns the server quote or no pending documents",async()=>{
  const r=await handleGroupDocumentRequest(request({...scope,action:"quote"}),config,provider(Response.json(quote)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({quote});
  const empty=await handleGroupDocumentRequest(request({...scope,action:"quote"}),config,provider(Response.json(null)));
  expect(await empty.json()).toEqual({quote:null});
 });
 it("passes the accepted snapshot and stable issuance key",async()=>{
  const f=provider(Response.json(id(11)));
  const r=await handleGroupDocumentRequest(request({...scope,action:"issue",requestId:id(10),quote}),config,f);
  expect(r.status).toBe(200);expect(await r.json()).toEqual({documentId:id(11)});
  expect(f).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_issue_group_document",expect.objectContaining({body:JSON.stringify({c:scope.companyId,p:scope.propertyId,g:scope.groupId,req:id(10),accepted:quote})}));
 });
 it("rejects altered amounts, duplicate source postings and mismatched group",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const q of [{...quote,totalMinor:1},{...quote,lines:[quote.lines[0],quote.lines[0]]},{...quote,groupId:id(99)}])expect((await handleGroupDocumentRequest(request({...scope,action:"issue",requestId:id(10),quote:q}),config,f)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("checks the identity of an issued document",async()=>{
  const document={id:id(11),documentNo:1,issuedAt:"2026-12-14T10:00:00Z",snapshot:quote};
  const r=await handleGroupDocumentRequest(request({...scope,action:"read",documentId:id(11)}),config,provider(Response.json(document)));
  expect(r.status).toBe(200);expect(await r.json()).toEqual({document});
  expect((await handleGroupDocumentRequest(request({...scope,action:"read",documentId:id(12)}),config,provider(Response.json(document)))).status).toBe(503);
 });
 it("preserves finance scope denial and conflict errors",async()=>{
  for(const status of [403,409])expect((await handleGroupDocumentRequest(request({...scope,action:"issue",requestId:id(10),quote}),config,provider(Response.json({}, {status})))).status).toBe(status);
 });
});
