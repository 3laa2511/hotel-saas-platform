import {describe,it,expect,vi} from "vitest";
import {handleTokenExchange,handleInvitedSignup} from "@/server/identity.server";
const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const userId="00000000-0000-4000-8000-000000000001";
const user={id:userId,is_anonymous:false};
const issued={access_token:"aaa.bbb.ccc",refresh_token:"rotated_token",expires_in:3600,token_type:"bearer",user};
const login={email:"user@example.test",password:" demo password "};
const req=(body:unknown,headers:Record<string,string>={})=>new Request("https://hotel.example/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json",...headers},body:JSON.stringify(body)});
const provider=(bound=true)=>vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(issued)).mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(bound));
describe("guarded token exchange",()=>{
 it("is disabled by default in the absence of explicit enablement",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleTokenExchange(req(login),"password",config,f,false)).status).toBe(503);
  expect(f).not.toHaveBeenCalled();
 });
 it("returns only a validated token pair after verifying user and session",async()=>{
  const f=provider();
  const r=await handleTokenExchange(req(login),"password",config,f,true);
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual({userId,accessToken:issued.access_token,refreshToken:issued.refresh_token,expiresIn:3600,tokenType:"bearer"});
  expect(r.headers.get("cache-control")).toContain("no-store");
  expect(r.headers.has("set-cookie")).toBe(false);
  expect(f).toHaveBeenNthCalledWith(1,config.url+"/auth/v1/token?grant_type=password",expect.objectContaining({method:"POST",body:JSON.stringify(login),redirect:"error"}));
  expect(f).toHaveBeenNthCalledWith(3,config.url+"/rest/v1/rpc/hotel_current_session_exists",expect.objectContaining({headers:expect.objectContaining({Authorization:"Bearer "+issued.access_token})}));
 });
 it("rotates the refresh token using only the submitted refresh credential",async()=>{
  const f=provider();
  const r=await handleTokenExchange(req({refreshToken:"old_token"}),"refresh_token",config,f,true);
  expect(r.status).toBe(200);
  expect((await r.json()).refreshToken).toBe("rotated_token");
  expect(f).toHaveBeenNthCalledWith(1,config.url+"/auth/v1/token?grant_type=refresh_token",expect.objectContaining({body:JSON.stringify({refresh_token:"old_token"})}));
 });
 it("rejects role injection and malformed credential bodies",async()=>{
  const f=vi.fn<typeof fetch>();
  for(const value of [{...login,role:"platformSuperAdmin"},{email:"not-email",password:"x"},{email:login.email,password:""},null]){
   expect((await handleTokenExchange(req(value),"password",config,f,true)).status).toBe(400);
  }
  expect((await handleTokenExchange(req({refreshToken:"old token"}),"refresh_token",config,f,true)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
 });
 it("rejects cross-origin, non-JSON and oversized requests before contacting Auth",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleTokenExchange(req(login,{Origin:"https://foreign.example"}),"password",config,f,true)).status).toBe(403);
  expect((await handleTokenExchange(req(login,{"Content-Type":"text/plain"}),"password",config,f,true)).status).toBe(415);
  expect((await handleTokenExchange(req(login,{"Content-Length":"17000"}),"password",config,f,true)).status).toBe(413);
  expect((await handleTokenExchange(req({...login,password:"a".repeat(17000)}),"password",config,f,true)).status).toBe(413);
  expect(f).not.toHaveBeenCalled();
 });
 it("normalizes credential failures and respects upstream rate limits",async()=>{
  for(const status of [400,401,403,422,429,500]){
   const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({message:"private provider detail"},{status}));
   const r=await handleTokenExchange(req(login),"password",config,f,true);
   expect(r.status).toBe(status===429?429:status===500?503:401);
   expect(await r.json()).toEqual({error:status===429?"try_again_later":status===500?"identity_unavailable":"authentication_required"});
   expect(f).toHaveBeenCalledTimes(1);
  }
 });
 it("denies invalid provider responses, mismatched identity and removed sessions",async()=>{
  const invalid=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({...issued,expires_in:0}));
  expect((await handleTokenExchange(req(login),"password",config,invalid,true)).status).toBe(503);
  const mismatch=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(issued)).mockResolvedValueOnce(Response.json({...user,id:"00000000-0000-4000-8000-000000000002"}));
  expect((await handleTokenExchange(req(login),"password",config,mismatch,true)).status).toBe(401);
  const revoked=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(issued)).mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json(false));
  expect((await handleTokenExchange(req(login),"password",config,revoked,true)).status).toBe(401);
 });
 it("bounds slow provider calls and fails closed on an ambiguous Auth timeout",async()=>{
  const timeout=vi.spyOn(AbortSignal,"timeout");
  try{
   const f=vi.fn<typeof fetch>().mockRejectedValueOnce(new DOMException("timed out","TimeoutError"));
   const r=await handleTokenExchange(req(login),"password",config,f,true);
   expect(timeout).toHaveBeenCalledWith(15_000);
   expect(f.mock.calls[0]?.[1]?.signal).toBe(timeout.mock.results[0]?.value);
   expect(f).toHaveBeenCalledTimes(1);
   expect(r.status).toBe(503);
   expect(r.headers.get("cache-control")).toContain("no-store");
   expect(await r.json()).toEqual({error:"identity_unavailable"});
  } finally {timeout.mockRestore()}
 });
 it("does not retry uncertain refresh exchanges or expose provider exceptions",async()=>{
  const f=vi.fn<typeof fetch>().mockRejectedValueOnce(new Error("private provider failure"));
  const r=await handleTokenExchange(req({refreshToken:"old_token"}),"refresh_token",config,f,true);
  expect(r.status).toBe(503);
  expect(await r.json()).toEqual({error:"identity_unavailable"});
  expect(f).toHaveBeenCalledTimes(1);
 });
});

