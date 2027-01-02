import {weeklyCommand,weeklyData} from "@/lib/weekly";
import {zoneSchema} from "@/lib/nearby";
import {validWebStay} from "@/lib/daily-work";
import {roomWorkCommand,roomContext,roomTasks,roomWorkReceipt,employeeRecordCommand,employeeRecords} from "@/lib/room-work";
import {profileCommand,myProfile,phoneNumber,matches as returningMatches} from "@/lib/guest-personal";
import {cashierCommand,cashierBalance,invitation,receptionAccess,returningLink} from "@/lib/booking-cashier";
import {inboxQuery,inboxRows} from "@/lib/operations-inbox";
import {AccessError as BoundaryError,nativeExchange,nativeLogout,nativeRpc,nativePresence,nativeMarket,nativePortalInfo,authorizePortalCall} from "./postgres.server";
import {setupCommand,setupOptions,setupReceipt} from "@/lib/platform-setup";
import { extendedFinance } from "@/lib/finance-mode";
import { supplyCommand, validateSupply } from "@/lib/supply-chain";
import { movementCommand, validateMovementResponse } from "@/lib/stock-movements";
import {operationsCommand,operationsCapabilities} from "@/lib/operations-access";
import {floorDraftResponse} from "@/lib/floor-draft-contract";
import {deskCommand,deskCatalog,deskOffers,deskReceipt,dateQuote,stayPolicy} from "@/lib/room-desk";
import {platformCommand,platformList,platformSaved} from "@/lib/platform-directory";
import {fundingCommand,validateFunding} from "@/lib/requisition-funding";
import { requirementCommand, checkRequirementReply } from "@/lib/supplier-commercial";
import { requisitionNotices, sourcingInbox, requisitionOptions, requisitionCommand, requisitionScopes, requisitionList, requisitionHistory, requisitionReceipt } from "@/lib/requisition-draft";
import { stockCommand, stockPage } from "@/lib/stock-master";
import { commercialCommand, validateCommercial } from "@/lib/supplier-commercial";
import { workspaceCommand, directorySchema, catalogSchema, pageSchema, validateHistory } from "@/lib/live-workspace";
import { supplierReceipt, supplierRegister, supplierRequest } from "@/lib/supplier-intake";
import { accessCatalogResponse, issuedInvite, ordinaryStaffRole } from "@/lib/staff-access";
import { z } from "zod";
import {supervisorCatalog,supervisorOrdinary,supervisorOperation} from "@/lib/supervisor-access";
import {propertyTransferCatalog} from "@/lib/property-transfer";

// Server-only boundary. No service-role key, browser-selected role, or identity cache.
type Config = { url: string; publishableKey: string; enforcePortal?: boolean };
const portalName=z.enum(["platform","management","staff","guest"]);
type Fetcher = typeof fetch;
// A cold staging Auth request can exceed five seconds. Bound each call and
// keep token exchanges and writes single-attempt, even on an ambiguous timeout.
const providerTimeoutMs = 15_000;
const uuid = z.string().uuid();
const userSchema = z.object({ id: uuid, is_anonymous: z.literal(false) });
const generalRoles = {
  company: ["companyOwner","headOfficeAdmin","financeDirector","hrManager","internalAuditor"],
  property: ["propertyManager","revenueManager","inventoryManager"],
  group: ["operationsDirector"],
  department: ["frontDeskManager","frontDesk","housekeepingManager","housekeeping","maintenanceManager","foodBeverageManager","foodBeverageStaff","guestRelations"],
} as const;
const limitedRoles = { self: ["maintenance","employee"], guest: ["guest"], owner: ["ownerInvestor"] } as const;
const roleRow = z.object({ role: z.string(), scope_kind: z.string(), scope_id: uuid });
type RoleRow = z.infer<typeof roleRow>;

function configFromEnv():Config {
  if(!process.env["VERCEL"] && process.env["HOTEL_ISOLATED_TEST"]==="true" &&
    /^postgresql:\/\/[^/]+@127\.0\.0\.1:56101\/postgres$/.test(process.env["HOTEL_DATABASE_URL"]??""))
    return {url:"postgresql:",publishableKey:""};
  return {url:process.env["HOTEL_SUPABASE_URL"]??"",publishableKey:process.env["HOTEL_SUPABASE_PUBLISHABLE_KEY"]??"",enforcePortal:true};
}
function validConfig(config: Config) {
  let url: URL;
  try { url = new URL(config.url); } catch { throw new BoundaryError(503,"identity_unavailable"); }
  // Pin to a dedicated hosted Supabase project origin; do not accept request-supplied hosts.
  if (url.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) || url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey)) {
    throw new BoundaryError(503,"identity_unavailable");
  }
  return url.origin;
}
function readBearer(request: Request) {
  const raw = request.headers.get("authorization") ?? "";
  const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(raw);
  if (!match?.[1] || raw.length > 8192) throw new BoundaryError(401,"authentication_required");
  return match[1];
}
async function providerRequest(config: Config, token: string, path: string, fetcher: Fetcher, body?: Record<string, unknown>, domain = false): Promise<unknown> {
  if(config.url==="postgresql:")return nativeRpc(token,path,body);
  const origin = validConfig(config);
  const name=/^\/rest\/v1\/rpc\/(hotel_[a-z0-9_]+)$/.exec(path)?.[1];
  if(config.enforcePortal && name && !["hotel_current_session_exists","hotel_bind_login","hotel_portal_session","hotel_branch_session"].includes(name)){
    const bound=portalName.safeParse(await providerRequest(config,token,"/rest/v1/rpc/hotel_portal_session",fetcher,{requested:null}));
    if(!bound.success)throw new BoundaryError(401,"authentication_required");
    authorizePortalCall(bound.data,name,body??{});
  }
  let result: Response;
  try {
    result = await fetcher(origin + path, {
      method: body ? "POST" : "GET",
      headers: { apikey: config.publishableKey, Authorization: "Bearer " + token, Accept: "application/json", ...(body ? {"Content-Type":"application/json"} : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(providerTimeoutMs),
    });
  } catch { throw new BoundaryError(503,"identity_unavailable"); }
  if (domain && result.status === 403) throw new BoundaryError(403,"scope_forbidden");
  if (domain && [400,409,422].includes(result.status)) throw new BoundaryError(409,"booking_action_unavailable");
  if (result.status === 401 || result.status === 403) throw new BoundaryError(401,"authentication_required");
  if (!result.ok) throw new BoundaryError(503,"identity_unavailable");
  try { return await result.json(); } catch { throw new BoundaryError(503,"identity_unavailable"); }
}
function matchesRole(row: RoleRow, policy: Readonly<Record<string, readonly string[]>>) {
  return Object.hasOwn(policy,row.scope_kind) && Boolean(policy[row.scope_kind]?.includes(row.role));
}
function jsonResponse(body: unknown, status = 200) {
  return Response.json(body,{status,headers:{"Cache-Control":"no-store, private","Vary":"Authorization","X-Content-Type-Options":"nosniff"}});
}

// Explicit server-route fallback prevents unsupported methods from rendering the HTML app.
export function methodNotAllowed(allowed: "GET" | "POST") {
  const response = jsonResponse({ error: "method_not_allowed" }, 405);
  response.headers.set("Allow", allowed);
  return response;
}

/** Read-only identity introspection. Every request verifies the token and checks its current session still exists. */
export async function handleIdentityRequest(request: Request, config: Config = configFromEnv(), fetcher: Fetcher = fetch): Promise<Response> {
  try {
    if (request.method !== "GET") return jsonResponse({error:"method_not_allowed"},405);
    const token = readBearer(request);
    const query = new URL(request.url).searchParams;
    const company = query.get("companyId"), property = query.get("propertyId");
    if (query.getAll("companyId").length > 1 || query.getAll("propertyId").length > 1 || (company === null) !== (property === null) || (company !== null && (!uuid.safeParse(company).success || !uuid.safeParse(property).success))) {
      throw new BoundaryError(400,"invalid_scope");
    }
    const user = userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
    if (!user.success) throw new BoundaryError(401,"authentication_required");
    const session = await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
    if (session === false) throw new BoundaryError(401,"authentication_required");
    if (session !== true) throw new BoundaryError(503,"identity_unavailable");
    if (company === null || property === null) return jsonResponse({userId:user.data.id});
    // Forward the same verified user token: PostgREST enforces RLS. Never use a privileged client.
    const args = {requested_company:company,requested_property:property};
    const [generalRaw,limitedRaw] = await Promise.all([
      providerRequest(config,token,"/rest/v1/rpc/hotel_effective_property_roles",fetcher,args),
      providerRequest(config,token,"/rest/v1/rpc/hotel_effective_limited_roles",fetcher,args),
    ]);
    const general = z.array(roleRow).safeParse(generalRaw);
    const limited = z.array(roleRow).safeParse(limitedRaw);
    if (!general.success || !limited.success || general.data.some(row=>!matchesRole(row,generalRoles)) || limited.data.some(row=>!matchesRole(row,limitedRoles))) throw new BoundaryError(503,"identity_unavailable");
    if (!general.data.length && !limited.data.length) throw new BoundaryError(403,"scope_forbidden");
    return jsonResponse({userId:user.data.id,companyId:company,propertyId:property,generalRoles:general.data,limitedRoles:limited.data});
  } catch (error) {
    if (error instanceof BoundaryError) return jsonResponse({error:error.code},error.status);
    return jsonResponse({error:"identity_unavailable"},503);
  }
}

/** Revoke only the bearer token's current session; never accept a target user or scope. */
export async function handleLogoutRequest(request: Request, config: Config = configFromEnv(), fetcher: Fetcher = fetch): Promise<Response> {
  try {
    if (request.method !== "POST") return jsonResponse({error:"method_not_allowed"},405);
    const token = readBearer(request);
    if(config.url==="postgresql:"){await nativeLogout(token);return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}})}
    const origin = validConfig(config);
    const result = await fetcher(origin + "/auth/v1/logout?scope=local", {
      method:"POST",
      headers:{apikey:config.publishableKey,Authorization:"Bearer "+token},
      cache:"no-store",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs),
    });
    if (result.status === 401 || result.status === 403) throw new BoundaryError(401,"authentication_required");
    if (result.status !== 204 && result.status !== 200) throw new BoundaryError(503,"identity_unavailable");
    return new Response(null,{status:204,headers:{"Cache-Control":"no-store, private","Vary":"Authorization","X-Content-Type-Options":"nosniff"}});
  } catch(error) {
    if (error instanceof BoundaryError) return jsonResponse({error:error.code},error.status);
    return jsonResponse({error:"identity_unavailable"},503);
  }
}

const tokenPattern = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const refreshToken = z.string().min(1).max(4096).regex(/^[A-Za-z0-9_-]+$/);
const emailAddress = z.string().trim().email().max(254);
const passwordInput = z.strictObject({
  portal:portalName.optional(),
  email: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(1024),
  branch: z.string().trim().min(1).max(96).optional(),
}).refine(x => emailAddress.safeParse(x.email).success ||
  (!!x.branch && /^[^@\s]{1,64}$/u.test(x.email)));

async function resolveStaffEmail(config: Config, fetcher: Fetcher, alias: string, branch: string) {
  const proof = process.env["HOTEL_LOGIN_LOOKUP_KEY"];
  if (!proof || proof.length < 32) throw new BoundaryError(503,"identity_unavailable");
  const r = await fetcher(validConfig(config)+"/rest/v1/rpc/hotel_login_alias",{
    method:"POST",headers:{apikey:config.publishableKey,"Content-Type":"application/json"},
    body:JSON.stringify({alias_name:alias,branch,proof}),cache:"no-store",redirect:"error",
    signal:AbortSignal.timeout(providerTimeoutMs),
  });
  if(r.status===429)throw new BoundaryError(429,"try_again_later");
  if(!r.ok)throw new BoundaryError(503,"identity_unavailable");
  const email=emailAddress.safeParse(await r.json());
  if(!email.success)throw new BoundaryError(401,"authentication_required");
  return email.data;
}
const refreshInput = z.strictObject({refreshToken});
const tokenResult = z.object({
  access_token:z.string().max(8192).regex(tokenPattern),
  refresh_token:refreshToken,
  token_type:z.string().refine(value=>value.toLowerCase()==="bearer"),
  expires_in:z.number().int().positive().max(86400),
  user:userSchema,
});
type GrantKind = "password" | "refresh_token";

function branchCheck(value: unknown) {
  const scope = z.object({companyId:z.string().uuid().optional(),propertyId:z.string().uuid().optional(),
    invitationId:z.string().uuid().optional(),action:z.string().optional()}).parse(value);
  return {c:scope.companyId??null,p:scope.propertyId??null,
    invite:scope.action==="inviteAccept"?scope.invitationId??null:null};
}

async function boundedJson(request: Request,limit=16384): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") throw new BoundaryError(415,"json_required");
  const origin=request.headers.get("origin");
  if (origin!==null && origin!==new URL(request.url).origin) throw new BoundaryError(403,"origin_forbidden");
  const length=request.headers.get("content-length");
  if (length!==null && (!/^\d+$/.test(length) || Number(length)>limit)) throw new BoundaryError(413,"request_too_large");
  if (!request.body) throw new BoundaryError(400,"invalid_request");
  const reader=request.body.getReader();
  const decoder=new TextDecoder("utf-8",{fatal:true});
  let size=0, raw="";
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>limit){await reader.cancel();throw new BoundaryError(413,"request_too_large");}
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
    return JSON.parse(raw);
  } catch(error) {
    if(error instanceof BoundaryError)throw error;
    throw new BoundaryError(400,"invalid_request");
  } finally { reader.releaseLock(); }
}

/** Token exchange for trusted first-party clients only. Disabled until staging and abuse controls are configured. */
export async function handleTokenExchange(request: Request, grant: GrantKind, config: Config = configFromEnv(), fetcher: Fetcher = fetch, enabled = process.env["HOTEL_AUTH_TOKEN_EXCHANGE_ENABLED"] === "true"): Promise<Response> {
  try {
    if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
    if(!enabled)throw new BoundaryError(503,"identity_unavailable");
    const input=await boundedJson(request);
    if(config.url==="postgresql:")return jsonResponse(await nativeExchange(input,grant==="refresh_token"));
    let body:Record<string,string>;
    let branch:string|null=null;
    let audience:z.infer<typeof portalName>|undefined;
    if(grant==="password"){
      const result=passwordInput.safeParse(input);
      if(!result.success)throw new BoundaryError(400,"invalid_request");
      branch=result.data.branch??null;
      audience=result.data.portal;
      if(config.enforcePortal && (!audience || (audience==="staff" && !branch) ||
        (branch && (audience==="platform"||audience==="guest")))) throw new BoundaryError(400,"invalid_request");
      const identifier=result.data.email;
      const email=branch && !identifier.includes("@") ? await resolveStaffEmail(config,fetcher,identifier,branch) : identifier;
      if(config.enforcePortal && email.toLowerCase().endsWith("@example.test")) throw new BoundaryError(401,"authentication_required");
      body={email,password:result.data.password};
    }else{
      const result=refreshInput.safeParse(input);
      if(!result.success)throw new BoundaryError(400,"invalid_request");
      body={refresh_token:result.data.refreshToken};
    }
    const origin=validConfig(config);
    // Auth manages password hashing, token issuance and rotation; no local credential storage.
    // Do not retry an ambiguous refresh request automatically.
    const response=await fetcher(origin+"/auth/v1/token?grant_type="+grant,{
      method:"POST",headers:{apikey:config.publishableKey,Accept:"application/json","Content-Type":"application/json"},
      body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs),
    });
    if([400,401,403,422].includes(response.status))throw new BoundaryError(401,"authentication_required");
    if(response.status===429)throw new BoundaryError(429,"try_again_later");
    if(!response.ok)throw new BoundaryError(503,"identity_unavailable");
    const issued=tokenResult.safeParse(await response.json());
    if(!issued.success)throw new BoundaryError(503,"identity_unavailable");
    const pair=issued.data;
    const verified=userSchema.safeParse(await providerRequest(config,pair.access_token,"/auth/v1/user",fetcher));
    if(!verified.success || verified.data.id!==pair.user.id)throw new BoundaryError(401,"authentication_required");
    const session=await providerRequest(config,pair.access_token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
    if(session===false)throw new BoundaryError(401,"authentication_required");
    if(session!==true)throw new BoundaryError(503,"identity_unavailable");
    try {
      const bound=await providerRequest(config,pair.access_token,"/rest/v1/rpc/hotel_bind_login",fetcher,{branch,renew:grant==="refresh_token"});
      if(bound!==true)throw new BoundaryError(401,"authentication_required");
      if(config.enforcePortal||audience){
        const binding=portalName.safeParse(await providerRequest(config,pair.access_token,"/rest/v1/rpc/hotel_portal_session",fetcher,{requested:audience??null}));
        if(!binding.success || (audience && binding.data!==audience))throw new BoundaryError(403,"scope_forbidden");
        audience=binding.data;
      }
    } catch(error) {
      await handleLogoutRequest(new Request("https://localhost/api/auth/logout",{
        method:"POST",headers:{Authorization:"Bearer "+pair.access_token}
      }),config,fetcher);
      throw error;
    }
    // Tokens are returned only to the requesting client, not to logs, URLs or a shared cache.
    return jsonResponse({audience,userId:verified.data.id,accessToken:pair.access_token,refreshToken:pair.refresh_token,expiresIn:pair.expires_in,tokenType:"bearer"});
  }catch(error){
    if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
    return jsonResponse({error:"identity_unavailable"},503);
  }
}

/** Opt-in invited signup; Auth owns credentials and email confirmation. Never return a session. */
export async function handleInvitedSignup(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch,enabled=process.env["HOTEL_AUTH_STAFF_SIGNUP_ENABLED"]==="true"):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  if(!enabled)throw new BoundaryError(503,"identity_unavailable");
  const input=z.strictObject({email:z.string().trim().email().max(254),password:z.string().min(12).max(72).refine(v=>new TextEncoder().encode(v).length<=72),invitationId:uuid,code:z.string().regex(/^[0-9a-f]{64}$/),captchaToken:z.string().min(1).max(4096).optional()}).safeParse(await boundedJson(request));
  if(!input.success)throw new BoundaryError(400,"invalid_request");
  const d=input.data,origin=validConfig(config),email=d.email.toLowerCase();
  const call=(path:string,body:object)=>fetcher(origin+path,{method:"POST",headers:{apikey:config.publishableKey,Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
  const proof=await call("/rest/v1/rpc/hotel_staff_signup_allowed",{inv:d.invitationId,secret:d.code,email});
  if(proof.status===429)throw new BoundaryError(429,"try_again_later");
  if(!proof.ok)throw new BoundaryError(503,"identity_unavailable");
  if(await proof.json()!==true)throw new BoundaryError(409,"invitation_unavailable");
  const r=await call("/auth/v1/signup",{email,password:d.password,...(d.captchaToken?{gotrue_meta_security:{captcha_token:d.captchaToken}}:{})});
  if(r.status===429)throw new BoundaryError(429,"try_again_later");
  if(!r.ok)throw new BoundaryError(r.status>=500?503:409,r.status>=500?"identity_unavailable":"signup_unavailable");
  // Reject unexpected auto-confirmed/token-bearing response; email confirmation must be enabled in Auth.
  const result=z.object({id:uuid,email:z.string().email(),email_confirmed_at:z.null().optional(),confirmed_at:z.null().optional(),access_token:z.null().optional(),refresh_token:z.null().optional(),session:z.null().optional()}).safeParse(await r.json());
  if(!result.success||result.data.email.toLowerCase()!==email)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({confirmationRequired:true},202);
 }catch(error){if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);return jsonResponse({error:"identity_unavailable"},503);}
}

