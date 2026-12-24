import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
const url=Deno.env.get("SUPABASE_URL")!, anonKey=Deno.env.get("SUPABASE_ANON_KEY")!, serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const domain="staff.hotel-saas.invalid", usernamePattern=/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$/, uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const departmentRoles:Record<string,string>={frontOffice:"frontDesk",housekeeping:"housekeeping",foodBeverage:"foodBeverageStaff",guestRelations:"guestRelations"};
const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
function reply(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});}
const clean=(v:unknown,n:number)=>typeof v==="string"?v.trim().slice(0,n):"";
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return reply({error:"method_not_allowed"},405);
 if(!url||!anonKey||!serviceKey)return reply({error:"provisioning_unavailable"},503);
 const authorization=req.headers.get("authorization")??"",match=/^Bearer ([A-Za-z0-9._-]+)$/.exec(authorization);
 if(!match)return reply({error:"authentication_required"},401);
 let body:Record<string,unknown>;try{const raw=await req.text();if(raw.length>12000)return reply({error:"request_too_large"},413);body=JSON.parse(raw);if(!body||typeof body!=="object"||Array.isArray(body))throw Error();}catch{return reply({error:"invalid_request"},400);}
 const actorClient=createClient(url,anonKey,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:verified,error:authError}=await actorClient.auth.getUser(match[1]),actor=verified.user;
 if(authError||!actor||actor.is_anonymous)return reply({error:"authentication_required"},401);
 const {data:live,error:sessionError}=await actorClient.rpc("hotel_current_session_exists");
 if(sessionError||live!==true)return reply({error:"authentication_required"},401);
 const action=clean(body.action,16),username=clean(body.username,32).toLowerCase(),password=typeof body.password==="string"?body.password:"",displayName=clean(body.displayName,120);
 if(!usernamePattern.test(username)||password.length<12||new TextEncoder().encode(password).length>72)return reply({error:"invalid_credentials"},400);
 const {data:created,error:createError}=await admin.auth.admin.createUser({email:username+"@"+domain,password,email_confirm:true,user_metadata:{display_name:displayName||username,provisioned:true}});
 if(createError||!created.user){const conflict=createError?.message.toLowerCase().includes("already")||createError?.status===422;return reply({error:conflict?"username_unavailable":"account_creation_failed"},conflict?409:503);}
 try{
  if(action==="owner"){
   const {data:platform,error:platformError}=await actorClient.rpc("hotel_has_platform_role");
   if(platformError||platform!==true)throw Error("forbidden");
   const companySlug=clean(body.companySlug,63).toLowerCase(),companyName=clean(body.companyName,200),propertyCode=clean(body.propertyCode,32).toUpperCase(),propertyName=clean(body.propertyName,200),currency=clean(body.currency,3).toUpperCase(),timeZone=clean(body.timeZone,100);
   if(!/^[a-z0-9][a-z0-9-]{1,62}$/.test(companySlug)||!/^[A-Z0-9][A-Z0-9_-]{1,31}$/.test(propertyCode)||!companyName||!propertyName||!/^[A-Z]{3}$/.test(currency)||!timeZone)throw Error("invalid");
   const {data,error}=await admin.rpc("hotel_provision_owner_account",{p_actor:actor.id,p_user:created.user.id,p_username:username,p_company_slug:companySlug,p_company_name:companyName,p_property_code:propertyCode,p_property_name:propertyName,p_currency:currency,p_time_zone:timeZone});
   if(error||!data)throw Error(error?.code==="42501"?"forbidden":"provision_failed");
   return reply({ok:true,action,username,companyId:data.companyId,propertyId:data.propertyId});
  }
  if(action==="staff"){
   const companyId=clean(body.companyId,36),propertyId=clean(body.propertyId,36),departmentCode=clean(body.departmentCode,32),role=clean(body.role,40);
   if(!uuidPattern.test(companyId)||!uuidPattern.test(propertyId)||!Object.hasOwn(departmentRoles,departmentCode)||departmentRoles[departmentCode]!==role)throw Error("invalid");
   const {data:roles,error:roleError}=await actorClient.rpc("hotel_effective_property_roles",{requested_company:companyId,requested_property:propertyId});
   if(roleError||!Array.isArray(roles))throw Error("forbidden");
   const permitted=roles.some((r:Record<string,unknown>)=>(r.scope_kind==="company"&&["companyOwner","headOfficeAdmin","hrManager"].includes(String(r.role)))||(r.scope_kind==="property"&&r.scope_id===propertyId&&r.role==="propertyManager"));
   if(!permitted)throw Error("forbidden");
   const {data,error}=await admin.rpc("hotel_provision_staff_account",{p_actor:actor.id,p_user:created.user.id,p_username:username,p_company:companyId,p_property:propertyId,p_department_code:departmentCode,p_role:role,p_display_name:displayName||username});
   if(error||!data)throw Error(error?.code==="42501"?"forbidden":"provision_failed");
   return reply({ok:true,action,username,userId:created.user.id,propertyId,role});
  }
  throw Error("invalid");
 }catch(error){
  await admin.auth.admin.deleteUser(created.user.id);
  const reason=error instanceof Error?error.message:"provision_failed";
  if(reason==="forbidden")return reply({error:"forbidden"},403);
  if(reason==="invalid")return reply({error:"invalid_request"},400);
  if(reason.includes("duplicate")||reason.includes("unique"))return reply({error:"username_or_code_unavailable"},409);
  return reply({error:"provision_failed"},409);
 }
});