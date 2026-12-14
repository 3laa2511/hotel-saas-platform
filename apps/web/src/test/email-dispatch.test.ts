import {describe,it,expect,vi} from "vitest";
import {createResendBookingSender,dispatchOneEmail,type EmailDispatchStore} from "@/server/email-dispatch.server";
const jobId="10000000-0000-4000-8000-000000000001",token="20000000-0000-4000-8000-000000000001";
const lease={jobId,token};
const payload={companyId:"30000000-0000-4000-8000-000000000001",propertyId:"40000000-0000-4000-8000-000000000001",recipient:"customer@example.test",hotel:"Hotel",category:"booking" as const,kind:"dates_changed" as const,offerTitle:null,idempotencyKey:"hotel-email-"+jobId};
const config={apiKey:"re_test",from:"booking@example.test",accountUrl:"https://hotel.example/book",enabled:true};
function store(raw:unknown=payload){return {leaseOne:vi.fn<EmailDispatchStore["leaseOne"]>().mockResolvedValue(lease),begin:vi.fn<EmailDispatchStore["begin"]>().mockResolvedValue(raw),finish:vi.fn<EmailDispatchStore["finish"]>().mockResolvedValue(true)};}
describe("email dispatch boundary",()=>{
 it("does not call sender after a suppressed lease",async()=>{
  const s=store(null),send=vi.fn();
  expect(await dispatchOneEmail(s,send)).toBe("skipped");
  expect(send).not.toHaveBeenCalled();expect(s.finish).not.toHaveBeenCalled();
 });
 it("records acceptance once, with a stable idempotency key",async()=>{
  const s=store(),f=vi.fn<typeof fetch>().mockResolvedValue(Response.json({id:"provider-123"}));
  expect(await dispatchOneEmail(s,createResendBookingSender(config,f))).toBe("recorded");
  expect(f).toHaveBeenCalledTimes(1);
  expect(f).toHaveBeenCalledWith("https://api.resend.com/emails",expect.objectContaining({headers:expect.objectContaining({"Idempotency-Key":payload.idempotencyKey}),redirect:"error"}));
  expect(s.finish).toHaveBeenCalledWith(lease,{kind:"accepted",reference:"provider-123"});
  const body=JSON.parse(String(f.mock.calls[0]?.[1]?.body));
  expect(body.text).toContain("companyId="+payload.companyId+"&propertyId="+payload.propertyId);
  expect(body.text).not.toContain(jobId);
 });
 it("never retries an uncertain send or failed outcome persistence",async()=>{
  const s=store(),f=vi.fn<typeof fetch>().mockRejectedValue(new Error("private provider error"));
  s.finish.mockRejectedValue(new Error("database unavailable"));
  expect(await dispatchOneEmail(s,createResendBookingSender(config,f))).toBe("unconfirmed");
  expect(f).toHaveBeenCalledTimes(1);
  expect(s.finish).toHaveBeenCalledWith(lease,{kind:"ambiguous"});
 });
 it("distinguishes explicit throttling from ambiguous provider errors",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({name:"rate_limit_exceeded"},{status:429})).mockResolvedValueOnce(new Response(null,{status:503})).mockResolvedValueOnce(Response.json({bad:"response"}));
  const send=createResendBookingSender(config,f);
  expect(await send(payload)).toEqual({kind:"retryable_rejection"});
  expect(await send(payload)).toEqual({kind:"ambiguous"});
  expect(await send(payload)).toEqual({kind:"ambiguous"});
 });
 it("blocks marketing delivery and disabled or unsafe sender configuration",async()=>{
  const f=vi.fn<typeof fetch>();
  expect(()=>createResendBookingSender({...config,enabled:false},f)).toThrow();
  expect(()=>createResendBookingSender({...config,accountUrl:"http://hotel.example"},f)).toThrow();
  expect(await createResendBookingSender(config,f)({...payload,category:"offer",kind:"offer"})).toEqual({kind:"permanent_rejection"});
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects mismatched job keys before calling the provider",async()=>{
  const s=store({...payload,idempotencyKey:"hotel-email-"+token}),send=vi.fn();
  expect(await dispatchOneEmail(s,send)).toBe("recorded");
  expect(send).not.toHaveBeenCalled();
  expect(s.finish).toHaveBeenCalledWith(lease,{kind:"permanent_rejection"});
 });
});