const offerScope = {companyId:uuid,propertyId:uuid};
const webStay={arrival:z.iso.date(),departure:z.iso.date(),adults:z.number().int().min(1).max(30),children:z.number().int().min(0).max(29)};
const guestSignup = z.strictObject({...offerScope,action:z.literal("guestSignup"),reservationId:uuid,secret:z.string().regex(/^[0-9a-f]{64}$/),email:z.string().trim().email().max(254),password:z.string().min(12).max(72).refine(v=>new TextEncoder().encode(v).length<=72)});
async function registerGuest(d:z.infer<typeof guestSignup>,config:Config,fetcher:Fetcher):Promise<Response>{
  const origin=validConfig(config),email=d.email.toLowerCase();
  const call=(path:string,body:object)=>fetcher(origin+path,{method:"POST",headers:{apikey:config.publishableKey,Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
  const proof=await call("/rest/v1/rpc/hotel_guest_signup_allowed",{c:d.companyId,p:d.propertyId,res:d.reservationId,secret:d.secret,email_address:email});
  if(proof.status===429)throw new BoundaryError(429,"try_again_later");
  if(!proof.ok)throw new BoundaryError(503,"identity_unavailable");
  if(await proof.json()!==true)throw new BoundaryError(409,"booking_action_unavailable");
  const r=await call("/auth/v1/signup",{email,password:d.password});
  if(r.status===429)throw new BoundaryError(429,"try_again_later");
  if(!r.ok)throw new BoundaryError(r.status>=500?503:409,r.status>=500?"identity_unavailable":"signup_unavailable");
  const result=z.object({id:uuid,email:z.string().email(),email_confirmed_at:z.null().optional(),confirmed_at:z.null().optional(),access_token:z.null().optional(),refresh_token:z.null().optional(),session:z.null().optional()}).safeParse(await r.json());
  if(!result.success||result.data.email.toLowerCase()!==email)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({confirmationRequired:true},202);
}
const financeAmount=z.number().int().min(0).max(28000000000);
const financeRequestId={requestId:uuid};
const financeMethod=z.enum(["cash","bankTransfer","externalCard"]);
const financeReference=z.string().regex(/^[A-Za-z0-9_.:-]{1,120}$/);
const operationalFinanceCommand=z.discriminatedUnion("op",[
 z.strictObject({op:z.literal("read"),day:z.iso.date().optional()}),
 z.strictObject({op:z.literal("report"),fromDate:z.iso.date(),toDate:z.iso.date()}),
 z.strictObject({op:z.literal("accountsRead")}),
 z.strictObject({op:z.literal("createAccount"),...financeRequestId,code:z.string().regex(/^[A-Z0-9_-]{1,32}$/),name:z.string().trim().min(1).max(120),accountType:z.enum(["cash_drawer","cash_safe","petty_cash","bank","card_clearing","wallet_clearing"]),openingMinor:financeAmount,custodianId:uuid.optional()}),
 z.strictObject({op:z.literal("setRoute"),...financeRequestId,method:z.enum(["cash","bankTransfer","externalCard"]),accountId:uuid,actorId:uuid.optional()}),
 z.strictObject({op:z.literal("transfer"),...financeRequestId,fromAccountId:uuid,toAccountId:uuid,amountMinor:financeAmount.min(1),feeMinor:financeAmount.optional(),reference:financeReference}),
 z.strictObject({op:z.literal("fundExpense"),...financeRequestId,accountId:uuid,category:z.enum(["cafe_supplier","electricity","water","operating_service","worker_wages","room_supplies","maintenance","other"]),description:z.string().trim().min(1).max(500),payee:z.string().trim().min(1).max(120),amountMinor:financeAmount.min(1),reference:financeReference}),
 z.strictObject({op:z.literal("voidFundExpense"),...financeRequestId,expenseId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({op:z.literal("payrollRead"),runId:uuid.optional()}),
 z.strictObject({op:z.literal("createPayrollRun"),...financeRequestId,periodStart:z.iso.date(),periodEnd:z.iso.date()}),
 z.strictObject({op:z.literal("setPayrollLine"),...financeRequestId,runId:uuid,employeeId:uuid,baseMinor:financeAmount,allowancesMinor:financeAmount,overtimeMinor:financeAmount,incentivesMinor:financeAmount,deductionsMinor:financeAmount,advanceRecoveryMinor:financeAmount,employerContributionsMinor:financeAmount}),
 z.strictObject({op:z.literal("approvePayrollRun"),...financeRequestId,runId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({op:z.literal("payrollPayment"),...financeRequestId,runId:uuid,accountId:uuid,amountMinor:financeAmount.min(1),reference:financeReference}),
 z.strictObject({op:z.literal("openShift"),...financeRequestId,amountMinor:financeAmount}),
 z.strictObject({op:z.literal("closeShift"),...financeRequestId,shiftId:uuid,amountMinor:financeAmount,reason:z.string().max(500)}),
 z.strictObject({op:z.literal("expense"),...financeRequestId,category:z.enum(["cafe_supplier","electricity","water","operating_service","worker_wages","room_supplies","maintenance","other"]),description:z.string().trim().min(1).max(500),payee:z.string().trim().min(1).max(120),amountMinor:financeAmount.min(1),method:financeMethod,reference:financeReference,drawer:z.boolean()}).refine(v=>!v.drawer||v.method==="cash"),
 z.strictObject({op:z.literal("voidExpense"),...financeRequestId,expenseId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({op:z.literal("addExtra"),...financeRequestId,reservationId:uuid,title:z.string().trim().min(1).max(120),quantity:z.number().int().min(1).max(999),unitMinor:financeAmount.min(1)}),
 z.strictObject({op:z.literal("creditExtra"),...financeRequestId,reservationId:uuid,extraId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({op:z.literal("receipt"),...financeRequestId,reservationId:uuid,amountMinor:financeAmount.min(1),method:financeMethod,reference:financeReference}),
 z.strictObject({op:z.literal("refund"),...financeRequestId,reservationId:uuid,amountMinor:financeAmount.min(1),method:financeMethod,reference:financeReference,reason:z.string().trim().min(1).max(500)}),
]);
const financeCategory=z.enum(["all","payroll","cafe_supplier","electricity","water","operating_service","salary","worker_wages","room_supplies","maintenance","other"]);
const financeReportCommand=z.strictObject({scope:z.enum(["property","company"]),period:z.enum(["day","month","year"]),anchor:z.iso.date().optional(),category:financeCategory,page:z.number().int().min(0).max(100000)});
const treasuryCommand=z.discriminatedUnion("op",[
 z.strictObject({op:z.literal("read"),page:z.number().int().min(0).max(100000)}),
 z.strictObject({op:z.literal("opening"),...financeRequestId,toMethod:financeMethod,amountMinor:financeAmount.min(1),reference:financeReference,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({op:z.literal("transfer"),...financeRequestId,fromMethod:financeMethod,toMethod:financeMethod,amountMinor:financeAmount.min(1),reference:financeReference,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({op:z.literal("reverse"),...financeRequestId,originalId:uuid,reference:financeReference,reason:z.string().trim().min(1).max(500)}),
]);
const stayCenterCommand=z.discriminatedUnion("op",[
 z.strictObject({op:z.literal("pulse")}),
 z.strictObject({op:z.literal("file"),stay:uuid}),
 z.strictObject({op:z.enum(["history","orders","consumption"]),from:z.iso.date(),to:z.iso.date(),offset:z.number().int().nonnegative(),group:z.enum(["hour","day","month"])}),
 z.strictObject({op:z.literal("setDay"),start:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),reason:z.string().trim().min(3).max(500)}),
 z.strictObject({op:z.literal("correct"),stay:uuid,before:z.strictObject({name:z.string().max(160),phone:z.string().max(64)}),name:z.string().trim().min(1).max(160),phone:z.string().max(16),reason:z.string().trim().min(3).max(500)}),
 z.strictObject({op:z.literal("batch"),staff:z.boolean(),stay:uuid,currency:z.string().length(3),method:z.enum(["cash","terminal"]),note:z.string().max(800),lines:z.array(z.strictObject({kind:z.enum(["cafe","supply"]),item:uuid,requestId:uuid,qty:z.number().int().min(1).max(999),price:z.number().int().nonnegative()})).min(1).max(12)})
]);
const offerRequest = z.discriminatedUnion("action",[
 z.strictObject({action:z.literal("concierge"),command:z.union([z.strictObject({op:z.literal("alerts")}),z.strictObject({op:z.literal("typing"),thread:uuid}),z.strictObject({op:z.enum(["seen","file"]),thread:uuid,message:z.string().regex(/^\d{1,18}$/)}),z.strictObject({op:z.literal("list"),offset:z.number().int().min(0).max(100000).optional()}),z.strictObject({op:z.literal("read"),thread:uuid,before:z.string().regex(/^\d{1,18}$/).optional()}),z.strictObject({op:z.literal("send"),thread:uuid.optional(),property:uuid.optional(),channel:z.enum(["desk","manager","owner","complaint"]).optional(),nonce:uuid,body:z.string().trim().min(1).max(1500),file:z.strictObject({mime:z.enum(["image/webp","audio/ogg","audio/webm","audio/mp4"]),data:z.string().min(32).max(800000).regex(/^[A-Za-z0-9+/]+={0,2}$/)}).optional()})])}),
 z.strictObject({action:z.literal("discover"),command:z.union([z.strictObject({op:z.literal("read")}),z.strictObject({op:z.literal("favorite"),propertyId:uuid,enabled:z.boolean()}),z.strictObject({op:z.literal("visit"),propertyId:uuid})])}),
 z.strictObject({...offerScope,action:z.literal("showcase"),command:z.discriminatedUnion("op",[
 z.strictObject({op:z.literal("zones"),revision:z.number().int().nonnegative(),zones:z.array(zoneSchema).max(3)}),
 z.strictObject({op:z.literal("read")}),z.strictObject({op:z.literal("save"),description:z.string().max(800),facilities:z.string().max(400)}),z.strictObject({op:z.literal("photo"),caption:z.string().trim().min(1).max(100),picture:z.string().max(240000).regex(/^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]+$/)}),
 z.strictObject({op:z.literal("remove"),photo:uuid}),z.strictObject({op:z.literal("schedule"),offerId:uuid,sendAt:z.iso.datetime(),favoritesOnly:z.boolean()}),z.strictObject({op:z.literal("cancel"),offerId:uuid})])}),
 z.strictObject({companyId:uuid.optional(),propertyId:uuid.optional(),action:z.literal("marketRead")}),
 z.strictObject({companyId:uuid.optional(),propertyId:uuid.optional(),action:z.literal("marketConsent"),enabled:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("destination"),command:z.union([z.strictObject({op:z.enum(["read","disable"])}),z.strictObject({op:z.literal("save"),iban:z.string().max(45),beneficiary:z.string().trim().min(2).max(100)})])}),
  z.strictObject({...offerScope,action:z.literal("employeeRecords"),command:employeeRecordCommand}),
  z.strictObject({...offerScope,action:z.literal("roomWork"),command:roomWorkCommand}),
  z.strictObject({...offerScope,action:z.literal("guestRoomActivity")}),
  z.strictObject({...offerScope,action:z.literal("myProfile"),command:profileCommand}),
  z.strictObject({...offerScope,action:z.literal("returningGuests"),phone:phoneNumber}),
  z.strictObject({...offerScope,action:z.literal("financeReporting"),command:financeReportCommand}),
  z.strictObject({...offerScope,action:z.literal("treasury"),command:treasuryCommand}),
  z.strictObject({...offerScope,action:z.literal("operationalFinance"),command:operationalFinanceCommand}),
  z.strictObject({...offerScope,action:z.literal("stayCenter"),command:stayCenterCommand}),
  z.strictObject({...offerScope,action:z.literal("guestService"),command:z.strictObject({op:z.enum(["view","menu","toggle","request","approve","reject","reply","dispatch","collect","issue","return","claim","followup","close","cancel","deliver","fail"]),staff:z.boolean(),stay:uuid.optional(),item:uuid.optional(),ticket:uuid.optional(),requestId:uuid.optional(),note:z.string().max(800).optional(),title:z.string().max(80).optional(),description:z.string().max(300).optional(),returnable:z.boolean().optional(),kind:z.enum(["cafe","supply","complaint","message"]).optional(),method:z.enum(["cash","terminal"]).optional(),qty:z.number().int().positive().max(999).optional(),cap:z.number().int().min(0).max(999).optional(),orderCap:z.number().int().min(0).max(999).nullable().optional(),dayCap:z.number().int().min(0).max(999).nullable().optional(),price:z.number().int().nonnegative().optional(),currency:z.string().length(3).optional(),total:z.number().int().positive().optional(),active:z.boolean().optional()})}),
  z.strictObject({...offerScope,action:z.literal("feed")}),
  z.strictObject({...offerScope,action:z.literal("webHistory")}),
  z.strictObject({...offerScope,action:z.literal("webSearch"),...webStay}),
  z.strictObject({...offerScope,action:z.literal("webSubmit"),...webStay,planId:uuid,promotion:uuid.nullable().optional(),tender:z.enum(["desk","transfer"]).optional(),total:z.number().int().positive(),currency:z.string().length(3),guest:z.string().trim().min(1).max(100)}),
  z.strictObject({...offerScope,action:z.literal("subscribe"),enabled:z.boolean()}),
  z.strictObject({...offerScope,action:z.literal("read"),offerId:uuid}),
]);
const offerFeedRow = z.object({
  offer_id:uuid,title:z.string().min(1).max(120),description:z.string().min(1).max(1000),
  discount_bps:z.number().int().min(1).max(9000),published_at:z.string().datetime({offset:true}),
  ends_at:z.string().datetime({offset:true}),is_read:z.boolean(),
});
/** Customer offer feed is separate from operational role authorization. RPCs enforce the caller's own subscription. */
export async function handleOfferRequest(request: Request, config: Config = configFromEnv(), fetcher: Fetcher = fetch): Promise<Response> {
  try {
    if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
    const rawInput=await boundedJson(request,request.headers.get("x-chat-media")==="1"?816384:request.headers.get("x-hotel-photo")==="1"?245000:16384);
    const recovery=z.strictObject({action:z.literal("passwordResetRequest"),email:z.string().trim().email().max(254)}).safeParse(rawInput);
    if(recovery.success){
      const origin=new URL(request.url).origin;
      const redirect=process.env["HOTEL_AUTH_RECOVERY_REDIRECT_URL"]??origin+"/access";
      const target=new URL(redirect);
      if(target.protocol!=="https:"||target.username||target.password||target.pathname!=="/access"||target.search||target.hash)throw new BoundaryError(503,"identity_unavailable");
      const r=await fetcher(validConfig(config)+"/auth/v1/recover?redirect_to="+encodeURIComponent(target.href),{method:"POST",headers:{apikey:config.publishableKey,"Content-Type":"application/json"},body:JSON.stringify({email:recovery.data.email.toLowerCase()}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
      if(r.status===429)throw new BoundaryError(429,"try_again_later");
      if(r.status>=500)throw new BoundaryError(503,"identity_unavailable");
      return jsonResponse({accepted:true},202);
    }
    const reset=z.strictObject({action:z.literal("passwordResetComplete"),password:z.string().min(12).max(72).refine(v=>new TextEncoder().encode(v).length<=72)}).safeParse(rawInput);
    if(reset.success){
      const token=readBearer(request);
      if(!userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher)).success)throw new BoundaryError(401,"authentication_required");
      if(await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{})!==true)throw new BoundaryError(401,"authentication_required");
      const r=await fetcher(validConfig(config)+"/auth/v1/user",{method:"PUT",headers:{apikey:config.publishableKey,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({password:reset.data.password}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
      if(!r.ok)throw new BoundaryError(r.status>=500?503:400,"password_reset_unavailable");
      const revoked=await fetcher(validConfig(config)+"/auth/v1/logout?scope=global",{method:"POST",headers:{apikey:config.publishableKey,Authorization:"Bearer "+token},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)}).then(v=>v.ok).catch(()=>false);
      return jsonResponse({updated:true,revoked});
    }
    const presence=z.strictObject({action:z.literal("presence"),b:uuid,k:z.enum(["pool","parking","breakfast","suite","family","home","access","work","browse","saved","offers","hotel","booking","room","amenity","deal","name","empty","search","stay","alerts","compare"]),h:uuid.nullable()}).safeParse(rawInput);
    if(presence.success){
      const {b,k,h}=presence.data;
      if(config.url==="postgresql:")await nativePresence(b,k,h);
      else {
        const r=await fetcher(validConfig(config)+"/rest/v1/rpc/hotel_presence_tick",{method:"POST",headers:{apikey:config.publishableKey,"Content-Type":"application/json"},body:JSON.stringify({b,k,h}),redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
        if(!r.ok)throw new BoundaryError(503,"identity_unavailable");
      }
      return jsonResponse({ok:true});
    }
    const image=z.strictObject({action:z.literal("marketImage"),photo:uuid}).safeParse(rawInput);
    if(image.success){
      if(config.url==="postgresql:")return jsonResponse({image:await nativeMarket(image.data.photo)});
      const r=await fetcher(validConfig(config)+"/rest/v1/rpc/hotel_market_image",{method:"POST",headers:{apikey:config.publishableKey,"Content-Type":"application/json"},body:JSON.stringify({photo:image.data.photo}),redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
      if(!r.ok)throw new BoundaryError(503,"identity_unavailable");
      return jsonResponse({image:await r.json()});
    }
    if(z.strictObject({action:z.literal("market")}).safeParse(rawInput).success){
      if(config.url==="postgresql:")return jsonResponse(await nativeMarket());
      const result=await fetcher(validConfig(config)+"/rest/v1/rpc/hotel_market",{method:"POST",headers:{apikey:config.publishableKey,"Content-Type":"application/json"},body:"{}",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
      if(!result.ok)throw new BoundaryError(503,"identity_unavailable");
      return jsonResponse(await result.json());
    }
    const registration=z.strictObject({action:z.literal("marketSignup"),email:z.string().trim().email().max(254),password:z.string().min(12).max(72).refine(v=>new TextEncoder().encode(v).length<=72)}).safeParse(rawInput);
    if(registration.success){
      const result=await fetcher(validConfig(config)+"/auth/v1/signup",{method:"POST",headers:{apikey:config.publishableKey,"Content-Type":"application/json"},body:JSON.stringify({email:registration.data.email.toLowerCase(),password:registration.data.password}),redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
      if(!result.ok)throw new BoundaryError(result.status===429?429:409,"signup_unavailable");
      return jsonResponse({confirmationRequired:true},202);
    }
    const info=z.strictObject({...offerScope,action:z.literal("portalInfo")}).safeParse(rawInput);
    if(info.success){
      if(config.url==="postgresql:")return jsonResponse(await nativePortalInfo(info.data.companyId,info.data.propertyId));
      const r=await fetcher(validConfig(config)+"/rest/v1/rpc/hotel_portal_info",{method:"POST",headers:{apikey:config.publishableKey,Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify({c:info.data.companyId,p:info.data.propertyId}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(providerTimeoutMs)});
      if(!r.ok)throw new BoundaryError(503,"identity_unavailable");
      const payload=z.object({name:z.string(),accent:z.string().regex(/^#[0-9a-fA-F]{6}$/),onlineBooking:z.boolean(),guestOrders:z.boolean(),policy:stayPolicy.optional()}).nullable().parse(await r.json());
      return jsonResponse(payload);
    }
    const signup=guestSignup.safeParse(rawInput);
    if(signup.success)return await registerGuest(signup.data,config,fetcher);
    const token=readBearer(request);
    const input=offerRequest.safeParse(rawInput);
    if(!input.success)throw new BoundaryError(400,"invalid_request");
    if ((input.data.action==="webSearch"||input.data.action==="webSubmit")&&!validWebStay(input.data)) return jsonResponse({error:"invalid_stay"},400);
    const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
    if(!user.success)throw new BoundaryError(401,"authentication_required");
    const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
    if(session===false)throw new BoundaryError(401,"authentication_required");
    if(session!==true)throw new BoundaryError(503,"identity_unavailable");
    const data=input.data;
    if(data.action==="concierge")return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_concierge",fetcher,{d:data.command},true));
    if(data.action==="discover")return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_market_guest",fetcher,{d:data.command},true));
    if(data.action==="showcase")return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_market_manage",fetcher,{c:data.companyId,p:data.propertyId,d:data.command},true));
    const scope={c:data.companyId??null,p:data.propertyId??null};
    if(data.action==="employeeRecords")return jsonResponse(employeeRecords.parse(await providerRequest(config,token,"/rest/v1/rpc/hotel_employee_records",fetcher,{...scope,d:data.command},true)));
    if(data.action==="guestRoomActivity")return jsonResponse(roomTasks.parse(await providerRequest(config,token,"/rest/v1/rpc/hotel_guest_room_activity",fetcher,scope,true)));
    if(data.action==="roomWork"){
      const d=data.command;
      const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_room_work",fetcher,{...scope,d},true);
      if(d.op==="room"){const result=roomContext.parse(raw);if(result.roomId!==d.roomId)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(result);}
      if(d.op==="mine")return jsonResponse(roomTasks.parse(raw));
      const receipt=roomWorkReceipt.parse(raw);
      // Persist the assignment first. Push is best effort and cannot cause duplicate work.
      if(d.op==="assign"&&config.url!=="postgresql:"){
        await fetcher(validConfig(config)+"/functions/v1/deliver-room-push",{method:"POST",headers:{apikey:config.publishableKey,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({...scope,jid:receipt.id}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(6500)}).catch(()=>undefined);
      }
      return jsonResponse(receipt);
    }
    if(data.action==="myProfile")return jsonResponse(myProfile.parse(await providerRequest(config,token,"/rest/v1/rpc/hotel_my_guest_profile",fetcher,{...scope,d:data.command},true)));
    if(data.action==="returningGuests")return jsonResponse(returningMatches.parse(await providerRequest(config,token,"/rest/v1/rpc/hotel_returning_guests",fetcher,{...scope,d:{phone:data.phone}},true)));
    if(extendedFinance && (data.action==="financeReporting" || data.action==="treasury"))
      throw new BoundaryError(403,"scope_forbidden");
    if(data.action==="financeReporting") return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_finance_reporting",fetcher,{...scope,d:data.command},true));
    if(data.action==="treasury") return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_treasury_operation",fetcher,{...scope,d:data.command},true));
    if(data.action==="operationalFinance") {
      const controlOps=["accountsRead","createAccount","setRoute","transfer","fundExpense","voidFundExpense"];
      const payrollOps=["payrollRead","createPayrollRun","setPayrollLine","approvePayrollRun","payrollPayment"];
      if(!extendedFinance && (payrollOps.includes(data.command.op) || controlOps.includes(data.command.op) || data.command.op==="report"))
        throw new BoundaryError(403,"scope_forbidden");
      const rpc=payrollOps.includes(data.command.op)?"hotel_payroll_control":controlOps.includes(data.command.op)?"hotel_finance_control":data.command.op==="report"?"hotel_operational_finance_report":"hotel_operational_finance";
      return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,{...scope,d:data.command},true));
    }
    if(data.action==="stayCenter") return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_stay_center",fetcher,{...scope,d:data.command},true));
    if(data.action==="guestService") return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_guest_services",fetcher,{...scope,d:data.command},true));
    if(data.action==="destination")return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_platform_destination",fetcher,{...scope,d:data.command},true));
    if(data.action==="marketRead"||data.action==="marketConsent"||data.action==="webHistory"||data.action==="webSearch"||data.action==="webSubmit"){
      return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_web_booking",fetcher,{...scope,d:data},true));
    }
    const name=data.action==="feed"?"hotel_offer_feed":data.action==="subscribe"?"hotel_set_offer_subscription":"hotel_mark_offer_read";
    const args=data.action==="subscribe"?{...scope,enabled:data.enabled}:data.action==="read"?{...scope,offer:data.offerId}:scope;
    const raw=await providerRequest(config,token,"/rest/v1/rpc/"+name,fetcher,args);
    if(data.action==="feed"){
      const rows=z.array(offerFeedRow).max(100).safeParse(raw);
      if(!rows.success)throw new BoundaryError(503,"identity_unavailable");
      return jsonResponse({offers:rows.data});
    }
    if(typeof raw!=="boolean")throw new BoundaryError(503,"identity_unavailable");
    if(data.action==="read"&&!raw)throw new BoundaryError(404,"offer_unavailable");
    if(data.action==="subscribe"&&raw!==data.enabled)throw new BoundaryError(503,"identity_unavailable");
    return jsonResponse(data.action==="subscribe"?{subscribed:raw}:{read:true});
  }catch(error){
    if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
    return jsonResponse({error:"identity_unavailable"},503);
  }
}

const dateString=z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const moneyMinor=z.number().int().min(0).max(28000000000);
const eventKind=z.enum(["created","confirmed","cancelled","expired","room_changed","dates_changed","date_request_submitted","date_request_approved","date_request_rejected","date_request_withdrawn","receipt_recorded","refund_recorded","settlement_corrected"]);
const eventSchema=z.object({event_key:z.string().min(1).max(100),reservation_id:uuid,kind:eventKind,event_at:z.string().datetime({offset:true}),arrival:dateString.nullable(),departure:dateString.nullable(),currency:z.string().length(3).nullable(),total_minor:moneyMinor.nullable(),is_read:z.boolean()});
const bookingSchema=z.object({reservation_id:uuid,allocation_id:uuid,status:z.enum(["hold","confirmed","cancelled","expired"]),arrival:dateString,departure:dateString,currency:z.string().length(3),total_minor:moneyMinor});
const dateInputs={reservationId:uuid,allocationId:uuid,arrival:dateString,departure:dateString,dropOffer:z.boolean()};
const requestHistoryRow=z.object({request_id:uuid,reservation_id:uuid,arrival:dateString,departure:dateString,currency:z.string().length(3),total_minor:moneyMinor,status:z.enum(["pending","approved","rejected","withdrawn"]),created_at:z.string().datetime({offset:true}),decided_at:z.string().datetime({offset:true}).nullable()});
const emailPreferences=z.object({bookingEmail:z.boolean(),offerEmail:z.boolean()});
const customerBookingAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("requestHistory")}),
 z.strictObject({...offerScope,action:z.literal("emailPreferences")}),
 z.strictObject({...offerScope,action:z.literal("saveEmailPreferences"),bookingEmail:z.boolean(),offerEmail:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("bookings")}),
 z.strictObject({...offerScope,action:z.literal("events")}),
 z.strictObject({...offerScope,action:z.literal("readEvent"),eventKey:z.string().min(1).max(100)}),
 z.strictObject({...offerScope,action:z.literal("claim"),reservationId:uuid,secret:z.string().regex(/^[0-9a-f]{64}$/)}),
 z.strictObject({...offerScope,...dateInputs,action:z.literal("quote")}),
 z.strictObject({...offerScope,...dateInputs,action:z.literal("request"),expectedTotal:moneyMinor,requestId:uuid}),
 z.strictObject({...offerScope,action:z.literal("withdraw"),requestId:uuid}),
]);
const quoteSchema=z.object({currency:z.string().length(3),nights:z.number().int().min(1).max(14),nightlyMinor:moneyMinor,subtotalMinor:moneyMinor,discountMinor:moneyMinor,taxMinor:moneyMinor,totalMinor:moneyMinor,previousTotalMinor:moneyMinor,ratePlanId:uuid,offerId:uuid.nullable(),allocationId:uuid});
export async function handleCustomerBookingRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=customerBookingAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data;
  const scope={c:d.companyId,p:d.propertyId};
  let rpc:string;
  let args:Record<string,string|boolean|number>=scope;
  switch(d.action){
   case "bookings":rpc="hotel_customer_bookings";break;
   case "requestHistory":rpc="hotel_customer_date_request_history";break;
   case "emailPreferences":rpc="hotel_customer_email_preferences";break;
   case "saveEmailPreferences":rpc="hotel_set_customer_email_preferences";args={...scope,booking_email:d.bookingEmail,offer_email:d.offerEmail};break;
   case "events":rpc="hotel_customer_booking_feed";break;
   case "readEvent":rpc="hotel_mark_booking_event_read";args={...scope,event:d.eventKey};break;
   case "claim":rpc="hotel_claim_booking";args={...scope,res:d.reservationId,secret:d.secret};break;
   case "withdraw":rpc="hotel_withdraw_customer_dates";args={...scope,req:d.requestId};break;
   case "quote":
   case "request":
    rpc=d.action==="quote"?"hotel_customer_date_quote":"hotel_request_customer_dates";
    args={...scope,res:d.reservationId,expected_allocation:d.allocationId,a:d.arrival,b:d.departure,drop_offer:d.dropOffer,...(d.action==="request"?{expected_total:d.expectedTotal,req:d.requestId}:{})};break;
  }
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="requestHistory"){
   const result=z.array(requestHistoryRow).max(100).safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({items:result.data});
  }
  if(d.action==="emailPreferences"||d.action==="saveEmailPreferences"){
   const result=emailPreferences.safeParse(raw);
   if(!result.success||(d.action==="saveEmailPreferences"&&(result.data.bookingEmail!==d.bookingEmail||result.data.offerEmail!==d.offerEmail)))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({preferences:result.data});
  }
  if(d.action==="bookings"||d.action==="events"){
   const result=d.action==="bookings"?z.array(bookingSchema).max(100).safeParse(raw):z.array(eventSchema).max(100).safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({items:result.data});
  }
  if(d.action==="quote"){
   const result=quoteSchema.safeParse(raw);
   if(!result.success||result.data.allocationId!==d.allocationId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({quote:result.data});
  }
  if(d.action==="request"){
   if(raw!==d.requestId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({requestId:raw});
  }
  if(raw===false)throw new BoundaryError(409,"booking_action_unavailable");
  if(raw!==true)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({ok:true});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const staffBookingAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("issueClaim"),reservationId:uuid}),
 z.strictObject({...offerScope,action:z.literal("revokeClaim"),reservationId:uuid}),
 z.strictObject({...offerScope,action:z.literal("pendingRequests")}),
 z.strictObject({...offerScope,action:z.literal("decide"),requestId:uuid,approve:z.boolean(),reason:z.string().trim().min(1).max(500)}),
]);
const pendingDateRow=z.object({request_id:uuid,reservation_id:uuid,arrival:dateString,departure:dateString,currency:z.string().length(3),total_minor:moneyMinor,status:z.literal("pending")});
export async function handleStaffBookingRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=staffBookingAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data;
  const scope={c:d.companyId,p:d.propertyId};
  let rpc:string;
  let args:Record<string,string|boolean|number>=scope;
  switch(d.action){
   case "issueClaim":rpc="hotel_issue_booking_claim";args={...scope,res:d.reservationId};break;
   case "revokeClaim":rpc="hotel_revoke_booking_claim";args={...scope,res:d.reservationId};break;
   case "pendingRequests":rpc="hotel_list_staff_date_requests";break;
   case "decide":rpc="hotel_decide_customer_dates";args={...scope,req:d.requestId,approve:d.approve,why:d.reason};break;
  }
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="issueClaim"){
   const result=z.string().regex(/^[0-9a-f]{64}$/).safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({claimCode:result.data});
  }
  if(d.action==="pendingRequests"){
   const result=z.array(pendingDateRow).max(100).safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({items:result.data});
  }
  if(d.action==="decide"){
   if(raw!==(d.approve?"approved":"rejected"))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({status:raw});
  }
  if(raw===false)throw new BoundaryError(409,"booking_action_unavailable");
  if(raw!==true)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({ok:true});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const pushAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("config")}),
 z.strictObject({...offerScope,action:z.literal("hrConfig")}),
 z.strictObject({...offerScope,action:z.literal("hrRegister"),endpoint:z.string().min(20).max(1800)}),
 z.strictObject({...offerScope,action:z.literal("hrDisable"),endpoint:z.string().min(20).max(1800)}),
 z.strictObject({...offerScope,action:z.literal("register"),endpoint:z.string().min(20).max(1800),booking:z.boolean(),offers:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("disable"),endpoint:z.string().min(20).max(1800)}),
]);
export async function handlePushRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch,publicKey=process.env["HOTEL_WEB_PUSH_PUBLIC_KEY"]??"",enabled=process.env["HOTEL_WEB_PUSH_ENABLED"]==="true"):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=pushAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data;
  if(d.action==="hrConfig"||d.action==="hrRegister"){
   const key=await providerRequest(config,token,"/rest/v1/rpc/hotel_room_push_config",fetcher,{c:d.companyId,p:d.propertyId},true);
   if(typeof key!=="string"||!/^B[A-Za-z0-9_-]{86}$/.test(key))throw new BoundaryError(503,"push_unavailable");
   publicKey=key;
  }else if((d.action==="config"||d.action==="register")&&!enabled){
   const result=z.object({key:z.string().regex(/^B[A-Za-z0-9_-]{86}$/)}).parse(await providerRequest(config,token,"/rest/v1/rpc/hotel_market_guest",fetcher,{d:{op:"key"}},true));
   publicKey=result.key;
  }else if(d.action!=="disable"&&d.action!=="hrDisable"&&(!enabled||!/^B[A-Za-z0-9_-]{86}$/.test(publicKey)))throw new BoundaryError(503,"push_unavailable");
  if(d.action==="config"||d.action==="hrConfig")return jsonResponse({publicKey});
  const scope={c:d.companyId,p:d.propertyId,ep:d.endpoint};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="hrRegister"?"hotel_register_workforce_push_device":d.action==="hrDisable"?"hotel_disable_workforce_push_device":d.action==="register"?"hotel_register_push_device":"hotel_disable_push_device"),fetcher,d.action==="register"?{...scope,booking:d.booking,offers:d.offers}:scope,true);
  if(raw===false)throw new BoundaryError(409,"push_unavailable");
  if(raw!==true)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({ok:true});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const staffOfferAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("catalog")}),
 z.strictObject({...offerScope,action:z.literal("publish"),planId:uuid,offerId:uuid,title:z.string().trim().min(1).max(120),description:z.string().trim().min(1).max(1000),discountBps:z.number().int().min(1).max(9000),endsAt:z.string().datetime({offset:true})}),
 z.strictObject({...offerScope,action:z.literal("withdraw"),offerId:uuid}),
]);
const staffOfferCatalog=z.object({
 plans:z.array(z.object({id:uuid,name:z.string(),currency:z.string().length(3),nightly_minor:moneyMinor,valid_from:dateString,valid_to:dateString})).max(100),
 offers:z.array(z.object({id:uuid,rate_plan_id:uuid,title:z.string(),description:z.string(),discount_bps:z.number().int().min(1).max(9000),ends_at:z.string().datetime({offset:true}),withdrawn_at:z.string().datetime({offset:true}).nullable()})).max(100),
 subscribers:z.number().int().nonnegative(),
});
export async function handleStaffOfferRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=staffOfferAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data;
  const scope={c:d.companyId,p:d.propertyId};
  const rpc=d.action==="catalog"?"hotel_staff_offer_catalog":d.action==="publish"?"hotel_publish_offer":"hotel_withdraw_offer";
  const args=d.action==="publish"?{...scope,plan:d.planId,offer:d.offerId,heading:d.title,details:d.description,bps:d.discountBps,expiry:d.endsAt}:d.action==="withdraw"?{...scope,offer:d.offerId}:scope;
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="catalog"){
   const result=staffOfferCatalog.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({catalog:result.data});
  }
  if(d.action==="publish"){
   if(raw!==d.offerId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({offerId:raw});
  }
  if(raw!==true)throw new BoundaryError(409,"offer_unavailable");
  return jsonResponse({ok:true});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const settlementAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("worklist")}),
 z.strictObject({...offerScope,action:z.literal("statement"),reservationId:uuid}),
 z.strictObject({...offerScope,action:z.literal("summary"),reservationId:uuid}),
 z.strictObject({...offerScope,action:z.literal("record"),reservationId:uuid,requestId:uuid,kind:z.enum(["receipt","refund"]),amountMinor:moneyMinor.positive(),currency:z.string().regex(/^[A-Z]{3}$/),method:z.enum(["cash","bankTransfer","externalCard"]),reference:z.string().regex(/^[A-Za-z0-9_.:-]{1,120}$/)}),
]);
const settlementSummary=z.object({currency:z.string().length(3),totalMinor:moneyMinor,roomBaseMinor:moneyMinor.optional(),extrasMinor:moneyMinor.optional(),recordedReceiptsMinor:z.number().int().nonnegative().safe(),recordedRefundsMinor:z.number().int().nonnegative().safe(),recordedNetMinor:moneyMinor,dueMinor:moneyMinor.nullable(),creditMinor:moneyMinor.nullable(),reviewRequired:z.boolean()});
const settlementWorklist=z.array(z.object({reservation_id:uuid,arrival:dateString,departure:dateString,status:z.enum(["hold","confirmed","cancelled","expired"]),summary:settlementSummary})).max(100);
const subledgerAccount=z.enum(["booking_receivable","contracted_stay","receipt_clearing"]);
const financialStatement=z.object({documentType:z.literal("reservation_statement"),summary:settlementSummary,ledgerNetMinor:z.number().int().safe(),reconciled:z.boolean(),truncated:z.boolean(),postings:z.array(z.object({id:uuid,source_kind:z.enum(["initial_charge","date_adjustment","receipt","refund","cancellation_credit","extra_charge","extra_credit"]),amount_minor:moneyMinor,currency:z.string().length(3),occurred_at:z.string().datetime({offset:true}),debit_account:subledgerAccount,credit_account:subledgerAccount,is_correction:z.boolean().optional()})).max(200)});
export async function handleReservationSettlementRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=settlementAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(parsed.data));
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data;
  const base={c:d.companyId,p:d.propertyId};
  const scope=d.action==="worklist"?base:{...base,res:d.reservationId};
  const rpc=d.action==="worklist"?"hotel_finance_settlement_worklist":d.action==="summary"?"hotel_reservation_settlement_summary":d.action==="statement"?"hotel_reservation_financial_statement":"hotel_record_reservation_settlement";
  const args=d.action==="record"?{...scope,req:d.requestId,entry_kind:d.kind,amount:d.amountMinor,entry_currency:d.currency,entry_method:d.method,reference:d.reference}:scope;
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="statement"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=financialStatement.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({statement:result.data});
  }
  if(d.action==="worklist"){
   const result=settlementWorklist.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({items:result.data});
  }
  if(d.action==="summary"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=settlementSummary.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({summary:result.data});
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({entryId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const groupLine=z.strictObject({roomId:uuid,planId:uuid,offerId:uuid.nullable().optional(),adults:z.number().int().min(1).max(30),children:z.number().int().min(0).max(29),guestName:z.string().trim().min(1).max(160),email:z.string().trim().email().max(254).nullable().optional(),phone:z.string().trim().min(1).max(64).nullable().optional(),expectedTotal:moneyMinor}).refine(x=>x.adults+x.children<=30&&!!(x.email||x.phone));
const groupChannel=z.enum(["direct","corporate","travelAgent"]);
const groupMoney=z.number().int().min(0).max(560000000000);
const groupAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("list")}),
 z.strictObject({...offerScope,action:z.literal("options"),arrival:dateString,departure:dateString,adults:z.number().int().min(1).max(30),children:z.number().int().min(0).max(29)}),
 z.strictObject({...offerScope,action:z.literal("read"),groupId:uuid}),
 z.strictObject({...offerScope,action:z.literal("create"),requestId:uuid,name:z.string().trim().min(1).max(160),channel:groupChannel,arrival:dateString,departure:dateString,lines:z.array(groupLine).min(2).max(20),expectedTotal:groupMoney}),
]);
const groupResult=z.object({id:uuid,name:z.string(),channel:groupChannel,currency:z.string().length(3),initialTotalMinor:groupMoney,activeTotalMinor:groupMoney,members:z.array(z.object({reservationId:uuid,roomId:uuid,status:z.enum(["hold","confirmed","cancelled","expired"]),arrival:dateString,departure:dateString,totalMinor:moneyMinor})).min(2).max(20)});
const groupOptions=z.array(z.object({room_id:uuid,room_code:z.string(),capacity:z.number().int().positive(),plan_id:uuid,plan_name:z.string(),currency:z.string().length(3),total_minor:moneyMinor})).max(100);
const groupRegister=z.array(z.object({group_id:uuid,group_name:z.string(),channel:groupChannel,currency:z.string().length(3),initial_total_minor:groupMoney,active_total_minor:groupMoney,member_count:z.number().int().min(2).max(20),active_count:z.number().int().min(0).max(20),created_at:z.string().datetime({offset:true})})).max(50);
export async function handleReservationGroupRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=groupAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="options"&&d.adults+d.children>30)throw new BoundaryError(400,"invalid_request");
  if(d.action==="create"&&(new Set(d.lines.map(x=>x.roomId.toLowerCase())).size!==d.lines.length||d.lines.reduce((sum,x)=>sum+x.expectedTotal,0)!==d.expectedTotal))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId};
  const rpc=d.action==="create"?"hotel_create_reservation_group":d.action==="read"?"hotel_read_reservation_group":d.action==="options"?"hotel_group_room_options":"hotel_list_reservation_groups";
  const args=d.action==="create"?{...scope,req:d.requestId,label:d.name,channel:d.channel,a:d.arrival,b:d.departure,lines:d.lines,expected_total:d.expectedTotal}:d.action==="read"?{...scope,g:d.groupId}:d.action==="options"?{...scope,a:d.arrival,b:d.departure,ad:d.adults,ch:d.children}:scope;
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="options"||d.action==="list"){
   const result=(d.action==="options"?groupOptions:groupRegister).safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({items:result.data});
  }
  if(d.action==="create"){
   const result=uuid.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({groupId:result.data});
  }
  if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
  const result=groupResult.safeParse(raw);
  if(!result.success||result.data.id!==d.groupId)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({group:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const groupOperationQuote=z.strictObject({groupId:uuid,action:z.enum(["amend","cancel"]),arrival:dateString.nullable(),departure:dateString.nullable(),dropOffer:z.boolean(),currency:z.string().regex(/^[A-Z]{3}$/),previousTotalMinor:groupMoney,activeTotalMinor:groupMoney,members:z.array(z.strictObject({reservationId:uuid,roomId:uuid,allocationId:uuid,arrival:dateString,departure:dateString,planId:uuid,previousOfferId:uuid.nullable(),offerId:uuid.nullable(),previousTotalMinor:moneyMinor,totalMinor:moneyMinor})).min(2).max(20)});
const groupOperationInput={...offerScope,groupId:uuid,operation:z.enum(["amend","cancel"]),arrival:dateString.nullable(),departure:dateString.nullable(),dropOffer:z.boolean()};
const groupOperationAction=z.discriminatedUnion("action",[
 z.strictObject({...groupOperationInput,action:z.literal("quote")}),
 z.strictObject({...groupOperationInput,action:z.literal("apply"),requestId:uuid,quote:groupOperationQuote,reason:z.string().trim().min(1).max(500)}),
]);
export async function handleGroupOperationRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=groupOperationAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.operation==="amend"?(!d.arrival||!d.departure||d.arrival>=d.departure):(d.arrival!==null||d.departure!==null||d.dropOffer))throw new BoundaryError(400,"invalid_request");
  if(d.action==="apply"&&(d.quote.groupId!==d.groupId||d.quote.action!==d.operation||d.quote.arrival!==d.arrival||d.quote.departure!==d.departure||d.quote.dropOffer!==d.dropOffer))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const args={c:d.companyId,p:d.propertyId,g:d.groupId,op:d.operation,a:d.arrival,b:d.departure,drop_offer:d.dropOffer};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="quote"?"hotel_quote_group_operation":"hotel_apply_group_operation"),fetcher,d.action==="quote"?args:{...args,req:d.requestId,accepted:d.quote,why:d.reason},true);
  if(d.action==="apply"){
   const result=uuid.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({operationId:result.data});
  }
  const result=groupOperationQuote.safeParse(raw);
  if(!result.success||result.data.groupId!==d.groupId||result.data.action!==d.operation||result.data.arrival!==d.arrival||result.data.departure!==d.departure||result.data.dropOffer!==d.dropOffer)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({quote:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const corporateAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("list")}),
 z.strictObject({...offerScope,action:z.literal("create"),accountId:uuid,code:z.string().regex(/^[A-Z0-9_-]{1,32}$/),name:z.string().trim().min(1).max(160),creditLimitMinor:groupMoney}),
 z.strictObject({...offerScope,action:z.literal("assign"),groupId:uuid,accountId:uuid}),
 z.strictObject({...offerScope,action:z.literal("payer"),groupId:uuid}),
]);
const corporateRegister=z.array(z.object({account_id:uuid,code:z.string(),name:z.string(),currency:z.string().regex(/^[A-Z]{3}$/),credit_limit_minor:groupMoney,exposure_minor:z.number().int().nonnegative().safe(),available_minor:groupMoney})).max(100);
const corporatePayer=z.object({groupId:uuid,payerType:z.enum(["unassigned","corporate"]),accountId:uuid.nullable(),accountName:z.string().nullable(),currency:z.string().regex(/^[A-Z]{3}$/)}).refine(x=>x.payerType==="corporate"?x.accountId!==null&&x.accountName!==null:x.accountId===null&&x.accountName===null);
export async function handleCorporateAccountRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=corporateAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data,scope={c:d.companyId,p:d.propertyId};
  const rpc=d.action==="list"?"hotel_corporate_account_register":d.action==="create"?"hotel_create_corporate_account":d.action==="assign"?"hotel_assign_group_corporate_payer":"hotel_group_payer_summary";
  const args=d.action==="create"?{...scope,acct:d.accountId,account_code:d.code,account_name:d.name,credit_limit:d.creditLimitMinor}:d.action==="assign"?{...scope,g:d.groupId,acct:d.accountId}:d.action==="payer"?{...scope,g:d.groupId}:scope;
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="list"){
   const result=corporateRegister.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({items:result.data});
  }
  if(d.action==="payer"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=corporatePayer.safeParse(raw);
   if(!result.success||result.data.groupId!==d.groupId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({payer:result.data});
  }
  if(d.action==="create"){
   if(raw!==d.accountId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({accountId:raw});
  }
  if(raw!==true)throw new BoundaryError(409,"booking_action_unavailable");
  return jsonResponse({ok:true});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const groupBillingAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,groupId:uuid,action:z.literal("statement")}),
 z.strictObject({...offerScope,groupId:uuid,action:z.literal("receipt"),requestId:uuid,amountMinor:groupMoney.positive(),expectedDueMinor:groupMoney,currency:z.string().regex(/^[A-Z]{3}$/),method:z.enum(["cash","bankTransfer","externalCard"]),reference:z.string().regex(/^[A-Za-z0-9_.:-]{1,120}$/)}),
]);
const groupBillingStatement=z.object({groupId:uuid,currency:z.string().length(3),accountId:uuid.nullable(),contractedTotalMinor:groupMoney,recordedNetMinor:groupMoney,dueMinor:groupMoney.nullable(),creditMinor:groupMoney.nullable(),reviewRequired:z.boolean(),members:z.array(z.object({reservationId:uuid,summary:settlementSummary})).min(2).max(20),receipts:z.array(z.object({id:uuid,amount_minor:groupMoney,recorded_at:z.string().datetime({offset:true}),method:z.enum(["cash","bankTransfer","externalCard"])})).max(100)});
export async function handleGroupBillingRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=groupBillingAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="receipt"&&d.amountMinor>d.expectedDueMinor)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId,g:d.groupId};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="statement"?"hotel_group_billing_statement":"hotel_record_group_receipt"),fetcher,d.action==="statement"?scope:{...scope,req:d.requestId,amount:d.amountMinor,expected_due:d.expectedDueMinor,entry_currency:d.currency,entry_method:d.method,reference:d.reference},true);
  if(d.action==="statement"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=groupBillingStatement.safeParse(raw);
   if(!result.success||result.data.groupId!==d.groupId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({statement:result.data});
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({receiptId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const groupRefundScope={...offerScope,groupId:uuid,receiptId:uuid};
const groupRefundAction=z.discriminatedUnion("action",[
 z.strictObject({...groupRefundScope,action:z.literal("quote")}),
 z.strictObject({...groupRefundScope,action:z.literal("record"),requestId:uuid,amountMinor:groupMoney.positive(),expectedRefundableMinor:groupMoney,reference:z.string().regex(/^[A-Za-z0-9_.:-]{1,120}$/),reason:z.string().trim().min(1).max(500)}),
]);
const groupRefundQuote=z.object({groupId:uuid,receiptId:uuid,currency:z.string().regex(/^[A-Z]{3}$/),method:z.enum(["cash","bankTransfer","externalCard"]),originalMinor:groupMoney,previousRefundsMinor:groupMoney,refundableMinor:groupMoney.nullable(),reviewRequired:z.boolean(),members:z.array(z.object({reservationId:uuid,originalMinor:moneyMinor,refundableMinor:moneyMinor})).min(1).max(20)});
export async function handleGroupRefundRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=groupRefundAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="record"&&d.amountMinor>d.expectedRefundableMinor)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId,g:d.groupId,original:d.receiptId};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="quote"?"hotel_group_refund_quote":"hotel_record_group_refund"),fetcher,d.action==="quote"?scope:{...scope,req:d.requestId,amount:d.amountMinor,expected_refundable:d.expectedRefundableMinor,reference:d.reference,why:d.reason},true);
  if(d.action==="quote"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=groupRefundQuote.safeParse(raw);
   if(!result.success||result.data.groupId!==d.groupId||result.data.receiptId!==d.receiptId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({quote:result.data});
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({refundId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const termDays=z.number().int().min(0).max(180);
const agingMinor=z.number().int().nonnegative().safe();
const corporateTermsAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("aging")}),
 z.strictObject({...offerScope,action:z.literal("terms"),groupId:uuid}),
 z.strictObject({...offerScope,action:z.literal("setDefault"),accountId:uuid,requestId:uuid,expectedDays:termDays.nullable(),days:termDays}),
 z.strictObject({...offerScope,action:z.literal("approveGroup"),groupId:uuid,days:termDays}),
]);
const agingTotals=z.object({exposureMinor:agingMinor,currentMinor:agingMinor,days1to30Minor:agingMinor,days31to60Minor:agingMinor,days61to90Minor:agingMinor,daysOver90Minor:agingMinor,reviewMinor:agingMinor,accountCount:z.number().int().nonnegative().safe()}).refine(x=>x.exposureMinor===x.currentMinor+x.days1to30Minor+x.days31to60Minor+x.days61to90Minor+x.daysOver90Minor+x.reviewMinor);
const agingRow=z.object({id:uuid,code:z.string(),name:z.string(),payment_days:termDays.nullable(),currency:z.string().length(3),exposure_minor:agingMinor,current_minor:agingMinor,days_1_30_minor:agingMinor,days_31_60_minor:agingMinor,days_61_90_minor:agingMinor,days_over_90_minor:agingMinor,review_minor:agingMinor}).refine(x=>x.exposure_minor===x.current_minor+x.days_1_30_minor+x.days_31_60_minor+x.days_61_90_minor+x.days_over_90_minor+x.review_minor);
const agingReport=z.object({asOf:dateString,currency:z.string().length(3),totals:agingTotals,accounts:z.array(agingRow).max(100)});
const groupTerms=z.object({groupId:uuid,accountId:uuid.nullable(),approvalDate:dateString.nullable(),paymentDays:termDays.nullable(),dueDate:dateString.nullable()}).refine(x=>x.paymentDays===null?(x.approvalDate===null&&x.dueDate===null):(x.accountId!==null&&x.approvalDate!==null&&x.dueDate!==null));
export async function handleCorporateTermsRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=corporateTermsAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data,scope={c:d.companyId,p:d.propertyId};
  const rpc=d.action==="aging"?"hotel_corporate_aging_report":d.action==="terms"?"hotel_group_terms_summary":d.action==="setDefault"?"hotel_set_corporate_payment_terms":"hotel_approve_existing_group_terms";
  const args=d.action==="aging"?scope:d.action==="terms"?{...scope,g:d.groupId}:d.action==="setDefault"?{...scope,acct:d.accountId,req:d.requestId,expected_days:d.expectedDays,days:d.days}:{...scope,g:d.groupId,days:d.days};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="aging"){
   const result=agingReport.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({report:result.data});
  }
  if(d.action==="terms"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=groupTerms.safeParse(raw);
   if(!result.success||result.data.groupId!==d.groupId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({terms:result.data});
  }
  if(d.action==="setDefault"){
   const result=uuid.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({changeId:result.data});
  }
  const result=dateString.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({dueDate:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const docKind=z.enum(["initialDemand","debitAdjustment","creditAdjustment"]);
const documentMoney=z.number().int().nonnegative().safe();
const groupDocumentQuote=z.strictObject({documentType:z.literal("operationalBilling"),groupId:uuid,kind:docKind,initialDocumentId:uuid.nullable(),groupName:z.string().min(1).max(160),propertyName:z.string().min(1).max(200),accountId:uuid,accountName:z.string().min(1).max(160),dueDate:dateString,currency:z.string().regex(/^[A-Z]{3}$/),totalMinor:documentMoney,lines:z.array(z.strictObject({postingId:uuid,reservationId:uuid,amountMinor:moneyMinor,occurredAt:z.string().datetime({offset:true})})).min(1).max(50)}).refine(q=>q.totalMinor===q.lines.reduce((s,l)=>s+l.amountMinor,0)&&new Set(q.lines.map(l=>l.postingId)).size===q.lines.length&&(q.kind==="initialDemand")===(q.initialDocumentId===null));
const documentScope={...offerScope,groupId:uuid};
const groupDocumentAction=z.discriminatedUnion("action",[
 z.strictObject({...documentScope,action:z.literal("quote")}),
 z.strictObject({...documentScope,action:z.literal("issue"),requestId:uuid,quote:groupDocumentQuote}),
 z.strictObject({...documentScope,action:z.literal("list")}),
 z.strictObject({...documentScope,action:z.literal("read"),documentId:uuid}),
]);
const documentList=z.array(z.object({id:uuid,document_no:z.number().int().positive().safe(),kind:docKind,total_minor:documentMoney,currency:z.string().length(3),issued_at:z.string().datetime({offset:true}),initial_document_id:uuid.nullable()})).max(100);
const documentRead=z.object({id:uuid,documentNo:z.number().int().positive().safe(),issuedAt:z.string().datetime({offset:true}),snapshot:groupDocumentQuote});
export async function handleGroupDocumentRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=groupDocumentAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="issue"&&d.quote.groupId!==d.groupId)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId,g:d.groupId};
  const rpc=d.action==="quote"?"hotel_quote_group_document":d.action==="issue"?"hotel_issue_group_document":d.action==="list"?"hotel_list_group_documents":"hotel_read_group_document";
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,d.action==="issue"?{...scope,req:d.requestId,accepted:d.quote}:d.action==="read"?{...scope,doc:d.documentId}:scope,true);
  if(d.action==="quote"){
   if(raw===null)return jsonResponse({quote:null});
   const result=groupDocumentQuote.safeParse(raw);
   if(!result.success||result.data.groupId!==d.groupId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({quote:result.data});
  }
  if(d.action==="list"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=documentList.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({items:result.data});
  }
  if(d.action==="read"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=documentRead.safeParse(raw);
   if(!result.success||result.data.id!==d.documentId||result.data.snapshot.groupId!==d.groupId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({document:result.data});
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({documentId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const correctionReason=z.string().trim().min(1).max(500);
const correctionAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("list"),reservationId:uuid}),
 z.strictObject({...offerScope,action:z.literal("request"),reservationId:uuid,entryId:uuid,requestId:uuid,reason:correctionReason}),
 z.strictObject({...offerScope,action:z.literal("decide"),correctionId:uuid,decision:z.enum(["approved","rejected"]),reason:correctionReason}),
]);
const correctionRegister=z.object({reservationId:uuid,entries:z.array(z.object({id:uuid,kind:z.enum(["receipt","refund"]),amount_minor:moneyMinor,currency:z.string().length(3),recorded_at:z.string().datetime({offset:true}),external_reference:z.string().max(120),reversed:z.boolean()})).max(100),requests:z.array(z.object({id:uuid,original_entry_id:uuid,status:z.enum(["pending","approved","rejected"]),reason:correctionReason,decision_reason:correctionReason.nullable(),created_at:z.string().datetime({offset:true}),reversal_entry_id:uuid.nullable(),can_decide:z.boolean()})).max(100)});
export async function handleSettlementCorrectionRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=correctionAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data,scope={c:d.companyId,p:d.propertyId};
  const rpc=d.action==="list"?"hotel_settlement_correction_register":d.action==="request"?"hotel_request_settlement_correction":"hotel_decide_settlement_correction";
  const args=d.action==="list"?{...scope,res:d.reservationId}:d.action==="request"?{...scope,res:d.reservationId,eid:d.entryId,req:d.requestId,why:d.reason}:{...scope,rid:d.correctionId,decision:d.decision,why:d.reason};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="list"){
   if(raw===null)throw new BoundaryError(404,"booking_action_unavailable");
   const result=correctionRegister.safeParse(raw);
   if(!result.success||result.data.reservationId!==d.reservationId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({register:result.data});
  }
  const result=uuid.safeParse(raw);
  if(!result.success||(d.action==="decide"&&result.data!==d.correctionId))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({correctionId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const stayOperation=z.enum(["checkIn","checkOut"]);
const stayAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("checkoutReview"),reservationId:uuid}),
 z.strictObject({...offerScope,action:z.literal("list")}),
 z.strictObject({...offerScope,action:z.literal("record"),reservationId:uuid,allocationId:uuid,requestId:uuid,operation:stayOperation,confirmed:z.literal(true)}),
]);
const stayResult=z.object({reservationId:uuid,status:z.enum(["inHouse","checkedOut"]),checkedInAt:z.string().datetime({offset:true}),checkedOutAt:z.string().datetime({offset:true}).nullable()}).refine(x=>(x.status==="checkedOut")===(x.checkedOutAt!==null));
const stayRow=z.object({phone:z.string().nullable().optional(),expected_at:z.string().datetime({offset:true}).optional(),oldest_order:z.string().datetime({offset:true}).nullable().optional(),open_orders:z.number().int().nonnegative().optional(),approvals:z.number().int().nonnegative().optional(),reservation_id:uuid,allocation_id:uuid,room_id:uuid,room_code:z.string(),guest_name:z.string(),arrival:dateString,departure:dateString,status:z.enum(["arrivalDue","inHouse","checkedOut","noShowReview"]),checked_in_at:z.string().datetime({offset:true}).nullable(),checked_out_at:z.string().datetime({offset:true}).nullable(),priority:z.number().int().min(0).max(4),pending_date_request:z.boolean(),release_kind:z.enum(["earlyRelease","noShow"]).nullable().optional()});
const stayWorklist=z.object({cutoff:z.string().optional(),dueToday:z.number().int().nonnegative().optional(),serverTime:z.string().datetime({offset:true}).optional(),businessDate:dateString,items:z.array(stayRow).max(100)});
export async function handleFrontOfficeRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=stayAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(parsed.data));
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data,scope={c:d.companyId,p:d.propertyId};
  if(d.action==="checkoutReview")return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_guest_folio",fetcher,{...scope,res:d.reservationId},true));
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="list"?"hotel_front_office_worklist":"hotel_record_stay_action"),fetcher,d.action==="list"?scope:{...scope,res:d.reservationId,alloc:d.allocationId,req:d.requestId,op:d.operation,confirmed:d.confirmed},true);
  if(d.action==="list"){
   const result=stayWorklist.safeParse(raw);
   if(!result.success)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(result.data);
  }
  const result=stayResult.safeParse(raw);
  if(!result.success||result.data.reservationId!==d.reservationId||(d.operation==="checkOut"&&result.data.status!=="checkedOut"))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({stay:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const readinessState=z.enum(["unknown","dirty","cleaned","ready"]);
const readinessVersion=z.number().int().nonnegative().safe();
const housekeepingAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("list")}),
 z.strictObject({...offerScope,action:z.literal("record"),roomId:uuid,requestId:uuid,expectedVersion:readinessVersion,target:z.enum(["dirty","cleaned","ready"]),reason:z.string().trim().min(1).max(500)}),
]);
const housekeepingRow=z.object({room_id:uuid,room_code:z.string(),inventory_status:z.enum(["active","outOfService","outOfOrder"]),state:readinessState,version:readinessVersion,changed_at:z.string().datetime({offset:true}).nullable(),occupied:z.boolean(),urgent_maintenance:z.boolean().optional(),priority:z.number().int().min(0).max(3)});
const housekeepingList=z.object({items:z.array(housekeepingRow).max(200),canEdit:z.boolean(),canInspect:z.boolean(),roomCount:readinessVersion});
export async function handleHousekeepingRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=housekeepingAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(parsed.data));
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data,scope={c:d.companyId,p:d.propertyId};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="list"?"hotel_housekeeping_worklist":"hotel_record_room_readiness"),fetcher,d.action==="list"?scope:{...scope,r:d.roomId,req:d.requestId,expected_version:d.expectedVersion,target:d.target,why:d.reason},true);
  if(d.action==="list"){
   const result=housekeepingList.safeParse(raw);
   if(!result.success||result.data.items.length>result.data.roomCount||result.data.canInspect&&!result.data.canEdit)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(result.data);
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({eventId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const cleaningTaskAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("list")}),
 z.strictObject({...offerScope,action:z.literal("workerList")}),
 z.strictObject({...offerScope,action:z.literal("assign"),roomId:uuid,requestId:uuid,expectedTaskId:uuid.nullable(),expectedVersion:readinessVersion,workerId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("start"),roomId:uuid,requestId:uuid,expectedTaskId:uuid,expectedVersion:readinessVersion,reason:z.string().trim().min(1).max(500)}),
]);
const cleaningTaskRow=z.object({id:uuid,room_id:uuid,room_code:z.string(),status:z.enum(["queued","assigned","inProgress","inspection","completed"]),assignee_id:uuid.nullable(),version:readinessVersion,readiness_version:readinessVersion,readiness_state:readinessState,updated_at:z.string().datetime({offset:true}),assigned_to_me:z.boolean(),my_acknowledged_at:z.string().nullable().optional(),lead_acknowledged_at:z.string().nullable().optional(),team_members:z.array(uuid).max(10).optional(),team_labels:z.array(z.object({id:uuid,name:z.string().nullable()})).max(10).optional(),team_member:z.boolean().optional(),priority:z.number().int().min(0).max(4)});
const cleaningTaskList=z.object({items:z.array(cleaningTaskRow).max(200),workers:z.array(uuid).max(200),candidates:z.array(z.object({room_id:uuid,room_code:z.string(),readiness_state:z.enum(["unknown","dirty"])})).max(200),workerLabels:z.array(z.object({id:uuid,name:z.string()})).optional(),canAssign:z.boolean(),taskCount:readinessVersion});
export async function handleCleaningTaskRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=cleaningTaskAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  if(parsed.data.action!=="list"&&parsed.data.action!=="workerList"&&((parsed.data.expectedTaskId===null)!==(parsed.data.expectedVersion===0)))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data,scope={c:d.companyId,p:d.propertyId};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="workerList"?"hotel_worker_cleaning_worklist":d.action==="list"?"hotel_cleaning_task_worklist":"hotel_record_cleaning_task"),fetcher,d.action==="list"||d.action==="workerList"?scope:{...scope,r:d.roomId,req:d.requestId,expected_task:d.expectedTaskId,expected_version:d.expectedVersion,op:d.action,worker:d.action==="assign"?d.workerId:null,why:d.reason},true);
  if(d.action==="list"||d.action==="workerList"){
   const result=cleaningTaskList.safeParse(raw);
   if(!result.success||(d.action==="workerList"&&(result.data.canAssign||result.data.items.some(x=>x.assigned_to_me?x.assignee_id!==user.data.id:!(x.team_member&&x.team_members?.includes(user.data.id)))))||result.data.items.length>result.data.taskCount||(!result.data.canAssign&&(result.data.workers.length!==0||result.data.candidates.length!==0||(result.data.workerLabels?.length??0)!==0||result.data.items.some(x=>!x.assigned_to_me&&!(x.team_member&&x.team_members?.includes(user.data.id))))))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(result.data);
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({taskId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const maintenanceScope={...offerScope,roomId:uuid,requestId:uuid,reason:z.string().trim().min(1).max(500)};
const maintenanceBlock=z.enum(["outOfService","outOfOrder"]);
const maintenanceSeverity=z.enum(["routine","urgent"]);
const maintenanceAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("list")}),
 z.strictObject({...maintenanceScope,action:z.literal("report"),severity:maintenanceSeverity}),
 z.strictObject({...maintenanceScope,action:z.literal("start"),ticketId:uuid,expectedVersion:readinessVersion.positive()}),
 z.strictObject({...maintenanceScope,action:z.literal("repair"),ticketId:uuid,expectedVersion:readinessVersion.positive()}),
 z.strictObject({...maintenanceScope,action:z.literal("block"),ticketId:uuid,expectedVersion:readinessVersion.positive(),blockTarget:maintenanceBlock}),
 z.strictObject({...maintenanceScope,action:z.literal("close"),ticketId:uuid,expectedVersion:readinessVersion.positive()}),
]);
const maintenanceRow=z.object({id:uuid,room_id:uuid,room_code:z.string(),inventory_status:z.enum(["active","outOfService","outOfOrder"]),description:z.string().max(500),severity:maintenanceSeverity,status:z.enum(["reported","inProgress","repaired","closed"]),inventory_block:maintenanceBlock.nullable(),version:readinessVersion.positive(),updated_at:z.string().datetime({offset:true}),technician_assigned:z.boolean().optional(),priority:z.number().int().min(0).max(2)});
const maintenanceList=z.object({items:z.array(maintenanceRow).max(200),rooms:z.array(z.object({room_id:uuid,room_code:z.string()})).max(200),canManage:z.boolean(),canControlInventory:z.boolean(),ticketCount:readinessVersion});
export async function handleMaintenanceRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=maintenanceAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data,scope={c:d.companyId,p:d.propertyId};
  const args=d.action==="list"?scope:{...scope,r:d.roomId,req:d.requestId,expected_ticket:d.action==="report"?null:d.ticketId,expected_version:d.action==="report"?0:d.expectedVersion,op:d.action,why:d.reason,severity:d.action==="report"?d.severity:null,block_target:d.action==="block"?d.blockTarget:null};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="list"?"hotel_maintenance_worklist":"hotel_maintenance_action"),fetcher,args,true);
  if(d.action==="list"){
   const result=maintenanceList.safeParse(raw);
   if(!result.success||result.data.items.length>result.data.ticketCount||result.data.canControlInventory&&!result.data.canManage)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(result.data);
  }
  const result=uuid.safeParse(raw);
  if(!result.success||(d.action!=="report"&&result.data!==d.ticketId))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({ticketId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const inHouseMoveScope={...offerScope,reservationId:uuid,allocationId:uuid};
const inHouseMoveAction=z.discriminatedUnion("action",[
 z.strictObject({...inHouseMoveScope,action:z.literal("options")}),
 z.strictObject({...inHouseMoveScope,action:z.literal("move"),targetRoomId:uuid,effectiveDate:dateString,requestId:uuid,reason:z.string().trim().min(1).max(500),confirmed:z.literal(true)}),
]);
const inHouseMoveOptions=z.object({reservationId:uuid,allocationId:uuid,effectiveDate:dateString,departure:dateString,items:z.array(z.object({room_id:uuid,room_code:z.string()})).max(100)});
export async function handleInHouseMoveRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=inHouseMoveAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(parsed.data));
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data,scope={c:d.companyId,p:d.propertyId,res:d.reservationId,expected_alloc:d.allocationId};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="options"?"hotel_in_house_room_options":"hotel_move_in_house_room"),fetcher,d.action==="options"?scope:{...scope,target:d.targetRoomId,expected_date:d.effectiveDate,req:d.requestId,why:d.reason,confirmed:d.confirmed},true);
  if(d.action==="options"){
   const result=inHouseMoveOptions.safeParse(raw);
   if(!result.success||result.data.reservationId!==d.reservationId||result.data.allocationId!==d.allocationId||result.data.departure<=result.data.effectiveDate)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(result.data);
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({moveId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const stayExtensionQuote=z.strictObject({reservationId:uuid,allocationId:uuid,departure:dateString,previousDeparture:dateString,effectiveDate:dateString,currency:z.string().length(3),previousTotalMinor:moneyMinor,totalMinor:moneyMinor,nights:z.number().int().min(1).max(14),subtotalMinor:moneyMinor,taxMinor:moneyMinor}).refine(q=>q.departure>q.previousDeparture&&q.totalMinor>q.previousTotalMinor&&q.subtotalMinor+q.taxMinor===q.totalMinor);
const stayChangeScope={...offerScope,reservationId:uuid,allocationId:uuid};
const stayChangeAction=z.discriminatedUnion("action",[
 z.strictObject({...stayChangeScope,action:z.literal("quote"),departure:dateString}),
 z.strictObject({...stayChangeScope,action:z.literal("extend"),requestId:uuid,quote:stayExtensionQuote,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...stayChangeScope,action:z.literal("release"),requestId:uuid,operation:z.enum(["earlyRelease","noShow"]),effectiveDate:dateString,reason:z.string().trim().min(1).max(500),confirmed:z.literal(true)}),
]);
export async function handleStayChangeRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=stayChangeAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="extend"&&(d.quote.reservationId!==d.reservationId||d.quote.allocationId!==d.allocationId))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(parsed.data));
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId,res:d.reservationId,alloc:d.allocationId};
  const rpc=d.action==="quote"?"hotel_quote_stay_extension":d.action==="extend"?"hotel_apply_stay_extension":"hotel_release_stay_inventory";
  const args=d.action==="quote"?{...scope,new_departure:d.departure}:d.action==="extend"?{...scope,req:d.requestId,accepted:d.quote,why:d.reason}:{...scope,req:d.requestId,op:d.operation,expected_date:d.effectiveDate,why:d.reason,confirmed:d.confirmed};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="quote"){
   const result=stayExtensionQuote.safeParse(raw);
   if(!result.success||result.data.reservationId!==d.reservationId||result.data.allocationId!==d.allocationId||result.data.departure!==d.departure)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({quote:result.data});
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({decisionId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const groupStayMember=z.strictObject({reservation_id:uuid,allocation_id:uuid,room_id:uuid,room_code:z.string().max(32),guest_name:z.string().max(160),arrival:dateString,departure:dateString,state:z.enum(["notArrived","inHouse","checkedOut"]),blocker:z.enum(["reservationNotConfirmed","notInHouse","alreadyArrived","outsideStayDates","pendingDateRequest","unpriced","roomUnavailable","notReady","occupied","urgentMaintenance","allocationIncomplete"]).nullable()});
const groupStayQuote=z.strictObject({groupId:uuid,operation:stayOperation,businessDate:dateString,ready:z.boolean(),members:z.array(groupStayMember).min(2).max(20)}).refine(q=>q.ready===q.members.every(m=>m.blocker===null)&&new Set(q.members.map(m=>m.reservation_id)).size===q.members.length);
const groupStayScope={...offerScope,groupId:uuid,operation:stayOperation};
const groupStayAction=z.discriminatedUnion("action",[
 z.strictObject({...groupStayScope,action:z.literal("quote")}),
 z.strictObject({...groupStayScope,action:z.literal("apply"),requestId:uuid,quote:groupStayQuote,reason:z.string().trim().min(1).max(500),confirmed:z.literal(true)}),
]);
export async function handleGroupStayRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=groupStayAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="apply"&&(!d.quote.ready||d.quote.groupId!==d.groupId||d.quote.operation!==d.operation))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId,g:d.groupId,op:d.operation};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="quote"?"hotel_quote_group_stay_action":"hotel_apply_group_stay_action"),fetcher,d.action==="quote"?scope:{...scope,req:d.requestId,accepted:d.quote,why:d.reason,confirmed:d.confirmed},true);
  if(d.action==="quote"){
   const result=groupStayQuote.safeParse(raw);
   if(!result.success||result.data.groupId!==d.groupId||result.data.operation!==d.operation)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({quote:result.data});
  }
  const result=uuid.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({actionId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const boardCount=z.number().int().nonnegative().safe();
const boardCursor=z.strictObject({code:z.string().min(1).max(32),id:uuid});
const boardRequest=z.strictObject({...offerScope,date:dateString.nullable(),cursor:boardCursor.nullable()}).refine(x=>x.date!==null||x.cursor===null);
const boardTotals=z.object({rooms:boardCount,blocked:boardCount,urgentReview:boardCount,allocated:boardCount,occupied:boardCount,notReady:boardCount,readyVacant:boardCount,unallocated:boardCount,actualOccupied:boardCount,departureReview:boardCount,scheduledArrivals:boardCount,scheduledDepartures:boardCount}).refine(t=>t.rooms===t.blocked+t.urgentReview+t.allocated+t.occupied+t.notReady+t.readyVacant+t.unallocated&&t.actualOccupied<=t.rooms&&t.departureReview<=t.actualOccupied);
const boardRow=z.object({room_id:uuid,room_code:z.string().min(1).max(32),room_type:z.string().min(1).max(32),inventory_status:z.enum(["active","outOfService","outOfOrder"]),type_active:z.boolean(),readiness:readinessState,cleaning_status:z.enum(["queued","assigned","inProgress","inspection"]).nullable().optional(),cleaning_acknowledged_at:z.string().nullable().optional(),occupant_id:uuid.nullable(),occupant_departure:dateString.nullable(),booked_allocation_id:uuid.nullable(),booked_reservation_id:uuid.nullable(),booking_status:z.enum(["hold","confirmed","cancelled","expired"]).nullable(),expired_hold:z.boolean(),urgent_maintenance:z.boolean(),scheduled_arrivals:boardCount,scheduled_departures:boardCount,state:z.enum(["blocked","urgentReview","allocated","occupied","notReady","readyVacant","unallocated"]),departure_review:z.boolean()});
const boardResponse=z.object({businessDate:dateString,date:dateString,totals:boardTotals,items:z.array(boardRow).max(100),nextCursor:boardCursor.nullable()});
export async function handleDailyRoomBoardRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=boardRequest.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const d=parsed.data;
  const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_daily_room_board",fetcher,{c:d.companyId,p:d.propertyId,day:d.date,after_code:d.cursor?.code??null,after_id:d.cursor?.id??null},true);
  const result=boardResponse.safeParse(raw);
  if(!result.success||result.data.date!==(d.date??result.data.businessDate)||result.data.items.length>result.data.totals.rooms||new Set(result.data.items.map(x=>x.room_id)).size!==result.data.items.length)throw new BoundaryError(503,"identity_unavailable");
  const last=result.data.items.at(-1);
  if(result.data.nextCursor&&(!last||result.data.items.length!==100||result.data.nextCursor.id!==last.room_id||result.data.nextCursor.code!==last.room_code))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse(result.data);
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const historyCursor=z.strictObject({time:z.string().datetime({offset:true}),id:uuid});
const roomReportAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("report"),from:dateString.nullable(),to:dateString.nullable(),cursor:boardCursor.nullable()}).refine(x=>(x.from===null)===(x.to===null)&&(!x.cursor||x.from!==null)),
 z.strictObject({...offerScope,action:z.literal("history"),roomId:uuid,cursor:historyCursor.nullable()}),
]);
const roomReportRow=z.object({room_id:uuid,room_code:z.string().min(1).max(32),inventory_status:z.enum(["active","outOfService","outOfOrder"]),entries_all:boardCount,entries_period:boardCount,bookings_period:boardCount,last_entry_at:z.string().datetime({offset:true}).nullable(),faults_all:boardCount,faults_period:boardCount,unrepaired_now:boardCount,awaiting_approval_now:boardCount,open_now:boardCount,urgent_now:boardCount,repairs_all:boardCount,repairs_period:boardCount,last_repair_at:z.string().datetime({offset:true}).nullable()}).refine(x=>x.entries_period<=x.entries_all&&x.bookings_period<=x.entries_period&&x.faults_period<=x.faults_all&&x.repairs_period<=x.repairs_all&&x.repairs_all<=x.faults_all&&x.open_now===x.unrepaired_now+x.awaiting_approval_now&&x.urgent_now<=x.open_now);
const roomReportTotals=z.object({rooms:boardCount,neverUsed:boardCount,unusedInPeriod:boardCount,roomsRepairedInPeriod:boardCount,roomsRepeatedRepair:boardCount,roomsWithUnrepaired:boardCount,roomsAwaitingApproval:boardCount,entriesPeriod:boardCount,faultsPeriod:boardCount,repairsPeriod:boardCount}).refine(x=>x.neverUsed<=x.unusedInPeriod&&x.unusedInPeriod<=x.rooms&&x.roomsRepairedInPeriod<=x.rooms&&x.roomsRepeatedRepair<=x.rooms&&x.roomsWithUnrepaired<=x.rooms&&x.roomsAwaitingApproval<=x.rooms);
const roomReportResponse=z.object({businessDate:dateString,from:dateString,to:dateString,totals:roomReportTotals,items:z.array(roomReportRow).max(100),nextCursor:boardCursor.nullable()});
const roomHistoryResponse=z.object({roomId:uuid,roomCode:z.string().max(32),items:z.array(z.object({id:uuid,description:z.string().max(500),severity:maintenanceSeverity,status:z.enum(["reported","inProgress","repaired","closed"]),created_at:z.string().datetime({offset:true}),updated_at:z.string().datetime({offset:true}),events:z.array(z.object({action:z.enum(["report","start","repair","block","close"]),reason:z.string().max(500),occurred_at:z.string().datetime({offset:true})})).max(5)})).max(50),nextCursor:historyCursor.nullable()});
export async function handleRoomHistoryRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=roomReportAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="report"&&d.from!==null&&d.to!==null&&(d.from>d.to||Date.parse(d.to)-Date.parse(d.from)>365*86400000))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="report"?"hotel_room_history_report":"hotel_room_maintenance_history"),fetcher,d.action==="report"?{...scope,from_day:d.from,to_day:d.to,after_code:d.cursor?.code??null,after_id:d.cursor?.id??null}:{...scope,r:d.roomId,after_time:d.cursor?.time??null,after_id:d.cursor?.id??null},true);
  if(d.action==="report"){
   const result=roomReportResponse.safeParse(raw);
   if(!result.success||result.data.from>result.data.to||result.data.to>result.data.businessDate||(d.from!==null&&(result.data.from!==d.from||result.data.to!==d.to))||result.data.items.length>result.data.totals.rooms||new Set(result.data.items.map(x=>x.room_id)).size!==result.data.items.length)throw new BoundaryError(503,"identity_unavailable");
   const last=result.data.items.at(-1);
   if(result.data.nextCursor&&(!last||result.data.items.length!==100||result.data.nextCursor.id!==last.room_id||result.data.nextCursor.code!==last.room_code))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(result.data);
  }
  const result=roomHistoryResponse.safeParse(raw);
  if(!result.success||result.data.roomId!==d.roomId||new Set(result.data.items.map(x=>x.id)).size!==result.data.items.length)throw new BoundaryError(503,"identity_unavailable");
  const last=result.data.items.at(-1);
  if(result.data.nextCursor&&(!last||result.data.items.length!==50||result.data.nextCursor.id!==last.id||result.data.nextCursor.time!==last.created_at))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse(result.data);
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const faultCategory=z.enum(["hvac","plumbing","electrical","furniture","appliances","doorsLocks","network","structural","other"]);
const analyticsAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("report"),from:dateString.nullable(),to:dateString.nullable()}),
 z.strictObject({...offerScope,action:z.literal("classify"),ticketId:uuid,requestId:uuid,category:faultCategory,reason:z.string().trim().min(1).max(500)}),
]);
const minutes=z.number().finite().nonnegative().nullable();
const analyticsTotals=z.object({reported:boardCount,repaired:boardCount,closed:boardCount,unrepairedNow:boardCount,awaitingApprovalNow:boardCount,avgResolutionMinutes:minutes,avgWorkMinutes:minutes,resolutionSamples:boardCount,workSamples:boardCount}).refine(x=>x.resolutionSamples<=x.repaired&&x.workSamples<=x.repaired&&(x.avgResolutionMinutes===null)===(x.resolutionSamples===0)&&(x.avgWorkMinutes===null)===(x.workSamples===0));
const analyticsCategory=z.object({category:z.union([faultCategory,z.literal("unclassified")]),reported:boardCount,repaired:boardCount,closed:boardCount,unrepaired_now:boardCount,awaiting_approval_now:boardCount,avg_resolution_minutes:minutes,avg_work_minutes:minutes,resolution_samples:boardCount,work_samples:boardCount}).refine(x=>x.resolution_samples<=x.repaired&&x.work_samples<=x.repaired&&(x.avg_resolution_minutes===null)===(x.resolution_samples===0)&&(x.avg_work_minutes===null)===(x.work_samples===0));
const analyticsResponse=z.object({businessDate:dateString,from:dateString,to:dateString,totals:analyticsTotals,categories:z.array(analyticsCategory).max(10),repeated:z.array(z.object({room_id:uuid,room_code:z.string().max(32),category:faultCategory,lifetime_faults:boardCount.min(2),period_faults:boardCount,lifetime_repairs:boardCount,last_fault:z.string().datetime({offset:true})}).refine(x=>x.category!=="other"&&x.period_faults<=x.lifetime_faults&&x.lifetime_repairs<=x.lifetime_faults)).max(100),repeatCount:boardCount,unclassified:z.array(z.object({id:uuid,room_id:uuid,room_code:z.string().max(32),description:z.string().max(500),status:z.enum(["reported","inProgress","repaired","closed"]),created_at:z.string().datetime({offset:true})})).max(100),unclassifiedCount:boardCount});
export async function handleMaintenanceAnalyticsRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=analyticsAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="report"&&((d.from===null)!==(d.to===null)||(d.from!==null&&d.to!==null&&(d.from>d.to||Date.parse(d.to)-Date.parse(d.from)>365*86400000))))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="report"?"hotel_maintenance_analytics":"hotel_classify_maintenance_fault"),fetcher,d.action==="report"?{...scope,from_day:d.from,to_day:d.to}:{...scope,ticket:d.ticketId,req:d.requestId,category:d.category,why:d.reason},true);
  if(d.action==="classify"){
   const result=uuid.safeParse(raw);
   if(!result.success||result.data!==d.ticketId)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse({ticketId:result.data});
  }
  const result=analyticsResponse.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  const x=result.data,t=x.totals, sum=(key:"reported"|"repaired"|"closed"|"unrepaired_now"|"awaiting_approval_now"|"resolution_samples"|"work_samples")=>x.categories.reduce((s,c)=>s+c[key],0);
  if(x.from>x.to||x.to>x.businessDate||(d.from!==null&&(x.from!==d.from||x.to!==d.to))||x.repeated.length> x.repeatCount||x.unclassified.length>x.unclassifiedCount||new Set(x.categories.map(c=>c.category)).size!==x.categories.length||sum("reported")!==t.reported||sum("repaired")!==t.repaired||sum("closed")!==t.closed||sum("unrepaired_now")!==t.unrepairedNow||sum("awaiting_approval_now")!==t.awaitingApprovalNow||sum("resolution_samples")!==t.resolutionSamples||sum("work_samples")!==t.workSamples)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse(x);
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const technicianAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("list")}),
 z.strictObject({...offerScope,action:z.literal("assign"),ticketId:uuid,requestId:uuid,expectedTicketVersion:boardCount.positive(),expectedAssignmentVersion:boardCount,workerId:uuid,targetHours:z.number().int().min(1).max(168),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("performance"),from:dateString.nullable(),to:dateString.nullable()}),
]);
const technicianList=z.object({items:z.array(z.object({id:uuid,room_id:uuid,room_code:z.string().max(32),description:z.string().max(500),status:z.enum(["reported","inProgress","repaired","closed"]),severity:maintenanceSeverity,version:boardCount.positive(),assignment_version:boardCount,technician_id:uuid.nullable(),due_at:z.string().datetime({offset:true}).nullable(),assigned_to_me:z.boolean(),overdue:z.boolean(),priority:z.number().int().min(0).max(3)}).refine(x=>(x.assignment_version===0)===(x.technician_id===null)&&(x.due_at===null)===(x.technician_id===null)&&(!x.assigned_to_me||x.technician_id!==null)&&(!x.overdue||(x.due_at!==null&&(x.status==="reported"||x.status==="inProgress"))))).max(200),workers:z.array(uuid).max(200),canAssign:z.boolean(),ticketCount:boardCount});
const technicianPerformance=z.object({from:dateString,to:dateString,businessDate:dateString,items:z.array(z.object({technician_id:uuid,open_now:boardCount,overdue_now:boardCount,repaired_period:boardCount,on_time_period:boardCount,avg_assignment_to_repair_minutes:minutes}).refine(x=>x.overdue_now<=x.open_now&&x.on_time_period<=x.repaired_period&&(x.repaired_period>0||x.avg_assignment_to_repair_minutes===null))).max(200),technicianCount:boardCount});
export async function handleTechnicianAssignmentRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=technicianAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="performance"&&((d.from===null)!==(d.to===null)||(d.from!==null&&d.to!==null&&(d.from>d.to||Date.parse(d.to)-Date.parse(d.from)>365*86400000))))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const session=await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{});
  if(session===false)throw new BoundaryError(401,"authentication_required");
  if(session!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId};
  const rpc=d.action==="list"?"hotel_maintenance_assignment_worklist":d.action==="assign"?"hotel_assign_maintenance_ticket":"hotel_technician_performance";
  const args=d.action==="list"?scope:d.action==="assign"?{...scope,ticket:d.ticketId,req:d.requestId,expected_ticket_version:d.expectedTicketVersion,expected_assignment_version:d.expectedAssignmentVersion,worker:d.workerId,target_hours:d.targetHours,why:d.reason}:{...scope,from_day:d.from,to_day:d.to};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="list"){
   const result=technicianList.safeParse(raw);
   if(!result.success||result.data.items.length>result.data.ticketCount||(!result.data.canAssign&&(result.data.workers.length!==0||result.data.items.some(x=>!x.assigned_to_me||x.technician_id!==user.data.id))))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(result.data);
  }
  if(d.action==="performance"){
   const result=technicianPerformance.safeParse(raw);
   if(!result.success||result.data.from>result.data.to||result.data.to>result.data.businessDate||(d.from!==null&&(result.data.from!==d.from||result.data.to!==d.to))||result.data.items.length>result.data.technicianCount||new Set(result.data.items.map(x=>x.technician_id)).size!==result.data.items.length)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(result.data);
  }
  const result=uuid.safeParse(raw);
  if(!result.success||result.data!==d.ticketId)throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({ticketId:result.data});
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}

