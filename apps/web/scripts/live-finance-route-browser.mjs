import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const runnerTemp = process.env.RUNNER_TEMP;
if (!runnerTemp) throw new Error("RUNNER_TEMP is required (install the pinned Playwright dependency in hotel-e2e first)");
const { chromium } = await import(pathToFileURL(join(runnerTemp, "hotel-e2e/node_modules/playwright/index.mjs")).href);
const origin = process.env.HOTEL_PREVIEW_ORIGIN ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "en-US" });
page.setDefaultTimeout(12000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));

try {
  for (const locale of ["ar", "en"]) {
    await page.goto(origin + "/folios", { waitUntil: "networkidle" });
    const direction = locale === "ar" ? "rtl" : "ltr";
    const current = await page.locator("html").getAttribute("dir");
    if (current !== direction) {
      await page.locator("button").filter({ hasText: locale === "ar" ? /^AR$/ : /^EN$/ }).click();
    }
    await page.locator('html[dir="' + direction + '"]').waitFor();
    for (const route of ["/folios", "/cashier-shift", "/finance", "/reports"]) {
      if (new URL(page.url()).pathname !== route) await page.goto(origin + route, { waitUntil: "networkidle" });
      await page.getByRole("heading", { name: locale === "ar" ? "الحسابات المالية الفعلية" : "Live financial accounts", exact: true }).waitFor();
      await page.getByText(
        locale === "ar"
          ? "سجل الدخول بحساب الشركة أو الموظف المصرح له واختر الفندق. لن تظهر بيانات افتراضية في الحسابات."
          : "Sign in with an authorized company or staff account and select a property. No sample financial records are displayed.",
        { exact: true },
      ).waitFor();
      assert.equal(await page.locator('[data-testid="accounts-receivable"]').count(), 0, route + " must not expose preview receivables");
      assert.equal(await page.locator('a[href="/access"]').count(), 1, route + " must provide the authorized sign-in path");
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        route + " overflows the " + locale + " mobile viewport",
      );
    }
  }
  assert.deepEqual(errors, [], "live finance routes must not throw browser errors");
  console.log("PASS live finance routes remain authenticated, preview-free and responsive in RTL/LTR");
} finally {
  await browser.close();
}
