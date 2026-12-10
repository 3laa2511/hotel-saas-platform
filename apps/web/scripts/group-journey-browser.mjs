import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const runnerTemp = process.env.RUNNER_TEMP;
if (!runnerTemp) throw new Error("RUNNER_TEMP is required (install the pinned Playwright dependency in hotel-e2e first)");
const { chromium } = await import(pathToFileURL(join(runnerTemp, "hotel-e2e/node_modules/playwright/index.mjs")).href);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, locale: "en-US" });
page.setDefaultTimeout(20000);
const browserErrors = [];
page.on("pageerror", (error) => browserErrors.push(error.message));
let step = "initialization";
const check = async (name, action) => {
  step = name;
  console.log("GROUP E2E START: " + name);
  await action();
  console.log("GROUP E2E PASS: " + name);
};
const visible = async (locator) => locator.waitFor({ state: "visible" });
const click = async (locator) => locator.click();
const nav = async (path) => {
  await click(page.locator('a[href="' + path + '"]:visible').first());
  await page.waitForURL((url) => url.pathname === path);
};
const role = async (name) => {
  await click(page.getByRole("button", { name: /Role preview/ }));
  await click(page.getByRole("menuitemradio", { name, exact: true }));
};
const builder = () => page.getByTestId("group-reservation-builder");
const review = () => page.getByTestId("group-confirmed-review");
const ar = () => page.getByTestId("accounts-receivable");
const handoff = () => page.getByTestId("group-ar-handoff");
const statement = () => page.getByTestId("customer-statement");
const groupSelect = () => handoff().getByLabel("Group", { exact: true });
const selectGroup = async (name) => {
  const option = groupSelect().locator("option").filter({ hasText: name });
  await groupSelect().selectOption(await option.getAttribute("value"));
};
const groupCard = (name) => review().locator("article").filter({ hasText: name });
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const expectText = async (scope, text) => visible(scope.getByText(text, { exact: true }));
const prepareGroup = async (name, guest, company) => {
  await builder().getByLabel("Group name", { exact: true }).fill(name);
  await builder().getByLabel("Primary contact", { exact: true }).fill("E2E Coordinator");
  await builder().getByLabel("Room type", { exact: true }).selectOption("RT-DLX-T");
  await builder().getByLabel("Room rate plan", { exact: true }).selectOption("RATE-DRAFT-001");
  await builder().getByPlaceholder("Full name", { exact: true }).nth(0).fill(guest + " One");
  await builder().getByPlaceholder("Full name", { exact: true }).nth(1).fill(guest + " Two");
  await builder().getByRole("radio", { name: "One payer for the whole group" }).check();
  await builder().getByLabel("Group payer name", { exact: true }).fill(company);
  await builder().getByLabel("Payer contact", { exact: true }).fill("accounts@example.test");
  await click(button(builder(), "Review group & rates"));
};
try {
  await page.addInitScript(() => { localStorage.setItem("hotel-ops.locale", "en"); });
  await page.clock.setFixedTime(new Date("2026-12-10T10:00:00.000Z"));
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
  await visible(page.getByRole("button", { name: /Role preview/ }));

  await check("configure and independently publish a sample room rate", async () => {
    await nav("/revenue-management");
    await page.getByLabel("Plan name", { exact: true }).fill("E2E Deluxe Twin");
    await page.getByLabel("Accommodation category", { exact: true }).selectOption("RT-DLX-T");
    await page.getByLabel("Base nightly rate (EGP)", { exact: true }).fill("500");
    await page.getByLabel("Effective from", { exact: true }).fill("2026-12-01");
    await page.getByLabel("Effective to", { exact: true }).fill("2026-12-31");
    await click(button(page, "Save local draft"));
    await click(button(page, "Request approval"));
    await role("Revenue / Reservations Manager");
    await click(button(page, "Independent approval"));
    await click(button(page, "Publish preview"));
    await visible(page.getByText("Preview status changed only; no live rates were published.", { exact: true }));
    await role("Property General Manager");
  });
  await check("select staff identity and create two receivable accounts", async () => {
    await nav("/my-work");
    await visible(page.getByText("Preview staff identity", { exact: true }));
    await nav("/folios");
    for (const name of ["E2E Company Alpha", "E2E Company Beta"]) {
      await ar().getByPlaceholder("Company or agency name").fill(name);
      await click(button(ar(), "Create account"));
      await visible(ar().getByText("Customer account created in local preview only.", { exact: true }));
    }
  });
  await check("review and save a group draft, then confirm a blank folio", async () => {
    await nav("/reservations");
    await page.getByLabel("Arrival date", { exact: true }).fill("2026-12-12");
    await page.getByLabel("Departure date", { exact: true }).fill("2026-12-14");
    await prepareGroup("E2E Group Alpha", "Alpha Guest", "E2E Company Alpha");
    const mapping = builder().getByLabel("Receivables account for E2E Company Alpha", { exact: true });
    assert.equal(await mapping.inputValue(), "");
    await mapping.selectOption({ label: "E2E Company Alpha · EGP" });
    await click(button(builder(), "Save local group draft"));
    await expectText(builder(), "Draft already saved");
    assert.equal(await review().count(), 0, "A draft must not create a reservation or folio");
    const draftIdentity = await builder().getByTestId("editing-group-draft").innerText();
    await nav("/folios");
    await nav("/reservations");
    const savedCard = builder().locator("article").filter({ has: page.getByRole("button", { name: "Reopen to edit", exact: true }) }).filter({ hasText: "E2E Group Alpha" });
    await click(button(savedCard, "Reopen to edit"));
    assert.equal(await page.getByLabel("Arrival date", { exact: true }).inputValue(), "2026-12-12");
    assert.equal(await page.getByLabel("Departure date", { exact: true }).inputValue(), "2026-12-14");
    assert.equal(await builder().getByTestId("editing-group-draft").innerText(), draftIdentity);
    await builder().getByLabel("Primary contact", { exact: true }).fill("E2E Updated Coordinator");
    await click(button(builder(), "Review group & rates"));
    const reopenedMapping = builder().getByLabel("Receivables account for E2E Company Alpha", { exact: true });
    assert.equal(await reopenedMapping.inputValue(), "", "A fresh review must not inherit stale payer approval");
    await reopenedMapping.selectOption({ label: "E2E Company Alpha · EGP" });
    await click(button(builder(), "Save local group draft"));
    await expectText(builder(), "Draft already saved");
    assert.equal(await builder().getByTestId("editing-group-draft").innerText(), draftIdentity);
    assert.equal(await builder().getByRole("button", { name: "Reopen to edit", exact: true }).count(), 1);
    await click(button(builder(), "Confirm group & open folios locally"));
    await visible(groupCard("E2E Group Alpha").locator("p").filter({ hasText: /^Alpha Guest One · A001$/ }).first());
    await page.screenshot({ path: "/tmp/hotel-group-confirmation-desktop.png", fullPage: true });
    await click(groupCard("E2E Group Alpha").getByRole("link", { name: /Open folio/ }));
    await page.waitForURL((url) => url.pathname === "/folios");
    await selectGroup("E2E Group Alpha");
    assert.equal(await button(handoff(), "Transfer all group folios locally").isEnabled(), false, "A quote alone cannot be transferred");
  });
  await check("post a charge, transfer the actual folio balance and verify company statement", async () => {
    const manual = page.getByRole("heading", { name: "Add manual charge", exact: true }).locator("xpath=ancestor::section[1]");
    await manual.getByLabel("Description", { exact: true }).fill("E2E approved room charge");
    await manual.getByLabel("Amount (EGP)", { exact: true }).fill("300");
    await manual.getByLabel("Department / source", { exact: true }).fill("E2E Front Office");
    await click(button(manual, "Add charge"));
    await expectText(page, "Charge added to local preview only.");
    await click(button(handoff(), "Transfer all group folios locally"));
    await expectText(handoff(), "Group transferred locally, one invoice per room. No actual payment was recorded.");
    assert.equal(await handoff().getByRole("button", { name: /Statement/ }).count(), 1);
    await visible(statement().getByText("Receivable invoice", { exact: true }));
    assert.match(await statement().innerText(), /300(?:[.,]00)?/);
    await page.screenshot({ path: "/tmp/hotel-group-receivables-desktop.png", fullPage: true });
  });
  await check("record a partial company collection", async () => {
    await click(ar().getByRole("button", { name: /AR-GRP-/ }).first());
    await ar().getByPlaceholder("Collection amount").fill("100");
    await ar().getByLabel("Collection method", { exact: true }).selectOption("cash");
    await click(button(ar(), "Record collection"));
    await visible(ar().getByText("partially_paid", { exact: true }).first());
  });
  await check("cancel room, block premature reversal, refund and reverse", async () => {
    await nav("/reservations");
    const card = groupCard("E2E Group Alpha");
    await card.getByRole("checkbox", { name: /Alpha Guest One/ }).check();
    await card.getByLabel("Cancellation reason", { exact: true }).fill("E2E cancellation requested");
    await click(button(card, "Cancel selected rooms"));
    await visible(card.getByText(/Status: cancelled/));
    await click(card.getByRole("link", { name: "Review invoices and refunds in receivables" }));
    await page.waitForURL((url) => url.pathname === "/folios");
    await selectGroup("E2E Group Alpha");
    await handoff().getByRole("checkbox", { name: /AR-GRP-/ }).check();
    await handoff().getByLabel("Invoice reversal reason", { exact: true }).fill("E2E authorized reversal");
    await click(button(handoff(), "Reverse selected invoices locally"));
    await expectText(handoff(), "Record full refunds of confirmed payments first.");
    const payment = handoff().getByLabel("Payment", { exact: true });
    const value = await payment.locator("option").nth(1).getAttribute("value");
    assert.ok(value);
    await payment.selectOption(value);
    await handoff().getByLabel("Refund amount", { exact: true }).fill("100");
    await handoff().getByLabel("Approved refund reason", { exact: true }).fill("E2E authorized refund");
    await click(button(handoff(), "Record local refund"));
    await expectText(handoff(), "Refund recorded locally only.");
    await click(button(handoff(), "Reverse selected invoices locally"));
    await expectText(handoff(), "Selected invoices reversed and allocations released. Original guest folio charges remain for review.");
    await click(handoff().getByRole("button", { name: /Statement/ }));
    await expectText(statement(), "Receivable invoice reversal");
    await expectText(statement(), "Recorded refund");
    assert.match(await statement().getByText("Closing balance", { exact: true }).locator("..").innerText(), /(?:^|\D)0(?:[.,]00)?(?:\D|$)/);
    await page.screenshot({ path: "/tmp/hotel-group-reversal-desktop.png", fullPage: true });
  });
  await check("reuse released inventory for a distinct group without inheriting payer links", async () => {
    await nav("/reservations");
    await page.getByLabel("Arrival date", { exact: true }).fill("2026-12-12");
    await page.getByLabel("Departure date", { exact: true }).fill("2026-12-14");
    await prepareGroup("E2E Group Beta", "Beta Guest", "E2E Company Beta");
    const mapping = builder().getByLabel("Receivables account for E2E Company Beta", { exact: true });
    assert.equal(await mapping.inputValue(), "", "The second group must not inherit the first payer's account");
    await mapping.selectOption({ label: "E2E Company Beta · EGP" });
    await click(button(builder(), "Save local group draft"));
    await click(button(builder(), "Confirm group & open folios locally"));
    await visible(groupCard("E2E Group Beta").locator("p").filter({ hasText: /^Beta Guest One · A001$/ }).first());
    await visible(groupCard("E2E Group Alpha").getByText(/Status: cancelled/));
  });
  await check("mobile Arabic RTL review and desktop English LTR", async () => {
    assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
    await page.setViewportSize({ width: 390, height: 844 });
    await click(page.getByRole("button", { name: "التبديل إلى العربية", exact: true }));
    await visible(builder().getByRole("heading", { name: "حجز جماعي / عدة غرف", exact: true }));
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    await visible(groupCard("E2E Group Beta"));
    await page.screenshot({ path: "/tmp/hotel-group-review-mobile-rtl.png", fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    assert.deepEqual(browserErrors, [], "Unexpected browser runtime errors");
  });
  console.log("GROUP E2E COMPLETE");
} catch (error) {
  console.error("GROUP E2E FAILED AT: " + step);
  console.error("Browser errors:", browserErrors);
  await page.screenshot({ path: "/tmp/hotel-group-e2e-failure.png", fullPage: true }).catch((screenshotError) => console.error(screenshotError));
  throw error;
} finally {
  await browser.close();
}
