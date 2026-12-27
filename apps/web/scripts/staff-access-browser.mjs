import assert from "node:assert/strict";

// Isolated browser contract. The fixture never contacts hosted Auth or Storage.
export async function checkStaffAccess(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(10000);
  const id = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
  const start = "2026-12-14T09:00:00.123456+00:00";
  const end = "2027-01-15T09:00:00+00:00";
  const departments = [
    { id: id(6), code: "frontOffice", role: "frontDesk", name: "Reception" },
    { id: id(7), code: "housekeeping", role: "housekeeping", name: "Floors" },
  ];
  const worker = {
    user_id: id(4),
    department_id: id(6),
    role: "frontDesk",
    display_name: "Staff A",
    starts_at: start,
    ends_at: end,
    revoked_at: null,
  };
  const errors = [],
    writes = [];
  const live = page.getByTestId("live-workforce-page");
  const button = (name) => live.getByRole("button", { name, exact: true });
  const layout = async () => {
    const bounds = await live.evaluate((el) => ({ width: el.clientWidth, scroll: el.scrollWidth }));
    assert.ok(
      bounds.scroll <= bounds.width + 2,
      "Staff controls overflow " + JSON.stringify(bounds),
    );
  };
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    // APIRequestContext goes to the preview server before the UI fixtures are installed.
    const root = "http://127.0.0.1:4173/api/";
    for (const path of [
      "auth/login",
      "auth/refresh",
      "auth/logout",
      "reservation/workforce",
      "reservation/workforce?file=download",
      "auth/session",
    ]) {
      const session = path === "auth/session";
      const response = await page.request.fetch(root + path, {
        method: session ? "POST" : "GET",
        headers: { Accept: "text/html" },
        maxRedirects: 0,
      });
      assert.equal(response.status(), 405, path);
      assert.equal(response.headers()["allow"], session ? "GET" : "POST");
      assert.match(response.headers()["cache-control"], /no-store/);
      assert.deepEqual(await response.json(), { error: "method_not_allowed" });
    }
    assert.equal((await page.request.get(root + "auth/session")).status(), 401);
    assert.equal(
      (
        await page.request.post(root + "reservation/workforce", { data: { action: "scopes" } })
      ).status(),
      401,
    );
    await page.addInitScript(() => localStorage.setItem("hotel-ops.locale", "en"));
    await page.route("**/api/**", async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path === "/api/auth/login")
        return route.fulfill({ json: { accessToken: "browser.fixture.session" } });
      if (path !== "/api/reservation/workforce") return route.fulfill({ status: 404 });
      const body = request.postDataJSON();
      if (body.action === "scopes")
        return route.fulfill({
          json: {
            count: 1,
            items: [
              {
                company_id: id(1),
                property_id: id(2),
                property_name: "Demo hotel",
                property_code: "A",
                company_name: "Demo",
                can_manage: true,
                can_self: false,
              },
            ],
          },
        });
      if (
        body.companyId !== id(1) ||
        body.propertyId !== id(2) ||
        request.headers()["authorization"] !== "Bearer browser.fixture.session"
      ) {
        errors.push("Wrong property or session");
        return route.fulfill({ status: 403 });
      }
      if (body.action === "managerList") return route.fulfill({ json: { managerView: true } });
      if (body.action === "staffTransfer") {
        writes.push(body);
        return route.fulfill({ json: { id: worker.user_id } });
      }
      if (body.action === "accessCatalog")
        return route.fulfill({
          json: {
            departments,
            invites: [],
            timeZone: "Asia/Riyadh",
            grants: writes.length
              ? [
                  { ...worker, revoked_at: start },
                  { ...worker, role: "housekeeping", department_id: id(7) },
                ]
              : [worker],
            transfers: writes.map((write) => ({
              request_id: write.requestId,
              worker_id: id(4),
              worker_name: worker.display_name,
              actor_id: id(3),
              actor_name: "Manager B",
              source_department: id(6),
              source_role: "frontDesk",
              target_department: id(7),
              target_role: "housekeeping",
              reason: write.reason,
              occurred_at: start,
              access_ends_at: end,
            })),
          },
        });
      return route.fulfill({ status: 400 });
    });
    await page.goto("http://127.0.0.1:4173/people-access", { waitUntil: "domcontentloaded" });
    await live.getByLabel("Hotel code", { exact: true }).fill("A");
    await live.getByLabel("Username", { exact: true }).fill("manager@example.test");
    await live.getByLabel("Password", { exact: true }).fill("synthetic-only");
    await button("Sign in").click();
    await live.getByText("Demo hotel", { exact: true }).first().waitFor();
    await live.getByRole("tab", { name: "Staff accounts & access", exact: true }).click();
    await button("Load access and invitations").click();
    await button("Transfer employee").click();
    await live.getByLabel("Destination department").selectOption(id(7));
    await live.getByLabel("Transfer reason").fill("Room coverage");
    await button("Confirm change").click();
    assert.equal(writes.length, 0, "Unconfirmed transfer reached the API");
    await live.getByLabel("Confirm replacement of the previous role").check();
    await button("Confirm change").click();
    await live.getByText("Change saved and list refreshed.", { exact: true }).waitFor();
    assert.equal(writes.length, 1);
    assert.deepEqual(
      { ...writes[0], requestId: null },
      {
        companyId: id(1),
        propertyId: id(2),
        workerId: id(4),
        action: "staffTransfer",
        sourceDepartmentId: id(6),
        sourceRole: "frontDesk",
        expectedStart: start,
        targetDepartmentId: id(7),
        targetRole: "housekeeping",
        reason: "Room coverage",
        requestId: null,
      },
    );
    await live.getByText("Floors · Housekeeping attendant", { exact: true }).waitFor();
    await layout();
    await page.setViewportSize({ width: 390, height: 844 });
    await live.locator("header select").first().selectOption("ar");
    await live.getByRole("button", { name: /سجل النقل/ }).click();
    assert.equal(await live.getAttribute("dir"), "rtl");
    for (const text of [
      "Manager B",
      "Room coverage",
      "Reception · موظف استقبال",
      "Floors · عامل نظافة",
    ]) {
      await live.getByText(text, { exact: true }).waitFor();
    }
    await layout();
    assert.deepEqual(errors, []);
    console.log(
      "PASS: staff transfer confirmation, scoped request and Arabic mobile history (fixture)",
    );
  } finally {
    await page.close();
  }
}
