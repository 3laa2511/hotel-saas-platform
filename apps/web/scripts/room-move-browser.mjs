import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const runnerTemp = process.env.RUNNER_TEMP;
assert.ok(runnerTemp, "RUNNER_TEMP required");
const { chromium } = await import(pathToFileURL(join(runnerTemp, "hotel-e2e/node_modules/playwright/index.mjs")).href);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, locale: "en-US" });
page.setDefaultTimeout(20000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const click = async (scope, name) => button(scope, name).click();
const visible = async (locator) => locator.waitFor({ state: "visible" });
const exact = async (scope, value) => visible(scope.getByText(value, { exact: true }));
const nav = async (path) => {
  await page.locator('a[href="' + path + '"]:visible').first().click();
  await page.waitForURL((url) => url.pathname === path);
};
const role = async (name) => {
  await page.getByRole("button", { name: /Role preview/ }).click();
  await page.getByRole("menuitemradio", { name, exact: true }).click();
};
let step = "initialization";
try {
  await page.addInitScript(() => localStorage.setItem("hotel-ops.locale", "en"));
  await page.clock.setFixedTime(new Date("2026-12-10T10:00:00.000Z"));
  await page.goto("http://127.0.0.1:4174/", { waitUntil: "domcontentloaded" });
  await visible(page.getByRole("button", { name: /Role preview/ }));
  step = "published room rate";
  await nav("/revenue-management");
  await page.getByLabel("Plan name", { exact: true }).fill("E2E Room Move Rate");
  await page.getByLabel("Accommodation category", { exact: true }).selectOption("RT-DLX-T");
  await page.getByLabel("Base nightly rate (EGP)", { exact: true }).fill("500");
  await page.getByLabel("Effective from", { exact: true }).fill("2026-12-01");
  await page.getByLabel("Effective to", { exact: true }).fill("2026-12-31");
  await click(page, "Save local draft");
  await click(page, "Request approval");
  await role("Revenue / Reservations Manager");
  await click(page, "Independent approval");
  await click(page, "Publish preview");
  await exact(page, "Preview status changed only; no live rates were published.");
  await role("Property General Manager");

  step = "confirm and check in to original room";
  await nav("/reservations");
  await nav("/stay-operations");
  await page.getByRole("tab", { name: "New / walk-in booking", exact: true }).click();
  const create = page.getByTestId("stay-create");
  await create.getByLabel("Primary guest", { exact: true }).fill("E2E Room Move Guest");
  await create.getByLabel("Contact", { exact: true }).fill("sample contact");
  await create.getByLabel("Arrival", { exact: true }).fill("2026-12-10");
  await create.getByLabel("Departure", { exact: true }).fill("2026-12-12");
  await create.getByLabel("Room category", { exact: true }).selectOption("RT-DLX-T");
  await create.getByLabel("Published rate plan", { exact: true }).selectOption("RATE-DRAFT-001");
  await click(create, "Find available units");
  await visible(create.getByRole("checkbox", { name: /A001/ }));
  await click(create, "Create confirmed reservation");
  await page.getByRole("tab", { name: "Reservation register", exact: true }).click();
  const register = page.getByTestId("stay-reservation-register");
  await register.getByRole("button", { name: /E2E Room Move Guest/ }).click();
  await page.getByRole("tab", { name: "Stay operations", exact: true }).click();
  const stay = page.getByTestId("stay-frontdesk");
  await stay.getByRole("checkbox", { name: "Identity reviewed under property policy (no document stored)" }).check();
  await click(stay, "Simulate check-in");
  await exact(stay, "Assigned units: A001");

  step = "move through the real stay UI using approved synthetic replacement";
  await page.clock.setFixedTime(new Date("2026-12-11T10:00:00.000Z"));
  await stay.getByLabel("First night in new room", { exact: true }).fill("2026-12-11");
  await stay.getByLabel("Move from", { exact: true }).selectOption("A001");
  const replacement = stay.getByLabel("Move to", { exact: true });
  await replacement.selectOption("A002-E2E");
  await stay.getByLabel("Room move reason", { exact: true }).fill("E2E guest request");
  await click(stay, "Simulate room move");
  await exact(page, "Room move simulated; nightly assignment history was retained and cleaning was queued for the released room.");
  await exact(stay, "Assigned units: A002-E2E");
  await page.screenshot({ path: "/tmp/hotel-room-move-confirmed.png", fullPage: true });

  step = "checkout and verify the local folio stays separate from live finance";
  await page.clock.setFixedTime(new Date("2026-12-12T10:00:00.000Z"));
  await click(stay, "Simulate checkout");
  await visible(page.getByRole("status").filter({ hasText: "2 room night(s) posted from the captured quote." }));
  await exact(stay, "Checked out");
  await visible(stay.getByText(/1[,.]?000(?:[.,]00)?/).first());
  await page.screenshot({ path: "/tmp/hotel-room-move-local-folio.png", fullPage: true });
  await page.getByRole("tab", { name: "Reservation register", exact: true }).click();
  await visible(register.getByText(/Room moved from A001 to A002-E2E effective night 2026-12-11/));
  await register.getByRole("link", { name: /Open guest folio workspace/ }).click();
  await page.waitForURL((url) => url.pathname === "/folios");
  console.log("ROOM MOVE PORTAL STORAGE", await page.evaluate(() => ({ session: Object.fromEntries(Object.entries(sessionStorage)), local: Object.fromEntries(Object.entries(localStorage)), cookies: document.cookie })));
  const [previewDenied, liveFinanceGate] = await Promise.all([
    page.getByTestId("permission-denied-preview").count(),
    page.getByRole("heading", { name: /Live financial accounts|الحسابات المالية الفعلية/ }).count(),
  ]);
  assert.ok(previewDenied === 1 || liveFinanceGate === 1, "preview role must be denied or the live sign-in gate must be shown");
  assert.equal(await page.locator('[data-testid="accounts-receivable"]').count(), 0);
  assert.equal(await page.getByRole("row").filter({ hasText: /Room night/ }).count(), 0);
  await page.screenshot({ path: "/tmp/hotel-room-move-live-finance-gate.png", fullPage: true });

  step = "verify departure cleaning for both released rooms";
  await nav("/housekeeping");
  const oldTask = page.locator("article").filter({ hasText: /Room A001 · HK-MOVE-/ });
  const newTask = page.locator("article").filter({ hasText: /Room A002-E2E · HK-DEP-/ });
  await visible(oldTask); await visible(newTask);
  await exact(oldTask, "Queued"); await exact(newTask, "Queued");
  await page.screenshot({ path: "/tmp/hotel-room-move-housekeeping.png", fullPage: true });
  assert.deepEqual(errors, []);
  console.log("ROOM MOVE E2E PASS: approved replacement, historical nightly balance, live-finance isolation, and two cleaning tasks");
} catch (error) {
  console.error("ROOM MOVE E2E FAILED AT: " + step, errors);
  await page.screenshot({ path: "/tmp/hotel-room-move-failure.png", fullPage: true }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
