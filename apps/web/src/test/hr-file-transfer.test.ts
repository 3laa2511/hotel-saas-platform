import {describe,it,expect,vi} from "vitest";
import {handleHrFileRequest} from "@/server/identity.server";
const id=(n:number)=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0"),config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"},scope={companyId:id(1),propertyId:id(2),itemId:id(3)};
const headers={"Content-Type":"application/json",Authorization:"Bearer abc.def.ghi"};
const req=(mode:string,body:object)=>new Request("https://hotel.example/api/reservation/workforce?file="+mode,{method:"POST",headers,body:JSON.stringify(body)});
const provider=()=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:id(5),is_anonymous:false})).mockResolvedValueOnce(Response.json(true));
describe("private HR files",()=>{
 it("is disabled by default and never serves unauthorized files",async()=>{
  const f=vi.fn<typeof fetch>();expect((await handleHrFileRequest(req("download",scope),config,f,false)).status).toBe(503);expect(f).not.toHaveBeenCalled();
  const g=provider().mockResolvedValueOnce(new Response(null,{status:403}));expect((await handleHrFileRequest(req("download",scope),config,g,true)).status).toBe(403);expect(g).toHaveBeenCalledTimes(3);
 });
 it("verifies digest and only returns attachment responses",async()=>{
  const bytes=new TextEncoder().encode("%PDF-example"),sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
  const grant={id:scope.itemId,size:bytes.length,sha256};
  const f=provider().mockResolvedValueOnce(Response.json(grant)).mockResolvedValueOnce(new Response(bytes));
  const result=await handleHrFileRequest(req("download",scope),config,f,true);
  expect(result.status).toBe(200);expect(result.headers.get("content-disposition")).toContain("attachment");expect(result.headers.get("cache-control")).toContain("no-store");expect(await result.text()).toBe("%PDF-example");
  const g=provider().mockResolvedValueOnce(Response.json({...grant,sha256:"a".repeat(64)})).mockResolvedValueOnce(new Response(bytes));expect((await handleHrFileRequest(req("download",scope),config,g,true)).status).toBe(503);
 });
 it("uploads only matching bounded PDF bytes and queues the exact file",async()=>{
  const bytes=new TextEncoder().encode("%PDF-example"),sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
  const make=()=>new Request("https://hotel.example/api/reservation/workforce?"+new URLSearchParams({file:"upload",...scope}),{method:"POST",headers:{...headers,"Content-Type":"application/pdf"},body:bytes});
  const f=provider().mockResolvedValueOnce(Response.json({id:scope.itemId,size:bytes.length,sha256})).mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(Response.json(scope.itemId));
  expect((await handleHrFileRequest(make(),config,f,true)).status).toBe(200);
  expect(f).toHaveBeenNthCalledWith(4,config.url+"/storage/v1/object/hotel-hr-private-v1/"+scope.itemId+".pdf",expect.objectContaining({headers:expect.objectContaining({"x-upsert":"false"})}));
  const g=provider().mockResolvedValueOnce(Response.json({id:scope.itemId,size:bytes.length,sha256:"a".repeat(64)}));expect((await handleHrFileRequest(make(),config,g,true)).status).toBe(400);expect(g).toHaveBeenCalledTimes(3);
 });
});