const operationalRoster=z.array(uuid).min(1).max(10).refine(x=>new Set(x).size===x.length);
const operationsAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("externalList")}),
 z.strictObject({...offerScope,action:z.literal("externalAssign"),ticketId:uuid,requestId:uuid,expectedVersion:boardCount.positive(),provider:z.string().trim().min(1).max(160),technician:z.string().trim().min(1).max(160),hours:z.number().int().min(1).max(168),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("teamAssign"),roomId:uuid,requestId:uuid,expectedTaskId:uuid.nullable(),expectedVersion:boardCount,lead:uuid,members:operationalRoster,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("teamComplete"),roomId:uuid,taskId:uuid,requestId:uuid,expectedVersion:boardCount.positive(),readinessVersion:boardCount,actual:operationalRoster,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("cleaningHistory")}),
 z.strictObject({...offerScope,action:z.literal("cleaningAlerts")}),
 z.strictObject({...offerScope,action:z.literal("workerAlerts")}),
 z.strictObject({...offerScope,action:z.literal("acknowledge"),roomId:uuid,taskId:uuid,expectedVersion:boardCount.positive(),requestId:uuid}),
 z.strictObject({...offerScope,action:z.literal("staffDirectory")}),
 z.strictObject({...offerScope,action:z.literal("staffName"),userId:uuid,name:z.string().trim().min(1).max(160)}),
]);
const cleaningAlertKind=z.enum(["newAssignment","receiptOverdue","startOverdue","cleaningOverdue"]);
const cleaningAlertsSchema=z.object({asOf:z.string().datetime({offset:true}),managerView:z.boolean(),items:z.array(z.object({task_id:uuid,room_id:uuid,room_code:z.string().max(32),status:z.enum(["assigned","inProgress"]),version:boardCount.positive(),assignee_id:uuid,assignment_id:uuid,assigned_at:z.string().datetime({offset:true}),acknowledged_at:z.string().datetime({offset:true}).nullable(),started_at:z.string().datetime({offset:true}).nullable(),target_minutes:z.number().int().min(5).max(240).optional(),kind:cleaningAlertKind}).refine(x=>x.kind==="cleaningOverdue"?x.status==="inProgress"&&x.started_at!==null:x.status==="assigned"&&((x.kind==="startOverdue")===(x.acknowledged_at!==null)))).max(100),totals:z.object({total:boardCount,newAssignment:boardCount,receiptOverdue:boardCount,startOverdue:boardCount,cleaningOverdue:boardCount})}).refine(x=>x.totals.total===x.totals.newAssignment+x.totals.receiptOverdue+x.totals.startOverdue+x.totals.cleaningOverdue&&x.items.length<=x.totals.total&&new Set(x.items.map(i=>i.task_id)).size===x.items.length&&["newAssignment","receiptOverdue","startOverdue","cleaningOverdue"].every(k=>x.items.filter(i=>i.kind===k).length<=x.totals[k as z.infer<typeof cleaningAlertKind>]));
const externalListSchema=z.object({items:z.array(z.object({id:uuid,room_id:uuid,room_code:z.string(),description:z.string(),status:z.enum(["reported","inProgress","repaired","closed"]),version:boardCount.positive(),provider_name:z.string().nullable(),technician_name:z.string().nullable(),assigned_at:z.string().nullable(),due_at:z.string().nullable(),overdue:z.boolean(),repair_recorded_at:z.string().nullable(),recorded_by:uuid.nullable(),priority:boardCount})).max(200),ticketCount:boardCount});
const cleaningHistorySchema=z.object({items:z.array(z.object({event_id:uuid,task_id:uuid,room_code:z.string(),started_at:z.string(),finished_at:z.string(),elapsed_minutes:z.number().nonnegative(),actual_members:operationalRoster,participants:z.array(z.object({id:uuid,name:z.string().nullable()})).min(1).max(10),recorded_by:uuid,inspected_by:uuid.nullable(),inspector_name:z.string().nullable(),inspected_at:z.string().nullable(),inspection:z.enum(["approved","rework","pending"])})).max(200),executionCount:boardCount});
export async function handleOperationalTeamRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=operationsAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="teamAssign"&&(!d.members.includes(d.lead)||((d.expectedTaskId===null)!==(d.expectedVersion===0))))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const live=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(d));
  if(live===false)throw new BoundaryError(401,"authentication_required");
  if(live!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId};
  const rpc=d.action==="externalList"?"hotel_external_maintenance_worklist":d.action==="externalAssign"?"hotel_assign_external_maintenance":d.action==="teamAssign"?"hotel_assign_cleaning_team":d.action==="teamComplete"?"hotel_complete_cleaning_team":d.action==="staffDirectory"?"hotel_operational_staff_directory":d.action==="staffName"?"hotel_register_operational_staff_label":d.action==="acknowledge"?"hotel_acknowledge_cleaning_room":d.action==="workerAlerts"?"hotel_worker_cleaning_alerts":d.action==="cleaningAlerts"?"hotel_cleaning_task_alerts":"hotel_cleaning_execution_history";
  const args=d.action==="externalAssign"?{...scope,ticket:d.ticketId,req:d.requestId,expected_version:d.expectedVersion,provider:d.provider,technician:d.technician,hours:d.hours,why:d.reason}:d.action==="teamAssign"?{...scope,r:d.roomId,req:d.requestId,expected_task:d.expectedTaskId,expected_version:d.expectedVersion,lead:d.lead,members:d.members,why:d.reason}:d.action==="teamComplete"?{...scope,r:d.roomId,task:d.taskId,req:d.requestId,expected_version:d.expectedVersion,readiness_version:d.readinessVersion,actual:d.actual,why:d.reason}:d.action==="staffName"?{...scope,u:d.userId,label:d.name}:d.action==="acknowledge"?{...scope,r:d.roomId,task:d.taskId,expected_version:d.expectedVersion,req:d.requestId}:scope;
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="cleaningAlerts"||d.action==="workerAlerts"){const x=cleaningAlertsSchema.safeParse(raw);if(!x.success||(d.action==="workerAlerts"&&x.data.managerView))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="staffDirectory"){const x=z.object({items:z.array(z.object({user_id:uuid,display_name:z.string().nullable()})).max(200)}).safeParse(raw);if(!x.success)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="externalList"){const x=externalListSchema.safeParse(raw);if(!x.success||x.data.items.length>x.data.ticketCount)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="cleaningHistory"){const x=cleaningHistorySchema.safeParse(raw);if(!x.success||x.data.items.length>x.data.executionCount||x.data.items.some(e=>!e.actual_members.includes(e.recorded_by)||e.participants.length!==e.actual_members.length||e.actual_members.some(id=>!e.participants.some(p=>p.id===id))))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  const x=uuid.safeParse(raw);
  if(!x.success||(d.action==="acknowledge"&&x.data!==d.taskId)||(d.action==="staffName"&&x.data!==d.userId)||(d.action==="externalAssign"&&x.data!==d.ticketId)||(d.action==="teamAssign"&&d.expectedTaskId!==null&&x.data!==d.expectedTaskId))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({id:x.data});
 }catch(error){if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);return jsonResponse({error:"identity_unavailable"},503);}
}

