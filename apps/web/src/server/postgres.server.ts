import { createHash, randomBytes, randomUUID } from "node:crypto";
import { compare, hash } from "bcryptjs";
import postgres from "postgres";
import { z } from "zod";

type Tx = postgres.TransactionSql;
export class AccessError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}
const deny = () => new AccessError(401, "authentication_required");
const forbidden = () => new AccessError(403, "scope_forbidden");
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const random = () => randomBytes(32).toString("base64url");
let pool: ReturnType<typeof postgres> | undefined;
function db() {
  if (pool) return pool;
  const uri = process.env["HOTEL_DATABASE_URL"];
  if (!uri) throw new AccessError(503, "identity_unavailable");
  const target = new URL(uri);
  if (
    target.search ||
    target.hash ||
    target.protocol !== "postgresql:" ||
    target.hostname.endsWith(".supabase.co") ||
    target.hostname.endsWith(".supabase.com")
  )
    throw new AccessError(503, "identity_unavailable");
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);
  pool = postgres(uri, {
    max: 3,
    idle_timeout: 15,
    connect_timeout: 5,
    prepare: false,
    ssl: loopback ? false : "verify-full",
    connection: { statement_timeout: 12000 },
  });
  return pool;
}
async function runtime(tx: Tx) {
  await tx.unsafe("set local role hotel_runtime");
}
async function identify(tx: Tx, id: string, sid: string) {
  await tx.unsafe("set local role authenticated");
  const claims = JSON.stringify({
    sub: id,
    session_id: sid,
    role: "authenticated",
    is_anonymous: false,
  });
  await tx`select set_config('request.jwt.claim.sub',${id},true),set_config('request.jwt.claims',${claims},true)`;
}
const login = z.strictObject({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(1024),
  branch: z.string().trim().min(1).max(96).optional(),
  portal: z.enum(["platform", "management", "staff", "guest"]).optional(),
});
const renew = z.strictObject({ refreshToken: z.string().regex(/^[a-zA-Z0-9_-]{43}$/) });
let padding: Promise<string> | undefined;
export async function nativeExchange(input: unknown, refresh: boolean) {
  const credentials = refresh ? null : login.safeParse(input);
  const rotation = refresh ? renew.safeParse(input) : null;
  if ((credentials && !credentials.success) || (rotation && !rotation.success))
    throw new AccessError(400, "invalid_request");
  const user = credentials?.data;
  let verified: string | undefined, verifiedHash: string | undefined;
  if (user) {
    const address = user.email.toLowerCase();
    const account = await db().begin(async (tx) => {
      await runtime(tx);
      const [throttle] =
        await tx`insert into auth.attempts(identifier,since,attempts) values(${digest(address)},now(),1)
    on conflict(identifier) do update set attempts=case when auth.attempts.since<now()-interval '10 minutes' then 1 else auth.attempts.attempts+1 end,
    since=case when auth.attempts.since<now()-interval '10 minutes' then now() else auth.attempts.since end returning attempts`;
      if (throttle?.["attempts"] > 15) throw new AccessError(429, "try_again_later");
      const [row] =
        await tx`select id,encrypted_password from auth.users where lower(email)=${address} and deleted_at is null and not is_anonymous and email_confirmed_at is not null and (banned_until is null or banned_until<=now())`;
      return row;
    });
    const stored = account?.["encrypted_password"];
    padding ??= hash(random(), 12);
    if (!(await compare(user.password, stored || (await padding))) || !stored) throw deny();
    verified = account?.["id"];
    verifiedHash = stored;
  }
  return db().begin(async (tx) => {
    await runtime(tx);
    let id = verified,
      sid: string = randomUUID(),
      audience = user?.portal ?? (user?.branch ? "staff" : "management");
    if (rotation?.data) {
      const [saved] =
        await tx`select s.user_id,s.id,p.audience from auth.portal_sessions p join auth.sessions s on s.id=p.sid join auth.users u on u.id=s.user_id
    where p.refresh_digest=${digest(rotation.data.refreshToken)} and p.expires_at>now() and u.email_confirmed_at is not null and not u.is_anonymous and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now()) for update of p`;
      if (!saved) throw deny();
      id = saved["user_id"];
      sid = saved["id"];
      audience = saved["audience"];
    }
    if (!id) throw deny();
    if (user) {
      const [current] = await tx`select auth.lock_login_account(${id},${verifiedHash!}) as valid`;
      if (!current?.["valid"]) throw deny();
      await tx`insert into auth.sessions(id,user_id) values(${sid},${id})`;
      await tx`delete from auth.attempts where identifier=${digest(user.email.toLowerCase())}`;
    }
    await identify(tx, id, sid);
    const [binding] =
      await tx`select public.hotel_bind_login(${user?.branch ?? null},${refresh}) as bound`;
    const [scope] = await tx`select hotel_private.portal_allowed(${audience}) as allowed`;
    if (!binding?.["bound"]) throw forbidden();
    if (!scope?.["allowed"]) {
      if (audience !== "staff") throw forbidden();
      const [pending] = await tx`select hotel_private.portal_pending_staff_invite() as allowed`;
      if (!pending?.["allowed"]) throw forbidden();
    }
    await runtime(tx);
    const expiresIn = 1800;
    const meta = Buffer.from(
      JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expiresIn }),
    ).toString("base64url");
    // Opaque bearer. The encoded expiration is a client timer hint only.
    const accessToken = "pg." + meta + "." + random(),
      refreshToken = random();
    await tx`insert into auth.portal_sessions(sid,audience,access_digest,refresh_digest,access_until,expires_at)
   values(${sid},${audience},${digest(accessToken)},${digest(refreshToken)},now()+interval '30 minutes',now()+interval '8 hours')
   on conflict(sid) do update set access_digest=excluded.access_digest,refresh_digest=excluded.refresh_digest,access_until=excluded.access_until`;
    return { accessToken, refreshToken, userId: id, expiresIn, tokenType: "bearer", audience };
  });
}
export async function nativeIssueRecovery(email: string) {
  const token = "reset.v1." + random();
  const [row] = await db().begin(async (tx) => {
    await runtime(tx);
    return tx`select auth.issue_password_recovery(${email},${digest(token)},${digest("recovery:" + email)}) as recipient`;
  });
  return row?.["recipient"] ? { token, recipient: String(row["recipient"]) } : null;
}
export async function nativeCancelRecovery(token: string) {
  await db().begin(async (tx) => {
    await runtime(tx);
    await tx`select auth.cancel_password_recovery(${digest(token)})`;
  });
}
export async function nativeCompleteRecovery(token: string, password: string) {
  if (!/^reset\.v1\.[A-Za-z0-9_-]{43}$/.test(token)) throw deny();
  const [valid] = await db().begin(async (tx) => {
    await runtime(tx);
    return tx`select auth.password_recovery_exists(${digest(token)}) as valid`;
  });
  if (!valid?.["valid"]) throw deny();
  const encrypted = await hash(password, 12);
  const [row] = await db().begin(async (tx) => {
    await runtime(tx);
    return tx`select auth.consume_password_recovery(${digest(token)},${encrypted}) as updated`;
  });
  if (!row?.["updated"]) throw deny();
  return { updated: true, revoked: true };
}
export async function nativePrepareStaffSignup(email: string, password: string, invitationId: string, code: string) {
  const allowed = await db().begin(async (tx) => {
    await tx.unsafe("set local role anon");
    const [row] = await tx`select public.hotel_staff_signup_allowed(${invitationId},${code},${email}) as allowed`;
    return row?.["allowed"] === true;
  });
  if (!allowed) throw new AccessError(409, "invitation_unavailable");
  const token = "staff.v1." + random();
  const encrypted = await hash(password, 12);
  const [row] = await db().begin(async (tx) => {
    await runtime(tx);
    return tx`select auth.prepare_staff_signup(${invitationId},${code},${email},${encrypted},${digest(token)}) as prepared`;
  });
  if (!row?.["prepared"]) throw new AccessError(409, "signup_unavailable");
  return token;
}
export async function nativeCancelStaffSignup(token: string) {
  await db().begin(async (tx) => {
    await runtime(tx);
    await tx`select auth.cancel_staff_signup(${digest(token)})`;
  });
}
export async function nativeFinishStaffSignup(token: string, password: string) {
  if (!/^staff\.v1\.[A-Za-z0-9_-]{43}$/.test(token)) throw deny();
  const [row] = await db().begin(async (tx) => {
    await runtime(tx);
    return tx`select auth.staff_signup_password(${digest(token)}) as stored`;
  });
  const stored = row?.["stored"];
  if (typeof stored !== "string" || !(await compare(password, stored))) throw deny();
  const [result] = await db().begin(async (tx) => {
    await runtime(tx);
    return tx`select auth.finish_staff_signup(${digest(token)},${stored}) as verified`;
  });
  if (!result?.["verified"]) throw deny();
  return { confirmed: true };
}
export async function nativeLogout(token: string) {
  await db().begin(async (tx) => {
    await runtime(tx);
    await tx`delete from auth.sessions s using auth.portal_sessions p where p.sid=s.id and p.access_digest=${digest(token)}`;
  });
}
const guestCalls = new Set([
  "hotel_web_booking",
  "hotel_offer_feed",
  "hotel_set_offer_subscription",
  "hotel_mark_offer_read",
  "hotel_customer_bookings",
  "hotel_customer_date_request_history",
  "hotel_customer_email_preferences",
  "hotel_set_customer_email_preferences",
  "hotel_customer_booking_feed",
  "hotel_mark_booking_event_read",
  "hotel_claim_booking",
  "hotel_withdraw_customer_dates",
  "hotel_customer_date_quote",
  "hotel_request_customer_dates",
]);
const shared = new Set(["hotel_current_session_exists", "hotel_branch_session"]);
const staffCalls = new Set([
  "hotel_accept_staff_invite",
  "hotel_workspace_directory",
  "hotel_workforce_scopes",
  "hotel_workforce_register",
  "hotel_record_workforce_punch",
  "hotel_workforce_hours_report",
  "hotel_workforce_notification_register",
  "hotel_read_workforce_notification",
  "hotel_acknowledge_workforce_shift",
  "hotel_worker_cleaning_alerts",
  "hotel_worker_cleaning_worklist",
  "hotel_record_cleaning_task",
  "hotel_complete_cleaning_team",
  "hotel_withdraw_workforce_swap",
  "hotel_withdraw_workforce_correction",
  "hotel_workforce_correction_candidates",
  "hotel_workforce_job_profile",
  "hotel_register_workforce_push_device",
  "hotel_disable_workforce_push_device",
  "hotel_workforce_time_off_register",
  "hotel_submit_workforce_time_off",
  "hotel_withdraw_workforce_time_off",
  "hotel_workforce_leave_balance",
  "hotel_workforce_shift_history",
  "hotel_workforce_swap_register",
  "hotel_submit_workforce_swap",
  "hotel_submit_workforce_correction",
  "hotel_workforce_correction_register",
]);
export async function nativeRpc(token: string, path: string, body: Record<string, unknown> = {}) {
  try {
    return await db().begin(async (tx) => {
      await runtime(tx);
      const [session] =
        await tx`select s.user_id,s.id,p.audience from auth.portal_sessions p join auth.sessions s on s.id=p.sid join auth.users u on u.id=s.user_id
   where p.access_digest=${digest(token)} and least(p.access_until,p.expires_at)>now() and u.email_confirmed_at is not null and not u.is_anonymous and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())`;
      if (!session) throw deny();
      const audience = session["audience"];
      await identify(tx, session["user_id"], session["id"]);
      const [current] = await tx`select hotel_private.portal_allowed(${audience}) as allowed`;
      const invitationOnly = !current?.["allowed"];
      if (invitationOnly) {
        if (audience !== "staff") throw deny();
        const [pending] = await tx`select hotel_private.portal_pending_staff_invite() as allowed`;
        if (!pending?.["allowed"]) throw deny();
      }
      if (path === "/auth/v1/user") return { id: session["user_id"], is_anonymous: false };
      const name = /^\/rest\/v1\/rpc\/(hotel_[a-z0-9_]+)$/.exec(path)?.[1];
      if (!name) throw forbidden();
      if (invitationOnly) {
        // No operational directory or scoped data before the invitation is accepted.
        if (name === "hotel_workspace_directory" || name === "hotel_workforce_scopes")
          return { count: 0, items: [] };
        if (!shared.has(name) && name !== "hotel_accept_staff_invite") throw forbidden();
      }
      if (!shared.has(name)) {
        if (name.startsWith("hotel_platform_") && audience !== "platform") throw forbidden();
        const guestRequest =
          name === "hotel_guest_services"
            ? (body["d"] as { staff?: boolean })?.staff === false
            : guestCalls.has(name);
        if (guestRequest !== (audience === "guest")) throw forbidden();
        if (audience === "staff" && !staffCalls.has(name)) throw forbidden();
      }
      // Names come from internal handlers. Never pass an incoming path, action or SQL expression here.
      const keys = Object.keys(body);
      if (keys.some((k) => !/^[a-z][a-z0-9_]*$/.test(k))) throw forbidden();
      const args = keys.map((k, i) => '"' + k + '" => $' + (i + 1)).join(",");
      const values = keys.map((k) => {
        const v = body[k];
        if (Array.isArray(v)) {
          if (
            (name === "hotel_assign_cleaning_team" && k === "members") ||
            (name === "hotel_complete_cleaning_team" && k === "actual") ||
            (name === "hotel_supplier_decision" && k === "targets")
          )
            return tx.array(v, 2950);
          if (name === "hotel_publish_workforce_series" && (k === "starts" || k === "ends"))
            return tx.array(v, 1184);
        }
        return v == null
          ? null
          : typeof v === "object"
            ? tx.json(v as postgres.JSONValue)
            : typeof v === "boolean"
              ? v
              : String(v);
      });
      // Keep calendar dates and integer amounts in the same JSON format as HTTP validators.
      const result = await tx.unsafe(
        'select row_to_json(r) as payload from (select * from public."' +
          name +
          '"(' +
          args +
          ")) r",
        values,
      );
      const rows = result.map((r) => r["payload"] as Record<string, unknown>);
      if (rows.length === 1 && Object.hasOwn(rows[0]!, name)) return rows[0]![name];
      return Array.from(rows);
    });
  } catch (e) {
    if (e instanceof AccessError) throw e;
    const code = (e as { code?: string }).code;
    if (code === "42501") throw forbidden();
    if (code && /^(22|23|40|P0)/.test(code)) throw new AccessError(409, "command_rejected");
    throw new AccessError(503, "identity_unavailable");
  }
}
export async function nativePortalInfo(c: string, p: string) {
  return db().begin(async (tx) => {
    await tx.unsafe("set local role anon");
    const [r] = await tx`select public.hotel_portal_info(${c},${p}) as info`;
    return r?.["info"] ?? null;
  });
}
