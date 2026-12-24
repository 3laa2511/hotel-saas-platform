import { describe, it, expect, vi } from "vitest";
import { handleIdentityRequest, handleLogoutRequest } from "@/server/identity.server";

const config={url:"https://hoteltest.supabase.co",publishableKey:"sb_publishable_test"};
const token="abc.def.ghi";
const userId="00000000-0000-4000-8000-000000000001";
const companyId="10000000-0000-4000-8000-000000000001";
const propertyId="20000000-0000-4000-8000-000000000001";
const scope="?companyId="+companyId+"&propertyId="+propertyId;
function request(query="",authorization="Bearer "+token) {
  return new Request("https://hotel.example/api/auth/session"+query,{headers:{authorization}});
}
function provider(general:unknown=[],limited:unknown=[]) {
  return vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:userId,is_anonymous:false,user_metadata:{role:"platformSuperAdmin"}})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json("management")).mockResolvedValueOnce(Response.json(general)).mockResolvedValueOnce(Response.json("management")).mockResolvedValueOnce(Response.json(limited));
}
describe("server identity boundary",()=>{
  it("rejects missing or malformed credentials before contacting provider",async()=>{
    const fetcher=vi.fn<typeof fetch>();
    for(const auth of ["","Basic abc","Bearer abc","Bearer abc.def.ghi, Bearer x.y.z"]) expect((await handleIdentityRequest(request("",auth),config,fetcher)).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("verifies user remotely and never returns claims or tokens",async()=>{
    const fetcher=provider();
    const response=await handleIdentityRequest(request(),config,fetcher);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({userId});
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenCalledWith(config.url+"/auth/v1/user",expect.objectContaining({headers:expect.objectContaining({Authorization:"Bearer "+token,apikey:config.publishableKey}),redirect:"error"}));
  });
  it("fails closed on rejected credentials and anonymous users",async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null,{status:401})).mockResolvedValueOnce(Response.json({id:userId,is_anonymous:true}));
    expect((await handleIdentityRequest(request(),config,fetcher)).status).toBe(401);
    expect((await handleIdentityRequest(request(),config,fetcher)).status).toBe(401);
  });
  it("requires both valid scope identifiers and rejects duplicate query values",async()=>{
    const fetcher=vi.fn<typeof fetch>();
    for(const q of ["?companyId="+companyId,"?companyId=no&propertyId=no",scope+"&propertyId="+propertyId]) expect((await handleIdentityRequest(request(q),config,fetcher)).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("resolves separate role scopes with the same verified user token",async()=>{
    const general=[{role:"propertyManager",scope_kind:"property",scope_id:propertyId}];
    const limited=[{role:"employee",scope_kind:"self",scope_id:userId}];
    const fetcher=provider(general,limited);
    const response=await handleIdentityRequest(request(scope),config,fetcher);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({userId,companyId,propertyId,generalRoles:general,limitedRoles:limited});
    for(const path of ["hotel_effective_property_roles","hotel_effective_limited_roles"]) expect(fetcher).toHaveBeenCalledWith(config.url+"/rest/v1/rpc/"+path,expect.objectContaining({method:"POST",body:JSON.stringify({requested_company:companyId,requested_property:propertyId}),headers:expect.objectContaining({Authorization:"Bearer "+token})}));
  });
  it("denies absent grants and invalid role/scope combinations",async()=>{
    expect((await handleIdentityRequest(request(scope),config,provider())).status).toBe(403);
    expect((await handleIdentityRequest(request(scope),config,provider([{role:"employee",scope_kind:"property",scope_id:propertyId}]))).status).toBe(503);
    expect((await handleIdentityRequest(request(scope),config,provider([],[{role:"platformSuperAdmin",scope_kind:"owner",scope_id:propertyId}]))).status).toBe(503);
  });
  it("rejects unsafe configuration and upstream failure without leaking details",async()=>{
    const fetcher=vi.fn<typeof fetch>();
    for(const unsafe of [{...config,url:"https://attacker.example"},{...config,publishableKey:"sb_secret_do_not_use"},{...config,url:config.url+"/other"}]) expect((await handleIdentityRequest(request(),unsafe,fetcher)).status).toBe(503);
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockRejectedValueOnce(new Error("private provider failure"));
    const response=await handleIdentityRequest(request(),config,fetcher);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({error:"identity_unavailable"});
  });
  it("does not cache identity or roles across requests",async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:userId,is_anonymous:false})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(new Response(null,{status:401}));
    expect((await handleIdentityRequest(request(),config,fetcher)).status).toBe(200);
    expect((await handleIdentityRequest(request(),config,fetcher)).status).toBe(401);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
});

describe("session liveness gate",()=>{
  it("rejects removed sessions even when Auth still accepts the access token",async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:userId,is_anonymous:false})).mockResolvedValueOnce(Response.json(false));
    const response=await handleIdentityRequest(request(scope),config,fetcher);
    expect(response.status).toBe(401);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenLastCalledWith(config.url+"/rest/v1/rpc/hotel_current_session_exists",expect.objectContaining({method:"POST",body:"{}",headers:expect.objectContaining({Authorization:"Bearer "+token})}));
  });
  it("fails closed on malformed or unavailable session checks",async()=>{
    for(const result of [Response.json(null),Response.json("true"),new Response(null,{status:500})]){
      const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({id:userId,is_anonymous:false})).mockResolvedValueOnce(result);
      const response=await handleIdentityRequest(request(scope),config,fetcher);
      expect(response.status).toBe(503);
      expect(fetcher).toHaveBeenCalledTimes(2);
    }
  });
});

describe("current-session logout",()=>{
  const logout=(authorization="Bearer "+token)=>new Request("https://hotel.example/api/auth/logout?scope=global&userId="+companyId,{method:"POST",headers:{authorization}});
  it("uses the authenticated bearer and fixed local scope even with injected parameters",async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null,{status:204}));
    const response=await handleLogoutRequest(logout(),config,fetcher);
    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(fetcher).toHaveBeenCalledWith(config.url+"/auth/v1/logout?scope=local",expect.objectContaining({method:"POST",headers:expect.objectContaining({Authorization:"Bearer "+token}),redirect:"error"}));
  });
  it("requires POST and a bearer token, never cookie-only authentication",async()=>{
    const fetcher=vi.fn<typeof fetch>();
    expect((await handleLogoutRequest(new Request("https://hotel.example/api/auth/logout"),config,fetcher)).status).toBe(405);
    expect((await handleLogoutRequest(logout(""),config,fetcher)).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("does not report logout success when the provider rejects or fails",async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null,{status:401})).mockResolvedValueOnce(new Response(null,{status:500})).mockRejectedValueOnce(new Error("private error"));
    expect((await handleLogoutRequest(logout(),config,fetcher)).status).toBe(401);
    expect((await handleLogoutRequest(logout(),config,fetcher)).status).toBe(503);
    expect((await handleLogoutRequest(logout(),config,fetcher)).status).toBe(503);
  });
});