const housekeepingReportRequest=z.strictObject({...offerScope,from:dateString.nullable(),to:dateString.nullable()});
const housekeepingReportTotals=z.object({attempts:boardCount,rooms:boardCount,soloAttempts:boardCount,teamAttempts:boardCount,firstInspected:boardCount,firstPassed:boardCount,reworkAttempts:boardCount,pendingInspection:boardCount,approvedAttempts:boardCount,queuedNow:boardCount}).refine(x=>x.attempts===x.soloAttempts+x.teamAttempts&&x.attempts===x.reworkAttempts+x.pendingInspection+x.approvedAttempts&&x.rooms<=x.attempts&&x.firstPassed<=x.firstInspected&&x.firstPassed<=x.approvedAttempts&&x.firstInspected<=x.approvedAttempts+x.reworkAttempts);
const housekeepingDurationFields={attempts:boardCount,solo_attempts:boardCount,team_attempts:boardCount,avg_solo_minutes:minutes,avg_team_elapsed_minutes:minutes};
const housekeepingReportWorker=z.object({...housekeepingDurationFields,worker_id:uuid,display_name:z.string().max(160).nullable(),eligible_now:z.boolean(),rooms:boardCount,lead_attempts:boardCount,first_inspected:boardCount,first_passed:boardCount,rework_attempts:boardCount,pending_inspection:boardCount,assigned_now:boardCount,in_progress_now:boardCount,inspection_now:boardCount}).refine(x=>x.attempts===x.solo_attempts+x.team_attempts&&x.rooms<=x.attempts&&x.solo_attempts<=x.lead_attempts&&x.lead_attempts<=x.attempts&&x.first_passed<=x.first_inspected&&x.first_inspected+x.pending_inspection<=x.attempts&&x.rework_attempts+x.pending_inspection<=x.attempts&&(x.solo_attempts>0||x.avg_solo_minutes===null)&&(x.team_attempts>0||x.avg_team_elapsed_minutes===null));
const housekeepingReportType=z.object({...housekeepingDurationFields,room_type_id:uuid,type_code:z.string().min(1).max(32)}).refine(x=>x.attempts===x.solo_attempts+x.team_attempts&&(x.solo_attempts>0||x.avg_solo_minutes===null)&&(x.team_attempts>0||x.avg_team_elapsed_minutes===null));
const housekeepingReportResponse=z.object({businessDate:dateString,from:dateString,to:dateString,totals:housekeepingReportTotals,workers:z.array(housekeepingReportWorker).max(200),workerCount:boardCount,roomTypes:z.array(housekeepingReportType).max(100),roomTypeCount:boardCount});
export async function handleHousekeepingPerformanceRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request);
  const parsed=housekeepingReportRequest.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if((d.from===null)!==(d.to===null)||(d.from!==null&&d.to!==null&&(d.from>d.to||Date.parse(d.to)-Date.parse(d.from)>365*86400000)))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const live=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(d));
  if(live===false)throw new BoundaryError(401,"authentication_required");
  if(live!==true)throw new BoundaryError(503,"identity_unavailable");
  const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_housekeeping_performance",fetcher,{c:d.companyId,p:d.propertyId,from_day:d.from,to_day:d.to},true);
  const result=housekeepingReportResponse.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  const x=result.data;
  if(x.from>x.to||x.to>x.businessDate||(d.from!==null&&(x.from!==d.from||x.to!==d.to))||x.workers.length>x.workerCount||x.roomTypes.length>x.roomTypeCount||new Set(x.workers.map(w=>w.worker_id)).size!==x.workers.length||new Set(x.roomTypes.map(t=>t.room_type_id)).size!==x.roomTypes.length)throw new BoundaryError(503,"identity_unavailable");
  const typeTotal=x.roomTypes.reduce((sum,t)=>sum+t.attempts,0);
  if(typeTotal>x.totals.attempts||(x.roomTypes.length===x.roomTypeCount&&typeTotal!==x.totals.attempts)||x.workers.some(w=>w.attempts>x.totals.attempts))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse(x);
 }catch(error){if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);return jsonResponse({error:"identity_unavailable"},503);}
}