describe("invited staff signup",()=>{
 const body={email:"worker@example.test",password:"A longer password",invitationId:userId,code:"a".repeat(64)};
 it("requires explicit enablement and valid invitation proof before Auth",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleInvitedSignup(req(body),config,f,false)).status).toBe(503);
  expect((await handleInvitedSignup(req({...body,role:"hrManager"}),config,f,true)).status).toBe(400);
  expect(f).not.toHaveBeenCalled();
  const g=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(false));
  expect((await handleInvitedSignup(req(body),config,g,true)).status).toBe(409);
  expect(g).toHaveBeenCalledTimes(1);
 });
 it("returns confirmation only; never forwards invitation or role to Auth",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json({id:userId,email:body.email}));
  const r=await handleInvitedSignup(req(body),config,f,true);
  expect(r.status).toBe(202);expect(await r.json()).toEqual({confirmationRequired:true});
  expect(f).toHaveBeenNthCalledWith(1,config.url+"/rest/v1/rpc/hotel_staff_signup_allowed",expect.objectContaining({body:JSON.stringify({inv:userId,secret:body.code,email:body.email})}));
  expect(f).toHaveBeenNthCalledWith(2,config.url+"/auth/v1/signup",expect.objectContaining({body:JSON.stringify({email:body.email,password:body.password})}));
 });
 it("fails closed for provider auto-confirmation or a returned token",async()=>{
  const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json({id:userId,email:body.email,access_token:"aaa.bbb.ccc"}));
  expect((await handleInvitedSignup(req(body),config,f,true)).status).toBe(503);
 });
});

describe("hotel sign in",()=>{
 it("binds the trimmed hotel code before returning a session",async()=>{
  const f=provider();
  expect((await handleTokenExchange(req({...login,branch:" east "}),"password",config,f,true)).status).toBe(200);
  expect(f.mock.calls[3]?.[1]?.body).toEqual(JSON.stringify({branch:"east",renew:false}));
 });
 it("ends the new session on branch denial and never returns tokens",async()=>{
  const f=provider(false).mockResolvedValueOnce(new Response(null,{status:204}));
  const r=await handleTokenExchange(req({...login,branch:"west"}),"password",config,f,true);
  expect(r.status).toBe(401);
  expect(await r.json()).toEqual({error:"authentication_required"});
  expect(f.mock.calls[4]?.[0]).toContain("/logout?scope=local");
 });
 it("resolves aliases privately without giving the resolver a password",async()=>{
  vi.stubEnv("HOTEL_LOGIN_LOOKUP_KEY","x".repeat(64));
  try{
   const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(login.email))
    .mockResolvedValueOnce(Response.json(issued)).mockResolvedValueOnce(Response.json(user))
    .mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(true));
   const r=await handleTokenExchange(req({...login,email:"user",branch:"east"}),"password",config,f,true);
   expect(r.status).toBe(200);
   expect(f.mock.calls[0]?.[1]?.body).not.toContain("password");
   expect(f.mock.calls[1]?.[1]?.body).toEqual(JSON.stringify(login));
   expect(await r.text()).not.toContain(login.email);
  }finally{vi.unstubAllEnvs()}
 });
});

describe("Supabase portal binding",()=>{
 const live={...config,enforcePortal:true};
 it("sends only credentials to Auth and binds the portal after branch validation",async()=>{
  const f=provider().mockResolvedValueOnce(Response.json("platform"));
  const response=await handleTokenExchange(req({...login,email:"owner@hotel.com",portal:"platform"}),"password",live,f,true);
  expect((await response.json()).audience).toBe("platform");
  expect(JSON.parse(String(f.mock.calls[0]?.[1]?.body))).toEqual({...login,email:"owner@hotel.com"});
  expect(f).toHaveBeenNthCalledWith(5,config.url+"/rest/v1/rpc/hotel_portal_session",expect.objectContaining({body:'{"requested":"platform"}'}));
 });
 it("restores the bound audience without requesting a new one",async()=>{
  const f=provider().mockResolvedValueOnce(Response.json("guest"));
  const response=await handleTokenExchange(req({refreshToken:"old_token"}),"refresh_token",live,f,true);
  expect((await response.json()).audience).toBe("guest");
  expect(f.mock.calls[4]?.[1]?.body).toBe('{"requested":null}');
 });
 it("denies an unbound or mismatched session and logs it out",async()=>{
  for(const value of [null,"staff"]){
   const f=provider().mockResolvedValueOnce(Response.json(value)).mockResolvedValueOnce(new Response(null,{status:204}));
   expect((await handleTokenExchange(req({...login,email:"owner@hotel.com",portal:"platform"}),"password",live,f,true)).status).toBe(403);
   expect(f.mock.calls[5]?.[0]).toContain("/auth/v1/logout");
  }
 });
 it("rejects missing portals and test addresses before Auth",async()=>{
  const f=vi.fn<typeof fetch>();
  expect((await handleTokenExchange(req(login),"password",live,f,true)).status).toBe(400);
  expect((await handleTokenExchange(req({...login,portal:"guest"}),"password",live,f,true)).status).toBe(401);
  expect(f).not.toHaveBeenCalled();
 });
});
