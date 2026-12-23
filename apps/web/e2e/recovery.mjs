import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { strict as assert } from "node:assert";
import { setTimeout as pause } from "node:timers/promises";
import { hash } from "bcryptjs";
import postgres from "postgres";
import { chromium } from "playwright";
const uri = new URL(process.env.ISOLATED_POSTGRES);
assert.equal(uri.hostname, "127.0.0.1");
assert.equal(uri.pathname, "/postgres");
const sql = postgres(uri.href, { max: 1 });
const secret = () => randomBytes(24).toString("hex");
const password = secret(),
  runtime = secret(),
  origin = "http://127.0.0.1:58206";
const email = "owner-" + secret() + "@example.invalid";
let server, browser;
try {
  const [env] = await sql`select current_setting('hotel.disposable',true) as isolated`;
  assert.equal(env.isolated, "yes", "Requires a disposable PostgreSQL cluster");
  await sql.unsafe(
    "create role hotel_web login noinherit password '" + runtime + "' in role hotel_runtime",
  );
  const [owner] =
    await sql`insert into auth.users(email,encrypted_password,email_confirmed_at) values(${email},${await hash(password, 10)},now()) returning id`;
  await sql`insert into public.hotel_platform_grants(user_id) values(${owner.id})`;
  uri.username = "hotel_web";
  uri.password = runtime;
  server = spawn(process.execPath, [".output/server/index.mjs"], {
    env: {
      PATH: process.env.PATH,
      HOST: "127.0.0.1",
      PORT: "58206",
      HOTEL_AUTH_TOKEN_EXCHANGE_ENABLED: "true",
      HOTEL_DATABASE_URL: uri.href,
    },
    stdio: "inherit",
  });
  for (let i = 0; i < 40; i++) {
    if (
      await fetch(origin + "/access")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await pause(150);
  }
  const api = async (path, body, token) =>
    fetch(origin + "/api/" + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(body),
    });
  const login = async (portal) => api("auth/login", { email, password, portal });
  for (const audience of ["staff", "guest", "management"])
    assert.equal((await login(audience)).status, 403);
  console.log("PASS wrong portal denial");
  const signed = await login("platform");
  assert.equal(signed.status, 200);
  const { accessToken, refreshToken } = await signed.json();
  const rotated = await api("auth/refresh", { refreshToken });
  assert.equal(rotated.status, 200);
  const token = (await rotated.json()).accessToken;
  const rpc = (data, tok = token) => api("workspace", data, tok);
  assert.equal((await rpc({ action: "directory" }, accessToken)).status, 401);
  assert.equal((await api("auth/refresh", { refreshToken })).status, 401);
  console.log("PASS refresh rotation and replay denial");
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: true,
  });
  const entryPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  entryPage.setDefaultTimeout(9000);
  for (const path of [
    "/",
    "/people-access?preview=demo",
    "/my-work",
    "/ui-states?module=approvals",
  ]) {
    await entryPage.goto(origin + path, { waitUntil: "networkidle" });
    assert.equal(await entryPage.getByRole("button", { name: /Role preview/i }).count(), 0);
    assert.equal(await entryPage.locator('[data-testid="accounts-receivable"]').count(), 0);
    if (path === "/") {
      assert.equal(new URL(entryPage.url()).pathname, "/", "the approved workspace home must remain the default entry");
    } else if (path.startsWith("/ui-states")) {
      assert.equal(new URL(entryPage.url()).pathname, "/ui-states");
    } else if (path.startsWith("/my-work")) {
      assert.equal(new URL(entryPage.url()).pathname, "/my-work");
    }
  }
  await entryPage.goto(origin + "/access", { waitUntil: "networkidle" });
  for (const locale of ["ar", "en"]) {
    if (locale === "en") await entryPage.locator("button").filter({ hasText: /^EN$/ }).click();
    await entryPage.locator('html[dir="' + (locale === "en" ? "ltr" : "rtl") + '"]').waitFor();
    assert.equal(await entryPage.locator('[data-testid="work-portal"]').count(), 1);
    assert.ok(
      await entryPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "Portal chooser overflows " + locale,
    );
    // A guest entry without a hotel scope must render the existing public booking UI,
    // rather than a route-splitting error page with HTTP 200.
    await entryPage.goto(origin + "/guest/login", { waitUntil: "networkidle" });
    await entryPage.getByRole("heading", {
      name: locale === "ar" ? "إقامتك وتجربتك… في مكان واحد" : "Your stay and experiences, in one place",
    }).waitFor();
    await entryPage.goto(origin + "/access", { waitUntil: "networkidle" });
  }
  await entryPage.close();
  console.log(
    "PASS operational build blocks demo entry points and renders four mobile links in RTL and LTR",
  );
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (err) => console.error("Browser error", err.message.slice(0, 180)));
  page.on("response", (r) => {
    if (r.status() >= 400)
      console.log(r.status(), new URL(r.url()).pathname, r.request().postDataJSON()?.action);
  });
  page.setDefaultTimeout(9000);
  await page.goto(origin + "/platform/login");
  await page.locator("input[name=email]").fill(email);
  await page.locator("#portal-password").fill(password);
  await page.locator("button[type=submit]").last().click();
  await page.getByRole("button", { name: "فندق مستقل", exact: true }).waitFor();
  // Direct navigation in the same authenticated browser must not display
  // another audience's workspace under that portal's URL.
  for (const wrong of ["management", "staff"]) {
    await page.goto(origin + "/" + wrong + "/login", { waitUntil: "networkidle" });
    await page.waitForURL(origin + "/platform/login");
    await page.getByRole("button", { name: "فندق مستقل", exact: true }).waitFor();
  }
  console.log("PASS platform session stays in platform portal");
  await page.getByLabel("اسم الفندق", { exact: true }).fill("فندق معزول");
  await page.getByLabel("الكود بالإنجليزية", { exact: true }).fill("isolated-01");
  await page.getByRole("button", { name: "إنشاء الفندق وفتح مساحة العمل" }).click();
  await page.getByRole("button", { name: "إضافة الغرف وإدارة الإتاحة" }).click();
  const form = (op) => page.locator('form[data-op="' + op + '"]');
  const fill = async (op, values) => {
    for (const [key, value] of Object.entries(values))
      await form(op)
        .locator('[name="' + key + '"]')
        .fill(value);
  };
  const submit = async (op) => {
    const wait = page.waitForResponse(
      (r) => r.url().endsWith("/api/workspace") && r.request().postDataJSON().command?.op === op,
    );
    await form(op).locator("button").last().click();
    assert.equal((await wait).status(), 200);
  };
  await fill("building", { name: "Main", floors: "1،2" });
  await submit("building");
  await fill("type", { name: "Suite", code: "ST", capacity: "3" });
  await submit("type");
  const rooms = form("roomsBatch");
  for (const key of ["buildingId", "floor", "typeId"])
    await rooms.locator('[name="' + key + '"]').selectOption({ index: 1 });
  await rooms.locator('input[placeholder="101, 102, 103"]').fill("101،102");
  await fill("roomsBatch", { capacity: "3", beds: "2" });
  await submit("roomsBatch");
  await page
    .locator("tbody th")
    .getByText("101", { exact: true })
    .or(page.locator("tbody th").filter({ hasText: /^101$/ }))
    .first()
    .waitFor();
  console.log(
    "PASS browser platform login, new property, building, room type, two rooms and calendar",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByRole("button", { name: "إضافة الغرف وإدارة الإتاحة" }).click();
  await page.getByRole("searchbox").fill("101");
  await page.getByText("101 · Suite", { exact: true }).waitFor();
  assert.equal(await page.getByText("102 · Suite", { exact: true }).count(), 0);
  console.log("PASS mobile session restoration, hotel reopen and room search");
  const scope = (await (await rpc({ action: "directory" })).json()).items[0];
  const desk = (command) =>
    rpc({
      action: "roomDesk",
      companyId: scope.company_id,
      propertyId: scope.property_id,
      command,
    });
  const data = await (await desk({ op: "catalog" })).json();
  assert.equal(data.rooms.length, 2);
  const batch = {
    op: "roomsBatch",
    kind: "room",
    floor: "1",
    capacity: 2,
    beds: 2,
    amenities: "",
    wing: "",
    buildingId: data.buildings[0].id,
    typeId: data.types[0].id,
    requestId: crypto.randomUUID(),
    codes: ["103", "104"],
  };
  const same = await Promise.all([desk(batch), desk(batch)]);
  assert.deepEqual(
    same.map((r) => r.status),
    [200, 200],
  );
  assert.equal((await (await desk({ op: "catalog" })).json()).rooms.length, 4);
  const ok = async (p, label) => {
    const r = await p;
    assert.equal(r.status, 200, label + " returned " + r.status);
    return r.json();
  };
  const scopeIds = { companyId: scope.company_id, propertyId: scope.property_id };
  const own = await ok(rpc({ action: "setupOptions" }), "setup options");
  assert.equal(own.companies.length, 0);
  const profile = await ok(rpc({ action: "platformList" }), "platform directory");
  assert.equal(profile.companies[0].independent, true);
  assert.equal(
    (
      await rpc({
        action: "setupHotel",
        companyId: scope.company_id,
        name: "Unexpected",
        code: "unexpected",
        zone: "Asia/Riyadh",
        currency: "SAR",
      })
    ).status,
    409,
  );
  console.log("PASS independent hotel cannot silently become a multi-property company");
  const manager = "manager-" + secret() + "@example.invalid";
  const [reviewer] =
    await sql`insert into auth.users(email,encrypted_password,email_confirmed_at) values(${manager},${await hash(password, 10)},now()) returning id`;
  await ok(
    rpc({ action: "platformGrant", ...scopeIds, email: manager, reason: "Independent review" }),
    "grant",
  );
  const other = await ok(
    rpc({ action: "setupCompany", name: "Independent", code: "independent" }),
    "company",
  );
  const hotel = await ok(
    rpc({
      action: "setupHotel",
      companyId: other.companyId,
      name: "Other",
      code: "other",
      zone: "Asia/Riyadh",
      currency: "SAR",
    }),
    "hotel",
  );
  const m = (
    await ok(
      api("auth/login", { portal: "management", branch: "isolated-01", email: manager, password }),
      "manager",
    )
  ).accessToken;
  const review = (command) => rpc({ action: "roomDesk", ...scopeIds, command }, m);
  assert.equal((await ok(review({ op: "catalog" }), "manager rooms")).rooms.length, 4);
  assert.ok(
    [401, 403].includes(
      (
        await rpc(
          {
            action: "roomDesk",
            companyId: other.companyId,
            propertyId: hotel.propertyId,
            command: { op: "catalog" },
          },
          m,
        )
      ).status,
    ),
  );
  assert.equal((await rpc({ action: "setupOptions" }, m)).status, 403);
  console.log("PASS company, linked hotel, manager, tenant and platform isolation");
  const day = (n) => new Date(Date.parse(data.today) + n * 86400000).toISOString().slice(0, 10);
  const typeId = data.types[0].id;
  const rate = await ok(
    desk({
      op: "rate",
      typeId,
      name: "Flexible",
      amount: 10000,
      tax: 0,
      start: data.today,
      end: day(10),
    }),
    "rate",
  );
  const approve = { op: "approve", id: rate.id };
  assert.equal((await desk(approve)).status, 409);
  await ok(review(approve), "approval");
  const stay = { arrival: day(0), departure: day(2), adults: 1, children: 0 };
  const offers = async () =>
    (await ok(desk({ op: "search", typeId, ...stay }), "availability")).offers;
  const available = await offers();
  assert.equal(available.length, 4);
  const { roomId, planId, quote } = available[0];
  assert.equal(quote.totalMinor, 20000);
  const book = () =>
    desk({
      op: "book",
      ...stay,
      roomId,
      planId,
      requestId: crypto.randomUUID(),
      guest: "Isolated booking",
      phone: "0500000000",
      source: "direct",
      initial: "confirmed",
      total: quote.totalMinor,
    });
  const results = await Promise.all([book(), book()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await offers()).length, 3);
  console.log("PASS independent price approval, quote and competing reservations");
  const reservationId = (await results.find((r) => r.ok).json()).id;
  const reception = (body) => api("reservation/front-office", { ...scopeIds, ...body }, token);
  const finance = (body) =>
    api("reservation/settlements", { ...scopeIds, reservationId, ...body }, token);
  const front = await ok(reception({ action: "list" }), "front desk");
  const row = front.items.find((x) => x.reservation_id === reservationId);
  assert.equal(row.status, "arrivalDue");
  const record = (operation) =>
    reception({
      action: "record",
      reservationId,
      allocationId: row.allocation_id,
      requestId: crypto.randomUUID(),
      operation,
      confirmed: true,
    });
  assert.equal((await record("checkIn")).status, 409);
  for (const [expectedVersion, target] of ["cleaned", "ready"].entries())
    await ok(
      api(
        "reservation/housekeeping",
        {
          ...scopeIds,
          action: "record",
          roomId,
          requestId: crypto.randomUUID(),
          expectedVersion,
          target,
          reason: "Room inspection",
        },
        expectedVersion ? m : token,
      ),
      target,
    );
  assert.equal((await ok(record("checkIn"), "check-in")).stay.status, "inHouse");
  const receipt = {
    action: "record",
    requestId: crypto.randomUUID(),
    kind: "receipt",
    amountMinor: quote.totalMinor,
    currency: quote.currency,
    method: "cash",
    reference: crypto.randomUUID(),
  };
  assert.equal((await finance(receipt)).status, 409);
  const cash = (command) =>
    api("customer/offers", { action: "operationalFinance", ...scopeIds, command }, token);
  await ok(cash({ op: "openShift", requestId: crypto.randomUUID(), amountMinor: 0 }), "open shift");
  const payment = await ok(finance(receipt), "payment");
  assert.equal((await ok(finance(receipt), "payment retry")).entryId, payment.entryId);
  const { statement } = await ok(finance({ action: "statement" }), "statement");
  assert.equal(statement.summary.dueMinor, 0);
  assert.ok(statement.reconciled);
  assert.equal((await ok(record("checkOut"), "check-out")).stay.status, "checkedOut");
  const ledger = await ok(cash({ op: "read" }), "cashier report");
  assert.equal(ledger.shifts[0].totals.cash, quote.totalMinor);
  await ok(
    cash({
      op: "closeShift",
      requestId: crypto.randomUUID(),
      shiftId: ledger.shifts[0].id,
      amountMinor: quote.totalMinor,
      reason: "Reconciled",
    }),
    "close shift",
  );
  assert.equal(
    (await ok(cash({ op: "read" }), "closing report")).shifts[0].expected_minor,
    quote.totalMinor,
  );
  console.log("PASS check-in, payment retry, reconciled statement and check-out");
  const inbox = { action: "operationsInbox", offset: 0, closed: false };
  const maintenance = (action, more) =>
    api(
      "reservation/maintenance",
      {
        ...scopeIds,
        roomId,
        action,
        requestId: crypto.randomUUID(),
        reason: "Isolated service request",
        ...more,
      },
      token,
    );
  const { ticketId } = await ok(maintenance("report", { severity: "urgent" }), "report");
  await ok(maintenance("start", { ticketId, expectedVersion: 1 }), "start");
  const queue = await ok(rpc(inbox), "inbox");
  assert.equal(queue[0].id, ticketId);
  assert.ok(queue[0].response);
  assert.equal((await ok(rpc(inbox, m), "manager inbox"))[0].status, "inProgress");
  await page.getByRole("button", { name: "مركز متابعة الفنادق" }).click();
  await page.getByText("Isolated service request", { exact: true }).first().waitFor();
  console.log("PASS maintenance dispatch, response clock, manager and mobile operations inbox");
  const makeUser = async (prefix) => {
    const address = prefix + secret() + "@example.invalid";
    const [u] =
      await sql`insert into auth.users(email,encrypted_password,email_confirmed_at) values(${address},${await hash(password, 10)},now()) returning id`;
    return { email: address, id: u.id };
  };
  const visitor = await makeUser("guest");
  const guest = (
    await ok(api("auth/login", { email: visitor.email, password, portal: "guest" }), "guest login")
  ).accessToken;
  assert.equal((await rpc(inbox, guest)).status, 403);
  const services = (staff) => ({
    ...scopeIds,
    action: "guestService",
    command: { op: "view", staff },
  });
  await ok(api("customer/offers", services(false), guest), "guest services");
  assert.equal((await api("customer/offers", services(true), guest)).status, 403);
  await ok(api("customer/offers", services(true), m), "management services");
  const employee = await makeUser("staff");
  await sql`insert into public.hotel_memberships(company_id,user_id) values(${scope.company_id},${employee.id})`;
  await sql`insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values(${scope.company_id},${scope.property_id},${employee.id},'employee',${employee.id})`;
  const staffLogin = { email: employee.email, password, portal: "staff", branch: "isolated-01" };
  assert.equal((await api("auth/login", { ...staffLogin, portal: "management" })).status, 403);
  const staff = (await ok(api("auth/login", staffLogin), "staff login")).accessToken;
  await ok(api("reservation/workforce", { action: "scopes" }, staff), "staff scopes");
  assert.equal((await rpc(inbox, staff)).status, 403);
  console.log("PASS employee self-service and guest services with management access denied");
  // Invite an already email-confirmed account via the real management API.
  const [department] = await sql`select id from public.hotel_departments where company_id=${scope.company_id} and property_id=${scope.property_id} and code='frontOffice'`;
  const invited = await makeUser("invited");
  const workforce = (body, bearer = m) => api("reservation/workforce", body, bearer);
  const issueInvite = (address) => ok(workforce({ ...scopeIds, action: "inviteIssue", departmentId: department.id, role: "frontDesk", email: address }), "issue invitation");
  const pending = await issueInvite(invited.email);
  const invitedLogin = { portal: "staff", branch: "isolated-01", email: invited.email, password };
  const pendingSession = await ok(api("auth/login", invitedLogin), "pending invitation login");
  assert.deepEqual(await ok(workforce({ action: "scopes" }, pendingSession.accessToken), "pending scopes"), { count: 0, items: [] });
  assert.deepEqual(await ok(rpc({ action: "directory" }, pendingSession.accessToken), "pending directory"), { count: 0, items: [] });
  assert.equal((await workforce({ ...scopeIds, action: "selfList" }, pendingSession.accessToken)).status, 403);
  assert.equal((await rpc({ action: "roomDesk", ...scopeIds, command: { op: "catalog" } }, pendingSession.accessToken)).status, 403);
  assert.equal((await api("auth/login", { ...invitedLogin, branch: "other" })).status, 403);
  assert.equal((await api("auth/login", { ...invitedLogin, portal: "management" })).status, 403);
  const accept = (invite, bearer, code = invite.token) => workforce({ action: "inviteAccept", invitationId: invite.invitationId, code }, bearer);
  assert.equal((await accept(pending, pendingSession.accessToken, "0".repeat(64))).status, 409);
  const wrong = await makeUser("wrong-invite");
  const wrongInvite = await issueInvite(wrong.email);
  const wrongSession = await ok(api("auth/login", { ...invitedLogin, email: wrong.email }), "other pending account");
  assert.equal((await accept(pending, wrongSession.accessToken)).status, 409);
  assert.equal((await workforce({ ...scopeIds, action: "inviteRevoke", invitationId: wrongInvite.invitationId })).status, 200);
  assert.equal((await accept(wrongInvite, wrongSession.accessToken)).status, 401);
  assert.equal((await api("auth/refresh", { refreshToken: wrongSession.refreshToken })).status, 403);
  const expiredInvitee = await makeUser("expired-invite");
  const expiredInvite = await issueInvite(expiredInvitee.email);
  await sql`update hotel_private.employee_invitations set issued_at=now()-interval '2 days',expires_at=now()-interval '1 day' where id=${expiredInvite.invitationId}`;
  assert.equal((await api("auth/login", { ...invitedLogin, email: expiredInvitee.email })).status, 403);
  const unconfirmed = await makeUser("unconfirmed-invite");
  await issueInvite(unconfirmed.email);
  await sql`update auth.users set email_confirmed_at=null where id=${unconfirmed.id}`;
  assert.equal((await api("auth/login", { ...invitedLogin, email: unconfirmed.email })).status, 401);
  // Confirm that the actual existing staff login and acceptance UI work.
  const invitePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  invitePage.setDefaultTimeout(12000);
  await invitePage.goto(origin + "/staff/login", { waitUntil: "networkidle" });
  const inviteLoginForm = invitePage.locator("form:has(input[name=branch])");
  await inviteLoginForm.locator("input[name=branch]").fill("isolated-01");
  await inviteLoginForm.locator("input[name=email]").fill(invited.email);
  await inviteLoginForm.locator("input[name=password]").fill(password);
  await inviteLoginForm.getByRole("button", { name: /تسجيل الدخول|Sign in/ }).click();
  await invitePage.getByText(/الفنادق المصرح بها · 0\/0/).waitFor();
  const inviteForm = invitePage.locator("form:has(input[name=invitationId])");
  await inviteForm.locator("input[name=invitationId]").fill(pending.invitationId);
  await inviteForm.locator("input[name=code]").fill(pending.token);
  await inviteForm.getByRole("button", { name: /قبول الدعوة|Accept invitation/ }).click();
  await invitePage.getByText(/الفنادق المصرح بها · 1\/1/).waitFor();
  await invitePage.close();
  assert.equal((await accept(pending, pendingSession.accessToken)).status, 409);
  const assigned = await ok(workforce({ action: "scopes" }, pendingSession.accessToken), "accepted scopes");
  assert.equal(assigned.count, 1);
  assert.equal(assigned.items[0].property_id, scope.property_id);
  assert.equal(assigned.items[0].can_manage, false);
  assert.equal((await rpc({ action: "roomDesk", ...scopeIds, command: { op: "catalog" } }, pendingSession.accessToken)).status, 403);
  await ok(workforce({ ...scopeIds, action: "grantRevoke", departmentId: department.id, workerId: invited.id, role: "frontDesk", requestId: crypto.randomUUID(), reason: "Isolated invitation revocation" }), "revoke invited staff grant");
  assert.equal((await workforce({ action: "scopes" }, pendingSession.accessToken)).status, 401);
  console.log("PASS verified invitation, scope restriction, wrong recipient, expiry, revocation, browser acceptance, replay and grant removal");
  // Fresh-account signup stays closed until the configured email sender is
  // enabled. Exercise the real pending store with a synthetic email transport.
  const signupEmail = "new-invite-" + secret() + "@example.invalid";
  const signupInvite = await issueInvite(signupEmail);
  const signupBody = { email: signupEmail, password, invitationId: signupInvite.invitationId, code: signupInvite.token };
  assert.equal((await api("auth/login?mode=staff-signup", signupBody)).status, 503);
  const prepareSignup = async (address, invitation) => {
    const confirmation = "staff.v1." + randomBytes(32).toString("base64url");
    const fingerprint = createHash("sha256").update(confirmation).digest("hex");
    const encrypted = await hash(password, 12);
    const [result] = await sql.begin(async (tx) => {
      await tx.unsafe("set local role hotel_runtime");
      return tx`select auth.prepare_staff_signup(${invitation.invitationId},${invitation.token},${address},${encrypted},${fingerprint}) as prepared`;
    });
    return [confirmation, result.prepared];
  };
  const [signupCode, prepared] = await prepareSignup(signupEmail, signupInvite);
  assert.equal(prepared, true);
  assert.equal((await sql`select id from auth.users where email=${signupEmail}`).length, 0);
  assert.equal((await api("auth/login", { ...invitedLogin, email: signupEmail })).status, 401);
  const confirmAccount = (token, secretPassword = password) => api("auth/login?mode=staff-confirm", { token, password: secretPassword });
  assert.equal((await confirmAccount(signupCode, "incorrect-password")).status, 401);
  const confirmationPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  confirmationPage.setDefaultTimeout(12000);
  await confirmationPage.goto(origin + "/staff/login#type=staff-confirmation&token=" + signupCode, { waitUntil: "networkidle" });
  const confirmationForm = confirmationPage.locator("form").filter({ hasText: "تأكيد حساب العمل" });
  await confirmationForm.locator("input[name=password]").fill(password);
  await confirmationForm.getByRole("button", { name: "تأكيد الحساب" }).click();
  await confirmationPage.getByText(/تم تأكيد الحساب. سجل الدخول برمز الفندق ثم اقبل الدعوة/).waitFor();
  assert.equal(new URL(confirmationPage.url()).hash, "");
  await confirmationPage.close();
  assert.equal((await confirmAccount(signupCode)).status, 401);
  const [newAccount] = await sql`select id,email_confirmed_at from auth.users where email=${signupEmail}`;
  assert.ok(newAccount.email_confirmed_at);
  assert.equal((await sql`select company_id from public.hotel_memberships where user_id=${newAccount.id}`).length, 0);
  const signupSession = await ok(api("auth/login", { ...invitedLogin, email: signupEmail }), "confirmed account login");
  assert.deepEqual(await ok(workforce({ action: "scopes" }, signupSession.accessToken), "confirmed account pending scopes"), { count: 0, items: [] });
  await ok(accept(signupInvite, signupSession.accessToken), "accept newly verified account");
  assert.equal((await ok(workforce({ action: "scopes" }, signupSession.accessToken), "new account scope")).count, 1);
  const blockedEmail = "revoked-signup-" + secret() + "@example.invalid";
  const blockedInvite = await issueInvite(blockedEmail);
  const [blockedToken, blockedPrepared] = await prepareSignup(blockedEmail, blockedInvite);
  assert.equal(blockedPrepared, true);
  await ok(workforce({ ...scopeIds, action: "inviteRevoke", invitationId: blockedInvite.invitationId }), "revoke pending signup");
  assert.equal((await confirmAccount(blockedToken)).status, 401);
  assert.equal((await sql`select id from auth.users where email=${blockedEmail}`).length, 0);
  const existingInvite = await issueInvite(employee.email);
  assert.equal((await prepareSignup(employee.email, existingInvite))[1], false);
  console.log("PASS native staff signup, explicit email-token and password confirmation, no premature grant, replay, revoked invite and existing-account protection");


  const groupApi = (body) => api("reservation/groups", { ...scopeIds, ...body }, token);
  const arrival = day(5),
    departure = day(7);
  const options = await ok(
    groupApi({ action: "options", arrival, departure, adults: 1, children: 0 }),
    "group options",
  );
  assert.ok(options.items.length >= 2);
  const lines = options.items.slice(0, 2).map((x, i) => ({
    roomId: x.room_id,
    planId: x.plan_id,
    adults: 1,
    children: 0,
    guestName: "Isolated member " + i,
    phone: "050000000" + i,
    expectedTotal: x.total_minor,
  }));
  const expectedTotal = lines.reduce((s, l) => s + l.expectedTotal, 0);
  const group = {
    action: "create",
    requestId: crypto.randomUUID(),
    name: "Isolated group",
    channel: "corporate",
    arrival,
    departure,
    lines,
    expectedTotal,
  };
  const { groupId } = await ok(groupApi(group), "group");
  assert.equal(
    (await ok(groupApi({ action: "read", groupId }), "read group")).group.activeTotalMinor,
    expectedTotal,
  );
  const accountant = await makeUser("finance");
  await sql`insert into public.hotel_memberships(company_id,user_id) values(${scope.company_id},${accountant.id})`;
  await sql`insert into public.hotel_company_grants(company_id,user_id,role) values(${scope.company_id},${accountant.id},'financeDirector')`;
  const financeToken = (
    await ok(
      api("auth/login", { email: accountant.email, password, portal: "management" }),
      "finance login",
    )
  ).accessToken;
  const corp = (body) => api("reservation/corporate", { ...scopeIds, ...body }, financeToken);
  const billing = (body) =>
    api("reservation/group-billing", { ...scopeIds, groupId, ...body }, financeToken);
  const accountId = crypto.randomUUID();
  await ok(
    corp({
      action: "create",
      accountId,
      code: "AR01",
      name: "Isolated payer",
      creditLimitMinor: 100000,
    }),
    "account",
  );
  await ok(corp({ action: "assign", accountId, groupId }), "assign");
  const due = async () =>
    (await ok(billing({ action: "statement" }), "group statement")).statement.dueMinor;
  assert.equal(await due(), expectedTotal);
  const partial = {
    action: "receipt",
    amountMinor: 10000,
    expectedDueMinor: expectedTotal,
    currency: "SAR",
    method: "bankTransfer",
    requestId: crypto.randomUUID(),
    reference: "PARTIAL-01",
  };
  const bank = (command) =>
    api("customer/offers", { action: "operationalFinance", ...scopeIds, command }, financeToken);
  await ok(
    bank({ op: "openShift", requestId: crypto.randomUUID(), amountMinor: 0 }),
    "finance shift",
  );
  const posted = await ok(billing(partial), "collection");
  assert.equal((await ok(billing(partial), "collection retry")).receiptId, posted.receiptId);
  assert.equal(await due(), expectedTotal - 10000);
  const bankShift = (await ok(bank({ op: "read" }), "finance totals")).shifts.find(
    (s) => s.actor === accountant.id,
  );
  assert.equal(bankShift.totals.bank, 10000);
  assert.equal(bankShift.totals.cash, 0);
  await ok(
    bank({
      op: "closeShift",
      shiftId: bankShift.id,
      amountMinor: 0,
      reason: "No cash movement",
      requestId: crypto.randomUUID(),
    }),
    "bank close",
  );
  await page.getByRole("button", { name: "الحجوزات الجماعية", exact: true }).click();
  await page.getByRole("button", { name: "تحميل سجل المجموعات" }).click();
  await page.getByText("Isolated group", { exact: true }).first().waitFor();
  console.log("PASS corporate group, independent finance login, payer and partial collection");
  for (const [role, address] of [
    ["management", manager],
    ["staff", employee.email],
    ["guest", visitor.email],
  ]) {
    const portal = await browser.newPage({ viewport: { width: 390, height: 844 } });
    portal.setDefaultTimeout(7000);
    const failed = [];
    portal.on("pageerror", (e) => failed.push(e.message.slice(0, 100)));
    portal.on("response", (r) => {
      if (r.status() >= 400 && r.request().method() === "POST")
        failed.push(
          r.status() + " " + new URL(r.url()).pathname + " " + r.request().postDataJSON()?.action,
        );
    });
    await portal.goto(
      origin +
        "/" +
        role +
        "/login" +
        (role === "guest" ? "?" + new URLSearchParams(scopeIds) : ""),
      { waitUntil: "networkidle" },
    );
    if (role === "management")
      await portal.locator('select:has(option[value="staff"])').selectOption("staff");
    if (role !== "guest") await portal.locator("input[name=branch]").fill("isolated-01");
    const entry = portal.locator("form:has(input[name=email]):visible").first();
    await entry.locator("[name=email]").fill(address);
    await entry.locator("[name=password]").fill(password);
    const logged = portal.waitForResponse((r) => r.url().endsWith("/api/auth/login"));
    await entry.locator("button[type=submit]").click();
    assert.equal((await logged).status(), 200, role);
    if (role === "guest") await portal.locator("#guest-stay").waitFor();
    if (role === "staff") await portal.getByText(/الفنادق المصرح بها · 1\/1/).waitFor();
    if (role === "management")
      await portal.getByRole("button", { name: "إضافة الغرف وإدارة الإتاحة" }).waitFor();
    await portal.waitForLoadState("networkidle");
    assert.deepEqual(failed, []);
    if (role !== "guest") {
      for (const wrong of ["platform", "management", "staff"].filter((p) => p !== role)) {
        await portal.goto(origin + "/" + wrong + "/login", { waitUntil: "networkidle" });
        await portal.waitForURL(origin + "/" + role + "/login");
        if (role === "staff") await portal.getByText(/الفنادق المصرح بها · 1\/1/).waitFor();
        else await portal.getByRole("button", { name: "إضافة الغرف وإدارة الإتاحة" }).waitFor();
      }
      await portal.goto(origin + "/access", { waitUntil: "networkidle" });
      if (role === "staff") await portal.getByTestId("live-workforce-page").waitFor();
      else await portal.getByTestId("work-portal").waitFor();
      assert.deepEqual(failed, []);
      console.log("PASS session route boundary", role);
    }
    // Keep contexts alive until all concurrent dashboard requests complete.
    console.log("PASS mobile browser", role);
  }
  await ok(
    rpc({ action: "platformRevoke", ...scopeIds, userId: reviewer.id, reason: "End of review" }),
    "revoke",
  );
  assert.equal((await review({ op: "catalog" })).status, 401);
  console.log("PASS grant revocation on active session");
  assert.equal((await api("auth/logout", {}, token)).status, 204);
  assert.equal((await desk({ op: "catalog" })).status, 401);
  console.log("PASS concurrent retry, durable counts, logout revocation");
  // No mail credentials are configured in this isolated server. The public
  // request must fail closed, and only the dedicated recovery token can reset.
  const resetRequest = { action: "passwordResetRequest", email };
  const nextPassword = secret();
  const reset = { action: "passwordResetComplete", password: nextPassword };
  assert.equal((await api("customer/offers", resetRequest)).status, 503);
  const beforeReset = await (await login("platform")).json();
  assert.equal((await api("customer/offers", reset, beforeReset.accessToken)).status, 401);
  const digest = (v) => createHash("sha256").update(v).digest("hex");
  const issue = async () => {
    const code = "reset.v1." + randomBytes(32).toString("base64url");
    const [issued] = await sql.begin(async (tx) => {
      await tx.unsafe("set local role hotel_runtime");
      return tx`select auth.issue_password_recovery(${email},${digest(code)},${digest("recovery:" + email)}) as recipient`;
    });
    return [code, issued.recipient];
  };
  for (const role of ["anon", "authenticated"]) {
    await assert.rejects(sql.begin(async (tx) => {
      await tx.unsafe("set local role " + role);
      await tx`select auth.issue_password_recovery(${email},${digest("forbidden")},${digest("forbidden")})`;
    }), { code: "42501" });
  }
  const [expired, address] = await issue();
  assert.equal(address, email);
  await sql`update auth.password_recovery set expires_at=now()-interval '1 second' where user_id=${owner.id}`;
  assert.equal((await api("customer/offers", reset, expired)).status, 401);
  const [replaced] = await issue();
  const [current, recipient] = await issue();
  assert.equal(recipient, email);
  assert.equal((await api("customer/offers", reset, replaced)).status, 401);
  assert.equal((await issue())[1], null, "recovery requests are rate limited");
  assert.equal((await rpc({ action: "directory" }, current)).status, 401);
  const [attempts, competingLogin] = await Promise.all([
    Promise.all([api("customer/offers", reset, current), api("customer/offers", reset, current)]),
    login("platform"),
  ]);
  if (competingLogin.ok) {
    const old = await competingLogin.json();
    assert.equal((await rpc({ action: "directory" }, old.accessToken)).status, 401);
  } else assert.equal(competingLogin.status, 401);
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 401]);
  assert.deepEqual(await attempts.find(r => r.ok).json(), { updated: true, revoked: true });
  assert.equal((await api("auth/refresh", { refreshToken: beforeReset.refreshToken })).status, 401);
  assert.equal((await rpc({ action: "directory" }, beforeReset.accessToken)).status, 401);
  assert.equal((await login("platform")).status, 401);
  assert.equal((await api("auth/login", { email, password: nextPassword, portal: "platform" })).status, 200);
  assert.equal((await api("customer/offers", reset, current)).status, 401);
  console.log("PASS recovery expiry, replacement, throttle, concurrent consumption, password change and session revocation");
  // Advance the isolated throttle window; a real browser consumes a fresh link
  // through the approved recovery form (no external messages are sent).
  await sql`update auth.attempts set since=now()-interval '16 minutes' where identifier=${digest("recovery:" + email)}`;
  const [browserCode, browserRecipient] = await issue();
  assert.equal(browserRecipient, email);
  const recoveryPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await recoveryPage.goto(origin + "/access#type=recovery&access_token=" + browserCode, { waitUntil: "networkidle" });
  const recoveryForm = recoveryPage.locator("details form:has(input[name=confirm])");
  await recoveryForm.locator("input[name=password]").fill(password);
  await recoveryForm.locator("input[name=confirm]").fill(password);
  await recoveryForm.getByRole("button", { name: /حفظ وتسجيل الدخول|Save password/ }).click();
  await recoveryPage.getByText(/تم تغيير كلمة المرور. سجّل الدخول من جديد.|Password changed. Sign in again./).waitFor();
  assert.equal(new URL(recoveryPage.url()).hash, "");
  assert.equal((await login("platform")).status, 200);
  await recoveryPage.close();
  console.log("PASS browser password recovery and fragment removal");
  const [previousAddressCode] = await issue();
  await sql`update auth.users set email=${"changed-" + email} where id=${owner.id}`;
  assert.equal((await api("customer/offers", reset, previousAddressCode)).status, 401);
  console.log("PASS recovery token cannot change a password after account email changes");


} catch (err) {
  console.error(
    (await browser?.contexts()[0]?.pages()[0]?.locator("body").innerText({ timeout: 1500 }))?.slice(
      480,
      1350,
    ),
  );
  throw err;
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill("SIGKILL");
    await once(server, "exit");
  }
  await sql.end();
}