const dispatchMinutes=z.number().int().min(5).max(240);
const dispatchAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("plan")}),
 z.strictObject({...offerScope,action:z.literal("assign"),roomId:uuid,taskId:uuid,requestId:uuid,expectedVersion:boardCount.positive(),workerId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("target"),roomTypeId:uuid,requestId:uuid,expectedVersion:boardCount,targetMinutes:dispatchMinutes,reason:z.string().trim().min(1).max(500)}),
]);
const dispatchResponse=z.object({businessDate:dateString,items:z.array(z.object({task_id:uuid,version:boardCount.positive(),room_id:uuid,room_code:z.string().max(32),type_code:z.string().max(32),target_minutes:dispatchMinutes,created_at:z.string().datetime({offset:true}),next_arrival:dateString.nullable(),arrival_due:z.boolean()})).max(100),workers:z.array(z.object({user_id:uuid,display_name:z.string().max(160).nullable(),active_tasks:boardCount,planned_minutes:boardCount,checked_in_on_shift:z.boolean()}).refine(w=>w.planned_minutes>=5*w.active_tasks&&w.planned_minutes<=240*w.active_tasks)).max(200),roomTypes:z.array(z.object({room_type_id:uuid,type_code:z.string().max(32),target_minutes:dispatchMinutes,version:boardCount})).max(100),roomCount:boardCount,workerCount:boardCount,roomTypeCount:boardCount});
export async function handleCleaningDispatchRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request),parsed=dispatchAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data,user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const live=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(d));
  if(live===false)throw new BoundaryError(401,"authentication_required");
  if(live!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+(d.action==="plan"?"hotel_cleaning_dispatch_plan":d.action==="assign"?"hotel_confirm_cleaning_dispatch":"hotel_set_cleaning_target"),fetcher,d.action==="plan"?scope:d.action==="assign"?{...scope,r:d.roomId,task:d.taskId,req:d.requestId,expected_version:d.expectedVersion,worker:d.workerId,why:d.reason}:{...scope,rt:d.roomTypeId,req:d.requestId,expected_version:d.expectedVersion,target:d.targetMinutes,why:d.reason},true);
  if(d.action==="assign"){const x=uuid.safeParse(raw);if(!x.success||x.data!==d.taskId)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({id:x.data});}
  if(d.action==="target"){const x=uuid.safeParse(raw);if(!x.success||x.data!==d.roomTypeId)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({roomTypeId:x.data});}
  const result=dispatchResponse.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  const x=result.data;
  if(x.items.length>x.roomCount||x.workers.length>x.workerCount||x.roomTypes.length>x.roomTypeCount||new Set(x.items.map(t=>t.task_id)).size!==x.items.length||new Set(x.workers.map(w=>w.user_id)).size!==x.workers.length||new Set(x.roomTypes.map(t=>t.room_type_id)).size!==x.roomTypes.length||x.items.some(t=>t.arrival_due!==(t.next_arrival!==null&&t.next_arrival<=x.businessDate)))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse(x);
 }catch(error){if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);return jsonResponse({error:"identity_unavailable"},503);}
}

const preventiveCategory=z.enum(["hvac","elevator","electrical","plumbing","fireSafety","appliance","furniture","other"]);
const preventiveResult=z.enum(["passed","needsRepair"]);
const preventiveInterval=z.number().int().min(1).max(365);
const preventiveName=z.string().trim().min(1).max(160);
const preventiveRequest=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("list")}),
 z.strictObject({...offerScope,action:z.literal("history"),assetId:uuid}),
 z.strictObject({...offerScope,action:z.literal("register"),roomId:uuid.nullable(),requestId:uuid,code:z.string().trim().min(1).max(40),name:preventiveName,category:preventiveCategory,intervalDays:preventiveInterval,firstDue:dateString}),
 z.strictObject({...offerScope,action:z.literal("repair"),assetId:uuid,orderId:uuid,requestId:uuid,notes:z.string().trim().min(1).max(500),kind:z.enum(["internal","external"]),workerId:uuid.nullable(),provider:preventiveName.nullable(),technician:preventiveName.nullable()}),
 z.strictObject({...offerScope,action:z.literal("inspect"),assetId:uuid,requestId:uuid,expectedVersion:boardCount.positive(),result:preventiveResult,notes:z.string().trim().min(1).max(500),kind:z.enum(["internal","external"]),workerId:uuid.nullable(),provider:preventiveName.nullable(),technician:preventiveName.nullable()}),
]);
const preventiveList=z.object({businessDate:dateString,items:z.array(z.object({id:uuid,code:z.string().max(40),name:preventiveName,category:preventiveCategory,room_id:uuid.nullable(),room_code:z.string().nullable(),interval_days:preventiveInterval,next_due:dateString,version:boardCount.positive(),last_result:preventiveResult.nullable(),order_id:uuid.nullable(),order_status:z.enum(["open","repaired"]).nullable(),state:z.enum(["needsRepair","overdue","dueSoon","scheduled"])})).max(200),totals:z.object({assets:boardCount,needsRepair:boardCount,overdue:boardCount,dueSoon:boardCount,scheduled:boardCount}),rooms:z.array(z.object({id:uuid,code:z.string().max(32)})).max(200),workers:z.array(z.object({user_id:uuid,display_name:z.string().nullable()})).max(200)});
const preventiveOrder=z.object({id:uuid,source_inspection_id:uuid,status:z.enum(["open","repaired","closed","recheckFailed"]),opened_at:z.string().datetime({offset:true}),repaired_at:z.string().datetime({offset:true}).nullable(),repair_notes:z.string().max(500).nullable(),performer_kind:z.enum(["internal","external"]).nullable(),worker_id:uuid.nullable(),display_name:z.string().nullable(),provider_name:z.string().nullable(),technician_name:z.string().nullable(),recorded_by:uuid.nullable(),recheck_inspection_id:uuid.nullable()}).refine(x=>x.status==="open"?x.repaired_at===null&&x.recorded_by===null&&x.repair_notes===null&&x.performer_kind===null&&x.worker_id===null&&x.provider_name===null&&x.technician_name===null&&x.recheck_inspection_id===null:x.repaired_at!==null&&x.recorded_by!==null&&!!x.repair_notes&&(x.performer_kind==="internal"?x.worker_id!==null&&x.provider_name===null&&x.technician_name===null:x.performer_kind==="external"&&x.worker_id===null&&!!x.provider_name&&!!x.technician_name)&&((x.status==="repaired")===(x.recheck_inspection_id===null)));
const preventiveHistory=z.object({assetId:uuid,inspectionCount:boardCount,orderCount:boardCount,orders:z.array(preventiveOrder).max(100),items:z.array(z.object({id:uuid,scheduled_due:dateString,inspection_day:dateString,next_due:dateString,result:preventiveResult,notes:z.string().max(500),performer_kind:z.enum(["internal","external"]),worker_id:uuid.nullable(),display_name:z.string().nullable(),provider_name:z.string().nullable(),technician_name:z.string().nullable(),recorded_by:uuid,occurred_at:z.string().datetime({offset:true})}).refine(x=>x.next_due>x.inspection_day&&(x.performer_kind==="internal"?x.worker_id!==null&&x.provider_name===null&&x.technician_name===null:x.worker_id===null&&!!x.provider_name&&!!x.technician_name))).max(100)});
export async function handlePreventiveMaintenanceRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request),parsed=preventiveRequest.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if((d.action==="inspect"||d.action==="repair")&&(d.kind==="internal"?d.workerId===null||d.provider!==null||d.technician!==null:d.workerId!==null||d.provider===null||d.technician===null))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const live=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(d));
  if(live===false)throw new BoundaryError(401,"authentication_required");
  if(live!==true)throw new BoundaryError(503,"identity_unavailable");
  const scope={c:d.companyId,p:d.propertyId};
  const rpc=d.action==="list"?"hotel_preventive_worklist":d.action==="history"?"hotel_preventive_asset_history":d.action==="register"?"hotel_register_preventive_asset":d.action==="repair"?"hotel_record_preventive_repair":"hotel_record_preventive_inspection";
  const args=d.action==="list"?scope:d.action==="history"?{...scope,asset:d.assetId}:d.action==="register"?{...scope,r:d.roomId,req:d.requestId,asset_code:d.code,asset_name:d.name,category:d.category,interval_days:d.intervalDays,first_due:d.firstDue}:d.action==="repair"?{...scope,asset:d.assetId,repair_order:d.orderId,req:d.requestId,notes:d.notes,kind:d.kind,worker:d.workerId,provider:d.provider,technician:d.technician}:{...scope,asset:d.assetId,req:d.requestId,expected_version:d.expectedVersion,outcome:d.result,notes:d.notes,kind:d.kind,worker:d.workerId,provider:d.provider,technician:d.technician};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="list"){
   const x=preventiveList.safeParse(raw);
   if(!x.success)throw new BoundaryError(503,"identity_unavailable");
   const q=x.data,t=q.totals;
   if(t.assets!==t.needsRepair+t.overdue+t.dueSoon+t.scheduled||q.items.length>t.assets||new Set(q.items.map(a=>a.id)).size!==q.items.length||q.items.some(a=>(a.room_id===null)!==(a.room_code===null)||(a.order_id===null)!==(a.order_status===null)||(a.last_result==="needsRepair")!==(a.order_id!==null)||a.state!==(a.last_result==="needsRepair"?"needsRepair":a.next_due<q.businessDate?"overdue":Date.parse(a.next_due)-Date.parse(q.businessDate)<=7*86400000?"dueSoon":"scheduled")))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(q);
  }
  if(d.action==="history"){
   const x=preventiveHistory.safeParse(raw);
   if(!x.success||x.data.assetId!==d.assetId||x.data.items.length>x.data.inspectionCount||x.data.orders.length>x.data.orderCount||new Set(x.data.orders.map(o=>o.id)).size!==x.data.orders.length||new Set(x.data.items.map(i=>i.id)).size!==x.data.items.length)throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(x.data);
  }
  const x=uuid.safeParse(raw);
  if(!x.success||(d.action==="repair"&&x.data!==d.orderId))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({id:x.data});
 }catch(error){if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);return jsonResponse({error:"identity_unavailable"},503);}
}

