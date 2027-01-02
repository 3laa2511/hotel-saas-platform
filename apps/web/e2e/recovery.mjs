import { contrast } from "./contrast.mjs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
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
async function capture(page, filename) {
  if (!filename.includes("login") && !filename.startsWith("access")) await contrast(page, filename);
  if (!process.env.HOTEL_UI_SCREENSHOTS) return;
  await mkdir(process.env.HOTEL_UI_SCREENSHOTS, { recursive: true });
  await page.screenshot({
    path: join(process.env.HOTEL_UI_SCREENSHOTS, filename),
    animations: "disabled",
  });
}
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
      HOTEL_ISOLATED_TEST: "true",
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
        ...(body?.command?.file ? { "x-chat-media": "1" } : {}),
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
  const heartbeat={action:"presence",b:"cdd43fbe-ae10-4bb2-92a8-d57aed67a640",k:"room",h:null};
  for(const k of ["room","empty"])assert.equal((await api("customer/offers",{...heartbeat,k})).status,200);
  const liveRequest={action:"liveDemand"};
  assert.deepEqual(await (await rpc(liveRequest)).json(),{total:1,kinds:{empty:1},hotels:[]});
  assert.notEqual((await api("workspace",liveRequest)).status,200);
  await sql`update hotel_private.live_demand set seen=now()-interval '91 seconds'`;
  assert.equal((await (await rpc(liveRequest)).json()).total,0);
  console.log("PASS live browser deduplication, privacy, expiry and anonymous denial");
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
    "/platform-control",
    "/property-portfolio",
    "/reservations",
    "/rooms",
    "/guest-services",
    "/access?preview=demo",
    "/book?preview=demo",
  ]) {
    await entryPage.goto(origin + path, { waitUntil: "networkidle" });
    await contrast(entryPage, path + "-" + entryPage.viewportSize().width);
    assert.equal(await entryPage.getByRole("button", { name: /Role preview/i }).count(), 0);
    assert.equal(await entryPage.locator('[data-testid="accounts-receivable"]').count(), 0);
    const expected = path === "/" ? "/" : path.startsWith("/people-access")
      ? "/people-access"
      : path.startsWith("/book")
        ? "/book"
        : "/access";
    assert.equal(new URL(entryPage.url()).pathname, expected);
    assert.equal(
      await entryPage.getByText(/demo-pilot-property|City Hotel Restaurant Demo/i).count(),
      0,
    );
  }
  await entryPage.goto(origin + "/access", { waitUntil: "networkidle" });
  for (const locale of ["ar", "en"]) {
    if (locale === "en") await entryPage.getByRole("button", { name: "EN", exact: true }).click();
    await entryPage.locator('html[dir="' + (locale === "en" ? "ltr" : "rtl") + '"]').waitFor();
    for (const portal of ["platform", "management", "staff"]) {
      assert.equal(await entryPage.locator('a[href="/' + portal + '/login"]').count(), 0);
    }
    assert.equal(await entryPage.locator('.portal-atrium a[href="/guest/login"]').count(), 1);
    assert.ok(
      await entryPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "Portal chooser overflows " + locale,
    );
  }
  // The redesigned public entrances must remain usable at both desktop and phone widths.
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await entryPage.setViewportSize(viewport);
    for (const path of [
      "/",
      "/access",
      "/about",
      "/platform/login",
      "/management/login",
      "/staff/login",
      "/guest/login",
      "/book",
      "/people-access",
      "/shift-scheduling",
      "/attendance",
      "/leave-management",
      "/procurement",
      "/procurement?register=requisitions",
      "/procurement?register=budgets",
      "/finance",
      "/reports",
      "/cashier-shift",
      "/folios",
      "/worker-cleaning",
    ]) {
      await entryPage.goto(origin + path, { waitUntil: "networkidle" });
      await contrast(entryPage, path + "-" + viewport.width);
      assert.ok(
        await entryPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        "Public route overflows: " + path + " at " + viewport.width,
      );
      assert.equal(await entryPage.getByText("This page didn't load", { exact: true }).count(), 0);
      if (
        [
          "/",
          "/access",
          "/about",
          "/platform/login",
          "/management/login",
          "/staff/login",
          "/guest/login",
        ].includes(path)
      )
        await capture(
          entryPage,
          (path === "/" ? "marketing-home" : path.slice(1).replaceAll("/", "-")) + "-" + viewport.width + ".png",
        );
    }
  }
  // Product home is public, bilingual, and independent of the guest and workforce portals.
  for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
    await entryPage.setViewportSize(viewport);
    await entryPage.goto(origin+"/",{waitUntil:"networkidle"});
    assert.equal(new URL(entryPage.url()).pathname,"/");
    await entryPage.locator(".marketing-home h1").waitFor();
    if(await entryPage.locator("html").getAttribute("lang")==="en") await entryPage.getByRole("button",{name:"Switch language to Arabic"}).click();
    await entryPage.locator('html[dir="rtl"]').waitFor();
    assert.equal(await entryPage.locator(".mh-feature-card").count(),14);
    await entryPage.getByRole("button",{name:"تشغيل الفندق",exact:true}).click();
    assert.equal(await entryPage.locator(".mh-feature-card").count(),5);
    await entryPage.getByRole("button",{name:"جميع المزايا",exact:true}).click();
    assert.equal(await entryPage.locator(".mh-portal-card").count(),4);
    await entryPage.getByRole("button",{name:"تغيير اللغة إلى الإنجليزية"}).click();
    await entryPage.locator('html[dir="ltr"]').waitFor();
    assert.equal(await entryPage.locator(".mh-feature-card").count(),14);
    assert.ok(await entryPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Marketing home overflow");
    await entryPage.evaluate(()=>window.scrollTo(0,0));
    await capture(entryPage,"marketing-home-en-"+viewport.width+".png");
    await entryPage.getByRole("button",{name:"Switch language to Arabic"}).click();
    await entryPage.locator('html[dir="rtl"]').waitFor();
    await entryPage.evaluate(()=>window.scrollTo(0,0));
    await capture(entryPage,"marketing-home-ar-"+viewport.width+".png");
    await entryPage.getByRole("button",{name:"تغيير المظهر"}).click();
    await entryPage.locator("html.dark").waitFor();
    await capture(entryPage,"marketing-home-dark-"+viewport.width+".png");
    await entryPage.getByRole("button",{name:"تغيير المظهر"}).click();
    await entryPage.locator("html:not(.dark)").waitFor();
    if(viewport.width===390){
      await entryPage.getByRole("button",{name:"قائمة التنقل"}).click();
      await entryPage.locator("#mh-mobile-nav").getByRole("link",{name:"البوابات"}).click();
      assert.equal(await entryPage.locator("#mh-mobile-nav").count(),0);
    }
  }
  console.log("PASS public product home features, portal links, responsive navigation, bilingual and dark theme");
  console.log("PASS redesigned public entrances and finance guards at desktop and mobile widths");
  await entryPage.close();
  console.log(
    "PASS operational build blocks demo entry points and keeps private links out of guest navigation in RTL and LTR",
  );
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (err) => console.error("Browser error", err.message.slice(0, 180)));
  page.on("response", (r) => {
    if (r.status() >= 400)
      console.log(r.status(), new URL(r.url()).pathname, r.request().postDataJSON()?.action);
  });
  page.setDefaultTimeout(9000);
  await page.goto(origin + "/access");
  await page.goto(origin + "/platform/login");
  await page.locator(".reset-trigger").click();
  await page.locator("dialog.reset-window input[type=email]").fill("isolated@example.invalid");
  await capture(page, "account-recovery.png");
  await page.keyboard.press("Escape");
  await page.locator("dialog.reset-window").waitFor({ state: "hidden" });
  console.log("PASS account recovery opens and dismisses without sending mail");
  await page.locator("input[name=email]").fill(email);
  await page.locator("#portal-password").fill(password);
  await page.locator("button[type=submit]").last().click();
  await page.getByRole("button", { name: "فندق مستقل", exact: true }).waitFor();
  await page.locator("[data-live-demand]").click();
  await page.getByText("متصفحات نشطة",{exact:true}).waitFor();
  await capture(page,"owner-demand.png");
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await capture(page,"owner-demand-mobile.png");
  await page.setViewportSize({width:1280,height:900});
  await page.getByText("العودة لإدارة المنصة").click();
  await page.locator("[data-team-time]").click();
  await page.getByRole("button",{name:/سجلات الفريق/}).waitFor();
  await capture(page,"team-board.png");
  await page.getByText("العودة للإدارة",{exact:true}).click();
  await page.getByRole("button",{name:"إنشاء جديد",exact:true}).click();
  await page.getByRole("button", { name: "فندق مستقل", exact: true }).waitFor();
  console.log("PASS owner live demand desktop, mobile and return");
  const collapse = page.getByRole("button", { name: "طيّ القائمة", exact: true });
  await collapse.click();
  await page.getByRole("button", { name: "توسيع القائمة", exact: true }).click();
  assert.equal(await collapse.count(), 1, "authenticated sidebar expands again");
  assert.equal(await page.getByRole("button", { name: /Role preview/i }).count(), 0);
  const endhotel = await benchmark(page, "hotel");
  await page.getByLabel("اسم الفندق", { exact: true }).fill("فندق معزول");
  await page.getByLabel("الكود بالإنجليزية", { exact: true }).fill("isolated-01");
  await page.getByRole("button", { name: "إنشاء الفندق وفتح مساحة العمل" }).click();
  async function selectManagementSection(portal, id, title) {
    const menu=portal.locator(".work-portal-menu");
    await menu.waitFor();
    const picker=menu.getByRole("combobox",{name:"التنقل بين أقسام الإدارة"});
    if(await picker.isVisible()) await picker.selectOption(id);
    else await menu.getByRole("button",{name:title,exact:true}).click();
  }
  async function selectDeskSection(portal, id, title) {
    const nav=portal.locator(".hotel-desk-nav");
    await nav.waitFor();
    const picker=nav.getByRole("combobox",{name:"اختيار القسم"});
    if(await picker.isVisible()) await picker.selectOption(id);
    else await nav.getByRole("button",{name:title,exact:true}).click();
  }
  await selectDeskSection(page,"setup","إعداد الفندق");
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
  await page.getByRole("progressbar").waitFor();
  await endhotel();
  assert.equal(await page.getByRole("progressbar").getAttribute("value"), "0");
  const endbuilding = await benchmark(page, "building");
  await fill("building", { name: "Main", floors: "1،2" });
  await submit("building");
  await endbuilding();
  const endtype = await benchmark(page, "type");
  const editor = page.getByRole("region", { name: "إدارة أنواع الوحدات" });
  await editor.getByLabel("اسم النوع بالعربية").fill("Suite");
  await editor.getByLabel("اسم النوع بالإنجليزية").fill("Suite");
  await editor.getByLabel("الحد الأقصى للنزلاء").fill("3");
  await editor.getByLabel("أقصى عدد بالغين").fill("3");
  await editor.getByLabel("أقصى عدد أطفال").fill("3");
  await capture(page, "unit-type-profile.png");
  const typeSaved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/workspace") &&
      r.request().postDataJSON().command?.op === "createTypeProfile",
  );
  await editor.getByRole("button", { name: "حفظ نوع الوحدة" }).click();
  assert.equal((await typeSaved).status(), 200);
  await endtype();
  const workspaceTools = page.getByText("إدارة الفندق بالكامل · استيراد وتعديل جماعي", { exact: true });
  await workspaceTools.click();
  const hotelWorkspace = page.getByRole("region", { name: "مساحة إعداد الفندق" });
  await hotelWorkspace.getByRole("button", { name: "استيراد الفندق" }).click();
  await hotelWorkspace.getByLabel("بيانات الفندق").fill("building,floor,room,type\nMain,1,001,Suite\nMain,2,VIP-01,Suite");
  await hotelWorkspace.getByRole("button", { name: "معاينة الفندق" }).click();
  await hotelWorkspace.getByRole("button", { name: "اعتماد الاستيراد بالكامل" }).waitFor();
  await capture(page, "smart-hotel-import-review.png");
  await workspaceTools.click();
  const endrooms = await benchmark(page, "rooms");
  const builder = page.getByRole("region", { name: "مخطط الفندق الذكي" });
  assert.equal(await builder.getByRole("button",{name:"مراجعة وإضافة الغرف"}).isDisabled(),true);
  assert.equal(await builder.getByRole("button",{name:"إضافة غرف",exact:true}).getAttribute("aria-pressed"),"true");
  assert.equal(await builder.getByLabel("Suite", {exact:true}).isVisible(),true);
  await builder.getByRole("button",{name:/الغرف المسجلة/}).click();
  assert.equal(await builder.getByLabel("Suite",{exact:true}).count(),0);
  await builder.getByRole("button",{name:"إضافة غرف",exact:true}).click();
  await builder.getByLabel("Suite", { exact: true }).fill("١٠١-١٠٢");
  await builder.getByText(/تعديل السعة والأسرة والتجهيزات/).click();
  await builder.getByLabel("الحد الأقصى للنزلاء", { exact: true }).fill("3");
  await builder.getByLabel("عدد الأسرة", { exact: true }).fill("2");
  await builder.getByText("مسودة على جهاز آخر",{exact:true}).click();
  const draftSave = page.waitForResponse(r=>r.url().endsWith("/api/workspace")&&r.request().postDataJSON().command?.op==="saveFloorDraft");
  await builder.getByRole("button",{name:"حفظ على الخادم"}).click();
  assert.equal((await draftSave).status(),200);
  await builder.getByText("تم حفظ نسخة المسودة على الخادم.",{exact:true}).waitFor();
  await capture(page,"cloud-floor-draft.png");
  await builder.getByRole("button",{name:"مسح المسودة"}).click();
  const draftLoad=page.waitForResponse(r=>r.url().endsWith("/api/workspace")&&r.request().postDataJSON().command?.op==="loadFloorDraft");
  await builder.getByRole("button",{name:"استرجاع المسودة"}).click();
  assert.equal((await draftLoad).status(),200);
  await builder.getByText("تم تحميل نسخة الخادم.",{exact:true}).waitFor();
  assert.equal(await builder.getByLabel("Suite",{exact:true}).inputValue(),"١٠١-١٠٢");
  await workspaceTools.click();
  async function renameFloor(from,to){
    await hotelWorkspace.getByRole("button",{name:"المباني والأدوار",exact:true}).click();
    await hotelWorkspace.getByLabel("اختر المبنى").selectOption({label:"Main"});
    await hotelWorkspace.getByLabel("الدور الحالي").selectOption(from);
    await hotelWorkspace.getByLabel("اسم الدور الجديد").fill(to);
    await capture(page,"floor-rename.png");
    const saved=page.waitForResponse(r=>r.url().endsWith("/api/workspace")&&r.request().postDataJSON().command?.op==="renameFloor");
    await hotelWorkspace.getByRole("button",{name:"تغيير اسم الدور"}).click();
    assert.equal((await saved).status(),200);
    await builder.getByRole("navigation",{name:"أدوار المبنى"}).getByRole("button",{name:new RegExp("^"+to+" ")}).waitFor();
  }
  await renameFloor("1","First");
  await renameFloor("First","1");
  await workspaceTools.click();
  await builder.getByRole("navigation",{name:"أدوار المبنى"}).getByRole("button",{name:/^1 /}).click();
  await builder.getByText("مسودة على جهاز آخر",{exact:true}).click();
  await builder.getByRole("button",{name:"استرجاع المسودة"}).click();
  await builder.getByText("تم تحميل نسخة الخادم.",{exact:true}).waitFor();
  assert.equal(await builder.getByLabel("Suite",{exact:true}).inputValue(),"١٠١-١٠٢");
  console.log("PASS cloud draft save/restore, floor rename and preserved draft");
  await builder.getByRole("button", { name: "مراجعة وإضافة الغرف" }).click();
  await builder.getByRole("heading", { name: /معاينة التوزيع/ }).waitFor();
  await capture(page, "smart-hotel-builder-review.png");
  const distribution = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/workspace") &&
      r.request().postDataJSON().command?.op === "distributeRooms",
  );
  await builder.getByRole("button", { name: "إضافة الغرف نهائيًا" }).click();
  const distributionResponse = await distribution;
  assert.equal(distributionResponse.status(), 200);
  assert.equal((await distributionResponse.json()).created, 2);
  const newRoom = page.getByRole("button", { name: /101 · Suite.*تفاصيل الغرفة/ });
  await newRoom.waitFor();
  await endrooms();
  await capture(page, "owner-room-board.png");
  await newRoom.click();
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: /تفاصيل الغرفة.*101/ })
    .waitFor();
  await page.getByRole("dialog").getByRole("button", { name: "تسكين / حجز جديد" }).waitFor();
  await capture(page, "owner-room-drawer.png");
  await page.getByRole("dialog").getByRole("button", { name: "تسكين / حجز جديد" }).click();
  await page.getByText("حجز الغرفة 101", { exact: true }).waitFor();
  const bookingNav=page.locator(".hotel-desk-nav").getByRole("button",{name:"حجز جديد",exact:true});
  if(await bookingNav.isVisible()) {
    await bookingNav.click();
    await page.getByText("حجز الغرفة 101", { exact: true }).waitFor();
  }
  assert.equal(await page.locator("form[data-op=search] select[name=typeId] option").count(), 2);
  await page.getByRole("button", { name: "لوحة الغرف", exact: true }).click();
  const endcalendar = await benchmark(page, "calendar");
  await page.getByRole("button", { name: "تقويم إشغال الغرف", exact: true }).click();
  await page
    .locator("tbody th")
    .getByText("101", { exact: true })
    .or(page.locator("tbody th").filter({ hasText: /^101$/ }))
    .first()
    .waitFor();
  await endcalendar();
  await page.getByRole("button", { name: "الأسبوع الثاني" }).click();
  assert.equal(await page.locator("tbody tr").first().locator("td").count(), 7);
  await capture(page, "owner-room-desk.png");
  // Verify the same real hotel workspaces at both viewport widths, without committing any mutations.
  for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
    await page.setViewportSize(viewport);
    const nav = page.locator(".hotel-desk-nav");
    assert.equal(await page.locator(".work-portal-mobile-nav").isVisible(),viewport.width<1280);
    assert.equal(await page.locator(".work-portal-main-nav").isVisible(),viewport.width>=1280);
    assert.equal(await page.locator(".work-portal-page-title").count(),0,"No duplicate page title in room desk");
    assert.ok(await page.evaluate(async()=>{
      const [arFonts,enFonts]=await Promise.all([document.fonts.load('400 16px "Noto Sans Arabic"','الفندق'),document.fonts.load('400 16px "Noto Sans"','Hotel')]);
      return arFonts.length>0&&enFonts.length>0&&arFonts.every(f=>f.status==="loaded")&&enFonts.every(f=>f.status==="loaded");
    }),"Self-hosted Arabic and English fonts must load");
    const names = ["إعداد الفندق","الغرف والإتاحة","الأسعار","حجز جديد","طلبات الموقع","خدمة النزلاء والعهد","تسجيل التحصيل","الحجوزات","الاستقبال","مركز الإقامات"];
    for (const title of names) {
      const target = nav.getByRole("button",{name:title === "طلبات الموقع" ? /^طلبات الموقع/ : title,exact:title !== "طلبات الموقع"});
      const picker=nav.getByRole("combobox",{name:"اختيار القسم"});
      if(await picker.isVisible()){
        const ids=["setup","rooms","rates","book","online","service","payments","list","desk","center"];
        await picker.selectOption(ids[names.indexOf(title)]);
        assert.equal(await picker.inputValue(),ids[names.indexOf(title)]);
      }else{
        await target.click();
        assert.equal(await target.getAttribute("aria-pressed"),"true");
      }
      await page.locator(".hotel-desk-page-header").getByRole("heading",{name:title,exact:true}).waitFor();
      assert.ok(await page.getByRole("button",{name:"البحث الذكي في الفندق",exact:true}).isVisible());
      assert.equal(await page.locator(".hotel-desk-guide").count(), ["إعداد الفندق","الغرف والإتاحة"].includes(title)?1:0, "Setup guidance must not interrupt daily operations");
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Hotel workspace overflow: "+title+" / "+viewport.width);
      if(title==="الغرف والإتاحة"){
        await page.locator(".room-board-view-switch button").first().click();
        const card=page.locator(".room-board-card").first();
        await card.waitFor();
        assert.ok((await card.locator(".room-board-card-number strong").innerText()).length>0);
        assert.ok((await card.locator(".room-board-card-meta").allTextContents()).some(t=>t.includes("الدور")));
        assert.ok(await page.locator(".room-board-card").count()>=2);
        assert.equal(await page.locator(".room-board-alerts").count(),0);
      }
      if(title==="الغرف والإتاحة"){
        await page.locator(".hotel-desk-heading").evaluate((node)=>node.scrollIntoView({block:"start",behavior:"instant"}));
        await capture(page,"meridian-navigation-"+viewport.width+".png");
      }
      await page.locator(".hotel-desk-page-header").evaluate((node)=>node.scrollIntoView({block:"start",behavior:"instant"}));
      await capture(page,"desk-workspace-"+names.indexOf(title)+"-"+viewport.width+".png");
    }
  }
  // Open an actual room from an unrelated section using Arabic digits on mobile.
  await page.getByRole("button",{name:"البحث الذكي في الفندق",exact:true}).click();
  const smartDialog=page.getByRole("dialog",{name:"البحث الذكي في الفندق"});
  await smartDialog.getByRole("combobox").fill("١٠١");
  await smartDialog.getByRole("option",{name:/غرفة 101/}).click();
  const smartRoom=page.getByRole("dialog").filter({has:page.getByRole("heading",{name:/تفاصيل الغرفة.*101/})});
  await smartRoom.waitFor();
  await smartRoom.getByRole("button",{name:"Close",exact:true}).click();
  await page.locator(".hotel-desk-nav").getByRole("combobox",{name:"اختيار القسم"}).selectOption("center");
  console.log("PASS Arabic smart search opens the actual selected room from another section");
  // Both text directions must render the operational shell, using the same permissions.
  // Preserve the selected operational screen and avoid a redundant reset on language change.
  await page.getByRole("button",{name:"Switch to English",exact:true}).click();
  await page.locator('html[dir="ltr"]').waitFor();
  assert.equal(await page.locator(".hotel-desk-nav").getByRole("combobox",{name:"Choose section"}).inputValue(),"center");
  await page.locator(".hotel-desk-page-header").getByRole("heading",{name:"Stay center",exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"English operational workspace overflow");
  await capture(page,"desk-workspace-en-390.png");
  await page.getByRole("button",{name:"التبديل إلى العربية",exact:true}).click();
  await page.locator('html[dir="rtl"]').waitFor();
  assert.equal(await page.locator(".hotel-desk-nav").getByRole("combobox",{name:"اختيار القسم"}).inputValue(),"center");
  await page.setViewportSize({width:1440,height:900});
  await page.locator(".hotel-desk-nav").getByRole("button",{name:"الحجوزات",exact:true}).click();
  const reservationFilter=page.locator(".hotel-desk-content input[type=search]").first();
  await reservationFilter.fill("navigation audit");
  await page.locator(".hotel-desk-nav").getByRole("button",{name:"الحجوزات",exact:true}).click();
  assert.equal(await reservationFilter.inputValue(),"navigation audit");
  await reservationFilter.fill("");
  await page.locator(".work-portal-main-nav").getByRole("button",{name:"ملخص العمل",exact:true}).click();
  await page.getByRole("button",{name:/غرف موقوفة · 0 · عرض التفاصيل/}).click();
  await page.getByText("الغرف الموقوفة",{exact:true}).waitFor();
  assert.equal(await page.locator(".room-board-card").count(),0);
  await page.getByRole("button",{name:"مسح عوامل التصفية"}).click();
  assert.equal(await page.locator(".room-board-card").count(),2);
  console.log("PASS dashboard metric opens an exact live filter and clears it");
  await page.locator(".work-portal-centers summary").click();
  assert.equal(await page.locator(".work-portal-centers a").count(),4);
  await page.locator(".work-portal-centers summary").click();
  console.log("PASS ten hotel desk sections, contextual navigation and desktop/mobile overflow checks");
  console.log("PASS compact management navigation, local fonts, Arabic and English and reporting links");
  console.log(
    "PASS browser platform login, new property, building, room type, two rooms and calendar",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByRole("searchbox").waitFor();
  assert.equal(await page.getByRole("progressbar").getAttribute("value"), "3");
  await page.getByRole("button", { name: "التالي · أسعار معتمدة" }).click();
  await form("rate").waitFor();
  await form("rate").getByRole("button", { name: "حفظ ونشر السعر" }).waitFor();
  const workspaceQuery = page.getByLabel("ابحث في أقسام الإدارة");
  await workspaceQuery.fill("تسكين");
  await page.getByText("اضغط Enter للفتح", { exact: true }).waitFor();
  await workspaceQuery.press("Escape");
  assert.equal(await workspaceQuery.inputValue(), "");
  await workspaceQuery.fill("التقارير");
  await page.locator(".work-portal-main-nav").getByRole("link",{name:"التقارير",exact:true}).waitFor();
  await workspaceQuery.press("Escape");
  assert.equal(await workspaceQuery.inputValue(), "");
  console.log("PASS shared management search includes direct reporting routes");
  const endoverview = await benchmark(page, "overview");
  await page.getByRole("button", { name: "إدارة مديري الفندق" }).click();
  const hub=page.locator(".portfolio-hub");
  await hub.waitFor();
  await page.getByText("الغرف المسجلة", { exact: true }).first().waitFor();
  await endoverview();
  await page.getByRole("button", { name: "المالك والمديرون", exact: true }).first().click();
  const panel = page.locator("dialog.leadership-panel");
  await panel.getByRole("button", { name: "حساب مدير جديد" }).click();
  assert.equal(await panel.locator("[name=propertyName],[name=companyName]").count(), 0);
  await panel.getByRole("button", { name: "إنشاء حساب مدير الفندق" }).waitFor();
  await panel.getByRole("button",{name:"ملاك الشركة",exact:true}).click();
  assert.equal(await panel.getByRole("button",{name:"إنشاء حساب مدير الفندق"}).count(),0);
  await panel.getByRole("button", { name: "حساب مالك جديد" }).click();
  await panel.getByRole("button", { name: "إنشاء حساب مالك الشركة" }).waitFor();
  assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await capture(page, "existing-hotel-roles.png");
  await panel.getByRole("button", { name: "إغلاق", exact: true }).click();
  await hub.getByRole("button",{name:"الإعدادات"}).click();
  const tools=page.locator(".portfolio-tools");
  await tools.getByRole("button",{name:"هوية الفندق"}).click();
  await tools.locator("[name=brand]").waitFor();
  assert.equal(await tools.locator("[name=iban]").count(),0);
  await capture(page,"tasks-mobile.png");
  await tools.getByRole("button",{name:"التحويلات"}).click();
  await tools.locator("[name=iban]").waitFor({timeout:6000});
  assert.equal(await tools.locator("[name=brand]").count(),0);
  assert.equal(await tools.getByText("تم تحديث بيانات الحساب").count(),0);
  await tools.getByRole("button",{name:"حالة التشغيل"}).click();
  assert.equal(await tools.locator("form").count(),0);
  await page.setViewportSize({width:1440,height:900});
  await tools.getByRole("button",{name:"مديرو الفندق"}).click();
  await hub.evaluate(el=>el.scrollIntoView({block:"start"}));
  await capture(page,"tasks-desktop.png");
  await hub.getByRole("button",{name:"إنشاء جديد"}).click();
  await page.getByRole("button",{name:"فندق مستقل",exact:true}).waitFor();
  assert.equal(await tools.count(),0);
  await hub.getByRole("button",{name:"الفنادق",exact:true}).click();
  await page.setViewportSize({width:390,height:844});
  console.log("PASS isolated property tasks mobile and desktop");
  console.log("PASS mobile existing-hotel role picker with no tenant creation fields");
  await selectManagementSection(page,"desk","الغرف والحجوزات");
  await selectDeskSection(page,"rooms","الغرف والإتاحة");
  console.log("PASS guided setup, progress, reviewer navigation and mobile return");
  await page.getByRole("searchbox").fill("١٠١");
  await page.getByRole("button",{name:/101 · Suite.*تفاصيل الغرفة/}).waitFor();
  assert.equal(await page.getByRole("button",{name:/102 · Suite.*تفاصيل الغرفة/}).count(), 0);
  assert.equal(
    await page.locator(".hotel-desk-nav").getByRole("combobox",{name:"اختيار القسم"}).inputValue(),
    "rooms",
  );
  const offFilter = page.locator(".room-board-metric[data-condition=off]");
  await offFilter.click();
  assert.equal(await offFilter.getAttribute("aria-pressed"), "true");
  assert.equal(await page.getByRole("button",{name:/101 · Suite.*تفاصيل الغرفة/}).count(), 0);
  await offFilter.click();
  await page.getByRole("button",{name:/101 · Suite.*تفاصيل الغرفة/}).waitFor();
  console.log("PASS room counts, status filter and restoration of room search");
  await capture(page, "owner-mobile.png");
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
  const terms = {
    typeId,
    name: "Flexible",
    amount: 10000,
    tax: 0,
    start: data.today,
    end: day(10),
  };
  assert.equal(data.directPricing, true);
  assert.equal((await ok(review({ op: "catalog" }), "manager capability")).directPricing, false);
  assert.ok([403, 409].includes((await review({ ...terms, op: "publishRate" })).status));
  const submitted = await ok(
    review({ ...terms, op: "rate", name: "Separate", start: day(20), end: day(23) }),
    "manager draft",
  );
  assert.equal((await review({ op: "approve", id: submitted.id })).status, 409);
  await ok(desk({ op: "approve", id: submitted.id }), "manager draft approved by another person");
  const old = await ok(
    desk({ ...terms, op: "rate", name: "Older", start: day(24), end: day(26) }),
    "old draft",
  );
  const approvals = await Promise.all([1, 2].map(() => desk({ op: "approve", id: old.id })));
  assert.deepEqual(approvals.map((r) => r.status).sort(), [200, 409]);
  await selectDeskSection(page,"rates","الأسعار");
  await form("rate").locator("select").selectOption({ value: typeId });
  await fill("rate", {
    name: terms.name,
    amount: "100",
    start: terms.start,
    end: terms.end,
  });
  await form("rate").getByRole("button", { name: "حفظ ونشر السعر" }).click();
  await page.getByText(/تم نشر السعر واعتماده/).waitFor();
  await selectDeskSection(page,"rooms","الغرف والإتاحة");
  console.log(
    "PASS platform owner publishes on mobile, concurrent prior approval and manager separation",
  );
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
  console.log("PASS published owner price, quote and competing reservations");
  const reservationId = (await results.find((r) => r.ok).json()).id;
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page
    .getByRole("heading", { name: "الغرف والحجوزات والاستقبال", exact: true })
    .locator("..")
    .getByRole("button", { name: "تحديث", exact: true })
    .click();
  await page.getByRole("progressbar").locator("..").getByText("4 / 5", { exact: true }).waitFor();
  await selectDeskSection(page,"list","الحجوزات");
  await page.getByRole("searchbox").fill("Isolated booking");
  const arrivalsToday = page.getByRole("button", { name: /وصول اليوم/ }).first();
  await arrivalsToday.click();
  assert.equal(await arrivalsToday.getAttribute("aria-pressed"), "true");
  await button("استقبال النزيل").click();
  await page.locator(".hotel-desk-focused-booking").waitFor();
  assert.equal(await page.locator(".hotel-desk-focused-booking").getAttribute("data-reservation-reference"),reservationId);
  await button("تحميل قائمة الاستقبال").click();
  await button("مراجعة تسجيل الوصول").waitFor();
  await button("تحصيل هذا الحجز").click();
  await button("فتح وردية الصندوق").waitFor();
  for (const label of ["كاش", "مدى", "فيزا", "ماستركارد", "تحويل بنكي", "نسخ رابط العميل"])
    await button(label).waitFor();
  assert.equal(await button("مراجعة الدفعة").isDisabled(), true);
  const cashier = (command, who = token) =>
    rpc({ action: "bookingCashier", ...scopeIds, command }, who);
  const balance = await ok(cashier({ op: "balance", reservationId }, m), "manager balance");
  assert.equal(balance.shiftId, null);
  assert.equal(balance.summary.dueMinor, quote.totalMinor);
  const address = "traveler" + secret() + "@example.invalid";
  const invite = await ok(
    cashier({ op: "invite", reservationId, email: address }, m),
    "invite before arrival",
  );
  assert.equal(invite.code.length, 64);
  const [traveler] =
    await sql`insert into auth.users(email,encrypted_password,email_confirmed_at) values(${address},${await hash(password, 10)},now()) returning id`;
  const travelerToken = (
    await ok(api("auth/login", { email: address, password, portal: "guest" }), "traveler")
  ).accessToken;
  await ok(
    api(
      "customer/bookings",
      { ...scopeIds, action: "claim", reservationId, secret: invite.code },
      travelerToken,
    ),
    "link reservation",
  );
  assert.notEqual((await rpc(liveRequest,travelerToken)).status,200);
  const guestProfile = (command, who = travelerToken) =>
    api("customer/offers", { ...scopeIds, action: "myProfile", command }, who);
  const lookup = (who) =>
    api("customer/offers", { ...scopeIds, action: "returningGuests", phone: "٠٥٠ ١٢٣ ٤٥٦٧" }, who);
  const firstProfile = await ok(guestProfile({ op: "read" }), "initial profile");
  assert.equal(firstProfile.name, "Isolated booking");
  assert.equal(firstProfile.revision, 0);
  const saveProfile = {
    op: "save",
    name: "Returning traveler",
    phone: "0501234567",
    language: "en",
    share: false,
    revision: 0,
  };
  const attempts = await Promise.all([guestProfile(saveProfile), guestProfile(saveProfile)]);
  assert.equal(attempts.filter((x) => x.status === 200).length, 1);
  assert.deepEqual(await ok(lookup(token), "private by default"), []);
  assert.equal((await guestProfile({ op: "read" }, m)).status, 403);
  assert.equal((await lookup(travelerToken)).status, 403);
  await ok(guestProfile({ ...saveProfile, share: true, revision: 1 }), "share at reception");
  assert.equal((await ok(lookup(m), "manager profile lookup"))[0].name, saveProfile.name);
  assert.equal((await ok(guestProfile({ op: "read" }), "saved profile")).bookings, 1);
  console.log("PASS personal guest profile, opt-in, concurrent updates and portal isolation");
  const otherProfile = await ok(
    api(
      "customer/offers",
      {
        companyId: other.companyId,
        propertyId: hotel.propertyId,
        action: "myProfile",
        command: { op: "read" },
      },
      travelerToken,
    ),
    "isolated guest profile",
  );
  assert.deepEqual(otherProfile, { linked: false });
  const linked = await ok(cashier({ op: "balance", reservationId }), "linked");
  assert.equal(linked.linked, true);
  assert.equal((await cashier({ op: "balance", reservationId }, travelerToken)).status, 403);
  console.log(
    "PASS before-arrival guest link, verified claim, scoped balance, closed shift and tender choices",
  );
  await button("رجوع للحجوزات").click();
  assert.equal(await page.getByRole("searchbox").inputValue(), "Isolated booking");
  console.log("PASS reservation search, scoped front desk and payments, preserved search");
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
  // Isolated worker with only housekeeping privileges; never touch production auth.
  const cleaningEmail = "cleaner" + secret() + "@example.invalid";
  const [cleaner] =
    await sql`insert into auth.users(email,encrypted_password,email_confirmed_at) values(${cleaningEmail},${await hash(password, 10)},now()) returning id`;
  await sql`insert into public.hotel_memberships(company_id,user_id) values(${scope.company_id},${cleaner.id})`;
  await sql`insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) select company_id,property_id,id,${cleaner.id},'housekeeping' from public.hotel_departments where property_id=${scope.property_id} and code='housekeeping'`;
  const techUsername = "tech" + secret().slice(0, 12);
  const techEmail = techUsername + "@staff.hotel-saas.invalid";
  const [tech] =
    await sql`insert into auth.users(email,encrypted_password,email_confirmed_at) values(${techEmail},${await hash(password, 10)},now()) returning id`;
  const [actorForProvision] =
    await sql`select user_id from public.hotel_property_grants where company_id=${scope.company_id} and property_id=${scope.property_id} and role='propertyManager' and revoked_at is null order by starts_at limit 1`;
  await sql`select hotel_private.provision_staff_account(${actorForProvision.user_id}::uuid,${tech.id}::uuid,${techUsername},${scope.company_id}::uuid,${scope.property_id}::uuid,'maintenance','maintenance','Isolated technician')`;
  const techToken = (
    await ok(
      api("auth/login", { email: techEmail, password, portal: "staff", branch: "isolated-01" }),
      "limited technician login",
    )
  ).accessToken;
  assert.equal(
    (
      await api(
        "customer/offers",
        { ...scopeIds, action: "roomWork", command: { op: "room", roomId } },
        techToken,
      )
    ).status,
    403,
  );
  const cleanerToken = (
    await ok(
      api("auth/login", { email: cleaningEmail, password, portal: "staff", branch: "isolated-01" }),
      "cleaner login",
    )
  ).accessToken;
  const roomWork = (command, who = token) =>
    api("customer/offers", { ...scopeIds, action: "roomWork", command }, who);
  const employeeRecords = (command, who = token) =>
    api("customer/offers", { ...scopeIds, action: "employeeRecords", command }, who);
  const employeeProfile = (
    await ok(employeeRecords({ op: "read" }), "owner employee directory")
  ).items.find((x) => x.id === cleaner.id);
  assert.equal(employeeProfile.monthlyMinor, null);
  const salaryCommand = {
    op: "save",
    workerId: cleaner.id,
    name: "Isolated cleaner",
    monthlyMinor: 220000,
    version: 0,
  };
  const updated = await ok(employeeRecords(salaryCommand), "save employee name and salary");
  assert.equal(updated.items.find((x) => x.id === cleaner.id).monthlyMinor, 220000);
  assert.equal((await employeeRecords(salaryCommand)).status, 409);
  assert.equal((await employeeRecords({ op: "read" }, cleanerToken)).status, 403);
  assert.equal((await employeeRecords({ op: "read" }, travelerToken)).status, 403);
  const team=(who,command,ids=scopeIds)=>api("reservation/workforce",{...ids,action:"teamTime",command},who);
  const allTeam=who=>api("reservation/workforce",{action:"teamBoard",days:0},who);
  const boardCommand={op:"board",days:0};
  assert.equal((await team(cleanerToken,boardCommand)).status,403);
  assert.notEqual((await allTeam(m)).status,200);
  assert.notEqual((await allTeam(travelerToken)).status,200);
  assert.notEqual((await team(m,boardCommand,{companyId:other.companyId,propertyId:hotel.propertyId})).status,200);
  const tick=(await ok(team(cleanerToken,{op:"tick"}),"team tick")).items[0];
  assert.equal(tick.worker,cleaner.id);
  assert.equal(tick.last,null);
  const issue=async workerId=>(await ok(team(token,{op:"issue",workerId}),"owner issue")).code;
  assert.equal((await team(m,{op:"issue",workerId:cleaner.id})).status,403);
  assert.equal((await team(cleanerToken,{op:"set",state:"online",expected:crypto.randomUUID()})).status,403);

  const attempt=(who,code)=>team(who,{op:"start",code,hours:8,requestId:crypto.randomUUID()});
  assert.notEqual((await team(cleanerToken,{op:"flex",hours:8,requestId:crypto.randomUUID()})).status,200);
  const stale=await issue(cleaner.id);
  await ok(team(token,{op:"revoke",workerId:cleaner.id}),"owner revoke");
  assert.ok((await ok(attempt(cleanerToken,stale),"revoked code")).denied);
  const expired=await issue(cleaner.id);
  await sql`update hotel_private.duty_passes set expires_at=now()-interval '1 second' where worker_id=${cleaner.id} and revoked_at is null`;
  assert.ok((await ok(attempt(cleanerToken,expired),"expired")).denied);
  const blocked=await issue(cleaner.id);
  for(let i=0;i<5;i++)assert.ok((await ok(attempt(cleanerToken,stale),"bad code")).denied);
  assert.ok((await ok(attempt(cleanerToken,blocked),"locked")).denied);
  const weekly=(who,command,ids=scopeIds)=>api("reservation/workforce",{action:"weekly",...ids,command},who);
  const weekRead=(who,offset=0)=>ok(weekly(who,{op:"read",offset}),"weekly read");
  const futureWeek=(await weekRead(token,3)).week;
  const queuedWeek={op:"plan",worker:cleaner.id,week:futureWeek,mode:"thursday",repeat:2,slots:[{day:2,from:"22:00",to:"06:00"}],requestId:crypto.randomUUID()};
  for(const outsider of [m,cleanerToken,travelerToken])assert.notEqual((await weekly(outsider,queuedWeek)).status,200);
  assert.notEqual((await weekly(cleanerToken,{op:"read",offset:0},{companyId:other.companyId,propertyId:hotel.propertyId})).status,200);
  await Promise.all([1,2].map(()=>ok(weekly(token,queuedWeek),"queue once")));
  const release=(await weekRead(token,3)).plans[0];
  assert.equal((await weekRead(token,4)).plans.length,1);
  const hiddenWeek=await weekRead(cleanerToken,3);
  assert.equal(hiddenWeek.people.length,1);
  assert.equal(hiddenWeek.plans.length+hiddenWeek.shifts.length,0);
  const [checkDay]=await sql`select extract(dow from due at time zone 'Asia/Riyadh')::int dow from hotel_private.week_batches where id=${release.id}`;
  assert.equal(checkDay.dow,4);
  await sql`update hotel_private.week_batches set due=now()-interval '1 second' where id=${release.id}`;
  await sql`select hotel_private.release_due_weeks()`;
  const night=(await weekRead(cleanerToken,3)).shifts[0];
  assert.equal(Date.parse(night.end)-Date.parse(night.start),8*3600000);
  assert.equal((await weekly(token,{...queuedWeek,mode:"now",repeat:1,requestId:crypto.randomUUID()})).status,409);
  assert.equal((await weekly(token,{...queuedWeek,week:(await weekRead(token,4)).week,repeat:1,mode:"now",requestId:crypto.randomUUID()})).status,409);
  const queuedAgain=(await weekRead(token,4)).plans[0];
  await ok(weekly(token,{op:"withdraw",id:queuedAgain.id}),"withdraw pending only");
  console.log("PASS private Thursday release, overnight shifts, repeat, conflict, withdrawal and idempotency");
  const issuer=await browser.newPage({viewport:{width:390,height:844}});
  issuer.setDefaultTimeout(9000);
  issuer.on("dialog",d=>d.accept());
  await issuer.goto(origin+"/platform/login",{waitUntil:"networkidle"});
  await issuer.locator("input[name=email]").fill(email);
  await issuer.locator("#portal-password").fill(password);
  await issuer.locator("button[type=submit]").last().click();
  await issuer.locator("[data-planner]").click();
  await issuer.locator("select[aria-label=الفندق]").selectOption(scopeIds.propertyId);
  await issuer.locator("[data-week-worker]").selectOption(cleaner.id);
  await issuer.locator("[data-preset='2']").click();
  await issuer.locator("[data-slot='2']").click();
  await issuer.getByLabel("توقيت النشر").selectOption("now");
  await capture(issuer,"planner-mobile.png");
  await issuer.locator("[data-publish-week]").click();
  await issuer.getByText("تم نشر الورديات المستحقة.").waitFor();
  await issuer.setViewportSize({width:1440,height:910});
  await issuer.locator("[data-weekly] details summary").click();
  await issuer.locator("[data-coverage]").getByText("07:00 – 24:00",{exact:true}).waitFor();
  await issuer.locator("[data-coverage]").scrollIntoViewIfNeeded();
  await capture(issuer,"planner-desktop.png");
  await issuer.evaluate(()=>window.scrollTo(0,0));
  await capture(issuer,"planner-overview.png");
  await issuer.locator("[data-weekly]").getByRole("button",{name:"المهام",exact:true}).click();
  await issuer.locator("[data-add-task] select").selectOption(cleaner.id);
  await issuer.locator("[name=task]").fill("Inspect linen schedule");
  await issuer.locator("[data-add-task] button").click();
  await issuer.getByText("تمت إضافة المهمة").waitFor();
  await issuer.getByText("العودة لمساحة العمل",{exact:true}).click();
  await issuer.setViewportSize({width:390,height:844});
  await issuer.locator("[data-team-time]").click();
  const workerRecord=issuer.locator("details").filter({hasText:"Isolated cleaner"}).first();
  await workerRecord.locator("summary").click();
  await workerRecord.locator("select").selectOption("8");
  await workerRecord.locator("[data-issue-pass]").click();
  const pin=await workerRecord.locator("code").innerText();
  assert.match(pin,/^[A-F0-9]{10}$/);
  await issuer.close();
  console.log("PASS mobile owner issues one-time individual code");
  assert.ok((await ok(attempt(m,pin),"wrong worker")).denied);
  assert.equal((await ok(team(cleanerToken,{op:"tick"}),"one shift")).items[0].singleHours,8);
  assert.notEqual((await team(cleanerToken,{op:"start",hours:12,code:pin,requestId:crypto.randomUUID()})).status,200);
  const flexStart={op:"start",hours:8,code:pin,requestId:crypto.randomUUID()};
  const [flex1,flex2]=await Promise.all([1,2].map(()=>ok(team(cleanerToken,flexStart),"single verified check in")));
  assert.ok(flex1.id);
  assert.equal(flex1.id,flex2.id);
  assert.ok((await ok(attempt(cleanerToken,pin),"used code")).denied);
  const onDuty=(await ok(team(cleanerToken,{op:"tick"}),"punch status")).items[0];
  assert.equal(onDuty.last.state,"online");
  assert.ok(onDuty.verifiedUntil);
  assert.ok(onDuty.shifts.find(s=>s.id===flex1.id).in);
  const setState={op:"set",expected:onDuty.last.id,state:"break"};
  const updates=await Promise.all([team(cleanerToken,setState),team(cleanerToken,{...setState,state:"bathroom"})]);
  assert.deepEqual(updates.map(r=>r.status).sort(),[200,409]);
  const branchTeam=(await ok(team(m,boardCommand),"manager board")).items;
  assert.ok(branchTeam.every(x=>x.property===scopeIds.propertyId));
  assert.equal(branchTeam.find(x=>x.worker===cleaner.id).periods.length,2);
  assert.ok((await ok(allTeam(token),"owner board")).items.some(x=>x.worker===cleaner.id));
  console.log("PASS owner-only issue, revoke, lockout, verified flex concurrency, identity and single use");
  const roomContext = await ok(roomWork({ op: "room", roomId }), "room context");
  assert.ok(roomContext.bookings.some((b) => b.id === reservationId && b.inHouse));
  assert.ok(roomContext.workers.some((w) => w.id === cleaner.id && w.kinds.includes("cleaning")));
  assert.ok(
    roomContext.workers.some(
      (w) => w.id === tech.id && w.kinds.includes("repair") && !w.kinds.includes("cleaning"),
    ),
  );
  assert.equal((await roomWork({ op: "room", roomId }, cleanerToken)).status, 403);
  // Isolated endpoints only: exercise worker selection, never send a push.
  const cleanerEndpoint = "https://fcm.googleapis.com/fcm/send/isolated-cleaner-142";
  const technicianEndpoint = "https://fcm.googleapis.com/fcm/send/isolated-technician-142";
  await sql`insert into hotel_private.push_devices(company_id,property_id,user_id,endpoint,booking_enabled,offer_enabled,hr_enabled,expires_at) values
    (${scopeIds.companyId},${scopeIds.propertyId},${cleaner.id},${cleanerEndpoint},false,false,true,now()+interval '1 day'),
    (${scopeIds.companyId},${scopeIds.propertyId},${tech.id},${technicianEndpoint},false,false,true,now()+interval '1 day')`;
  const taskCommand = {
    op: "assign",
    roomId,
    reservationId,
    workerId: cleaner.id,
    kind: "cleaning",
    instruction: "Deliver clean blanket",
    requestId: crypto.randomUUID(),
  };
  const dispatchResponses = await Promise.all([roomWork(taskCommand), roomWork(taskCommand)]);
  assert.equal(dispatchResponses[0].status, 200);
  assert.equal(dispatchResponses[1].status, 200);
  const assignment = await dispatchResponses[0].json();
  assert.deepEqual(await dispatchResponses[1].json(), assignment);
  const alert = await sql`select * from hotel_push_delivery.take_one()`;
  assert.equal(alert.length, 1);
  assert.equal(alert[0].endpoint, cleanerEndpoint);
  assert.equal((await sql`select * from hotel_push_delivery.take_one()`).length, 0);
  await sql`update hotel_private.push_devices set active=false where endpoint in (${cleanerEndpoint},${technicianEndpoint})`;
  console.log("PASS scoped room assignment push selection; no duplicate delivery");
  const mine = (await ok(roomWork({ op: "mine" }, cleanerToken), "my assigned task")).tasks[0];
  assert.equal(mine.id, assignment.id);
  assert.equal(mine.worker, "Isolated cleaner");
  const workerPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  workerPage.setDefaultTimeout(12000);
  await workerPage.goto(origin + "/staff/login", { waitUntil: "networkidle" });
  const endworker = await benchmark(workerPage, "worker");
  await workerPage.locator("input[name=branch]").fill("isolated-01");
  await workerPage.locator("input[name=email]").fill(cleaningEmail);
  await workerPage.locator("input[name=password]").fill(password);
  await workerPage.locator("form button[type=submit]").first().click();
  const taskFilter = workerPage.getByLabel("بحث في المهام").first();
  await taskFilter.fill("blanket");
  await workerPage.getByText("Deliver clean blanket", { exact: true }).first().waitFor();
  await endworker();
  await workerPage.locator("[data-team-clock] button[aria-expanded]").click();
  await workerPage.locator('[data-state-choice="field"]').click();
  await workerPage.locator("[data-team-clock] button[aria-expanded=false]").filter({hasText:"مهمة ميدانية"}).waitFor();
  await capture(workerPage,"team-worker.png");
  await workerPage.getByLabel("حالة المهمة").first().selectOption("inProgress");
  await workerPage.getByText("لا توجد نتائج مطابقة", { exact: true }).first().waitFor();
  await workerPage.getByLabel("حالة المهمة").first().selectOption("assigned");
  await workerPage.getByRole("button", { name: "وصلت / بدء المهمة" }).first().waitFor();
  await workerPage.locator("a[href='/my-week']").first().click();
  await workerPage.getByRole("button",{name:"الأسبوع القادم",exact:true}).click();
  await workerPage.locator("[data-ack]").click();
  await workerPage.getByText("من أمس",{exact:true}).waitFor();
  await workerPage.getByText("تم تأكيد الاطلاع").waitFor();
  assert.ok((await weekRead(token,1)).shifts.find(x=>x.worker===cleaner.id).seen);
  await capture(workerPage,"staff-week.png");
  await workerPage.locator("a[href='/my-tasks']").first().click();
  const ownTask=workerPage.locator("[data-action-card]").filter({hasText:"Inspect linen schedule"});
  await ownTask.locator("[data-finish-task]").click();
  await ownTask.locator("textarea").fill("Checklist signed");
  await ownTask.locator("[data-confirm-task]").click();
  await workerPage.getByText("تم تأكيد الإنجاز").waitFor();
  const completedAction=(await weekRead(token)).tasks.find(x=>x.title==="Inspect linen schedule");
  assert.ok(completedAction.done);
  assert.equal(completedAction.note,"Checklist signed");
  assert.ok(!(await weekRead(techToken)).tasks.some(x=>x.id===completedAction.id));
  assert.notEqual((await weekly(techToken,{op:"complete",source:"general",id:completedAction.id,version:1})).status,200);
  assert.ok(await workerPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await capture(workerPage,"staff-tasks.png");
  const ownLog={op:"assign",worker:cleaner.id,date:(await weekRead(cleanerToken)).today,title:"Overnight handover",requestId:crypto.randomUUID()};
  assert.notEqual((await weekly(cleanerToken,{...ownLog,worker:(await weekRead(techToken)).people[0].id})).status,200);
  await Promise.all([1,2].map(()=>ok(weekly(cleanerToken,ownLog),"log own work once")));
  const ownLogs=(await weekRead(token)).tasks.filter(x=>x.title===ownLog.title);
  assert.equal(ownLogs.length,1);
  assert.equal(ownLogs[0].personal,true);
  const finishOwn={op:"complete",source:"general",version:1,id:ownLogs[0].id};
  await ok(weekly(cleanerToken,finishOwn),"complete without note");
  assert.equal((await weekly(cleanerToken,{...finishOwn,note:"second"})).status,409);
  assert.equal((await weekRead(token)).tasks.find(x=>x.id===ownLogs[0].id).note,null);
  console.log("PASS mobile owner planner, employee receipt, assigned task, private note and completion");
  await ok(api("reservation/workforce",{...scopeIds,action:"punch",kind:"checkOut",shiftId:flex1.id,requestId:crypto.randomUUID()},cleanerToken),"flex check out");
  const clockedOut=(await ok(team(cleanerToken,{op:"tick"}),"after shift")).items[0];
  assert.equal(clockedOut.last.state,"offline");
  assert.ok(clockedOut.shifts.find(s=>s.id===flex1.id).out);
  await workerPage.close();
  console.log("PASS mobile worker login and assignment lookup by instruction and state");
  assert.equal((await roomWork({ op: "start", id: mine.id, version: mine.version })).status, 403);
  await ok(
    roomWork({ op: "start", id: mine.id, version: mine.version }, cleanerToken),
    "start assignment",
  );
  assert.equal(
    (await roomWork({ op: "complete", id: mine.id, version: mine.version }, cleanerToken)).status,
    409,
  );
  await ok(
    weekly(cleanerToken,{ op:"complete", source:"room", id:mine.id, version:mine.version+1, note:"Internal room checklist" }),
    "complete assignment",
  );
  const guestActivity = (
    await ok(
      api("customer/offers", { ...scopeIds, action: "guestRoomActivity" }, travelerToken),
      "guest room activity",
    )
  ).tasks;
  assert.equal((await weekRead(token)).tasks.find(x=>x.id===mine.id).note,"Internal room checklist");
  assert.ok(!JSON.stringify(guestActivity).includes("Internal room checklist"));
  assert.equal(guestActivity[0].status, "completed");
  assert.equal(guestActivity[0].instruction, taskCommand.instruction);
  assert.equal(
    (await api("customer/offers", { ...scopeIds, action: "guestRoomActivity" }, cleanerToken))
      .status,
    403,
  );
  assert.equal(
    (
      await ok(
        api(
          "customer/offers",
          { companyId: other.companyId, propertyId: hotel.propertyId, action: "guestRoomActivity" },
          travelerToken,
        ),
        "cross-tenant activity",
      )
    ).tasks.length,
    0,
  );
  console.log(
    "PASS room workflow, employee salary, concurrent dispatch, worker-only updates and isolated guest history",
  );
  const serviceApi = (command, who = token) =>
    api("customer/offers", { ...scopeIds, action: "guestService", command }, who);
  const supplyMenu = async (title, returnable) =>
    (
      await ok(
        serviceApi(
          { op: "menu", staff: true, title, kind: "supply", price: 0, cap: 5, returnable },
          m,
        ),
        "supply catalog",
      )
    ).id;
  const supplyTicket = async (item, qty) =>
    (
      await ok(
        serviceApi(
          {
            op: "request",
            staff: false,
            stay: reservationId,
            kind: "supply",
            item,
            qty,
            price: 0,
            currency: quote.currency,
            requestId: crypto.randomUUID(),
          },
          travelerToken,
        ),
        "guest supply request",
      )
    ).id;
  const center=(command,who=token)=>api("customer/offers",{...scopeIds,action:"stayCenter",command},who);
  const pulse=await ok(center({op:"pulse"}),"pulse");
  assert.equal(pulse.rooms[0].stay,reservationId);
  assert.equal(pulse.start,"00:00");
  assert.equal((await center({op:"pulse"},travelerToken)).status,403);
  const fileBefore=await ok(center({op:"file",stay:reservationId}),"file");
  const before={name:fileBefore.name,phone:fileBefore.phone};
  const edit={op:"correct",stay:reservationId,before,name:"Revised isolated guest",phone:"0500000001",reason:"Correct typing"};
  await ok(center(edit,m),"manager correction");
  assert.ok(!(await center(edit,m)).ok);
  const fileAfter=await ok(center({op:"file",stay:reservationId}),"corrected file");
  assert.equal(fileAfter.name,edit.name);
  assert.ok(fileAfter.events.some(x=>x.event==="correction"));
  await ok(center({...edit,before:{name:edit.name,phone:edit.phone},...before},m),"restore test data");
  await ok(center({op:"setDay",start:"06:00",reason:"Shift rollover"},m),"change service day");
  assert.equal((await ok(center({op:"pulse"}),"cutoff")).start,"06:00");
  await ok(center({op:"setDay",start:"00:00",reason:"Midnight"},m),"restore service day");
  const stayReport={op:"history",from:pulse.day,to:fileBefore.due,group:"day",offset:0};
  assert.ok((await ok(center(stayReport),"stay register")).rows.some(x=>x.id===reservationId));
  const basketLines=await Promise.all(["First","Second"].map(async title=>({kind:"supply",item:await supplyMenu(title,false),requestId:crypto.randomUUID(),qty:1,price:0})));
  const basket={op:"batch",staff:false,stay:reservationId,method:"cash",currency:quote.currency,note:"Isolated delivery",lines:basketLines};
  assert.ok(!(await center({...basket,lines:[basketLines[0],{...basketLines[1],price:5}]},travelerToken)).ok);
  assert.equal((await sql`select count(*)::int n from hotel_private.guest_tickets where request_id=${basketLines[0].requestId}`)[0].n,0);
  const batches=await Promise.all([1,2].map(()=>ok(center(basket,travelerToken),"atomic batch")));
  assert.equal(batches[0].tickets.length,2);
  assert.deepEqual(batches[0],batches[1]);
  assert.ok((await ok(center({...stayReport,op:"orders"}),"order history")).rows.length>=2);
  for (const x of batches[0].tickets)await ok(serviceApi({op:"cancel",staff:false,stay:reservationId,ticket:x.id},travelerToken),"cancel basket item");
  console.log("PASS stay pulse, history, corrections, cutoff, role denial, multi-item atomic rollback and concurrent retry");
  await selectDeskSection(page,"service","خدمة النزلاء والعهد");
  await page.getByText("طلب عدة أصناف معًا",{exact:true}).click();
  const cart=page.locator("details").filter({hasText:"طلب عدة أصناف معًا"}).first();
  for(const l of basketLines)await cart.locator('input[name="'+l.item+'"]').fill("1");
  const sentBatch=page.waitForResponse(r=>r.url().endsWith("/api/customer/offers")&&r.request().postDataJSON()?.command?.op==="batch");
  await button("مراجعة الأصناف وتأكيدها").click();
  const sentCart=await sentBatch;
  assert.equal(sentCart.status(),200);
  assert.equal((await sentCart.json()).tickets.length,2);
  console.log("PASS staff multi-item issue from mobile service form");
  await selectDeskSection(page,"center","مركز الإقامات");
  await button("سجل الطلبات").click();
  await button("عرض السجل").click();
  await button("ملف الإقامة").first().click();
  await page.getByText("تصحيح",{exact:true}).first().waitFor();
  await capture(page,"stay-file.png");
  await page.keyboard.press("Escape");
  await button("ملف الإقامة").first().waitFor();
  await button("سجل المغادرة").click();
  await page.locator('input[type="date"]').last().fill(fileBefore.due);
  await button("عرض السجل").click();
  await button("ملف الإقامة").first().waitFor();
  const downloaded=page.waitForEvent("download");
  await button("CSV").click();
  assert.equal((await downloaded).suggestedFilename(),"hotel-register.csv");
  await button("ملف الإقامة").first().scrollIntoViewIfNeeded();
  await capture(page,"departures.png");
  await selectDeskSection(page,"list","الحجوزات");
  console.log("PASS browser service order history, stay detail and departure CSV");
  const capped = (await ok(serviceApi({op:"menu",staff:true,title:"Isolated limits",kind:"supply",price:0,cap:9,orderCap:2,dayCap:2,returnable:false},m),"request and day limits")).id;
  const over=await supplyTicket(capped,3);
  const cancelSupply=async ticket=>ok(serviceApi({op:"cancel",staff:false,stay:reservationId,ticket},travelerToken),"cancel supply");
  const watch=async()=> (await ok(reception({action:"list"}),"stay watch")).items.find(x=>x.reservation_id===reservationId);
  assert.equal((await watch()).approvals,1);
  assert.equal((await record("checkOut")).status,409);
  await cancelSupply(over);
  const limitPair=await Promise.all([supplyTicket(capped,2),supplyTicket(capped,1)]);
  const held=await watch();
  assert.equal(held.approvals,1);
  assert.equal(held.open_orders,2);
  assert.ok(Date.parse(held.expected_at)>0 && Date.parse(held.oldest_order)>0);
  const catalog=await ok(serviceApi({op:"view",staff:true}),"view limit settings");
  assert.equal(catalog.menu.find(x=>x.id===capped).dayCap,2);
  await button("استقبال النزيل").click();
  await button("مراجعة تسجيل المغادرة").click();
  await page.getByText(/طلبات مفتوحة: 2/).waitFor();
  await page.getByText(/أغلق طلبات الكوفي/).waitFor();
  assert.ok(await button("تأكيد التسجيل").isDisabled());
  await capture(page,"departure-blocked.png");
  await button("إغلاق ومراجعة القائمة").click();
  await button("رجوع للحجوزات").click();
  for(const ticket of limitPair) await cancelSupply(ticket);
  assert.equal((await watch()).open_orders,0);
  console.log("PASS departure alerts, checkout guard, daily limits under contention and guest cancellation");
  const consumableItem = await supplyMenu("Isolated tissues", false);
  const tissueTicket = await supplyTicket(consumableItem, 2);
  assert.ok(
    (await ok(roomWork({ op: "room", roomId }), "room supply choices")).supplyRequests.some(
      (x) => x.id === tissueTicket && x.qty === 2,
    ),
  );
  const deliveryCommand = {
    op: "assign",
    roomId,
    reservationId,
    workerId: cleaner.id,
    kind: "delivery",
    instruction: "Deliver tissues",
    ticketId: tissueTicket,
    requestId: crypto.randomUUID(),
  };
  const deliveryPair = await Promise.all(
    [1, 2].map(() => ok(roomWork(deliveryCommand), "linked supply dispatch")),
  );
  assert.deepEqual(deliveryPair[0], deliveryPair[1]);
  assert.equal(
    (await serviceApi({ op: "issue", staff: true, stay: reservationId, ticket: tissueTicket }))
      .status,
    409,
  );
  assert.equal(
    (await roomWork({ ...deliveryCommand, requestId: crypto.randomUUID() })).status,
    409,
  );
  await ok(roomWork({ op: "cancel", id: deliveryPair[0].id, version: 1 }), "cancel linked supply");
  assert.equal(
    (await sql`select state from hotel_private.guest_tickets where id=${tissueTicket}`)[0].state,
    "open",
  );
  const deliveredJob = await ok(
    roomWork({ ...deliveryCommand, requestId: crypto.randomUUID() }),
    "reassign supply",
  );
  await ok(
    roomWork({ op: "start", id: deliveredJob.id, version: 1 }, cleanerToken),
    "start supply delivery",
  );
  await ok(
    roomWork({ op: "complete", id: deliveredJob.id, version: 2 }, cleanerToken),
    "confirm supply delivery",
  );
  assert.equal(
    (await roomWork({ op: "complete", id: deliveredJob.id, version: 2 }, cleanerToken)).status,
    409,
  );
  assert.equal(
    (await sql`select state from hotel_private.guest_tickets where id=${tissueTicket}`)[0].state,
    "done",
  );
  const source =
    await sql`select qty from hotel_private.guest_consumption_events where ticket=${tissueTicket}`;
  assert.deepEqual(
    source.map((x) => x.qty),
    [2],
  );
  assert.equal(
    (
      await sql`select count(*)::int as n from hotel_private.pi07_requests where guest_ticket=${tissueTicket}`
    )[0].n,
    0,
  );
  for(const group of ["hour","day","month"])assert.ok((await ok(center({...stayReport,op:"consumption",group},m),"consumption stayReport")).rows.some(x=>x.title==="Isolated tissues"&&x.qty===2));
  console.log("PASS hourly daily and monthly consumption reports from issued items");
  const blanketItem = await supplyMenu("Isolated accountable blanket", true);
  const blanketTicket = await supplyTicket(blanketItem, 1);
  const blanketJob = await ok(
    roomWork({
      ...deliveryCommand,
      ticketId: blanketTicket,
      instruction: "Deliver accountable blanket",
      requestId: crypto.randomUUID(),
    }),
    "returnable delivery",
  );
  await ok(
    roomWork({ op: "start", id: blanketJob.id, version: 1 }, cleanerToken),
    "start returnable",
  );
  await ok(
    roomWork({ op: "complete", id: blanketJob.id, version: 2 }, cleanerToken),
    "finish returnable",
  );
  assert.equal(
    (
      await sql`select count(*)::int as n from hotel_private.guest_consumption_events where ticket=${blanketTicket}`
    )[0].n,
    0,
  );
  await ok(
    serviceApi({ op: "return", staff: true, stay: reservationId, ticket: blanketTicket, qty: 1 }),
    "return accountable blanket",
  );
  console.log(
    "PASS linked room supplies, duplicate rejection, cancellation/reassignment, consumable ledger source and returnable custody",
  );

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
  await button("التحصيل ورابط العميل").click();
  await page.locator("input[name=opening]").fill("0");
  await button("فتح وردية الصندوق").click();
  await page.locator("input[name=opening]").waitFor({ state: "detached" });
  await button("كاش").click();
  await button("مراجعة الدفعة").click();
  const postedCash = page.waitForRequest(
    (r) => r.url().endsWith("/api/workspace") && r.postDataJSON()?.command?.op === "collect",
  );
  await button("تأكيد استلام المبلغ").click();
  await page.getByText("تم السداد بالكامل", { exact: true }).waitFor();
  assert.equal(await button("مراجعة الدفعة").count(), 0);
  const sent = (await postedCash).postDataJSON().command;
  const payment = await ok(cashier(sent), "payment retry");
  assert.equal(payment.receipts.length, 1);
  assert.equal(payment.receipts[0].id, payment.entryId);
  await button("رجوع للحجوزات").click();
  console.log("PASS browser shift, cash receipt, retry and fully paid state");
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
  await selectManagementSection(page,"inbox","مركز المتابعة");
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
  assert.equal((await ok(cashier({ op: "access" }, staff), "not reception")).reception, false);
  assert.equal((await cashier({ op: "balance", reservationId }, staff)).status, 403);
  assert.equal((await lookup(staff)).status, 403);
  assert.deepEqual(await ok(guestProfile({ op: "read" }, guest), "unlinked guest"), {
    linked: false,
  });
  assert.equal((await guestProfile(saveProfile, guest)).status, 403);
  await sql`insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) select company_id,property_id,id,${employee.id},'frontDesk' from public.hotel_departments where property_id=${scope.property_id} and code='frontOffice'`;
  assert.equal((await ok(cashier({ op: "access" }, staff), "reception")).reception, true);
  await ok(team(m,{op:"policy",hours:8}),"enable flex");
  const scheduled=await ok(api("reservation/workforce",{action:"publish",...scopeIds,workerId:employee.id,startsAt:new Date(Date.now()-120000).toISOString(),endsAt:new Date(Date.now()+3600000).toISOString(),requestId:crypto.randomUUID(),reason:"Isolated attendance"},m),"schedule");
  assert.notEqual((await api("reservation/workforce",{...scopeIds,action:"punch",kind:"checkIn",shiftId:scheduled.id,requestId:crypto.randomUUID()},staff)).status,200);
  const statusFor=async(who,state)=>{
    const last=(await ok(team(who,{op:"tick"}),"current state")).items[0].last;
    return ok(team(who,{op:"set",state,expected:last.id}),state)
  };
  const chat = (who, command) => api("customer/offers", { action: "concierge", command }, who);
  for (const [channel, recipient] of [
    ["desk", staff],
    ["manager", m],
    ["owner", token],
    ["complaint", token],
  ]) {
    const send = {
      op: "send",
      channel,
      property: channel === "owner" ? undefined : scopeIds.propertyId,
      body: "Guest question",
      nonce: crypto.randomUUID(),
    };
    const [first, duplicate] = await Promise.all([chat(guest, send), chat(guest, send)]);
    const thread = (await ok(first, "start " + channel)).id;
    assert.equal((await ok(duplicate, "duplicate")).id, thread);
    const read = { op: "read", thread };
    if(channel==="desk"||channel==="manager"){
      assert.equal((await chat(recipient,read)).status,403);
      if(channel==="desk"){
        const code=await issue(employee.id);
        const agent=await browser.newPage({viewport:{width:390,height:844}});
        agent.setDefaultTimeout(9000);
        agent.on("dialog",d=>d.accept());
        await agent.goto(origin+"/staff/login",{waitUntil:"networkidle"});
        await agent.locator("input[name=branch]").fill("isolated-01");
        await agent.locator("input[name=email]").fill(employee.email);
        await agent.locator("input[name=password]").fill(password);
        await agent.locator("form button[type=submit]").first().click();
        await agent.locator("[data-duty-input]").waitFor();
        await agent.waitForFunction(()=>{const input=document.querySelector("[data-duty-input]");if(!input)return false;const box=input.getBoundingClientRect();return box.top>=50&&box.bottom<=innerHeight&&document.activeElement===input;});
        await capture(agent,"staff-code.png");
        assert.equal(await agent.getByRole("button",{name:"رسائل النزلاء",exact:true}).count(),0);
        await agent.locator("[data-duty-input]").fill(code);
        await agent.locator("[data-punch]").click();
        await agent.getByRole("button",{name:/رسائل النزلاء/}).waitFor();
        await agent.locator("[data-team-clock] button[aria-expanded]").click();
        assert.equal(await agent.locator("[data-state-choice]").count(),7);
        await capture(agent,"staff-seven.png");
        await agent.locator('[data-state-choice="bathroom"]').click();
        await agent.locator("[data-team-clock] button[aria-expanded=false]").filter({hasText:"حمام"}).waitFor();
        assert.equal(await agent.getByRole("button",{name:/رسائل النزلاء/}).count(),0);
        await agent.close();
        console.log("PASS mobile verified check-in opens chat, seven choices, bathroom pauses chat");
      }else assert.ok((await ok(attempt(m,await issue(reviewer.id)),"manager verified")).id);
      for(const state of ["break","meeting","training","offline","bathroom","field"]){
        await statusFor(recipient,state);
        assert.equal((await chat(recipient,read)).status,403);
        assert.equal((await ok(chat(recipient,{op:"alerts"}),"paused alerts")).unread,0);
        assert.equal((await ok(chat(recipient,{op:"list"}),"paused inbox")).threads.length,0);
        assert.equal((await chat(recipient,{op:"send",thread,body:"blocked",nonce:crypto.randomUUID()})).status,403);
      }
      await statusFor(recipient,"online");
      console.log("PASS queue until verified, six paused states, resume",channel);
    }
    assert.equal((await ok(chat(recipient, read), "read " + channel)).messages.length, 1);
    const msg = (await ok(chat(recipient, read), "read latest")).messages[0].id;
    assert.ok((await ok(chat(recipient, { op: "alerts" }), "alert")).unread > 0);
    await ok(chat(recipient, { op: "seen", thread, message: msg }), "read receipt");
    await ok(chat(recipient, { op: "typing", thread }), "typing");
    const status = await ok(chat(guest, read), "visible status");
    assert.equal(status.seen, msg);
    assert.equal(status.typing, true);
    for (const op of ["seen", "typing", "file"])
      assert.equal(
        (await chat(travelerToken, { op, thread, ...(op === "typing" ? {} : { message: msg }) }))
          .status,
        403,
      );
    for (const outsider of [
      travelerToken,
      cleanerToken,
      ...(channel !== "desk" ? [staff] : []),
      ...(channel === "complaint" || channel === "owner" ? [m] : [token]),
    ]) {
      assert.equal((await chat(outsider, read)).status, 403);
      assert.ok(
        !(await ok(chat(outsider, { op: "list" }), "isolated inbox")).threads.some(
          (x) => x.id === thread,
        ),
      );
    }
    await ok(
      chat(recipient, { op: "send", thread, body: "Staff response", nonce: crypto.randomUUID() }),
      "answer",
    );
    assert.equal(
      (await ok(chat(guest, read), "guest reads reply")).messages[1].text,
      "Staff response",
    );
    if(channel==="desk"){
      await sql`update hotel_private.team_intervals set seen=seen-interval '100 seconds',began=began-interval '100 seconds',until_at=now()-interval '10 seconds' where worker_id=${employee.id} and until_at>now()`;
      assert.equal((await chat(staff,read)).status,403);
      await ok(api("reservation/workforce",{...scopeIds,action:"punch",kind:"checkOut",shiftId:scheduled.id,requestId:crypto.randomUUID()},staff),"scheduled checkout");
      assert.equal((await chat(staff,read)).status,403);
      assert.notEqual((await team(staff,{op:"set",state:"online",expected:crypto.randomUUID()})).status,200);
    }
    if (channel === "owner") {
      const samples = await page.evaluate(async () => {
        const canvas = document.createElement("canvas");
        const ctx = new AudioContext();
        const dest = ctx.createMediaStreamDestination();
        const rec = new MediaRecorder(dest.stream, { mimeType: "audio/webm" });
        const audio = await new Promise((resolve) => {
          rec.ondataavailable = (e) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result.split(",")[1]);
            r.readAsDataURL(e.data);
          };
          rec.start();
          setTimeout(() => rec.stop(), 350);
        });
        await ctx.close();
        return [
          { mime: "image/webp", data: canvas.toDataURL("image/webp").split(",")[1] },
          { mime: "audio/webm", data: audio },
        ];
      });
      for (const file of samples) {
        const entry = await ok(
          chat(guest, { op: "send", thread, body: "Attachment", nonce: crypto.randomUUID(), file }),
          "private media",
        );
        const message = entry.messages.at(-1).id;
        assert.deepEqual(
          await ok(chat(recipient, { op: "file", thread, message }), "download"),
          file,
        );
        assert.equal((await chat(staff, { op: "file", thread, message })).status, 403);
      }
      assert.ok(
        !(
          await chat(guest, {
            op: "send",
            thread,
            body: "bad",
            nonce: crypto.randomUUID(),
            file: { mime: "image/webp", data: "A".repeat(44) },
          })
        ).ok,
      );
      console.log("PASS private WebP and WebM round trips, unauthorized downloads, invalid media");
    }
  }
  console.log("PASS read receipts, typing, notifications and isolation");
  console.log("PASS four private channels, user isolation, concurrent retries and replies");
  assert.equal((await ok(lookup(staff), "reception profile lookup"))[0].name, saveProfile.name);
  const staffDesk = (command) => rpc({ action: "roomDesk", ...scopeIds, command }, staff);
  assert.equal((await staffDesk({ ...terms, op: "publishRate" })).status, 403);
  const bookingDates = { ...stay, arrival: day(8), departure: day(10) };
  const offer = (
    await ok(staffDesk({ ...bookingDates, op: "search", typeId }), "staff availability")
  ).offers[0];
  const second = (
    await ok(
      staffDesk({
        ...bookingDates,
        op: "book",
        roomId: offer.roomId,
        planId: offer.planId,
        requestId: crypto.randomUUID(),
        guest: "Isolated second",
        phone: "0500000001",
        source: "phone",
        initial: "confirmed",
        total: offer.quote.totalMinor,
      }),
      "staff booking",
    )
  ).id;
  const staffInvite = await ok(
    cashier({ op: "invite", reservationId: second, email: "staff-booking@example.invalid" }, staff),
    "reception guest invitation",
  );
  assert.equal(staffInvite.code.length, 64);
  assert.notEqual(
    (
      await cashier(
        { op: "invite", reservationId: second, email: "different@example.invalid" },
        staff,
      )
    ).status,
    200,
  );
  const shiftId = crypto.randomUUID();
  await ok(
    api(
      "customer/offers",
      {
        ...scopeIds,
        action: "operationalFinance",
        command: { op: "openShift", requestId: shiftId, amountMinor: 0 },
      },
      staff,
    ),
    "open employee drawer",
  );
  const partialCard = {
    op: "collect",
    reservationId: second,
    requestId: crypto.randomUUID(),
    shiftId,
    amountMinor: 5000,
    currency: quote.currency,
    expectedDue: 20000,
    method: "externalCard",
    network: "mada",
    reference: crypto.randomUUID(),
  };
  const pair = await Promise.all([1, 2].map(() => ok(cashier(partialCard, staff), "same payment")));
  assert.equal(pair[0].entryId, pair[1].entryId);
  assert.equal(pair[0].summary.dueMinor, 15000);
  assert.equal(pair[0].receipts[0].network, "mada");
  assert.equal(
    (
      await cashier(
        { ...partialCard, requestId: crypto.randomUUID(), reference: crypto.randomUUID() },
        staff,
      )
    ).status,
    409,
  );
  const finalCard = {
    ...partialCard,
    network: "visa",
    expectedDue: 15000,
    amountMinor: 15000,
    requestId: crypto.randomUUID(),
    reference: crypto.randomUUID(),
  };
  const paid = await ok(cashier(finalCard, staff), "visa");
  assert.equal(paid.summary.dueMinor, 0);
  assert.equal(paid.receipts.length, 2);
  assert.equal(
    (await cashier({ ...finalCard, requestId: crypto.randomUUID() }, staff)).status,
    409,
  );
  console.log(
    "PASS receptionist booking, granular rights, concurrent Mada retry, stale balance rejection and Visa completion",
  );
  console.log("PASS employee self-service and guest services with management access denied");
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
  await selectManagementSection(page,"operations","تشغيل الفندق");
  await page.getByRole("button", { name: "الحجوزات الجماعية", exact: true }).click();
  await page.getByRole("button", { name: "تحميل سجل المجموعات" }).click();
  await page.getByText("Isolated group", { exact: true }).first().waitFor();
  console.log("PASS corporate group, independent finance login, payer and partial collection");
  await page.setViewportSize({ width: 1280, height: 900 });
  const reportingMenu=page.locator(".work-portal-centers");
  if(await reportingMenu.isVisible() && await reportingMenu.getAttribute("open")===null) await reportingMenu.locator("summary").click();
  for (const [path, title] of [
    ["finance", "الحسابات والتشغيل المالي"],
    ["reports", /تقارير الإيرادات والمصروفات|نتائج التشغيل/],
    ["cashier-shift", "شيفت التحصيل"],
    ["folios", "حساب النزيل والخدمات الإضافية"],
  ]) {
    await page
      .locator('a[href="/' + path + '"]')
      .first()
      .click();
    await page.getByText(title, { exact: true }).first().waitFor();
    assert.equal(await button("فتح وردية الصندوق").count(), 0);
    console.log("PASS finance route", path);
  }
  await page.locator('select:has(option[value="' + second + '"])').selectOption(second);
  await page.getByText("تم السداد بالكامل", { exact: true }).waitFor();
  for (const [role, address] of [
    ["management", manager],
    ["staff", employee.email],
    ["guest", firstProfile.email],
  ]) {
    console.log("Checking mobile", role);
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
        (role === "guest" ? "?" + new URLSearchParams(scopeIds) + "#signup" : ""),
      { waitUntil: "networkidle" },
    );
    if (role === "management")
      await portal.locator('select:has(option[value="staff"])').selectOption("staff");
    if (role === "guest") {
      await portal.locator("#signup input[type=checkbox]").check();
      await portal.locator("#signup input[name=reservationId]").waitFor();
      await portal.locator("#signup summary").click();
    }
    if (role !== "guest") await portal.locator("input[name=branch]").fill("isolated-01");
    const entry = portal.locator("form:has(input[name=email]):visible").first();
    await entry.locator("[name=email]").fill(address);
    await entry.locator("[name=password]").fill(password);
    const logged = portal.waitForResponse((r) => r.url().endsWith("/api/auth/login"));
    await entry.locator("button[type=submit]").click();
    const loginResponse = await logged;
    const loginPayload = await loginResponse.json().catch(() => null);
    assert.equal(loginResponse.status(), 200, role + ": " + JSON.stringify(loginPayload));
    if (role === "guest") {
      await portal.getByRole("link", { name: "إقامتي", exact: true }).click();
      await portal.locator("#guest-stay").waitFor();
      await portal.getByText("Deliver clean blanket", { exact: true }).waitFor();
      await portal.getByRole("link", { name: "ملفي الشخصي" }).click();
      const saved = portal.locator("#guest-profile");
      await saved.locator("[name=name]").waitFor();
      assert.equal(await saved.locator("[name=name]").inputValue(), saveProfile.name);
      await saved.locator("[name=share]").uncheck();
      await saved.getByRole("button", { name: "حفظ بياناتي" }).click();
      await saved.getByText("تم حفظ بياناتك للحجوزات القادمة.").waitFor();
      assert.deepEqual(await ok(lookup(staff), "share withdrawn"), []);
    }
    if (role === "staff")
      await portal.getByRole("button", { name: "تغيير الفندق أو وضع العمل" }).waitFor();
    if (role === "staff") {
      await portal.locator(".hotel-desk-nav").waitFor();
      assert.equal(await portal.locator(".hotel-desk-nav-picker option[value=rates]").count(), 0);
      assert.equal(await portal.locator(".hotel-desk-nav-picker option[value=list]").count(), 1);
      const endreception = await benchmark(portal, "reception");
      await selectDeskSection(portal,"book","حجز جديد");
      const searchForm = portal.locator('form[data-op="search"]');
      await searchForm.locator("[name=typeId]").selectOption(typeId);
      await searchForm.locator("[name=arrival]").fill(day(8));
      await searchForm.locator("[name=departure]").fill(day(10));
      await searchForm.locator("button").click();
      await portal.getByRole("button", { name: "اختيار", exact: true }).first().click();
      const book = portal.locator('form[data-op="book"]');
      await book.locator("[name=phone]").fill(saveProfile.phone);
      await book.getByRole("button", { name: "بحث عن نزيل سابق" }).click();
      await book.getByRole("button", { name: /Returning traveler/ }).click();
      assert.equal(await book.locator("[name=guest]").inputValue(), saveProfile.name);
      await endreception();
      console.log("PASS mobile returning guest selection");
    }
    if (role === "management") {
      const endmanagement = await benchmark(portal, "management");
      await selectManagementSection(portal,"desk","الغرف والحجوزات");
      await portal.locator(".hotel-desk-nav-picker option[value=book]").waitFor({state:"attached"});
      await endmanagement();
      await portal.getByRole("link",{name:"حضور الفريق",exact:true}).click();
      await portal.getByText("Isolated cleaner",{exact:true}).first().waitFor();
      await portal.locator("summary").filter({hasText:"Isolated cleaner"}).first().click();
      await portal.getByText(/مهام الغرف المكتملة/).first().waitFor();
      const taskRow=(await ok(allTeam(token),"owner room metrics")).items.find(x=>x.worker===cleaner.id);
      assert.ok(taskRow.completed>0&&taskRow.avgSeconds>=0);
      await capture(portal,"team-mobile.png");
      await portal.getByText("العودة للإدارة",{exact:true}).click();
      console.log("PASS mobile management staff timeline, real completed room tasks and return");
    }
    await portal.waitForLoadState("networkidle");
    assert.deepEqual(failed, []);
    assert.ok(
      await portal.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "Authenticated portal horizontal overflow: " + role,
    );
    await capture(portal, role + "-mobile-workspace.png");
    // Keep contexts alive until all concurrent dashboard requests complete.
    console.log("PASS mobile browser", role);
  }
  await ok(
    rpc({ action: "platformRevoke", ...scopeIds, userId: reviewer.id, reason: "End of review" }),
    "revoke",
  );
  assert.equal((await review({ op: "catalog" })).status, 401);
  console.log("PASS grant revocation on active session");
  const profileNow = await ok(guestProfile({ op: "read" }), "current profile before new booking");
  assert.equal(profileNow.autoLink, false);
  const guestBooking = async (start, end) => {
    const dates = { ...stay, arrival: day(start), departure: day(end) };
    const item = (
      await ok(staffDesk({ ...dates, op: "search", typeId }), "returning stay availability")
    ).offers[0];
    assert.ok(item);
    return (
      await ok(
        staffDesk({
          ...dates,
          op: "book",
          roomId: item.roomId,
          planId: item.planId,
          requestId: crypto.randomUUID(),
          guest: saveProfile.name,
          phone: saveProfile.phone,
          source: "phone",
          initial: "confirmed",
          total: item.quote.totalMinor,
        }),
        "book returning guest",
      )
    ).id;
  };
  const beforeConsent = await guestBooking(20, 21);
  const linkCommand = (id, email = address) => ({ op: "linkExisting", reservationId: id, email });
  assert.deepEqual(await ok(cashier(linkCommand(beforeConsent), staff), "no consent"), {
    linked: false,
  });
  const optedIn = await ok(
    guestProfile({ ...saveProfile, share: false, autoLink: true, revision: profileNow.revision }),
    "opt in",
  );
  assert.equal(optedIn.autoLink, true);
  assert.deepEqual(await ok(cashier(linkCommand(beforeConsent), staff), "no historical backfill"), {
    linked: false,
  });
  const futureBooking = await guestBooking(22, 23);
  assert.deepEqual(
    await ok(
      cashier(linkCommand(futureBooking, "wrong@example.invalid"), staff),
      "wrong verified email",
    ),
    { linked: false },
  );
  assert.equal((await cashier(linkCommand(futureBooking), cleanerToken)).status, 403);
  assert.equal((await cashier(linkCommand(futureBooking), travelerToken)).status, 403);
  const returningLinked = await Promise.all(
    [1, 2].map(() => ok(cashier(linkCommand(futureBooking), staff), "returning link")),
  );
  assert.deepEqual(returningLinked, [{ linked: true }, { linked: true }]);
  assert.equal(
    (
      await sql`select count(*)::int as n from hotel_private.guest_returning_link_events where reservation_id=${futureBooking}`
    )[0].n,
    1,
  );
  assert.equal(
    (await ok(guestProfile({ op: "read" }), "linked guest profile")).bookings,
    profileNow.bookings + 1,
  );
  const withdrew = await ok(
    guestProfile({ ...saveProfile, share: false, autoLink: false, revision: optedIn.revision }),
    "withdraw consent",
  );
  assert.equal(withdrew.autoLink, false);
  const afterWithdrawal = await guestBooking(24, 25);
  assert.deepEqual(await ok(cashier(linkCommand(afterWithdrawal), staff), "withdrawn consent"), {
    linked: false,
  });
  console.log(
    "PASS returning guest consent, email and portal checks, historical exclusion, concurrent retry and withdrawal",
  );
  // Offboard a scoped ordinary + limited employee, keeping another tenant's access intact.
  const departureUsername = "worker" + secret().slice(0, 12);
  const departureEmail = departureUsername + "@staff.hotel-saas.invalid";
  const [departing] =
    await sql`insert into auth.users(email,encrypted_password,email_confirmed_at) values(${departureEmail},${await hash(password, 10)},now()) returning id,email`;
  const [provisioned] =
    await sql`select hotel_private.provision_staff_account(${actorForProvision.user_id}::uuid,${departing.id}::uuid,${departureUsername},${scopeIds.companyId}::uuid,${scopeIds.propertyId}::uuid,'general','employee','Isolated service worker') as result`;
  assert.equal(provisioned.result.role, "employee");
  const generalKinds = (
    await ok(roomWork({ op: "room", roomId }), "general worker task types")
  ).workers.find((x) => x.id === departing.id).kinds;
  assert.deepEqual(generalKinds, ["delivery", "other"]);
  await sql`insert into public.hotel_memberships(company_id,user_id) values(${other.companyId},${departing.id})`;
  await sql`insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values(${other.companyId},${hotel.propertyId},${departing.id},'employee',${departing.id})`;
  await sql`insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role)
    select company_id,property_id,id,${departing.id},'frontDesk' from public.hotel_departments where property_id=${scopeIds.propertyId} and code='frontOffice'`;
  const departingLogin = {
    email: departing.email,
    password,
    portal: "staff",
    branch: "isolated-01",
  };
  const departingToken = (await ok(api("auth/login", departingLogin), "worker before departure"))
    .accessToken;
  const elsewhere = (
    await ok(
      api("auth/login", { ...departingLogin, branch: "other" }),
      "other hotel before departure",
    )
  ).accessToken;
  await ok(
    employeeRecords({
      op: "save",
      workerId: departing.id,
      name: "Isolated departing employee",
      monthlyMinor: 310000,
      version: 0,
    }),
    "employee salary before departure",
  );
  const command = {
    op: "deactivate",
    workerId: departing.id,
    reason: "Isolated departure",
    requestId: crypto.randomUUID(),
  };
  assert.equal((await employeeRecords(command, departingToken)).status, 403);
  const drawer = (c) =>
    api(
      "customer/offers",
      { ...scopeIds, action: "operationalFinance", command: c },
      departingToken,
    );
  const drawerId = crypto.randomUUID();
  await ok(drawer({ op: "openShift", requestId: drawerId, amountMinor: 0 }), "departure drawer");
  assert.equal(
    (await ok(employeeRecords({ op: "read" }), "blocked drawer")).items.find(
      (x) => x.id === departing.id,
    ).departureBlocker,
    "drawer",
  );
  assert.equal((await employeeRecords(command)).status, 409);
  await ok(
    drawer({
      op: "closeShift",
      requestId: crypto.randomUUID(),
      shiftId: drawerId,
      amountMinor: 0,
      reason: "Closed",
    }),
    "close departure drawer",
  );
  // Isolated Vault stub and fake provider endpoint; never present in production.
  await sql`create schema vault`;
  await sql`create table vault.decrypted_secrets(id uuid primary key,decrypted_secret text not null)`;
  const isolatedVault = crypto.randomUUID(),
    publicKey = "B" + "A".repeat(86);
  await sql`insert into vault.decrypted_secrets values(${isolatedVault},'{}')`;
  await sql`insert into hotel_private.room_push_settings(public_key,vault_secret_id,contact,enabled) values(${publicKey},${isolatedVault},'https://example.invalid',true)`;
  const pushApi = (action, extra = {}, who = departingToken) =>
    api("customer/push", { ...scopeIds, action, ...extra }, who);
  assert.equal((await ok(pushApi("hrConfig"), "worker push config")).publicKey, publicKey);
  const endpoint = "https://fcm.googleapis.com/fcm/send/isolated-test-only";
  await ok(pushApi("hrRegister", { endpoint }), "worker device registration");
  assert.equal(
    (
      await sql`select has_function_privilege('authenticated','public.hotel_claim_room_push(uuid,uuid,uuid,uuid)','execute') as allowed`
    )[0].allowed,
    false,
  );
  const handoff = await ok(
    roomWork({
      op: "assign",
      roomId,
      reservationId: null,
      workerId: departing.id,
      kind: "other",
      instruction: "Isolated handoff",
      requestId: crypto.randomUUID(),
    }),
    "pending room task",
  );
  assert.equal(
    (await ok(employeeRecords({ op: "read" }), "blocked task")).items.find(
      (x) => x.id === departing.id,
    ).departureBlocker,
    "roomTasks",
  );
  assert.equal((await employeeRecords(command)).status, 409);
  const [sender] =
    await sql`select assigned_by from hotel_private.room_service_jobs where id=${handoff.id}`;
  const claim = (actor) =>
    sql`select public.hotel_claim_room_push(${scopeIds.companyId},${scopeIds.propertyId},${handoff.id},${actor}) as payload`;
  assert.equal((await claim(departing.id))[0].payload.attempts.length, 0);
  const claims = await Promise.all([claim(sender.assigned_by), claim(sender.assigned_by)]);
  const pushAttempts = claims.flatMap((x) => x[0].payload.attempts);
  assert.equal(pushAttempts.length, 1);
  assert.equal(pushAttempts[0].endpoint, endpoint);
  assert.equal(
    (
      await sql`select public.hotel_finish_room_push(${scopeIds.companyId},${scopeIds.propertyId},${handoff.id},${sender.assigned_by},${pushAttempts[0].id},'accepted') as ok`
    )[0].ok,
    true,
  );
  assert.equal((await claim(sender.assigned_by))[0].payload.attempts.length, 0);
  console.log(
    "PASS scoped push registration, service-only claim, wrong sender denial, concurrent deduplication and recorded outcome",
  );
  await ok(roomWork({ op: "cancel", id: handoff.id, version: 1 }), "cancel pending task");
  const departureResults = await Promise.all(
    [1, 2].map(() => ok(employeeRecords(command), "same scoped departure")),
  );
  for (const result of departureResults) {
    const item = result.items.find((x) => x.id === departing.id);
    assert.equal(item.active, false);
    assert.equal(item.monthlyMinor, 310000);
  }
  assert.equal(
    (
      await sql`select count(*)::int as n from hotel_private.staff_departure_limited_grants where request_id=${command.requestId}`
    )[0].n,
    1,
  );
  assert.ok([401, 403].includes((await roomWork({ op: "mine" }, departingToken)).status));
  assert.equal((await api("auth/login", departingLogin)).status, 403);
  await ok(
    api(
      "customer/offers",
      {
        companyId: other.companyId,
        propertyId: hotel.propertyId,
        action: "roomWork",
        command: { op: "mine" },
      },
      elsewhere,
    ),
    "unaffected other tenant",
  );
  assert.ok(
    !(await ok(roomWork({ op: "room", roomId }), "workers after departure")).workers.some(
      (x) => x.id === departing.id,
    ),
  );
  console.log(
    "PASS scoped employee offboarding, drawer/task blockers, concurrent replay, salary retention and other-hotel access",
  );
  const restore = {
    op: "reactivate",
    workerId: departing.id,
    requestId: crypto.randomUUID(),
    role: "employee",
    reason: "Isolated return",
  };
  assert.ok(
    departureResults[0].items
      .find((x) => x.id === departing.id)
      .reactivationRoles.includes("employee"),
  );
  assert.equal((await employeeRecords({ ...restore, role: "maintenance" })).ok, false);
  assert.equal(
    (
      await api(
        "customer/offers",
        { ...scopeIds, action: "employeeRecords", command: restore },
        departingToken,
      )
    ).ok,
    false,
  );
  const restored = await Promise.all(
    [1, 2].map(() => ok(employeeRecords(restore), "restore worker")),
  );
  for (const result of restored) {
    const item = result.items.find((x) => x.id === departing.id);
    assert.equal(item.active, true);
    assert.equal(item.monthlyMinor, 310000);
  }
  assert.equal(
    (
      await sql`select count(*)::int n from hotel_private.staff_reactivations where request_id=${restore.requestId}`
    )[0].n,
    1,
  );
  const returnedToken = (await ok(api("auth/login", departingLogin), "reactivated login"))
    .accessToken;
  await ok(roomWork({ op: "mine" }, returnedToken), "reactivated tasks");
  assert.equal(
    (
      await sql`select count(*)::int n from hotel_private.push_devices where user_id=${departing.id} and company_id=${scopeIds.companyId} and property_id=${scopeIds.propertyId} and active`
    )[0].n,
    0,
  );
  console.log(
    "PASS reactivation uses same account, salary, exact prior role, no old subscriptions, concurrent retry",
  );
  const marketApi = (body, who = travelerToken) =>
    api("customer/offers", { ...scopeIds, ...body }, who);
  const destination = (command, who = token) => marketApi({ action: "destination", command }, who);
  const validBank = {
    op: "save",
    beneficiary: "Isolated test",
    iban: "GB82 WEST 1234 5698 7654 32",
  };
  assert.equal((await destination(validBank, travelerToken)).status, 403);
  assert.ok(!(await destination({ ...validBank, iban: "GB00WEST12345698765432" })).ok);
  await ok(destination(validBank), "save destination");
  assert.equal(
    (
      await ok(
        api("customer/offers", { action: "marketConsent", enabled: true }, travelerToken),
        "follow market",
      )
    ).enabled,
    true,
  );
  assert.equal(
    (await ok(marketApi({ action: "marketConsent", enabled: false }), "leave market")).enabled,
    false,
  );
  const promo = crypto.randomUUID();
  await ok(
    api(
      "staff/offers",
      {
        ...scopeIds,
        action: "publish",
        planId,
        offerId: promo,
        title: "Isolated deal",
        description: "Room",
        discountBps: 2500,
        endsAt: new Date(Date.now() + 86400000).toISOString(),
      },
      token,
    ),
    "publish market deal",
  );
  const hotels = await ok(api("customer/offers", { action: "market" }), "public directory");
  assert.ok(!JSON.stringify(hotels).includes("GB82"));
  assert.equal(
    hotels.find((h) => h.propertyId === scopeIds.propertyId).deals.find((d) => d.id === promo)
      .price,
    7500,
  );
  const dates = { arrival: day(5), departure: day(6), adults: 1, children: 0 };
  for (const bad of [
    { departure: dates.arrival },
    { departure: day(20) },
    { adults: 30, children: 1 },
  ]) {
    const invalid = await marketApi({ ...dates, ...bad, action: "webSearch" });
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).error, "invalid_stay");
  }
  console.log("PASS API denies invalid durations and impossible guest totals before quoting");
  const rates = await ok(marketApi({ ...dates, action: "webSearch" }), "market quote");
  const rate = rates.offers.find((r) => r.promotion === promo);
  assert.equal(rate.total, 7500);
  const submitDeal = {
    action: "webSubmit",
    ...dates,
    guest: "Isolated guest",
    currency: rates.currency,
    planId: rate.id,
    total: rate.total,
    promotion: promo,
    tender: "transfer",
  };
  assert.equal((await marketApi({ ...submitDeal, adults: 30, children: 2 })).status, 400);
  assert.ok(!(await marketApi({ ...submitDeal, total: 1 })).ok);
  const pending = (await ok(marketApi(submitDeal), "market submitDeal")).requests[0];
  assert.equal(pending.destination, null);
  const receptionPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  receptionPage.setDefaultTimeout(12000);
  await receptionPage.goto(origin + "/staff/login", { waitUntil: "networkidle" });
  await receptionPage.locator("input[name=branch]").fill("isolated-01");
  const signInDesk = receptionPage.locator("form:has(input[name=email]):visible").first();
  await signInDesk.locator("[name=email]").fill(employee.email);
  await signInDesk.locator("[name=password]").fill(password);
  await signInDesk.locator("button[type=submit]").click();
  await selectDeskSection(receptionPage,"online","طلبات الموقع");
  await receptionPage.getByLabel("بحث طلبات الموقع").fill(pending.id.slice(0, 8).toUpperCase());
  const requestCard = receptionPage
    .locator("article")
    .filter({ hasText: pending.id.slice(0, 8).toUpperCase() });
  await requestCard.first().waitFor();
  await receptionPage.getByLabel("تصفية الدفع").selectOption("desk");
  assert.equal(await requestCard.count(), 0);
  await receptionPage.getByLabel("تصفية الدفع").selectOption("transfer");
  await requestCard.first().waitFor();
  assert.ok(
    await receptionPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  );
  await receptionPage.close();
  console.log("PASS mobile reception lookup by guest reference and bank transfer filter");
  await ok(desk({ op: "acceptWeb", id: pending.id }), "reception confirms deal");
  const confirmed = (
    await ok(marketApi({ action: "webHistory" }), "guest transfer instructions")
  ).requests.find((r) => r.id === pending.id);
  assert.equal(confirmed.destination.iban, "GB82WEST12345698765432");
  assert.equal(confirmed.total, 7500);
  await ok(destination({ op: "disable" }), "disable destination");
  assert.equal((await ok(marketApi({ action: "webHistory" }), "no transfer")).transfer, false);
  console.log(
    "PASS guest market, consent, offer snapshot, reception confirmation, owner IBAN and transfer isolation",
  );
  const manage = (command, who = token) => marketApi({ action: "showcase", command }, who);
  const discover = (command) =>
    api("customer/offers", { action: "discover", command }, travelerToken);
  const { propertyId: hotelId } = scopeIds;
  assert.equal((await manage({ op: "read" }, travelerToken)).status, 403);
  await ok(manage({ op: "save", description: "Quiet", facilities: "Pool" }), "facilities");
  const areaCommand={op:"zones",zones:[{name:"Test area",lat:18.2,lng:42.5,km:20}],revision:0};
  assert.equal((await manage(areaCommand,travelerToken)).status,403);
  assert.equal((await manage({...areaCommand,zones:[{...areaCommand.zones[0],km:151}]})).status,400);
  assert.equal((await ok(manage(areaCommand),"save hotel area")).zoneRevision,1);
  assert.ok(!(await manage(areaCommand)).ok);
  assert.deepEqual((await ok(api("customer/offers",{action:"market"}),"areas")).find(x=>x.propertyId===hotelId).zones,areaCommand.zones);
  const picture = await page.evaluate(() =>
    document.createElement("canvas").toDataURL("image/webp"),
  );
  const photoId = (await ok(manage({ op: "photo", caption: "Room", picture }), "gallery")).photos[0]
    .id;
  assert.equal(
    (await ok(api("customer/offers", { action: "marketImage", photo: photoId }), "photo")).image,
    picture,
  );
  assert.ok(
    (
      await ok(discover({ op: "favorite", propertyId: hotelId, enabled: true }), "favorite")
    ).favorites.includes(hotelId),
  );
  for (let i = 0; i < 2; i++) await ok(discover({ op: "visit", propertyId: hotelId }), "visit");
  const report = (
    await ok(
      manage({
        op: "schedule",
        offerId: promo,
        sendAt: new Date(Date.now() + 1800000).toISOString(),
        favoritesOnly: true,
      }),
      "campaign",
    )
  ).stats.find((s) => s.id === promo);
  assert.deepEqual([report.visitors, report.bookings, report.net], [1, 1, 0]);
  const claimCampaign = async () => {
    const ticket = crypto.randomUUID();
    await sql`insert into hotel_private.campaign_ticks values(sha256(convert_to(${ticket}::text,'UTF8')),now()+interval '2 minutes')`;
    const batch = (await sql`select public.hotel_campaign_claim(${ticket}) payload`)[0].payload;
    await assert.rejects(sql`select public.hotel_campaign_claim(${ticket})`);
    return batch.attempts.length;
  };
  const mobileHotel = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobileHotel.goto(origin + "/book?hotel=" + hotelId + "&group=" + scopeIds.companyId);
  await mobileHotel.getByText("Pool", { exact: true }).waitFor({ timeout: 12000 });
  await mobileHotel.waitForFunction(
    () => document.querySelector('img[alt="Room"]')?.naturalWidth > 0,
    null,
    { timeout: 8000 },
  );
  assert.ok(await mobileHotel.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobileHotel.getByText("دخول النزيل أو إنشاء حساب بدون حجز").click();
  await mobileHotel.getByRole("button", { name: "إظهار كلمة المرور", exact: true }).click();
  assert.equal(
    await mobileHotel.locator("details input[name=password]").first().getAttribute("type"),
    "text",
  );
  await mobileHotel.getByRole("button", { name: "إخفاء كلمة المرور", exact: true }).click();
  await mobileHotel.locator("details input[name=email]").first().fill(address);
  await mobileHotel.locator("details input[name=password]").first().fill(password);
  await mobileHotel.getByRole("button", { name: "دخول", exact: true }).click();
  const travelMenu = mobileHotel.getByRole("navigation", { name: "أقسام بوابة النزيل" });
  await travelMenu.waitFor();
  await mobileHotel.getByRole("button", { name: "تواصل معنا", exact: true }).click();
  const messenger = mobileHotel.locator("dialog.concierge-panel");
  await messenger.getByRole("button", { name: "صاحب المنصة" }).click();
  await messenger.locator("textarea").fill("Where is reception?");
  await messenger.getByRole("button", { name: "إرسال الرسالة" }).click();
  await messenger.getByText("Where is reception?", { exact: true }).waitFor({ timeout: 8000 });
  await capture(mobileHotel, "guest-messenger.png");
  await messenger.getByRole("button", { name: "إغلاق المحادثة" }).click();
  await mobileHotel.context().grantPermissions(["geolocation"],{origin});
  await mobileHotel.context().setGeolocation({latitude:19.123456,longitude:43.678912,accuracy:10});
  const leaked=[];
  mobileHotel.on("request",r=>{if(/19[.]123456|43[.]678912|18[.]211234|42[.]512345/.test(r.url()+(r.postData()||"")))leaked.push(r.url())});
  await travelMenu.getByRole("link",{name:"التنبيهات"}).click();
  const guestButton=name=>mobileHotel.getByRole("button",{name,exact:true});
  await guestButton("تابع عروض كل الفنادق داخل البوابة").click();
  await guestButton("فعّل لهذه الجلسة").click();
  await mobileHotel.getByText("تنبيهات القرب مفعّلة لهذه الجلسة",{exact:true}).waitFor({timeout:7000});
  assert.equal(await mobileHotel.getByText(/أهلًا بك في نطاق/).count(),0);
  await mobileHotel.context().setGeolocation({latitude:18.211234,longitude:42.512345,accuracy:10});
  await mobileHotel.getByText(/أهلًا بك في نطاق Test area/).waitFor({timeout:7000});
  await capture(mobileHotel,"nearby-offer.png");
  await mobileHotel.getByRole("link",{name:"عرض الفندق والحجز"}).click();
  assert.equal(new URL(mobileHotel.url()).searchParams.get("hotel"),hotelId);
  await guestButton("إيقاف الموقع").click();
  await travelMenu.getByRole("link",{name:"التنبيهات"}).click();
  await guestButton("إيقاف تنبيهات المنصة").click();
  await guestButton("تابع عروض كل الفنادق داخل البوابة").waitFor();
  assert.deepEqual(leaked,[]);
  assert.deepEqual((await ok(manage({op:"zones",zones:[],revision:1}),"disable zones")).zones,[]);
  console.log("PASS consent, location outside, arrival alert, hotel link, opt-out, public zones and no coordinates in HTTP");
  const endrequests = await benchmark(mobileHotel, "requests");
  await travelMenu.getByRole("link", { name: "طلبات الحجز" }).click();
  await mobileHotel.getByRole("combobox").first().selectOption(hotelId);
  await mobileHotel
    .getByText(new RegExp(pending.id.slice(0, 8).toUpperCase()))
    .first()
    .waitFor({ timeout: 9000 });
  await endrequests();
  await travelMenu.getByRole("link", { name: "المفضلة" }).click();
  await mobileHotel
    .getByRole("button", { name: /إزالة من المفضلة/ })
    .first()
    .waitFor({ timeout: 8000 });
  await travelMenu.getByRole("link", { name: "ملفي الشخصي" }).click();
  await mobileHotel
    .locator("#guest-profile")
    .getByText(address, { exact: true })
    .waitFor({ timeout: 8000 });
  assert.ok(
    await mobileHotel.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  );
  await mobileHotel.setViewportSize({ width: 1440, height: 900 });
  assert.ok(await travelMenu.evaluate((el) => getComputedStyle(el).position === "sticky"));
  console.log(
    "PASS standalone guest login, confirmed request reference, saved hotel, profile and RTL desktop sidebar",
  );
  await mobileHotel.close();
  const guestDevice = "https://fcm.googleapis.com/fcm/send/market149test";
  assert.equal((await ok(pushApi("config", {}, travelerToken), "guest key")).publicKey, publicKey);
  await ok(
    pushApi("register", { endpoint: guestDevice, booking: false, offers: true }, travelerToken),
    "guest device",
  );
  await sql`update hotel_private.push_devices set registered_at=now()-interval '5 minutes' where endpoint=${guestDevice}`;

  assert.equal(await claimCampaign(), 0);
  await sql`update hotel_private.offer_campaigns set send_at=now()-interval '1 minute' where offer_id=${promo}`;
  assert.equal(await claimCampaign(), 0);
  await ok(marketApi({ action: "marketConsent", enabled: true }), "consent");
  await sql`update hotel_private.market_consent set changed_at=now()-interval '3 minutes'`;
  assert.equal(await claimCampaign(), 1);
  assert.equal(await claimCampaign(), 0);
  await ok(manage({ op: "cancel", offerId: promo }), "cancel campaign");
  await ok(manage({ op: "remove", photo: photoId }), "remove");
  console.log("PASS gallery, favorites, campaign consent, one-use dispatch, attribution");
  assert.equal((await api("auth/logout", {}, token)).status, 204);
  assert.equal((await desk({ op: "catalog" })).status, 401);
  console.log("PASS concurrent retry, durable counts, logout revocation");
} catch (err) {
  console.error(err.message?.slice(0, 320));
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
async function benchmark(p, name) {
  await p.evaluate(() => {
    window.benchClicks = 0;
    if (!window.benchActive) {
      window.benchActive = true;
      document.addEventListener(
        "click",
        (e) => {
          if (e.isTrusted) window.benchClicks++;
        },
        true,
      );
    }
  });
  const start = performance.now();
  return async () =>
    console.log(
      "METRIC",
      name,
      Math.round(performance.now() - start),
      await p.evaluate(() => window.benchClicks),
    );
}
