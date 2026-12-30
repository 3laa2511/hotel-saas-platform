import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const url = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const usernamePattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const departmentRoles: Record<string, string> = {
  frontOffice: "frontDesk", housekeeping: "housekeeping",
  foodBeverage: "foodBeverageStaff", guestRelations: "guestRelations",
  maintenance: "maintenance", general: "employee",
};
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  if (!url || !anonKey || !serviceKey) return reply({ error: "provisioning_unavailable" }, 503);
  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer ([A-Za-z0-9._-]+)$/.exec(authorization);
  if (!match) return reply({ error: "authentication_required" }, 401);
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return reply({ error: "request_too_large" }, 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch { return reply({ error: "invalid_request" }, 400); }

  const actorClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: verified, error: authError } = await actorClient.auth.getUser(match[1]);
  const actor = verified.user;
  if (authError || !actor || actor.is_anonymous) return reply({ error: "authentication_required" }, 401);
  const { data: live, error: sessionError } = await actorClient.rpc("hotel_current_session_exists");
  if (sessionError || live !== true) return reply({ error: "authentication_required" }, 401);

  const action = clean(body.action, 16);
  const username = clean(body.username, 32).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const displayName = clean(body.displayName, 120);
  if (!usernamePattern.test(username) || password.length < 12 || new TextEncoder().encode(password).length > 72)
    return reply({ error: "invalid_credentials" }, 400);

  const leadership = action === "companyOwner" || action === "hotelManager";
  const existingCompany = body.companyId;
  const existingHotel = body.propertyId;
  if (leadership) {
    // The old owner endpoint created tenants. Never infer a target from a name or code.
    if (typeof existingCompany !== "string" || !uuidPattern.test(existingCompany) ||
        (action === "hotelManager" ? typeof existingHotel !== "string" || !uuidPattern.test(existingHotel) : existingHotel !== undefined) ||
        Object.keys(body).some(k=>!["action","companyId","propertyId","username","password","displayName"].includes(k)))
      return reply({ error: "invalid_request" }, 400);
    const bound = await actorClient.rpc("hotel_portal_session", { requested: null });
    if (bound.error || bound.data !== "platform") return reply({ error: "forbidden" }, 403);
    const directory = await actorClient.rpc("hotel_platform_directory", { payload:{action:"platformList"} });
    const company = directory.data?.companies?.find((c: {id:string}) => c.id === existingCompany);
    if (directory.error || !company?.active || !company.hotels?.some((h:{id:string;active:boolean})=>h.active && (action==="companyOwner" || h.id===existingHotel)))
      return reply({ error:"forbidden" },403);
  } else if (action === "staff") {
    const companyId = clean(body.companyId, 36), propertyId = clean(body.propertyId, 36);
    const departmentCode = clean(body.departmentCode, 32), role = clean(body.role, 40);
    if (!uuidPattern.test(companyId) || !uuidPattern.test(propertyId) ||
        !Object.hasOwn(departmentRoles, departmentCode) || departmentRoles[departmentCode] !== role)
      return reply({ error: "invalid_request" }, 400);
    const { data: roles, error } = await actorClient.rpc("hotel_effective_property_roles", {
      requested_company: companyId, requested_property: propertyId,
    });
    const permitted = !error && Array.isArray(roles) && roles.some((r: Record<string, unknown>) =>
      (r.scope_kind === "company" && ["companyOwner", "headOfficeAdmin", "hrManager"].includes(String(r.role))) ||
      (r.scope_kind === "property" && r.scope_id === propertyId && r.role === "propertyManager")
    );
    if (!permitted) return reply({ error: "forbidden" }, 403);
  } else return reply({ error: "invalid_request" }, 400);

  const email = username + "@staff.hotel-saas.invalid";
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { display_name: displayName || username, provisioned: true },
  });
  if (createError || !created.user) {
    const conflict = createError?.message.toLowerCase().includes("already") || createError?.status === 422;
    return reply({ error: conflict ? "username_unavailable" : "account_creation_failed" }, conflict ? 409 : 503);
  }
  try {
    let data: Record<string, unknown> | null = null;
    if (leadership) {
      const result = await actorClient.rpc("hotel_platform_directory", {payload:{
        action:"platformGrant",companyId:existingCompany,
        ...(action==="hotelManager"?{propertyId:existingHotel}:{}),
        email,reason:action==="hotelManager"?"New manager for existing property":"New owner for existing company"
      }});
      // An ambiguous network failure may follow a committed grant. Never delete that identity.
      if (result.error?.code==="42501" || result.error?.code==="22023") throw new Error("forbidden");
      if(result.error || result.data?.ok!==true) return reply({error:"check_directory"},503);
      data={companyId:existingCompany,...(action==="hotelManager"?{propertyId:existingHotel}:{})};
    } else {
      const result = await admin.rpc("hotel_provision_staff_account", {
        p_actor: actor.id, p_user: created.user.id, p_username: username,
        p_company: clean(body.companyId, 36), p_property: clean(body.propertyId, 36),
        p_department_code: clean(body.departmentCode, 32), p_role: clean(body.role, 40),
        p_display_name: displayName || username,
      });
      if (result.error || !result.data) throw new Error(result.error?.code === "42501" ? "forbidden" : "provision_failed");
      data = result.data;
    }
    return reply({ ok: true, action, username, ...(data ?? {}) });
  } catch (error) {
    if(leadership && (!(error instanceof Error) || error.message!=="forbidden")) return reply({error:"check_directory"},503);
    await admin.auth.admin.deleteUser(created.user.id);
    const reason = error instanceof Error ? error.message : "provision_failed";
    if (reason === "forbidden") return reply({ error: "forbidden" }, 403);
    if (reason === "invalid") return reply({ error: "invalid_request" }, 400);
    if (reason.includes("duplicate") || reason.includes("unique")) return reply({ error: "username_or_code_unavailable" }, 409);
    return reply({ error: "provision_failed" }, 409);
  }
});