const workforceInstant=z.string().datetime({offset:true});
const workforceAction=z.discriminatedUnion("action",[
 z.strictObject({...offerScope,action:z.literal("weekly"),command:weeklyCommand}),
 z.strictObject({action:z.literal("teamBoard"),days:z.number().int().min(0).max(6)}),
 z.strictObject({...offerScope,action:z.literal("teamTime"),command:z.discriminatedUnion("op",[
  z.strictObject({op:z.literal("tick")}),
  z.strictObject({op:z.literal("board"),days:z.number().int().min(0).max(6)}),
  z.strictObject({op:z.literal("policy"),hours:z.number().int().min(0).max(12)}),
  z.strictObject({op:z.literal("issue"),workerId:uuid,hours:z.number().int().min(4).max(12).optional()}),
  z.strictObject({op:z.literal("revoke"),workerId:uuid}),
  z.strictObject({op:z.literal("start"),code:z.string().regex(/^[0-9A-F]{10}$/),shiftId:uuid.optional(),hours:z.number().int().min(1).max(12).optional(),requestId:uuid}),
  z.strictObject({op:z.literal("set"),expected:uuid,state:z.enum(["online","meeting","training","field","bathroom","break","offline"])})
 ])}),
 z.strictObject({...offerScope,action:z.literal("candidateWithdraw"),itemId:uuid,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("swapWithdraw"),itemId:uuid,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("correctionCandidates")}),
 z.strictObject({...offerScope,action:z.literal("followupList"),selfOnly:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("followupCreate"),itemId:uuid,requestId:uuid,kind:z.enum(["appeal","certificate"]),reason:z.string().trim().min(1).max(1000)}),
 z.strictObject({...offerScope,action:z.literal("followupDecide"),itemId:uuid,requestId:uuid,decision:z.enum(["upheld","rejected","revoked"]),reason:z.string().trim().min(1).max(1000)}),
 z.strictObject({...offerScope,action:z.literal("hrDocumentList"),selfOnly:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("hrDocumentCreate"),workerId:uuid,requestId:uuid,title:z.string().trim().min(1).max(160),category:z.enum(["contract","training","policy","other"]),issuedDay:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),expiryDay:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()}),
 z.strictObject({...offerScope,action:z.literal("hrDocumentChange"),itemId:uuid,requestId:uuid,expectedVersion:z.number().int().positive(),operation:z.enum(["share","unshare","hold","releaseHold","archive"]),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("developmentList"),selfOnly:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("developmentCreate"),workerId:uuid,requestId:uuid,kind:z.enum(["performance","training"]),title:z.string().trim().min(1).max(160),details:z.string().trim().min(1).max(1500),startDay:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),dueDay:z.string().regex(/^\d{4}-\d{2}-\d{2}$/)}),
 z.strictObject({...offerScope,action:z.literal("developmentChange"),itemId:uuid,requestId:uuid,expectedVersion:z.number().int().positive(),decision:z.enum(["submitted","assessed","published","acknowledged","completed","failed","cancelled"]),reason:z.string().trim().min(1).max(1500)}),
 z.strictObject({...offerScope,action:z.literal("hrOfferList")}),
 z.strictObject({...offerScope,action:z.literal("hrOfferCreate"),itemId:uuid,requestId:uuid,startDay:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),expiresAt:workforceInstant,terms:z.string().trim().min(1).max(1500)}),
 z.strictObject({...offerScope,action:z.literal("hrOfferChange"),itemId:uuid,requestId:uuid,expectedVersion:z.number().int().positive(),decision:z.enum(["approved","rejected","accepted","declined","withdrawn"]),reason:z.string().trim().min(1).max(1000)}),
 z.strictObject({...offerScope,action:z.literal("recruitmentList")}),
 z.strictObject({...offerScope,action:z.literal("requisitionSubmit"),departmentId:uuid,requestId:uuid,title:z.string().trim().min(1).max(120),positions:z.number().int().min(1).max(100),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("requisitionDecide"),itemId:uuid,requestId:uuid,decision:z.enum(["approved","rejected"]),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("candidateAdd"),itemId:uuid,requestId:uuid,name:z.string().trim().min(1).max(160),email:z.string().trim().email().max(254),consent:z.literal(true)}),
 z.strictObject({...offerScope,action:z.literal("interviewSchedule"),itemId:uuid,requestId:uuid,scheduledAt:workforceInstant,durationMinutes:z.number().int().min(15).max(180)}),
 z.strictObject({...offerScope,action:z.literal("interviewDecide"),itemId:uuid,requestId:uuid,decision:z.enum(["completed","cancelled"]),reason:z.string().trim().min(1).max(1000),recommendation:z.enum(["proceed","hold","reject"]).nullable()}),
 z.strictObject({action:z.literal("inviteAccept"),invitationId:uuid,code:z.string().regex(/^[0-9a-f]{64}$/)}),
 z.strictObject({...offerScope,action:z.literal("accessCatalog")}),
 z.strictObject({...offerScope,action:z.literal("supervisorCatalog")}),
 z.strictObject({...offerScope,action:z.literal("supervisorSubmit"),workerId:uuid,departmentId:uuid,ordinaryRole:supervisorOrdinary,operation:supervisorOperation,expectedStart:workforceInstant,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("supervisorDecide"),itemId:uuid,requestId:uuid,decision:z.enum(["approved","rejected"]),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("propertyTransferCatalog")}),
 z.strictObject({...offerScope,action:z.literal("propertyTransfer"),workerId:uuid,sourceDepartmentId:uuid,sourceRole:ordinaryStaffRole,expectedStart:workforceInstant,targetPropertyId:uuid,targetDepartmentId:uuid,targetRole:ordinaryStaffRole,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("staffTransfer"),workerId:uuid,sourceDepartmentId:uuid,sourceRole:ordinaryStaffRole,expectedStart:workforceInstant,targetDepartmentId:uuid,targetRole:ordinaryStaffRole,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("staffDepart"),workerId:uuid,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("inviteIssue"),departmentId:uuid,role:ordinaryStaffRole,email:z.string().trim().email().max(254)}),
 z.strictObject({...offerScope,action:z.literal("inviteRevoke"),invitationId:uuid}),
 z.strictObject({...offerScope,action:z.literal("grantRevoke"),departmentId:uuid,workerId:uuid,role:ordinaryStaffRole,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({action:z.literal("scopes")}),
 z.strictObject({...offerScope,action:z.literal("managerList")}),
 z.strictObject({...offerScope,action:z.literal("jobProfile"),workerId:uuid.nullable(),selfOnly:z.boolean()}).refine(x=>x.selfOnly=== (x.workerId===null)),
 z.strictObject({...offerScope,action:z.literal("jobTitleRecord"),workerId:uuid,requestId:uuid,expectedVersion:z.number().int().min(0).max(2147483646),title:z.string().trim().min(1).max(120),kind:z.enum(["initial","titleChange"]),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("promotionList"),workerId:uuid}),
 z.strictObject({...offerScope,action:z.literal("promotionSubmit"),workerId:uuid,requestId:uuid,expectedVersion:z.number().int().min(1).max(2147483646),title:z.string().trim().min(1).max(120),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("promotionDecide"),itemId:uuid,requestId:uuid,decision:z.enum(["approved","rejected"]),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("staffList")}),
 z.strictObject({...offerScope,action:z.literal("staffLabel"),workerId:uuid,requestId:uuid,expectedName:z.string().max(160).nullable(),newName:z.string().trim().min(1).max(160),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("notificationList"),selfOnly:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("notificationRead"),selfOnly:z.boolean(),eventKey:z.string().min(1).max(120)}),
 z.strictObject({...offerScope,action:z.literal("templateArchive"),itemId:uuid,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("templateList")}),
 z.strictObject({...offerScope,action:z.literal("templateCreate"),requestId:uuid,name:z.string().trim().min(1).max(100),startMinute:boardCount.max(1439),durationMinutes:boardCount.min(1).max(1440)}),
 z.strictObject({...offerScope,action:z.literal("balanceList"),year:z.number().int().min(2000).max(2100),selfOnly:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("balanceSet"),workerId:uuid,year:z.number().int().min(2000).max(2100),minutes:boardCount.max(527040),expectedVersion:boardCount,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("publishSeries"),workerId:uuid,requestId:uuid,startsAt:z.array(workforceInstant).min(2).max(12),endsAt:z.array(workforceInstant).min(2).max(12),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("selfList")}),
 z.strictObject({...offerScope,action:z.literal("publish"),workerId:uuid,requestId:uuid,startsAt:workforceInstant,endsAt:workforceInstant,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("history"),shiftId:uuid}),
 z.strictObject({...offerScope,action:z.literal("timeOffList"),selfOnly:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("timeOffWithdraw"),itemId:uuid,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("timeOffCancel"),itemId:uuid,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("correctionList"),selfOnly:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("correctionSubmit"),requestId:uuid,shiftId:uuid,startsAt:workforceInstant,endsAt:workforceInstant,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("correctionWithdraw"),itemId:uuid,requestId:uuid,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("correctionDecide"),itemId:uuid,requestId:uuid,decision:z.enum(["approved","rejected"]),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("hoursReport"),fromDay:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),toDay:z.string().regex(/^\d{4}-\d{2}-\d{2}$/)}),
 z.strictObject({...offerScope,action:z.literal("swapList"),selfOnly:z.boolean()}),
 z.strictObject({...offerScope,action:z.literal("swapSubmit"),requestId:uuid,ownShift:uuid,otherShift:uuid,expectedVersion:boardCount.positive(),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("swapDecide"),itemId:uuid,requestId:uuid,stage:z.enum(["peer","manager"]),decision:z.enum(["approved","rejected"]),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("timeOffSubmit"),requestId:uuid,kind:z.enum(["leave","absence","permission"]),startsAt:workforceInstant,endsAt:workforceInstant,reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("timeOffDecide"),itemId:uuid,requestId:uuid,decision:z.enum(["approved","rejected"]),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("acknowledge"),shiftId:uuid,expectedVersion:boardCount.min(2)}),
 z.strictObject({...offerScope,action:z.literal("change"),shiftId:uuid,requestId:uuid,expectedVersion:boardCount.positive(),kind:z.enum(["reschedule","cancel"]),startsAt:workforceInstant.nullable(),endsAt:workforceInstant.nullable(),reason:z.string().trim().min(1).max(500)}),
 z.strictObject({...offerScope,action:z.literal("punch"),shiftId:uuid,requestId:uuid,kind:z.enum(["checkIn","checkOut"])}),
]);
const workforceRow=z.object({id:uuid,worker_id:uuid,display_name:z.string().max(160).nullable(),starts_at:workforceInstant,ends_at:workforceInstant,version:boardCount.positive(),cancelled:z.boolean(),acknowledged_at:workforceInstant.nullable().optional(),checked_in_at:workforceInstant.nullable(),checked_out_at:workforceInstant.nullable(),state:z.enum(["scheduled","checkedIn","finished","missed","cancelled"])}).refine(x=>Date.parse(x.ends_at)>Date.parse(x.starts_at)&&Date.parse(x.ends_at)-Date.parse(x.starts_at)<=86400000&&(x.checked_out_at===null||x.checked_in_at!==null&&Date.parse(x.checked_out_at)>=Date.parse(x.checked_in_at)));
const workforceHistory=z.object({shiftId:uuid,changeCount:boardCount,items:z.array(z.object({action:z.enum(["reschedule","cancel"]),old_start:workforceInstant,old_end:workforceInstant,new_start:workforceInstant.nullable(),new_end:workforceInstant.nullable(),reason:z.string().max(500),actor_id:uuid,occurred_at:workforceInstant,previous_version:boardCount.positive(),next_version:boardCount.positive()}).refine(e=>e.next_version===e.previous_version+1&&(e.action==="cancel"?e.new_start===null&&e.new_end===null:e.new_start!==null&&e.new_end!==null&&Date.parse(e.new_end)>Date.parse(e.new_start)))).max(100)});
const workforceResponse=z.object({asOf:workforceInstant,timeZone:z.string().min(1).max(100),managerView:z.boolean(),items:z.array(workforceRow).max(200),shiftCount:boardCount,workers:z.array(z.object({user_id:uuid,display_name:z.string().max(160).nullable()})).max(200),workerCount:boardCount});
const timeOffResponse=z.object({managerView:z.boolean(),count:boardCount,items:z.array(z.object({id:uuid,worker_id:uuid,kind:z.enum(["leave","absence","permission"]),starts_at:workforceInstant,ends_at:workforceInstant,reason:z.string().max(500),status:z.enum(["pending","approved","rejected","cancelled","withdrawn"]),created_at:workforceInstant,decided_by:uuid.nullable(),decided_at:workforceInstant.nullable(),decision_reason:z.string().max(500).nullable(),cancelled_by:uuid.nullable().optional(),cancelled_at:workforceInstant.nullable().optional(),cancellation_reason:z.string().max(500).nullable().optional(),withdrawn_at:workforceInstant.nullable().optional(),withdrawal_reason:z.string().trim().min(1).max(500).nullable().optional()}).refine(x=>Date.parse(x.ends_at)>Date.parse(x.starts_at)&&((x.status==="pending"||x.status==="withdrawn")?x.decided_by===null&&x.decided_at===null&&x.decision_reason===null:x.decided_by!==null&&x.decided_by!==x.worker_id&&x.decided_at!==null&&x.decision_reason!==null)).refine(x=>x.status==="cancelled"?!!x.cancelled_by&&x.cancelled_by!==x.worker_id&&!!x.cancelled_at&&!!x.cancellation_reason:!x.cancelled_by&&!x.cancelled_at&&!x.cancellation_reason).refine(x=>x.status==="withdrawn"?!!x.withdrawn_at&&!!x.withdrawal_reason:!x.withdrawn_at&&!x.withdrawal_reason)).max(200)});
const swapResponse=z.object({managerView:z.boolean(),count:boardCount,items:z.array(z.object({id:uuid,first_shift:uuid,second_shift:uuid,requester_id:uuid,peer_id:uuid,first_start:workforceInstant,first_end:workforceInstant,second_start:workforceInstant,second_end:workforceInstant,reason:z.string().max(500),status:z.enum(["pendingPeer","pendingManager","approved","rejected","withdrawn","expired"]),created_at:workforceInstant,peer_at:workforceInstant.nullable(),peer_reason:z.string().max(500).nullable(),manager_at:workforceInstant.nullable(),manager_reason:z.string().max(500).nullable(),withdrawn_at:workforceInstant.nullable().optional(),withdrawal_reason:z.string().max(500).nullable().optional(),is_peer:z.boolean()})).max(200)});
const correctionResponse=z.object({managerView:z.boolean(),count:boardCount,items:z.array(z.object({id:uuid,shift_id:uuid,worker_id:uuid,old_in:workforceInstant.nullable(),old_out:workforceInstant.nullable(),new_in:workforceInstant,new_out:workforceInstant,reason:z.string().max(500),status:z.enum(["pending","approved","rejected","withdrawn"]),created_at:workforceInstant,decided_by:uuid.nullable(),decided_at:workforceInstant.nullable(),decision_reason:z.string().max(500).nullable(),withdrawn_at:workforceInstant.nullable().optional(),withdrawal_reason:z.string().trim().min(1).max(500).nullable().optional()}).refine(x=>x.status==="withdrawn"?!!x.withdrawn_at&&!!x.withdrawal_reason&&!x.decided_by&&!x.decided_at&&!x.decision_reason:!x.withdrawn_at&&!x.withdrawal_reason)).max(200)});
const hoursResponse=z.object({fromDay:z.string(),toDay:z.string(),timeZone:z.string().min(1).max(100),count:boardCount,items:z.array(z.object({worker_id:uuid,display_name:z.string().max(160).nullable(),shift_count:boardCount,completed_count:boardCount,open_count:boardCount,missing_count:boardCount,late_count:boardCount,worked_minutes:boardCount,late_minutes:boardCount})).max(200)});
const workforceScopesResponse=z.object({count:boardCount,items:z.array(z.object({company_id:uuid,property_id:uuid,company_name:z.string().min(1).max(200),property_name:z.string().min(1).max(200),property_code:z.string().min(1).max(32),can_manage:z.boolean(),can_self:z.boolean()})).max(200)});
const balanceResponse=z.object({managerView:z.boolean(),year:z.number().int().min(2000).max(2100),count:boardCount,items:z.array(z.object({worker_id:uuid,display_name:z.string().max(160).nullable(),allowance_minutes:boardCount.nullable(),version:boardCount,used_minutes:boardCount,remaining_minutes:boardCount.nullable()})).max(200)});
const templateResponse=z.object({count:boardCount,items:z.array(z.object({id:uuid,name:z.string().min(1).max(100),start_minute:boardCount.max(1439),duration_minutes:boardCount.min(1).max(1440),created_by:uuid,created_at:workforceInstant,archived_at:workforceInstant.nullable().optional(),archived_by:uuid.nullable().optional(),archive_reason:z.string().trim().min(1).max(500).nullable().optional()}).refine(x=>x.archived_at?!!x.archived_by&&!!x.archive_reason:!x.archived_by&&!x.archive_reason)).max(200)});
const notificationResponse=z.object({managerView:z.boolean(),count:boardCount,unread:boardCount,items:z.array(z.object({event_key:z.string().min(1).max(120),kind:z.enum(["timeOffReview","swapReview","correctionReview","shiftPublished","shiftChanged","timeOffApproved","timeOffRejected","timeOffCancelled","swapPeer","swapApproved","swapRejected","swapWithdrawn","correctionApproved","correctionRejected"]),item_id:uuid,occurred_at:workforceInstant,read_at:workforceInstant.nullable()})).max(100)});
const promotionResponse=z.object({workerId:uuid,items:z.array(z.object({id:uuid,worker_id:uuid,expected_version:z.number().int().positive(),title:z.string().min(1).max(120),reason:z.string().min(1).max(500),proposed_by:uuid,submitted_at:workforceInstant,status:z.enum(["pending","approved","rejected"]),decided_by:uuid.nullable(),decision_reason:z.string().max(500).nullable(),decided_at:workforceInstant.nullable(),can_review:z.boolean()})).max(100)});
const jobProfileResponse=z.object({workerId:uuid,managerView:z.boolean(),version:z.number().int().min(0).max(2147483647),canEdit:z.boolean(),items:z.array(z.object({version:z.number().int().positive(),title:z.string().min(1).max(120),kind:z.enum(["initial","titleChange","promotion"]),occurred_at:workforceInstant,reason:z.string().max(500).nullable(),actor_id:uuid.nullable()})).max(100)});
const staffResponse=z.object({count:boardCount,items:z.array(z.object({user_id:uuid,display_name:z.string().max(160).nullable(),roles:z.array(z.string().min(1).max(50)).max(20)})).max(200)});
const recruitmentResponse=z.object({
 departments:z.array(z.object({id:uuid,name:z.string().max(200)})).max(200),
 requisitions:z.array(z.object({id:uuid,department_id:uuid,title:z.string().max(120),positions:z.number().int().min(1).max(100),reason:z.string().max(500),status:z.enum(["submitted","approved","rejected"]),created_at:workforceInstant,created_by:uuid,decided_by:uuid.nullable(),decided_at:workforceInstant.nullable(),decision_reason:z.string().max(500).nullable(),independent:z.boolean()})).max(200),
 candidates:z.array(z.object({id:uuid,requisition_id:uuid,name:z.string().max(160),email:z.string().email().max(254).nullable(),consent_at:workforceInstant,created_at:workforceInstant,withdrawn_at:workforceInstant.nullable().optional()})).max(200),
 interviews:z.array(z.object({id:uuid,candidate_id:uuid,scheduled_at:workforceInstant,duration_minutes:z.number().int().min(15).max(180),status:z.enum(["scheduled","completed","cancelled"]),decided_by:uuid.nullable(),decided_at:workforceInstant.nullable(),feedback:z.string().max(1000).nullable(),recommendation:z.enum(["proceed","hold","reject"]).nullable()})).max(200)
});
const offersHrResponse=z.object({items:z.array(z.object({id:uuid,candidate_id:uuid,start_day:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),expires_at:workforceInstant,terms:z.string().max(1500),status:z.enum(["pending","approved","rejected","accepted","declined","withdrawn"]),version:z.number().int().positive(),created_at:workforceInstant,independent:z.boolean()})).max(200)});
const developmentResponse=z.object({managerView:z.boolean(),items:z.array(z.object({id:uuid,worker_id:uuid,display_name:z.string().max(160).nullable(),kind:z.enum(["performance","training"]),title:z.string().max(160),details:z.string().max(1500),period_start:z.string(),due_day:z.string(),status:z.enum(["assigned","submitted","assessed","published","acknowledged","completed","failed","cancelled"]),version:z.number().int().positive(),created_at:workforceInstant,independent:z.boolean(),events:z.array(z.object({decision:z.string(),note:z.string().max(1500),occurred_at:workforceInstant})).max(10)})).max(200)});
const documentsHrResponse=z.object({managerView:z.boolean(),count:z.number().int().nonnegative(),items:z.array(z.object({id:uuid,worker_id:uuid,display_name:z.string().max(160).nullable(),title:z.string().max(160),category:z.enum(["contract","training","policy","other"]),issued_day:z.string(),expiry_day:z.string().nullable(),shared:z.boolean(),legal_hold:z.boolean(),archived:z.boolean(),version:z.number().int().positive(),created_at:workforceInstant,status:z.enum(["current","expired","archived"])})).max(200)});
const followupResponse=z.object({managerView:z.boolean(),items:z.array(z.object({id:uuid,record_id:uuid,worker_id:uuid,title:z.string().max(160),kind:z.enum(["appeal","certificate"]),status:z.enum(["submitted","upheld","rejected","issued","revoked"]),note:z.string().max(1000),created_at:workforceInstant,decided_at:workforceInstant.nullable(),decision_note:z.string().max(1000).nullable(),can_decide:z.boolean()})).max(200)});
const correctionCandidatesResponse=z.object({count:boardCount,items:z.array(z.object({id:uuid,worker_id:uuid,starts_at:workforceInstant,ends_at:workforceInstant})).max(200)});
export async function handleWorkforceRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  const token=readBearer(request),parsed=workforceAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  if(d.action==="propertyTransfer"&&(d.propertyId===d.targetPropertyId||d.sourceDepartmentId===d.targetDepartmentId))throw new BoundaryError(400,"invalid_request");
  if(d.action==="staffTransfer" && d.sourceDepartmentId===d.targetDepartmentId)throw new BoundaryError(400,"invalid_request");
  if(d.action==="publishSeries"&&(d.startsAt.length!==d.endsAt.length||d.startsAt.some((v,i)=>Date.parse(d.endsAt[i]!)<=Date.parse(v)||Date.parse(d.endsAt[i]!)-Date.parse(v)>86400000)))throw new BoundaryError(400,"invalid_request");
  if(d.action==="publish"&&(Date.parse(d.endsAt)<=Date.parse(d.startsAt)||Date.parse(d.endsAt)-Date.parse(d.startsAt)>86400000))throw new BoundaryError(400,"invalid_request");
  if(d.action==="change"&&(d.kind==="cancel"?d.startsAt!==null||d.endsAt!==null:d.startsAt===null||d.endsAt===null||Date.parse(d.endsAt)<=Date.parse(d.startsAt)||Date.parse(d.endsAt)-Date.parse(d.startsAt)>86400000))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const live=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(d));
  if(live===false)throw new BoundaryError(401,"authentication_required");
  if(live!==true)throw new BoundaryError(503,"identity_unavailable");
  if(d.action==="weekly"){
    const result=await providerRequest(config,token,"/rest/v1/rpc/hotel_weekly",fetcher,{c:d.companyId,p:d.propertyId,d:d.command},true);
    return jsonResponse(d.command.op==="read"?weeklyData.parse(result):z.object({ok:z.literal(true)}).parse(result));
  }
  if(d.action==="teamBoard"||d.action==="teamTime"){
    const args=d.action==="teamBoard"?{c:null,p:null,d:{op:"board",days:d.days}}:{c:d.companyId,p:d.propertyId,d:d.command};
    return jsonResponse(await providerRequest(config,token,"/rest/v1/rpc/hotel_team_time",fetcher,args,true));
  }
  if(d.action==="scopes"){const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_workforce_scopes",fetcher,{},true);const x=workforceScopesResponse.safeParse(raw);if(!x.success||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.company_id+":"+y.property_id)).size!==x.data.items.length||x.data.items.some(y=>!y.can_manage&&!y.can_self))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="inviteAccept"){const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_accept_staff_invite",fetcher,{invitation_id:d.invitationId,token:d.code},true);if(raw===false)throw new BoundaryError(409,"booking_action_unavailable");if(raw!==true)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({ok:true});}
  const scope={c:d.companyId,p:d.propertyId};
  if(d.action==="inviteIssue"){const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_issue_staff_invite",fetcher,{company_id:d.companyId,property_id:d.propertyId,department_id:d.departmentId,assigned_role:d.role,recipient_email:d.email},true);const x=issuedInvite.safeParse(raw);if(!x.success)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="inviteRevoke"){const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_revoke_scoped_workforce_invite",fetcher,{...scope,inv:d.invitationId},true);if(raw===false)throw new BoundaryError(409,"booking_action_unavailable");if(raw!==true)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({ok:true});}
  if(d.action==="supervisorCatalog"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_workforce_supervisor_catalog",fetcher,scope,true),x=supervisorCatalog.safeParse(raw);
   if(!x.success||x.data.choices.some(e=>e.worker_id===user.data.id)||x.data.items.some(e=>e.proposed_by===e.worker_id||(e.can_review&&(e.status!=="pending"||e.worker_id===user.data.id||e.proposed_by===user.data.id))||(e.status==="pending"?(e.decided_by!==null||e.decision_reason!==null||e.decided_at!==null):(e.decided_by===null||e.decided_by===e.worker_id||e.decided_by===e.proposed_by||e.decision_reason===null||e.decided_at===null))))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(x.data);
  }
  if(d.action==="supervisorSubmit"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_submit_workforce_supervisor",fetcher,{...scope,w:d.workerId,d:d.departmentId,r:d.ordinaryRole,op:d.operation,expected_start:d.expectedStart,req:d.requestId,why:d.reason},true),x=uuid.safeParse(raw);
   if(!x.success)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({id:x.data});
  }
  if(d.action==="supervisorDecide"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_decide_workforce_supervisor",fetcher,{...scope,item:d.itemId,req:d.requestId,decision:d.decision,why:d.reason},true);
   if(raw!==d.itemId)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({id:raw});
  }
  if(d.action==="propertyTransferCatalog"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_workforce_property_transfer_catalog",fetcher,scope,true),x=propertyTransferCatalog.safeParse(raw);
   if(!x.success||x.data.destinations.some(e=>e.property_id===d.propertyId)||x.data.history.some(e=>e.source_property!==d.propertyId&&e.target_property!==d.propertyId))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(x.data);
  }
  if(d.action==="propertyTransfer"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_transfer_workforce_property",fetcher,{...scope,w:d.workerId,src:d.sourceDepartmentId,sr:d.sourceRole,expected_start:d.expectedStart,dst_property:d.targetPropertyId,dst:d.targetDepartmentId,dr:d.targetRole,req:d.requestId,why:d.reason},true);
   if(raw!==d.workerId)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({id:raw});
  }
  if(d.action==="promotionList"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_workforce_promotion_register",fetcher,{...scope,w:d.workerId},true),x=promotionResponse.safeParse(raw);
   if(!x.success||x.data.workerId!==d.workerId||new Set(x.data.items.map(e=>e.id)).size!==x.data.items.length||x.data.items.some(e=>e.worker_id!==d.workerId||e.proposed_by===e.worker_id||e.can_review!==(e.status==="pending"&&e.worker_id!==user.data.id&&e.proposed_by!==user.data.id)||(e.status==="pending"?(e.decided_by!==null||e.decision_reason!==null||e.decided_at!==null):(e.decided_by===null||e.decision_reason===null||e.decided_at===null||e.decided_by===e.worker_id||e.decided_by===e.proposed_by))))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(x.data);
  }
  if(d.action==="promotionSubmit"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_submit_workforce_promotion",fetcher,{...scope,w:d.workerId,req:d.requestId,expected:d.expectedVersion,new_title:d.title,why:d.reason},true),x=uuid.safeParse(raw);
   if(!x.success)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({id:x.data});
  }
  if(d.action==="promotionDecide"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_decide_workforce_promotion",fetcher,{...scope,item:d.itemId,req:d.requestId,decision:d.decision,why:d.reason},true);
   if(raw!==d.itemId)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({id:raw});
  }
  if(d.action==="jobProfile"){
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_workforce_job_profile",fetcher,{...scope,w:d.workerId,self_only:d.selfOnly},true),x=jobProfileResponse.safeParse(raw);
   if(!x.success||x.data.workerId!==(d.selfOnly?user.data.id:d.workerId)||x.data.managerView===d.selfOnly||x.data.items.length!==Math.min(x.data.version,100)||x.data.items.some((e,i)=>e.version!==x.data.version-i||(d.selfOnly&&(e.reason!==null||e.actor_id!==null)))||(d.selfOnly&&x.data.canEdit))throw new BoundaryError(503,"identity_unavailable");
   return jsonResponse(x.data);
  }
  if(d.action==="jobTitleRecord"){
   if((d.expectedVersion===0)!==(d.kind==="initial"))throw new BoundaryError(400,"invalid_request");
   const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_record_workforce_job_title",fetcher,{...scope,w:d.workerId,req:d.requestId,expected:d.expectedVersion,new_title:d.title,k:d.kind,why:d.reason},true);
   if(raw!==d.workerId)throw new BoundaryError(503,"identity_unavailable");return jsonResponse({id:raw});
  }
  const rpc=d.action==="candidateWithdraw"?"hotel_hr_candidate_withdraw":d.action==="swapWithdraw"?"hotel_withdraw_workforce_swap":d.action==="correctionCandidates"?"hotel_workforce_correction_candidates":d.action==="followupList"?"hotel_hr_followup_register":d.action==="followupCreate"?"hotel_hr_followup_create":d.action==="followupDecide"?"hotel_hr_followup_decide":d.action==="hrDocumentList"?"hotel_hr_document_register":d.action==="hrDocumentCreate"?"hotel_hr_document_create":d.action==="hrDocumentChange"?"hotel_hr_document_change":d.action==="developmentList"?"hotel_hr_development_register":d.action==="developmentCreate"?"hotel_hr_development_create":d.action==="developmentChange"?"hotel_hr_development_change":d.action==="hrOfferList"?"hotel_hr_offer_register":d.action==="hrOfferCreate"?"hotel_hr_offer_create":d.action==="hrOfferChange"?"hotel_hr_offer_change":d.action==="recruitmentList"?"hotel_hr_recruitment_register":d.action==="requisitionSubmit"?"hotel_hr_requisition_submit":d.action==="requisitionDecide"?"hotel_hr_requisition_decide":d.action==="candidateAdd"?"hotel_hr_candidate_add":d.action==="interviewSchedule"?"hotel_hr_interview_schedule":d.action==="interviewDecide"?"hotel_hr_interview_decide":d.action==="staffTransfer"?"hotel_transfer_workforce_staff":d.action==="staffDepart"?"hotel_depart_workforce_staff":d.action==="accessCatalog"?"hotel_workforce_access_catalog":d.action==="grantRevoke"?"hotel_revoke_workforce_department_grant":d.action==="staffList"?"hotel_workforce_staff_register":d.action==="staffLabel"?"hotel_set_workforce_staff_label":d.action==="notificationList"?"hotel_workforce_notification_register":d.action==="notificationRead"?"hotel_read_workforce_notification":d.action==="templateArchive"?"hotel_archive_workforce_template":d.action==="templateList"?"hotel_workforce_template_register":d.action==="templateCreate"?"hotel_create_workforce_template":d.action==="balanceList"?"hotel_workforce_leave_balance":d.action==="balanceSet"?"hotel_set_workforce_leave_budget":d.action==="correctionList"?"hotel_workforce_correction_register":d.action==="correctionSubmit"?"hotel_submit_workforce_correction":d.action==="correctionWithdraw"?"hotel_withdraw_workforce_correction":d.action==="correctionDecide"?"hotel_decide_workforce_correction":d.action==="hoursReport"?"hotel_workforce_hours_report":d.action==="swapList"?"hotel_workforce_swap_register":d.action==="swapSubmit"?"hotel_submit_workforce_swap":d.action==="swapDecide"?"hotel_decide_workforce_swap":d.action==="timeOffWithdraw"?"hotel_withdraw_workforce_time_off":d.action==="timeOffCancel"?"hotel_cancel_workforce_time_off":d.action==="timeOffList"?"hotel_workforce_time_off_register":d.action==="timeOffSubmit"?"hotel_submit_workforce_time_off":d.action==="timeOffDecide"?"hotel_decide_workforce_time_off":d.action==="publishSeries"?"hotel_publish_workforce_series":d.action==="publish"?"hotel_publish_workforce_shift":d.action==="punch"?"hotel_record_workforce_punch":d.action==="change"?"hotel_change_workforce_shift":d.action==="acknowledge"?"hotel_acknowledge_workforce_shift":d.action==="history"?"hotel_workforce_shift_history":"hotel_workforce_register";
  const args=d.action==="candidateWithdraw"?{...scope,item:d.itemId,req:d.requestId,why:d.reason}:d.action==="swapWithdraw"?{...scope,item:d.itemId,req:d.requestId,why:d.reason}:d.action==="correctionCandidates"?scope:d.action==="followupList"?{...scope,self_only:d.selfOnly}:d.action==="followupCreate"?{...scope,item:d.itemId,req:d.requestId,k:d.kind,why:d.reason}:d.action==="followupDecide"?{...scope,item:d.itemId,req:d.requestId,decision:d.decision,why:d.reason}:d.action==="hrDocumentList"?{...scope,self_only:d.selfOnly}:d.action==="hrDocumentCreate"?{...scope,w:d.workerId,req:d.requestId,heading:d.title,k:d.category,issued:d.issuedDay,expiry:d.expiryDay}:d.action==="hrDocumentChange"?{...scope,item:d.itemId,req:d.requestId,expected:d.expectedVersion,op:d.operation,why:d.reason}:d.action==="developmentList"?{...scope,self_only:d.selfOnly}:d.action==="developmentCreate"?{...scope,w:d.workerId,req:d.requestId,k:d.kind,heading:d.title,description:d.details,start_day:d.startDay,end_day:d.dueDay}:d.action==="developmentChange"?{...scope,item:d.itemId,req:d.requestId,expected:d.expectedVersion,decision:d.decision,why:d.reason}:d.action==="hrOfferList"?scope:d.action==="hrOfferCreate"?{...scope,item:d.itemId,req:d.requestId,start_on:d.startDay,expiry:d.expiresAt,details:d.terms}:d.action==="hrOfferChange"?{...scope,item:d.itemId,req:d.requestId,expected:d.expectedVersion,decision:d.decision,why:d.reason}:d.action==="recruitmentList"?scope:d.action==="requisitionSubmit"?{...scope,d:d.departmentId,req:d.requestId,heading:d.title,n:d.positions,why:d.reason}:d.action==="requisitionDecide"?{...scope,item:d.itemId,req:d.requestId,decision:d.decision,why:d.reason}:d.action==="candidateAdd"?{...scope,item:d.itemId,req:d.requestId,full_name:d.name,mail:d.email,consent:d.consent}:d.action==="interviewSchedule"?{...scope,item:d.itemId,req:d.requestId,scheduled:d.scheduledAt,minutes:d.durationMinutes}:d.action==="interviewDecide"?{...scope,item:d.itemId,req:d.requestId,decision:d.decision,why:d.reason,outcome:d.recommendation}:d.action==="staffTransfer"?{...scope,w:d.workerId,src:d.sourceDepartmentId,sr:d.sourceRole,expected_start:d.expectedStart,dst:d.targetDepartmentId,dr:d.targetRole,req:d.requestId,why:d.reason}:d.action==="staffDepart"?{...scope,w:d.workerId,req:d.requestId,why:d.reason}:d.action==="accessCatalog"?scope:d.action==="grantRevoke"?{...scope,d:d.departmentId,w:d.workerId,r:d.role,req:d.requestId,why:d.reason}:d.action==="staffList"?scope:d.action==="staffLabel"?{...scope,w:d.workerId,req:d.requestId,expected_name:d.expectedName,new_name:d.newName,why:d.reason}:d.action==="notificationList"?{...scope,self_only:d.selfOnly}:d.action==="notificationRead"?{...scope,self_only:d.selfOnly,key:d.eventKey}:d.action==="templateArchive"?{...scope,item:d.itemId,req:d.requestId,why:d.reason}:d.action==="templateList"?scope:d.action==="templateCreate"?{...scope,req:d.requestId,heading:d.name,start_minute:d.startMinute,duration_minutes:d.durationMinutes}:d.action==="balanceList"?{...scope,y:d.year,self_only:d.selfOnly}:d.action==="balanceSet"?{...scope,w:d.workerId,y:d.year,minutes:d.minutes,expected_version:d.expectedVersion,req:d.requestId,why:d.reason}:d.action==="correctionList"?{...scope,self_only:d.selfOnly}:d.action==="correctionSubmit"?{...scope,req:d.requestId,shift:d.shiftId,a:d.startsAt,b:d.endsAt,why:d.reason}:d.action==="correctionWithdraw"?{...scope,item:d.itemId,req:d.requestId,why:d.reason}:d.action==="correctionDecide"?{...scope,item:d.itemId,req:d.requestId,decision:d.decision,why:d.reason}:d.action==="hoursReport"?{...scope,from_day:d.fromDay,to_day:d.toDay}:d.action==="swapList"?{...scope,self_only:d.selfOnly}:d.action==="swapSubmit"?{...scope,req:d.requestId,own_shift:d.ownShift,other_shift:d.otherShift,expected_version:d.expectedVersion,why:d.reason}:d.action==="swapDecide"?{...scope,item:d.itemId,req:d.requestId,stage:d.stage,decision:d.decision,why:d.reason}:(d.action==="timeOffCancel"||d.action==="timeOffWithdraw")?{...scope,item:d.itemId,req:d.requestId,why:d.reason}:d.action==="timeOffList"?{...scope,self_only:d.selfOnly}:d.action==="timeOffSubmit"?{...scope,req:d.requestId,k:d.kind,a:d.startsAt,b:d.endsAt,why:d.reason}:d.action==="timeOffDecide"?{...scope,item:d.itemId,req:d.requestId,decision:d.decision,why:d.reason}:d.action==="publishSeries"?{...scope,w:d.workerId,req:d.requestId,starts:d.startsAt,ends:d.endsAt,why:d.reason}:d.action==="publish"?{...scope,w:d.workerId,req:d.requestId,start_at:d.startsAt,end_at:d.endsAt,why:d.reason}:d.action==="punch"?{...scope,shift:d.shiftId,req:d.requestId,op:d.kind}:d.action==="change"?{...scope,shift:d.shiftId,req:d.requestId,expected_version:d.expectedVersion,op:d.kind,start_at:d.startsAt,end_at:d.endsAt,why:d.reason}:d.action==="acknowledge"?{...scope,shift:d.shiftId,expected_version:d.expectedVersion}:d.action==="history"?{...scope,shift:d.shiftId}:{...scope,self_only:d.action==="selfList"};
  const raw=await providerRequest(config,token,"/rest/v1/rpc/"+rpc,fetcher,args,true);
  if(d.action==="followupList"){const x=followupResponse.safeParse(raw);if(!x.success||x.data.managerView===d.selfOnly||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length||x.data.items.some(y=>(d.selfOnly&&(y.worker_id!==user.data.id||y.can_decide))||(y.kind==="appeal"?!["submitted","upheld","rejected"].includes(y.status):!["issued","revoked"].includes(y.status))))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="hrDocumentList"){const x=documentsHrResponse.safeParse(raw);if(!x.success||x.data.managerView===d.selfOnly||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length||(d.selfOnly&&x.data.items.some(y=>y.worker_id!==user.data.id||!y.shared||y.archived||y.legal_hold)))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="developmentList"){const x=developmentResponse.safeParse(raw);if(!x.success||x.data.managerView===d.selfOnly||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length||(d.selfOnly&&x.data.items.some(y=>y.worker_id!==user.data.id||y.independent||y.status==="assessed")))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="hrOfferList"){const x=offersHrResponse.safeParse(raw);if(!x.success||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="recruitmentList"){const x=recruitmentResponse.safeParse(raw);if(!x.success||[x.data.departments,x.data.requisitions,x.data.candidates,x.data.interviews].some(rows=>new Set(rows.map(y=>y.id)).size!==rows.length)||x.data.requisitions.some(y=>y.independent!==(y.created_by!==user.data.id)))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="accessCatalog"){const x=accessCatalogResponse.safeParse(raw);if(!x.success)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="staffList"){const x=staffResponse.safeParse(raw);if(!x.success||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.user_id)).size!==x.data.items.length)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="notificationList"){const x=notificationResponse.safeParse(raw);if(!x.success||x.data.managerView===d.selfOnly||x.data.items.length>x.data.count||x.data.unread>x.data.count||new Set(x.data.items.map(y=>y.event_key)).size!==x.data.items.length||x.data.items.filter(y=>y.read_at===null).length>x.data.unread)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="templateList"){const x=templateResponse.safeParse(raw);if(!x.success||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="balanceList"){const x=balanceResponse.safeParse(raw);if(!x.success||x.data.year!==d.year||x.data.managerView===d.selfOnly||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.worker_id)).size!==x.data.items.length||x.data.items.some(y=>(d.selfOnly&&y.worker_id!==user.data.id)||(y.allowance_minutes===null?y.version!==0||y.remaining_minutes!==null:y.version<1||y.remaining_minutes!==y.allowance_minutes-y.used_minutes)))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="correctionCandidates"){const x=correctionCandidatesResponse.safeParse(raw);if(!x.success||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length||x.data.items.some(y=>y.worker_id!==user.data.id||Date.parse(y.ends_at)<=Date.parse(y.starts_at)))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="correctionList"){const x=correctionResponse.safeParse(raw);if(!x.success||x.data.managerView===d.selfOnly||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length||x.data.items.some(y=>Date.parse(y.new_out)<=Date.parse(y.new_in)||(d.selfOnly&&y.worker_id!==user.data.id)))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="hoursReport"){const x=hoursResponse.safeParse(raw);if(!x.success||x.data.fromDay!==d.fromDay||x.data.toDay!==d.toDay||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.worker_id)).size!==x.data.items.length||x.data.items.some(y=>y.completed_count+y.open_count+y.missing_count>y.shift_count||y.late_count>y.shift_count))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="swapList"){const x=swapResponse.safeParse(raw);if(!x.success||x.data.managerView===d.selfOnly||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length||x.data.items.some(y=>y.requester_id===y.peer_id||y.first_shift===y.second_shift||y.is_peer!==(y.peer_id===user.data.id)||(d.selfOnly&&y.requester_id!==user.data.id&&y.peer_id!==user.data.id)))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="timeOffList"){const x=timeOffResponse.safeParse(raw);if(!x.success||x.data.managerView===d.selfOnly||x.data.items.length>x.data.count||new Set(x.data.items.map(y=>y.id)).size!==x.data.items.length||(d.selfOnly&&x.data.items.some(y=>y.worker_id!==user.data.id)))throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="history"){const x=workforceHistory.safeParse(raw);if(!x.success||x.data.shiftId!==d.shiftId||x.data.items.length>x.data.changeCount||new Set(x.data.items.map(e=>e.next_version)).size!==x.data.items.length)throw new BoundaryError(503,"identity_unavailable");return jsonResponse(x.data);}
  if(d.action==="managerList"||d.action==="selfList"){
   const x=workforceResponse.safeParse(raw);
   if(!x.success)throw new BoundaryError(503,"identity_unavailable");
   const q=x.data;
   if(q.managerView!==(d.action==="managerList")||q.items.length>q.shiftCount||q.workers.length>q.workerCount||new Set(q.items.map(s=>s.id)).size!==q.items.length||new Set(q.workers.map(w=>w.user_id)).size!==q.workers.length||(!q.managerView&&(q.workerCount!==0||q.workers.length!==0||q.items.some(s=>s.worker_id!==user.data.id)))||q.items.some(s=>(s.cancelled&&(s.checked_in_at!==null||s.checked_out_at!==null))||s.state!==(s.cancelled?"cancelled":s.checked_out_at!==null?"finished":s.checked_in_at!==null?"checkedIn":Date.parse(s.ends_at)<=Date.parse(q.asOf)?"missed":"scheduled")))throw new BoundaryError(503,"identity_unavailable");
   try{new Intl.DateTimeFormat("en",{timeZone:q.timeZone});}catch{throw new BoundaryError(503,"identity_unavailable");}
   return jsonResponse(q);
  }
  const x=uuid.safeParse(raw);
  if(!x.success||((d.action==="punch"||d.action==="change"||d.action==="acknowledge")&&x.data!==d.shiftId)||((d.action==="templateArchive"||d.action==="timeOffDecide"||d.action==="timeOffCancel"||d.action==="timeOffWithdraw"||d.action==="swapDecide"||d.action==="correctionWithdraw"||d.action==="correctionDecide"||d.action==="requisitionDecide"||d.action==="interviewDecide"||d.action==="hrOfferChange"||d.action==="developmentChange"||d.action==="hrDocumentChange"||d.action==="followupDecide"||d.action==="swapWithdraw"||d.action==="candidateWithdraw")&&x.data!==d.itemId)||((d.action==="balanceSet"||d.action==="staffLabel"||d.action==="grantRevoke"||d.action==="staffDepart"||d.action==="staffTransfer")&&x.data!==d.workerId))throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse({id:x.data});
 }catch(error){if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);return jsonResponse({error:"identity_unavailable"},503);}
}


