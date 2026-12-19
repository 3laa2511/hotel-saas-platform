// Opt-in acceptance only. Launch this checkout on loopback with the dedicated hotel
// staging project and supply synthetic fixture credentials via stdin. No admin key.
import { readFileSync } from "node:fs";
import { z } from "zod";

const id = z.string().uuid();
const account = z.object({
  email: z.string().email().endsWith("@example.test"),
  password: z.string().min(12).max(72),
  branch: z.string().trim().min(1).max(96),
  userId: id,
});
const scope = z.object({ companyId: id, propertyId: id });
const config = z.strictObject({
  primary: scope,
  sibling: scope,
  foreign: scope,
  manager: account,
  worker: account,
  othermanager: account,
  otherworker: account,
});
const session = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  userId: id,
});
const base = "http://127.0.0.1:4377/api/";
const actors = ["manager", "worker", "othermanager", "otherworker"];
let step = "configuration";
function check(condition) {
  if (!condition) throw Error("acceptance failed");
}
async function request(path, body, token, expected = 200) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(50000),
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  check(
    response.status === expected && response.headers.get("cache-control")?.includes("no-store"),
  );
  if (expected === 204) return;
  const result = await response.json();
  if (expected === 403) check(result.error === "scope_forbidden");
  if (expected === 401) check(result.error === "authentication_required");
  return result;
}

async function testActor(f, role) {
  const actor = f[role],
    foreign = role.startsWith("other"),
    manage = role.endsWith("manager");
  const local = foreign ? f.foreign : f.primary,
    other = foreign ? f.primary : f.foreign;
  step = role + " login";
  let pair = session.parse(
    await request("auth/login", { email: actor.email, password: actor.password, branch: actor.branch }),
  );
  const first = pair.accessToken;
  const action = (body, status) => request("reservation/workforce", body, pair.accessToken, status);
  let loggedOut = false;
  try {
    check(pair.userId === actor.userId);
    step = role + " authorized scopes";
    const scopes = await action({ action: "scopes" });
    const row = scopes.items[0];
    check(
      scopes.count === 1 &&
        scopes.items.length === 1 &&
        row.company_id === local.companyId &&
        row.property_id === local.propertyId &&
        row.can_manage === manage &&
        row.can_self === true,
    );
    const identity = await request(
      "auth/session?" + new URLSearchParams(local),
      null,
      pair.accessToken,
    );
    check(
      identity.userId === actor.userId &&
        identity.companyId === local.companyId &&
        identity.propertyId === local.propertyId,
    );
    step = role + " role boundary";
    const self = await action({ ...local, action: "selfList" });
    check(!self.managerView && self.items.every((x) => x.worker_id === actor.userId));
    const catalog = await action({ ...local, action: "accessCatalog" }, manage ? 200 : 403);
    if (manage) {
      const employee = foreign ? f.otherworker : f.worker,
        outsider = foreign ? f.worker : f.otherworker;
      check(catalog.grants.some((x) => x.user_id === employee.userId && x.revoked_at === null));
      check(!catalog.grants.some((x) => x.user_id === outsider.userId));
    } else {
      await action({ ...local, action: "managerList" }, 403);
    }
    // These read-only probes verify the actual hosted RPC boundaries after migrations 081–084.
    // Manager-visible internal reasons must not be returned by the employee profile.
    step = role + " HR job profile";
    const myProfile = await action({ ...local, action: "jobProfile", workerId: null, selfOnly: true });
    check(myProfile.workerId === actor.userId && !myProfile.managerView && !myProfile.canEdit);
    check(myProfile.items.every((e) => e.reason === null && e.actor_id === null));
    const employee = foreign ? f.otherworker : f.worker;
    const outsider = foreign ? f.worker : f.otherworker;
    const managed = await action({ ...local, action: "jobProfile", workerId: employee.userId, selfOnly: false }, manage ? 200 : 403);
    if (manage) check(managed.workerId === employee.userId && managed.managerView === true);
    await action({ ...local, action: "jobProfile", workerId: outsider.userId, selfOnly: false }, 403);
    step = role + " HR management catalogs";
    for (const name of ["staffList", "recruitmentList", "hrOfferList", "templateList", "propertyTransferCatalog", "supervisorCatalog"]) {
      const result = await action({ ...local, action: name }, manage ? 200 : 403);
      if (manage && name === "propertyTransferCatalog") check(result.destinations.length === 0 && result.history.length === 0);
    }
    await action({ ...local, action: "promotionList", workerId: employee.userId }, manage ? 200 : 403);
    await action({ ...local, action: "promotionList", workerId: outsider.userId }, 403);
    const scopedReads = ["timeOffList", "swapList", "correctionList", "notificationList", "hrDocumentList", "developmentList", "followupList"];
    for (const name of scopedReads) {
      step = role + " " + name;
      await action({ ...local, action: name, selfOnly: true });
      await action({ ...local, action: name, selfOnly: false }, manage ? 200 : 403);
      await action({ ...other, action: name, selfOnly: true }, 403);
      await action({ ...f.sibling, action: name, selfOnly: true }, 403);
    }
    for (const target of [other, f.sibling]) {
      step = role + " forbidden property";
      await request("auth/session?" + new URLSearchParams(target), null, pair.accessToken, 403);
      await action({ ...target, action: manage ? "managerList" : "selfList" }, 403);
      for (const name of ["propertyTransferCatalog", "supervisorCatalog"])
        await action({ ...target, action: name }, 403);
    }
    step = role + " refresh";
    pair = session.parse(await request("auth/refresh", { refreshToken: pair.refreshToken }));
    check(pair.userId === actor.userId && pair.accessToken !== first);
    check((await request("auth/session", null, pair.accessToken)).userId === actor.userId);
    step = role + " logout";
    await request("auth/logout", {}, pair.accessToken, 204);
    loggedOut = true;
    for (const bearer of [first, pair.accessToken])
      await request("auth/session", null, bearer, 401);
    await action({ action: "scopes" }, 401);
    console.log("PASS", role, "scopes, HR read boundaries, refresh, logout and revocation");
  } finally {
    if (!loggedOut)
      await request("auth/logout", {}, pair.accessToken, 204).catch(() => {
        console.error("Session cleanup needs review for", role);
      });
  }
}

async function run() {
  check(process.argv[2] === "--staging" && process.argv.length === 3);
  const f = config.parse(JSON.parse(readFileSync(0, "utf8")));
  check(
    new Set(actors.map((role) => f[role].userId)).size === 4 &&
      new Set(actors.map((role) => f[role].email)).size === 4,
  );
  check(
    f.primary.companyId === f.sibling.companyId &&
      f.primary.companyId !== f.foreign.companyId &&
      new Set([f.primary.propertyId, f.sibling.propertyId, f.foreign.propertyId]).size === 3,
  );
  step = "unauthenticated requests";
  await request("auth/session", null, null, 401);
  await request("reservation/workforce", { action: "scopes" }, null, 401);
  step = "synthetic invalid login";
  await request(
    "auth/login",
    { email: f.worker.email, password: "invalid-" + crypto.randomUUID() },
    null,
    401,
  );
  for (const role of actors) await testActor(f, role);
}
run().catch(() => {
  console.error("FAIL", step);
  process.exitCode = 1;
});