const HR_FILE_MAX=4194304,hrHash=z.string().regex(/^[0-9a-f]{64}$/);
const hrFileGrant=z.object({id:uuid,size:z.number().int().min(5).max(HR_FILE_MAX),sha256:hrHash});
const hrFileScope=z.object({companyId:uuid,propertyId:uuid});
const hrFileList=z.object({managerView:z.boolean(),items:z.array(z.object({id:uuid,document_id:uuid,worker_id:uuid,size_bytes:z.number().int().min(5).max(HR_FILE_MAX),status:z.enum(["reserved","queued","scanning","clean","rejected","failed"]),created_at:z.string().datetime({offset:true}),finished_at:z.string().datetime({offset:true}).nullable()})).max(200)});
async function hrFileBytes(source:Request|Response,limit:number):Promise<ArrayBuffer>{
 const length=source.headers.get("content-length");
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>limit))throw new BoundaryError(413,"request_too_large");
 if(!source.body)throw new BoundaryError(400,"invalid_request");
 const reader=source.body.getReader(),buffer=new Uint8Array(limit);let size=0;
 try{while(true){const r=await reader.read();if(r.done)break;if(size+r.value.byteLength>limit){await reader.cancel();throw new BoundaryError(413,"request_too_large");}buffer.set(r.value,size);size+=r.value.byteLength;}}finally{reader.releaseLock();}
 return buffer.buffer.slice(0,size);
}
async function hrFileDigest(bytes:ArrayBuffer){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");}
/** Explicit opt-in. Authenticated object transfers only; never use a service-role key or signed URL. */
export async function handleHrFileRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch,enabled=process.env["HOTEL_HR_FILE_STORAGE_ENABLED"]==="true"):Promise<Response>{
 try{
  if(request.method!=="POST")return jsonResponse({error:"method_not_allowed"},405);
  if(!enabled)throw new BoundaryError(503,"file_storage_unavailable");
  const token=readBearer(request),origin=request.headers.get("origin"),url=new URL(request.url),mode=url.searchParams.get("file");
  if(origin!==null&&origin!==url.origin)throw new BoundaryError(403,"origin_forbidden");
  if(url.searchParams.getAll("file").length!==1||!["list","reserve","upload","download","queue"].includes(mode??""))throw new BoundaryError(400,"invalid_request");
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  if(await providerRequest(config,token,"/rest/v1/rpc/hotel_current_session_exists",fetcher,{})!==true)throw new BoundaryError(401,"authentication_required");
  const rpc=(name:string,body:Record<string,unknown>)=>providerRequest(config,token,"/rest/v1/rpc/"+name,fetcher,body,true);
  if(mode==="list"){
   const x=hrFileScope.extend({selfOnly:z.boolean()}).strict().safeParse(await boundedJson(request));if(!x.success)throw new BoundaryError(400,"invalid_request");
   const d=x.data,q=hrFileList.safeParse(await rpc("hotel_hr_file_register",{c:d.companyId,p:d.propertyId,self_only:d.selfOnly}));
   if(!q.success||q.data.managerView===d.selfOnly||new Set(q.data.items.map(y=>y.id)).size!==q.data.items.length||(d.selfOnly&&q.data.items.some(y=>y.worker_id!==user.data.id||y.status!=="clean")))throw new BoundaryError(503,"file_storage_unavailable");return jsonResponse(q.data);
  }
  if(mode==="reserve"){
   const x=hrFileScope.extend({documentId:uuid,requestId:uuid,size:z.number().int().min(5).max(HR_FILE_MAX),sha256:hrHash}).strict().safeParse(await boundedJson(request));if(!x.success)throw new BoundaryError(400,"invalid_request");
   const d=x.data,id=uuid.safeParse(await rpc("hotel_hr_file_reserve",{c:d.companyId,p:d.propertyId,item:d.documentId,req:d.requestId,bytes:d.size,digest:d.sha256}));if(!id.success)throw new BoundaryError(503,"file_storage_unavailable");return jsonResponse({id:id.data});
  }
  const args=hrFileScope.extend({itemId:uuid}).strict();
  const input=mode==="upload"?args.safeParse({companyId:url.searchParams.get("companyId"),propertyId:url.searchParams.get("propertyId"),itemId:url.searchParams.get("itemId")}):args.safeParse(await boundedJson(request));
  if(!input.success)throw new BoundaryError(400,"invalid_request");
  const d=input.data,scope={c:d.companyId,p:d.propertyId,item:d.itemId};
  if(mode==="queue"){const x=uuid.safeParse(await rpc("hotel_hr_file_queue",scope));if(!x.success||x.data!==d.itemId)throw new BoundaryError(503,"file_storage_unavailable");return jsonResponse({id:x.data});}
  const grant=hrFileGrant.safeParse(await rpc(mode==="upload"?"hotel_hr_file_upload":"hotel_hr_file_download",scope));
  if(!grant.success||grant.data.id!==d.itemId)throw new BoundaryError(503,"file_storage_unavailable");
  const base=validConfig(config)+"/storage/v1/object/",path="hotel-hr-private-v1/"+d.itemId+".pdf",headers={apikey:config.publishableKey,Authorization:"Bearer "+token};
  if(mode==="upload"){
   if(request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase()!=="application/pdf")throw new BoundaryError(415,"pdf_required");
   const bytes=await hrFileBytes(request,grant.data.size);
   if(bytes.byteLength!==grant.data.size||new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-"||await hrFileDigest(bytes)!==grant.data.sha256)throw new BoundaryError(400,"invalid_attachment");
   const r=await fetcher(base+path,{method:"POST",headers:{...headers,"Content-Type":"application/pdf","x-upsert":"false"},body:bytes,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
   if(!r.ok&&r.status!==409)throw new BoundaryError(r.status===401?401:r.status===403?403:503,"file_storage_unavailable");
   const q=uuid.safeParse(await rpc("hotel_hr_file_queue",scope));if(!q.success||q.data!==d.itemId)throw new BoundaryError(503,"file_storage_unavailable");return jsonResponse({id:q.data});
  }
  const r=await fetcher(base+"authenticated/"+path,{method:"GET",headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw new BoundaryError(r.status===401?401:r.status===403?403:503,"file_storage_unavailable");
  const bytes=await hrFileBytes(r,grant.data.size);
  if(bytes.byteLength!==grant.data.size||await hrFileDigest(bytes)!==grant.data.sha256)throw new BoundaryError(503,"file_integrity_failed");
  return new Response(bytes,{headers:{"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="employee-document.pdf"',"Cache-Control":"no-store, private","Vary":"Authorization","X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox; default-src 'none'"}});
 }catch(error){if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);return jsonResponse({error:"file_storage_unavailable"},503);}
}

export async function handleSupplierIntake(
  request: Request,
  config: Config = configFromEnv(),
  fetcher: Fetcher = fetch,
) {
  try {
    if (request.method !== "POST") return methodNotAllowed("POST");
    const token = readBearer(request);
    const parsed = supplierRequest.safeParse(await boundedJson(request));
    if (!parsed.success) throw new BoundaryError(400, "invalid_request");
    const d = parsed.data;
    const user = userSchema.safeParse(
      await providerRequest(config, token, "/auth/v1/user", fetcher),
    );
    if (!user.success) throw new BoundaryError(401, "authentication_required");
    const live = await providerRequest(
      config,
      token,
      "/rest/v1/rpc/hotel_branch_session",
      fetcher,
      branchCheck(d),
    );
    if (live === false) throw new BoundaryError(401, "authentication_required");
    if (live !== true) throw new BoundaryError(503, "identity_unavailable");
    const args = { c: d.companyId, p: d.propertyId };
    const body =
      d.action === "list"
        ? { op: "list" }
        : d.action === "submit"
          ? {
              op: "submit",
              req: d.requestId,
              business: d.name,
              category_name: d.category,
              contact_info: d.contact,
            }
          : { op: d.decision, req: d.requestId, item: d.itemId, why: d.reason };
    const raw = await providerRequest(
      config,
      token,
      "/rest/v1/rpc/hotel_supplier_intake",
      fetcher,
      { ...args, ...body },
      true,
    );
    if (d.action === "list") {
      const r = supplierRegister.safeParse(raw);
      if (
        !r.success ||
        r.data.companyId !== d.companyId ||
        r.data.propertyId !== d.propertyId
      )
        throw new BoundaryError(503, "identity_unavailable");
      return jsonResponse(r.data);
    }
    const receipt = supplierReceipt.safeParse(raw);
    if (
      !receipt.success ||
      (d.action === "review" && d.itemId !== receipt.data.id)
    )
      throw new BoundaryError(503, "identity_unavailable");
    return jsonResponse(receipt.data);
  } catch (error) {
    if (error instanceof BoundaryError)
      return jsonResponse(
        { error: error.status === 409 ? "supplier_conflict" : error.code },
        error.status,
      );
    return jsonResponse({ error: "identity_unavailable" }, 503);
  }
}

export async function handleWorkspace(
  request: Request,
  config: Config = configFromEnv(),
  fetcher: Fetcher = fetch,
) {
  try {
    if (request.method !== "POST") return methodNotAllowed("POST");
    const token = readBearer(request);
    const raw = await boundedJson(request);
    const operations = operationsCommand.safeParse(raw);
    const inbox=inboxQuery.safeParse(raw);
    const rules = requirementCommand.safeParse(raw);
    const platform = platformCommand.safeParse(raw);
    const setup=setupCommand.safeParse(raw);
    const cashier=cashierCommand.safeParse(raw);
    const desk = deskCommand.safeParse(raw);
    const commercial = commercialCommand.safeParse(raw);
    const parsed = workspaceCommand.safeParse(raw);
    const demand=z.strictObject({action:z.literal("liveDemand")}).safeParse(raw);
    if (!demand.success && !parsed.success && !commercial.success && !rules.success && !platform.success && !setup.success && !cashier.success && !desk.success && !operations.success && !inbox.success) throw new BoundaryError(400, "invalid_request");
    const call = (
      path: string,
      body?: Record<string, unknown>,
      domain = false,
    ) => providerRequest(config, token, path, fetcher, body, domain);
    if (!userSchema.safeParse(await call("/auth/v1/user")).success)
      throw new BoundaryError(401, "authentication_required");
    const live = await call("/rest/v1/rpc/hotel_branch_session", branchCheck(raw));
    if (live === false) throw new BoundaryError(401, "authentication_required");
    if (live !== true) throw new BoundaryError(503, "identity_unavailable");
    if(demand.success)return jsonResponse(await call("/rest/v1/rpc/hotel_platform_demand",{}));
    if(inbox.success)return jsonResponse(inboxRows.parse(await call("/rest/v1/rpc/hotel_operations_inbox",{skip_rows:inbox.data.offset,include_closed:inbox.data.closed})));
    if (operations.success) {
      const { companyId: c, propertyId: p } = operations.data;
      const result = operationsCapabilities.parse(await call("/rest/v1/rpc/hotel_operations_capabilities", { c, p }, true));
      if (result.companyId !== c || result.propertyId !== p) throw new BoundaryError(503, "identity_unavailable");
      return jsonResponse(result);
    }
    if(cashier.success){
      const {companyId:c,propertyId:p,command:d}=cashier.data;
      const reply=await call("/rest/v1/rpc/hotel_booking_cashier",{c,p,d},true);
      if(d.op==="access")return jsonResponse(receptionAccess.parse(reply));
      if(d.op==="invite")return jsonResponse(invitation.parse(reply));
      if(d.op==="linkExisting")return jsonResponse(returningLink.parse(reply));
      const balance=cashierBalance.parse(reply);
      if(balance.id!==d.reservationId||(d.op==="collect"&&!balance.entryId))throw new BoundaryError(503,"identity_unavailable");
      return jsonResponse(balance);
    }
    if (desk.success) {
      const {companyId:c,propertyId:p,command:d}=desk.data;
      const reply=await call("/rest/v1/rpc/hotel_room_desk",{c,p,d},true);
      const schema=d.op==="catalog"?deskCatalog:d.op==="search"?deskOffers:d.op==="quoteDates"?dateQuote:d.op==="loadFloorDraft"||d.op==="saveFloorDraft"?floorDraftResponse:deskReceipt;
      return jsonResponse(schema.parse(reply));
    }
    if(setup.success){
      const command=setup.data;
      const result=await call("/rest/v1/rpc/hotel_platform_setup",{payload:command},true);
      if(command.action==="setupOptions")return jsonResponse(setupOptions.parse(result));
      const created=setupReceipt.parse(result);
      if((command.action==="setupCompany")!==(created.propertyId===null) ||
         (command.action==="setupHotel" && command.companyId!==created.companyId))
        throw new BoundaryError(503,"identity_unavailable");
      return jsonResponse(created);
    }
    if (platform.success) {
      const result = await call("/rest/v1/rpc/hotel_platform_directory", { payload: platform.data }, true);
      return jsonResponse(platform.data.action === "platformList" ? platformList.parse(result) : platformSaved.parse(result));
    }
    if (rules.success) {
      const q=rules.data;
      const result=await call("/rest/v1/rpc/hotel_supplier_requirements",{
        c:q.companyId,p:q.propertyId,
        op:{requirementsList:"list",requirementsPropose:"propose",requirementsApprove:"approve",requirementsReject:"reject"}[q.action],
        ...("requestId" in q?{req:q.requestId,policy:q.policyId,why:q.reason}:{}),
        ...("rules" in q?{body:q.rules}:{})
      },true);
      return jsonResponse(checkRequirementReply(result,q));
    }
    if (commercial.success) {
      const command = commercial.data;
      const args = { c: command.companyId, p: command.propertyId, s: command.itemId };
      const rawResult = await call("/rest/v1/rpc/hotel_supplier_commercial", {
        ...args,
        op: { commercialRead: "read", commercialSubmit: "submit", commercialApprove: "approve", commercialReturn: "return" }[command.action],
        ...("requestId" in command ? { req: command.requestId, expected: command.version, why: command.reason } : {}),
        ...("profile" in command ? { body: command.profile } : {}),
      }, true);
      return jsonResponse(validateCommercial(rawResult, command));
    }
    if (!parsed.success) throw new BoundaryError(400, "invalid_request");
    const d = parsed.data;
    if (d.action === "directory")
      return jsonResponse(
        directorySchema.parse(
          await call("/rest/v1/rpc/hotel_workspace_directory", {}, true),
        ),
      );
    const scope = { c: d.companyId, p: d.propertyId };
    if (d.action === "history") {
      const payload = await call("/rest/v1/rpc/hotel_supplier_history", {
        ...scope, item: d.itemId, before_version: d.before,
      }, true);
      return jsonResponse(validateHistory(payload, d));
    }
    if (d.action === "page") {
      const response = pageSchema.parse(await call(d.statusFilter ? "/rest/v1/rpc/hotel_supplier_filtered_page" : "/rest/v1/rpc/hotel_supplier_page", {
        ...scope, term: d.term, listing: d.listing, waiting: d.waiting,
        ...(d.statusFilter ? { status_filter: d.statusFilter } : {}),
      }, true));
      if (response.companyId !== scope.c || response.propertyId !== scope.p ||
          response.listing !== d.listing || response.waiting !== d.waiting)
        throw new BoundaryError(503, "identity_unavailable");
      return jsonResponse(response);
    }
    if (d.action === "catalog") {
      const response = catalogSchema.parse(
        await call("/rest/v1/rpc/hotel_supplier_catalog", scope, true),
      );
      if (response.companyId !== scope.c || response.propertyId !== scope.p)
        throw new BoundaryError(503, "identity_unavailable");
      return jsonResponse(response);
    }
    if (d.action === "linkDuplicate") {
      const id = uuid.parse(await call("/rest/v1/rpc/hotel_supplier_link_duplicate", {
        ...scope, item: d.itemId, req: d.requestId, why: d.reason,
      }, true));
      return jsonResponse({ id });
    }
    const args = {
      ...scope,
      op: d.action,
      item: d.itemId,
      req: d.requestId,
      expected: d.version,
      why: d.reason,
      ...("targets" in d ? { targets: d.targets } : {}),
      ...("proof" in d ? { proof: d.proof, expiry: d.expiry } : {}),
    };
    const id = uuid.parse(
      await call("/rest/v1/rpc/hotel_supplier_decision", args, true),
    );
    if (d.action !== "qualify" && id !== d.itemId)
      throw new BoundaryError(503, "identity_unavailable");
    return jsonResponse({ id });
  } catch (e) {
    if (e instanceof BoundaryError)
      return jsonResponse(
        { error: e.status === 409 ? "supplier_conflict" : e.code },
        e.status,
      );
    return jsonResponse({ error: "identity_unavailable" }, 503);
  }
}

/** PI-05 signed stock master boundary; no stock movement action. */
export async function handleStockMaster(request: Request, config: Config = configFromEnv(), fetcher: Fetcher = fetch) {
  try {
    if (request.method !== "POST") return methodNotAllowed("POST");
    const token = readBearer(request);
    const result = stockCommand.safeParse(await boundedJson(request));
    if (!result.success) throw new BoundaryError(400, "invalid_request");
    const d = result.data;
    const call = (path: string, body?: Record<string, unknown>, domain = false) =>
      providerRequest(config, token, path, fetcher, body, domain);
    if (!userSchema.safeParse(await call("/auth/v1/user")).success)
      throw new BoundaryError(401, "authentication_required");
    const live = await call("/rest/v1/rpc/hotel_branch_session", branchCheck(d));
    if (live === false) throw new BoundaryError(401, "authentication_required");
    if (live !== true) throw new BoundaryError(503, "identity_unavailable");
    const scope = { c: d.companyId, p: d.propertyId, kind: d.kind };
    if (d.action === "read") {
      const response = stockPage.parse(await call("/rest/v1/rpc/hotel_stock_master_read", { ...scope, term: d.term, page: d.page }, true));
      if (response.companyId !== d.companyId || response.propertyId !== d.propertyId || response.kind !== d.kind || response.page !== d.page)
        throw new BoundaryError(503, "identity_unavailable");
      return jsonResponse(response);
    }
    const id = uuid.parse(await call("/rest/v1/rpc/hotel_stock_master_write", { ...scope, req: d.requestId, d: d.data }, true));
    if (id !== d.requestId) throw new BoundaryError(503, "identity_unavailable");
    return jsonResponse({ id });
  } catch (e) {
    if (e instanceof BoundaryError) return jsonResponse({ error: e.status === 409 ? "stock_conflict" : e.code }, e.status);
    return jsonResponse({ error: "identity_unavailable" }, 503);
  }
}

export async function handleRequisitionDraft(request: Request, config: Config = configFromEnv(), fetcher: Fetcher = fetch) {
  try {
    if (request.method !== "POST") return methodNotAllowed("POST");
    const token = readBearer(request);
    const parsed = requisitionCommand.safeParse(await boundedJson(request));
    if (!parsed.success) throw new BoundaryError(400, "invalid_request");
    const q = parsed.data;
    if (!userSchema.safeParse(await providerRequest(config, token, "/auth/v1/user", fetcher)).success)
      throw new BoundaryError(401, "authentication_required");
    const live = await providerRequest(config, token, "/rest/v1/rpc/hotel_branch_session", fetcher, branchCheck(q));
    if (live === false) throw new BoundaryError(401, "authentication_required");
    if (live !== true) throw new BoundaryError(503, "identity_unavailable");
    if (q.action === "notices" || q.action === "readNotice") {
      const response = requisitionNotices.parse(await providerRequest(config, token, "/rest/v1/rpc/hotel_requisition_notices", fetcher, {
        c: q.companyId, p: q.propertyId, d: q.departmentId,
        ...(q.action === "readNotice" ? { item: q.itemId, expected: q.version } : {}),
      }, true));
      if (response.companyId !== q.companyId || response.propertyId !== q.propertyId || response.departmentId !== q.departmentId ||
          (q.action === "readNotice" && response.items.some(x => x.item_id === q.itemId && x.version === q.version)))
        throw Error("notice");
      return jsonResponse(response);
    }
    if (q.action === "inbox") {
      const result = sourcingInbox.parse(await providerRequest(config, token, "/rest/v1/rpc/hotel_sourcing_inbox", fetcher, {
        c: q.companyId, p: q.propertyId,
      }, true));
      if (result.companyId !== q.companyId || result.propertyId !== q.propertyId) throw Error("scope");
      return jsonResponse(result);
    }
    const review = ["options", "submit", "approve", "reject", "return", "withdraw", "handoff", "requestRelease", "approveRelease", "denyRelease"].includes(q.action);
    const raw = await providerRequest(config, token, review ? "/rest/v1/rpc/hotel_requisition_review" : "/rest/v1/rpc/hotel_requisition_draft", fetcher, {
      op: q.action,
      ...("companyId" in q ? { c: q.companyId, p: q.propertyId, d: q.departmentId } : {}),
      ...("requestId" in q ? { req: q.requestId } : {}),
      ...("itemId" in q ? { item: q.itemId } : {}),
      ...("version" in q ? { expected: q.version } : {}),
      ...("payload" in q ? { body: q.payload } : "reason" in q ? (review ? { why: q.reason } : { body: q.reason }) : {}),
    }, true);
    if (q.action === "scopes") return jsonResponse(requisitionScopes.parse(raw));
    if (q.action === "list" || q.action === "options") {
      const result = q.action === "list" ? requisitionList.parse(raw) : requisitionOptions.parse(raw);
      if (result.companyId !== q.companyId || result.propertyId !== q.propertyId || result.departmentId !== q.departmentId) throw Error("scope");
      return jsonResponse(result);
    }
    if (q.action === "history") {
      const result = requisitionHistory.parse(raw);
      if (result.id !== q.itemId) throw Error("scope");
      return jsonResponse(result);
    }
    const receipt = requisitionReceipt.parse(raw);
    if (("itemId" in q && receipt.id !== q.itemId) || receipt.version !== ("version" in q ? q.version + 1 : 1)) throw Error("receipt");
    return jsonResponse(receipt);
  } catch (e) {
    if (e instanceof BoundaryError) return jsonResponse({ error: e.status === 409 ? "requisition_conflict" : e.code }, e.status);
    return jsonResponse({ error: "identity_unavailable" }, 503);
  }
}

export async function handleRequisitionFunding(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch){
  try {
    if(request.method!=="POST")return methodNotAllowed("POST");
    const token=readBearer(request);
    const parsed=fundingCommand.safeParse(await boundedJson(request));
    if(!parsed.success)throw new BoundaryError(400,"invalid_request");
    const q=parsed.data;
    if(!userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher)).success)
      throw new BoundaryError(401,"authentication_required");
    const live=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(q));
    if(live===false)throw new BoundaryError(401,"authentication_required");
    if(live!==true)throw new BoundaryError(503,"identity_unavailable");
    const result=await providerRequest(config,token,"/rest/v1/rpc/hotel_requisition_funding",fetcher,{
      op:q.action,
      ...("companyId" in q?{c:q.companyId,p:q.propertyId,d:q.departmentId}:{}),
      ...("requestId" in q?{req:q.requestId,why:q.reason}:{}),
      ...("centerId" in q?{item:q.centerId,expected:q.version}:{}),
      ...("terms" in q?{body:q.terms}:{}),
      ...("proposalId" in q?{item:q.proposalId}:{}),
    },true);
    return jsonResponse(validateFunding(result,q));
  }catch(e){
    if(e instanceof BoundaryError)return jsonResponse({error:e.status===409?"funding_conflict":e.code},e.status);
    return jsonResponse({error:"identity_unavailable"},503);
  }
}

export async function handleStockMovement(
  request: Request, config: Config = configFromEnv(), fetcher: Fetcher = fetch,
  enabled = process.env["HOTEL_PI07_ENABLED"] !== "false",
): Promise<Response> {
  try {
    if (request.method !== "POST") return methodNotAllowed("POST");
    if (!enabled) return jsonResponse({ error: "inventory_unavailable" }, 503);
    const token = readBearer(request);
    const parsed = movementCommand.safeParse(await boundedJson(request));
    if (!parsed.success) throw new BoundaryError(400, "invalid_request");
    const d = parsed.data;
    if (!userSchema.safeParse(await providerRequest(config, token, "/auth/v1/user", fetcher)).success)
      throw new BoundaryError(401, "authentication_required");
    const live = await providerRequest(config, token, "/rest/v1/rpc/hotel_branch_session", fetcher, branchCheck(d));
    if (live === false) throw new BoundaryError(401, "authentication_required");
    if (live !== true) throw new BoundaryError(503, "identity_unavailable");
    const { companyId, propertyId, ...body } = d;
    const args = { c: companyId, p: propertyId };
    const raw = d.action === "read"
      ? await providerRequest(config, token, "/rest/v1/rpc/hotel_pi07_read", fetcher, { ...args, kind: d.kind, term: d.term, page: d.page }, true)
      : await providerRequest(config, token, "/rest/v1/rpc/hotel_pi07_command", fetcher, { ...args, body }, true);
    return jsonResponse(validateMovementResponse(raw, d));
  } catch (error) {
    if (error instanceof BoundaryError)
      return jsonResponse({ error: error.status === 409 ? "movement_conflict" : error.code }, error.status);
    return jsonResponse({ error: "inventory_unavailable" }, 503);
  }
}

export async function handleSupplyChain(request: Request, config: Config = configFromEnv(), fetcher: Fetcher = fetch) {
  try {
    if (request.method !== "POST") return methodNotAllowed("POST");
    const token = readBearer(request);
    const parsed = supplyCommand.safeParse(await boundedJson(request));
    if (!parsed.success) throw new BoundaryError(400,"invalid_request");
    const d = parsed.data;
    if (!userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher)).success)
      throw new BoundaryError(401,"authentication_required");
    const live = await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(d));
    if (live === false) throw new BoundaryError(401,"authentication_required");
    if (live !== true) throw new BoundaryError(503,"identity_unavailable");
    const raw = await providerRequest(config,token,d.domain==="purchase" ? "/rest/v1/rpc/hotel_purchase_stock" : "/rest/v1/rpc/hotel_cafe_recipe",fetcher,
      {c:d.companyId,p:d.propertyId,b:d.command},true);
    return jsonResponse(validateSupply(raw,d));
  } catch(e) {
    if (e instanceof BoundaryError) return jsonResponse({error:e.code},e.status);
    return jsonResponse({error:"inventory_unavailable"},503);
  }
}


// Guest CRM / Customer 360: all reads and writes use the caller's verified portal session.
const guestCrmText = (max: number, min = 1) =>
  z.string().trim().min(min).max(max).refine(value =>
    !Array.from(value).some(ch => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127));
const guestCrmRequestId = { requestId: uuid };
const guestCrmScope = { companyId: uuid, propertyId: uuid };
const guestCrmAction = z.discriminatedUnion("action", [
  z.strictObject({ ...guestCrmScope, action: z.literal("search"), query: z.string().trim().max(120), limit: z.number().int().min(1).max(100).optional(), offset: z.number().int().min(0).max(1000000).optional() }),
  z.strictObject({ ...guestCrmScope, action: z.literal("get"), profileId: uuid }),
  z.strictObject({ ...guestCrmScope, ...guestCrmRequestId, action: z.literal("create"), displayName: guestCrmText(200), preferredLanguage: z.enum(["ar","en","fr"]).optional(), email: z.string().trim().email().max(320).optional(), phone: guestCrmText(80).optional(), confirmDistinct: z.boolean().optional(), matchReviewReason: guestCrmText(500,8).optional() }),
  z.strictObject({ ...guestCrmScope, ...guestCrmRequestId, action: z.literal("update"), profileId: uuid, displayName: guestCrmText(200), preferredLanguage: z.enum(["ar","en","fr"]) }),
  z.strictObject({ ...guestCrmScope, ...guestCrmRequestId, action: z.literal("contact_add"), profileId: uuid, kind: z.enum(["email","phone"]), value: guestCrmText(320) }),
  z.strictObject({ ...guestCrmScope, ...guestCrmRequestId, action: z.literal("contact_retire"), profileId: uuid, contactId: uuid }),
  z.strictObject({ ...guestCrmScope, ...guestCrmRequestId, action: z.literal("link_reservation"), profileId: uuid, reservationId: uuid, relationshipRole: z.enum(["reservationHolder","leadGuest","occupant","payer","invoiceRecipient","authorizedRepresentative"]) }),
  z.strictObject({ ...guestCrmScope, ...guestCrmRequestId, action: z.literal("consent"), profileId: uuid, contactId: uuid, channel: z.enum(["email","sms","whatsapp"]), granted: z.boolean(), source: guestCrmText(200,3), sourceReference: guestCrmText(200).optional() }),
  z.strictObject({ ...guestCrmScope, ...guestCrmRequestId, action: z.literal("merge"), sourceProfileId: uuid, targetProfileId: uuid, reason: guestCrmText(500,8) }),
  z.strictObject({ ...guestCrmScope, ...guestCrmRequestId, action: z.literal("archive"), profileId: uuid, reason: guestCrmText(300,8) }),
]);
const guestCrmContact = z.strictObject({
  id: uuid, kind: z.enum(["email","phone"]), value: z.string().max(320),
  isPrimary: z.boolean(), verifiedAt: z.string().datetime({offset:true}).nullable(),
});
const guestCrmSummary = z.strictObject({
  id: uuid, displayName: z.string().min(1).max(200), preferredLanguage: z.enum(["ar","en","fr"]),
  originPropertyId: uuid, createdAt: z.string().datetime({offset:true}), updatedAt: z.string().datetime({offset:true}),
  contacts: z.array(guestCrmContact).max(40), reservationCount: z.number().int().nonnegative().safe(),
});
const guestCrmSearchResult = z.strictObject({
  items: z.array(guestCrmSummary).max(100), total: z.number().int().nonnegative().safe(),
  limit: z.number().int().min(1).max(100), offset: z.number().int().nonnegative().safe(),
});
const guestCrmDetail = z.strictObject({
  id: uuid, displayName: z.string().min(1).max(200), preferredLanguage: z.enum(["ar","en","fr"]),
  originPropertyId: uuid, createdAt: z.string().datetime({offset:true}), updatedAt: z.string().datetime({offset:true}),
  contacts: z.array(guestCrmContact.extend({createdAt:z.string().datetime({offset:true})})).max(40),
  reservations: z.array(z.strictObject({
    reservationId: uuid, role: z.enum(["reservationHolder","leadGuest","occupant","payer","invoiceRecipient","authorizedRepresentative"]),
    propertyId: uuid, status: z.string().max(40), linkedAt: z.string().datetime({offset:true}),
  })).max(200),
  consents: z.array(z.strictObject({
    id: uuid, channel: z.enum(["email","sms","whatsapp"]), granted: z.boolean(),
    source: z.string().max(200), recordedAt: z.string().datetime({offset:true}), contactId: uuid,
  })).max(200),
  mergeHistory: z.array(z.strictObject({
    sourceProfileId: uuid, targetProfileId: uuid, reason: z.string().max(500),
    mergedAt: z.string().datetime({offset:true}), mergedBy: uuid,
  })).max(100),
});
const guestCrmWriteResult = z.discriminatedUnion("status", [
  z.strictObject({status:z.literal("review_required"),potentialMatches:z.array(z.strictObject({
    profileId:uuid,displayName:z.string().min(1).max(200),matchedOn:z.array(z.enum(["name","email","phone"])).min(1).max(3),
  })).max(50)}),
  z.strictObject({status:z.literal("created"),profileId:uuid}),
  z.strictObject({status:z.literal("updated"),profileId:uuid}),
  z.strictObject({status:z.literal("saved"),contactId:uuid}),
  z.strictObject({status:z.literal("retired"),contactId:uuid}),
  z.strictObject({status:z.literal("linked"),linkId:uuid}),
  z.strictObject({status:z.literal("recorded"),consentId:uuid,granted:z.boolean()}),
  z.strictObject({status:z.literal("merged"),sourceProfileId:uuid,targetProfileId:uuid,movedContacts:z.number().int().nonnegative(),duplicateContactsRetired:z.number().int().nonnegative(),movedReservationLinks:z.number().int().nonnegative(),duplicateReservationLinksRevoked:z.number().int().nonnegative()}),
  z.strictObject({status:z.literal("archived"),profileId:uuid}),
]);
export async function handleGuestCrmRequest(request:Request,config:Config=configFromEnv(),fetcher:Fetcher=fetch):Promise<Response>{
 try{
  if(request.method!=="POST")return methodNotAllowed("POST");
  const token=readBearer(request);
  const parsed=guestCrmAction.safeParse(await boundedJson(request));
  if(!parsed.success)throw new BoundaryError(400,"invalid_request");
  const d=parsed.data;
  const user=userSchema.safeParse(await providerRequest(config,token,"/auth/v1/user",fetcher));
  if(!user.success)throw new BoundaryError(401,"authentication_required");
  const live=await providerRequest(config,token,"/rest/v1/rpc/hotel_branch_session",fetcher,branchCheck(d));
  if(live===false)throw new BoundaryError(401,"authentication_required");
  if(live!==true)throw new BoundaryError(503,"identity_unavailable");
  const {companyId,propertyId,action,...payload}=d;
  const raw=await providerRequest(config,token,"/rest/v1/rpc/hotel_guest_crm",fetcher,{
    c:companyId,p:propertyId,d:{op:action,...payload},
  },true);
  if(action==="search"){
    const result=guestCrmSearchResult.safeParse(raw);
    if(!result.success||result.data.items.length>result.data.limit||result.data.offset!==d.offset&&d.offset!==undefined||
      result.data.limit!==d.limit&&d.limit!==undefined||result.data.items.some(x=>x.contacts.length>40))
      throw new BoundaryError(503,"identity_unavailable");
    return jsonResponse(result.data);
  }
  if(action==="get"){
    const result=guestCrmDetail.safeParse(raw);
    if(!result.success||result.data.id!==d.profileId)
      throw new BoundaryError(503,"identity_unavailable");
    return jsonResponse(result.data);
  }
  const result=guestCrmWriteResult.safeParse(raw);
  if(!result.success)throw new BoundaryError(503,"identity_unavailable");
  if(result.data.status==="created"&&action!=="create"||
     result.data.status==="updated"&&action!=="update"||
     result.data.status==="saved"&&action!=="contact_add"||
     result.data.status==="retired"&&action!=="contact_retire"||
     result.data.status==="linked"&&action!=="link_reservation"||
     result.data.status==="recorded"&&action!=="consent"||
     result.data.status==="merged"&&action!=="merge"||
     result.data.status==="archived"&&action!=="archive"||
     result.data.status==="review_required"&&action!=="create")
    throw new BoundaryError(503,"identity_unavailable");
  if(result.data.status==="merged"&&d.action==="merge"&&
     (result.data.sourceProfileId!==d.sourceProfileId||result.data.targetProfileId!==d.targetProfileId))
    throw new BoundaryError(503,"identity_unavailable");
  return jsonResponse(result.data);
 }catch(error){
  if(error instanceof BoundaryError)return jsonResponse({error:error.code},error.status);
  return jsonResponse({error:"identity_unavailable"},503);
 }
}
