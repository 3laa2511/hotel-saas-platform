import { Plus } from "lucide-react";
import { PasswordRecovery } from "@/components/customer/password-recovery";
import { ExecutiveOverview } from "./executive-overview";
import { workspaceMatches } from "@/lib/daily-work";
import type { DeskDestination } from "@/lib/smart-desk";
import { OverviewSnapshot } from "./overview-snapshot";
import { WorkspaceTabs } from "@/components/common/workspace-tabs";
import { MESSAGES } from "@/i18n/config";
import { DoorOpen, Wallet, Inbox, Settings2, ClipboardList, Search, PanelLeft } from "lucide-react";
import { OperationsInbox } from "./operations-inbox";
import { PlatformSetup } from "./platform-setup";
import { portalHeaders } from "@/services/portal-session";
import { LivePurchaseStock, LiveCafeRecipes } from "./supply-chain-live";
import { StockMovementWorkspace } from "./stock-movement-page";
import { LiveOperations } from "./live-operations";
import { OperationalFinance } from "./operational-finance";
import { RoomDesk } from "./room-desk";
import { PlatformDirectory } from "./platform-directory";
import { EmployeeRecords } from "./employee-records";
import { StaffAccessConsole } from "./staff-access-console";
import { IdentityProvisioning } from "./identity-provisioning";
import { SourcingInbox } from "./sourcing-inbox";
import { FundingLink } from "./funding-page";
import { GuestCrmWorkspace } from "./guest-crm-workspace";
import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  CalendarDays,
  CalendarRange,
  Clock3,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Receipt,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authenticate, directory, endSession, WorkspaceError } from "@/services/live-workspace";
import type { Directory, Hotel } from "@/lib/live-workspace";
import { disableWorkforceDevicePush } from "./workforce-push-settings";
import { SupplierMaster } from "./supplier-master";
import { StockMaster } from "./stock-master";

const card = "meridian-surface p-5 sm:p-7";
const link =
  "flex min-h-14 min-w-0 items-center gap-3 rounded-xl border border-border/80 bg-card px-4 py-3 text-start text-sm font-medium shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-accent/40 focus-visible:outline-primary disabled:opacity-50";
export function WorkPortal({ portal = "management" }: { portal?: "management" | "platform" }) {
  const {
    t: { workspacePortal: m, suppliers: s, topbar, purchasing },
    locale,
    toggleLocale,
  } = usePreferences();
  const {
    token,
    setAudience,
    setToken,
    setChoices,
    selected,
    setSelected,
    setSession,
    session,
    setManager,
    busy,
    setBusy,
    setNotice,
    setLanguageOverride,
  } = useWorkforceSession();
  const [access, setAccess] = useState<Directory | null>(null);
  const [error, setError] = useState<string>("");
  const [staffLogin, setStaffLogin] = useState(false);
  const [reveal, show] = useState(false);
  const [catalog, open] = useState(false);
  const [view, switchView] = useState("overview");
  const [delegation, delegate] = useState<{ company: string; hotel: string }>();
  const [staffRevision, refreshStaff] = useState(0);
  const [accounts, showAccounts] = useState(false);
  const [section, setSection] = useState(portal === "platform" ? "desk" : "home");
  const [navQuery, setNavQuery] = useState("");
  const openRoute = useNavigate();
  const [deskIntent, setDeskIntent] = useState<{
    property: string;
    destination: DeskDestination;
  }>();
  const [navCollapsed, setNavCollapsed] = useState(false);
  const ar = locale === "ar";
  const messages = MESSAGES[ar ? "ar" : "en"].meridian;
  function navigate(page: string) {
    switchView("overview");
    delegate(undefined);
    setSection(page);
    if (page === "team") showAccounts(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const [stock, openStock] = useState(false);

  const [revision, reload] = useState(0);
  const justVerified = useRef(false);
  const active = access?.items.find((h) => h.property_id === selected);
  useEffect(() => {
    if (!active || !(active.can_intake || active.can_master)) return;
    const jump = () => {
      if (window.location.hash !== "#inventory") return;
      openStock(true);
      document.getElementById("inventory")?.scrollIntoView({ block: "start" });
    };
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, [active]);
  const clear = () => {
    setToken(null);
    setSession(null);
    setChoices(null);
    setManager(false);
    setSelected("");
    setAccess(null);
    setNotice("");
    setLanguageOverride(null);
    open(false);
    openStock(false);
    showAccounts(false);
  };
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const refresh = () => {
      if (!controller.signal.aborted) reload((n) => n + 1);
    };
    window.addEventListener("focus", refresh);
    const cleanup = () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
    if (justVerified.current) {
      justVerified.current = false;
      return cleanup;
    }
    directory(token, controller.signal)
      .then((d) => {
        if (controller.signal.aborted) return;
        setAccess(d);
        setError("");
        const eligible = d.items;
        setChoices({ count: eligible.length, items: eligible });
        setSession((previous) =>
          previous &&
          eligible.some(
            (h) =>
              h.property_id === previous.scope.propertyId &&
              h.company_id === previous.scope.companyId &&
              (previous.manager ? h.can_manage : h.can_self),
          )
            ? previous
            : null,
        );
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setAccess(null);
        setChoices(null);
        setSession(null);
        open(false);
        openStock(false);
        showAccounts(false);
        if (e instanceof WorkspaceError && e.code === "expired") {
          setToken(null);
          setSelected("");
          setManager(false);
          setError(s.expired);
        } else setError(m.failed);
      });
    return cleanup;
  }, [
    token,
    revision,
    setChoices,
    setSession,
    setToken,
    setSelected,
    setManager,
    m.failed,
    s.expired,
  ]);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    e.currentTarget.reset();
    setBusy(true);
    setError("");
    show(false);
    try {
      const audience = portal;
      const identifier = String(form.get("email")).trim();
      const result = await authenticate(
        portal === "management" && !staffLogin && /^[a-z0-9][a-z0-9._-]{2,31}$/i.test(identifier)
          ? identifier.toLowerCase() + "@staff.hotel-saas.invalid"
          : identifier,
        String(form.get("password")),
        portal === "management" && staffLogin ? String(form.get("branch")).trim() : undefined,
        audience,
      );
      const available = result.access.items;
      const initial = result.access.items.length === 1 ? result.access.items[0] : undefined;
      setChoices({ count: available.length, items: available });
      switchView(available.length ? "overview" : "new");
      setSection(portal === "platform" ? "directory" : "home");
      setSelected(initial?.property_id ?? "");
      setManager(!!initial?.can_manage && !initial.can_self);
      setNotice("");
      setSession(null);
      setAccess(result.access);
      justVerified.current = true;
      setAudience(audience);
      setToken(result.token);
    } catch (e) {
      setError(
        e instanceof WorkspaceError && e.code === "rate"
          ? m.rate
          : e instanceof WorkspaceError && e.code === "loginFailed"
            ? s.loginFailed
            : m.failed,
      );
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    if (!token || busy) return;
    const headers = portalHeaders();
    setBusy(true);
    clear();
    setError("");
    try {
      if (session) await disableWorkforceDevicePush(session.scope, token).catch(() => false);
      await endSession(token, headers);
    } catch {
      setError(s.logoutFailed);
    } finally {
      setBusy(false);
    }
  }
  function select(h: Hotel) {
    setDeskIntent(undefined);
    switchView("overview");
    delegate(undefined);
    setSection("home");
    setSelected(h.property_id);
    setSession(null);
    setNotice("");
    setManager(h.can_manage && !h.can_self);
    open(false);
    openStock(false);
    showAccounts(false);
  }
  const menu = [
    ...(portal === "management" || active
      ? [
          {
            id: "home",
            label: ar ? "ملخص العمل" : "Workspace overview",
            icon: LayoutDashboard,
            group: "home",
          },
        ]
      : []),
    ...(active && (active.can_manage || active.can_self)
      ? [
          {
            id: "desk",
            label: ar ? "الغرف والحجوزات" : "Rooms & bookings",
            icon: DoorOpen,
            group: "operations",
          },
          {
            id: "operations",
            label: ar ? "تشغيل الفندق" : "Operations",
            icon: ClipboardList,
            group: "operations",
          },
        ]
      : []),
    ...(active
      ? [
          {
            id: "finance",
            label: ar ? "الحسابات والتحصيل" : "Finance",
            icon: Wallet,
            group: "finance",
          },
          {
            id: "team",
            label: ar ? "الفريق والصلاحيات" : "Team & access",
            icon: Users,
            group: "people",
          },
          ...(active.can_guest_crm
            ? [
                {
                  id: "guests",
                  label: ar ? "ملفات النزلاء الموحدة" : "Guest CRM · Customer 360",
                  icon: Users,
                  group: "people",
                },
              ]
            : []),
        ]
      : []),
    { id: "inbox", label: ar ? "مركز المتابعة" : "Inbox", icon: Inbox, group: "followup" },
    {
      id: "supply",
      label: ar ? "المشتريات والمخازن" : "Procurement & stock",
      icon: Warehouse,
      group: "supply",
    },
    ...(portal === "platform"
      ? [
          {
            id: "directory",
            label: ar ? "الشركات والفنادق" : "Hotels & companies",
            icon: Settings2,
            group: "platform",
          },
        ]
      : []),
  ];
  const groupMeta = [
    { id: "home", title: ar ? "نظرة عامة" : "Overview" },
    { id: "operations", title: ar ? "التشغيل اليومي" : "Daily operations" },
    { id: "followup", title: ar ? "المتابعة والمهام" : "Follow-up" },
    { id: "finance", title: ar ? "المالية" : "Finance" },
    { id: "people", title: ar ? "الفريق والإدارة" : "People & administration" },
    { id: "supply", title: ar ? "الإمداد والمخزون" : "Supply & inventory" },
    { id: "platform", title: ar ? "إدارة المنصة" : "Platform" },
  ];
  const visibleMenuGroups = groupMeta
    .map((group) => ({
      ...group,
      items: menu.filter(
        (item) => item.group === group.id && workspaceMatches(item.id, item.label, navQuery),
      ),
    }))
    .filter((group) => group.items.length > 0);
  const page =
    !active && portal === "platform"
      ? "directory"
      : menu.some((i) => i.id === section)
        ? section
        : menu[0]?.id;
  const homeDescriptions: Record<string, string> = {
    desk: ar
      ? "إضافة الغرف وإدارة الإتاحة، ومتابعة الحجوزات وحركة النزلاء."
      : "Add rooms, manage availability, reservations and guest movement.",
    operations: ar
      ? "متابعة تشغيل الفندق والمهام الميدانية."
      : "Follow daily hotel operations and on-the-floor tasks.",
    finance: ar
      ? "مراجعة الحسابات والتحصيل والتسويات."
      : "Review accounts, collections and settlements.",
    team: ar ? "إدارة فريق العمل والوصول والورديات." : "Manage staff, access and shift operations.",
    guests: ar
      ? "ملف موحد لكل نزيل، مع الحجوزات والتواصل والموافقات وسجل الدمج."
      : "One guest profile with contacts, reservation links, consent and merge history.",
    inbox: ar
      ? "مراجعة التنبيهات والطلبات التي تحتاج متابعة."
      : "Review alerts and requests that need attention.",
    supply: ar
      ? "متابعة المشتريات والموردين وحركة المخزون."
      : "Track procurement, suppliers and inventory movement.",
    directory: ar
      ? "إدارة الشركات والفنادق وإعداداتها."
      : "Manage companies, hotels and their setup.",
  };
  const homeActions = menu.filter((item) => item.id !== "home");
  const employeeLinks = [
    ["/people-access", m.team, Users],
    ["/attendance", m.time, Clock3],
    ["/shift-scheduling", m.shift, CalendarRange],
    ["/leave-management", m.leave, CalendarDays],
  ] as const;
  const directPageLinks = [
    {
      to: "/finance",
      label: ar ? "السجلات المالية والرواتب" : "Financial records & payroll",
      icon: Wallet,
    },
    { to: "/reports", label: ar ? "التقارير" : "Reports", icon: BarChart3 },
    { to: "/cashier-shift", label: ar ? "الورديات والتحصيل" : "Cashier shifts", icon: Clock3 },
    { to: "/folios", label: ar ? "كشف حساب النزيل" : "Guest account statements", icon: Receipt },
  ] as const;
  const directMatches =
    active && navQuery.trim()
      ? directPageLinks.filter((item) => workspaceMatches(item.to, item.label, navQuery))
      : [];
  const navigationCount =
    visibleMenuGroups.reduce((sum, group) => sum + group.items.length, 0) + directMatches.length;
  return (
    <section
      data-testid="work-portal"
      data-workspace={portal}
      className={
        "meridian-workspace work-portal mx-auto max-w-[1600px] space-y-5 px-3 py-3 sm:px-5 sm:py-5 xl:px-7" +
        (token ? " work-portal-auth" : "")
      }
    >
      {!token && !(portal === "management" && staffLogin) && (
        <Link to="/access" className="text-sm underline">
          {locale === "ar" ? "كل البوابات" : "All portals"}
        </Link>
      )}
      <div className="work-portal-topbar flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-sm sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#172f66] text-[#a6e8f5]">
            <ShieldCheck size={21} strokeWidth={1.7} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight">
              {portal === "platform"
                ? ar
                  ? "إدارة المنصة"
                  : "Platform administration"
                : ar
                  ? "بوابة إدارة الفندق"
                  : "Hotel management portal"}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {token ? m.verified : m.eyebrow}
            </p>
          </div>
          {!token && (
            <span className="hidden items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 sm:inline-flex">
              <span className="size-2 rounded-full bg-emerald-500" />
              {ar ? "بوابة آمنة" : "Secure portal"}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-label={topbar.switchLanguage}
            onClick={toggleLocale}
          >
            {topbar.languageShort}
          </Button>
          {token && (
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void logout()}>
              <LogOut />
              {s.signOut}
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-card p-3 text-sm">
          {error}
        </p>
      )}
      {!token ? (
        <div className="meridian-login grid min-w-0 gap-5 md:grid-cols-[1fr_1fr]">
          <div className="relative flex min-h-40 flex-col justify-between gap-5 md:min-h-64 overflow-hidden rounded-2xl login-cover p-5 text-white sm:p-9">
            <div className="relative space-y-4">
              <span className="inline-flex rounded-xl border border-white/25 p-3 text-[#a6e8f5]">
                <Building2 size={27} />
              </span>
              <h1 className="text-2xl font-bold leading-snug sm:text-3xl">
                {portal === "platform"
                  ? locale === "ar"
                    ? "إدارة المنصة"
                    : "Platform administration"
                  : portal === "management" && staffLogin
                    ? locale === "ar"
                      ? "بوابة الموظف"
                      : "Employee workspace"
                    : locale === "ar"
                      ? "إدارة الشركة والفندق"
                      : "Company & hotel management"}
              </h1>
              <p className="max-w-sm text-sm leading-6 text-white/80">
                {portal === "management" && staffLogin
                  ? ar
                    ? "ادخل إلى مهام قسمك وعمليات الفندق باستخدام اسم المستخدم وكلمة المرور وكود الفندق."
                    : "Access your department tasks and hotel operations using your username, password and hotel code."
                  : m.intro}
              </p>
            </div>
          </div>
          <form onSubmit={login} className={card + " grid min-w-0 content-center gap-5"}>
            <h2 className="text-xl font-semibold">{s.signIn}</h2>
            {portal === "management" && (
              <label className="grid gap-2 text-sm font-medium">
                {locale === "ar" ? "نوع الدخول" : "Sign in as"}
                <select
                  className="rounded-lg border bg-background p-3"
                  disabled={busy}
                  value={staffLogin ? "staff" : "admin"}
                  onChange={(e) => {
                    setStaffLogin(e.target.value === "staff");
                    setError("");
                  }}
                >
                  <option value="staff">{locale === "ar" ? "مدير الفندق" : "Hotel manager"}</option>
                  <option value="admin">
                    {locale === "ar" ? "إدارة الشركة" : "Company administrator"}
                  </option>
                </select>
              </label>
            )}
            {portal === "management" && staffLogin && (
              <label className="grid gap-2 text-sm font-medium">
                {locale === "ar" ? "كود الفندق" : "Hotel code"}
                <Input
                  required
                  name="branch"
                  dir="ltr"
                  maxLength={96}
                  autoComplete="off"
                  placeholder="RUH-01"
                />
                <span className="text-xs text-muted-foreground">
                  {locale === "ar"
                    ? "اكتب كود الفندق كما سلّمه لك مسؤول المنصة أو مدير الفندق."
                    : "Enter the hotel code provided by the platform administrator or hotel manager."}
                </span>
              </label>
            )}
            <label className="grid gap-2 text-sm font-medium">
              {portal === "management"
                ? staffLogin
                  ? locale === "ar"
                    ? "اسم المستخدم أو البريد الإلكتروني"
                    : "Username or email"
                  : locale === "ar"
                    ? "اسم المستخدم أو البريد الإلكتروني"
                    : "Username or email"
                : s.email}
              <Input
                required
                autoComplete="username"
                name="email"
                dir="ltr"
                type={portal === "management" ? "text" : "email"}
                maxLength={254}
              />
            </label>
            <div className="grid gap-2 text-sm font-medium">
              <label htmlFor="portal-password">{s.password}</label>
              <div className="relative" dir="ltr">
                <Input
                  required
                  id="portal-password"
                  type={reveal ? "text" : "password"}
                  className="pe-12"
                  name="password"
                  maxLength={1024}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  aria-label={reveal ? m.hide : m.reveal}
                  className="absolute end-0 top-0 grid size-10 place-items-center text-muted-foreground"
                  onClick={() => show(!reveal)}
                >
                  {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <Button type="submit" disabled={busy}>
              {busy ? s.working : s.signIn}
            </Button>
          </form>
          <div className="md:col-span-2">
            <PasswordRecovery ar={ar} />
          </div>
          {!(portal === "management" && staffLogin) && (
            <aside className="space-y-2 rounded-xl border bg-card p-5 text-sm md:col-span-2">
              <h2 className="font-semibold">{m.guest}</h2>
              <p className="text-muted-foreground">{m.guestHelp}</p>
              <Link
                to="/book"
                className="inline-flex items-center gap-1 underline underline-offset-4"
              >
                {m.booking}
                <ArrowUpRight size={15} />
              </Link>
            </aside>
          )}
        </div>
      ) : (
        <>
          <div
            className={
              "work-portal-layout grid min-w-0 items-start gap-5 " +
              (navCollapsed
                ? "xl:grid-cols-[5rem_minmax(0,1fr)]"
                : "xl:grid-cols-[15.25rem_minmax(0,1fr)]")
            }
          >
            <aside
              data-collapsed={navCollapsed}
              className={
                "work-portal-sidebar min-w-0 space-y-3 xl:sticky xl:top-20 xl:self-start " +
                (navCollapsed ? "xl:w-20" : "")
              }
            >
              {portal === "platform" && (
                <Link
                  data-live-demand
                  to="/live-demand"
                  aria-label={ar ? "النشاط المباشر" : "Live demand"}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-teal-800 p-3 font-bold text-white"
                >
                  <BarChart3 size={20} />
                  {!navCollapsed && (ar ? "النشاط المباشر" : "Live demand")}
                </Link>
              )}
              {portal === "platform" && (
                <Link
                  data-planner
                  to="/team-planner"
                  className="flex items-center justify-center gap-2 rounded-2xl bg-sky-800 p-3 font-bold text-white"
                  aria-label={ar ? "الجدول والمهام" : "Schedule & tasks"}
                >
                  <CalendarRange size={20} />
                  {!navCollapsed && (ar ? "الجدول والمهام" : "Schedule & tasks")}
                </Link>
              )}
              {portal === "platform" && (
                <Link
                  data-team-time
                  to="/team-time"
                  aria-label={ar ? "حضور الفريق" : "Team attendance"}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-indigo-800 p-3 font-bold text-white"
                >
                  <Clock3 size={20} />
                  {!navCollapsed && (ar ? "حضور الفريق" : "Team attendance")}
                </Link>
              )}
              <div className="work-portal-property overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
                <div className="work-portal-property-title bg-[#172f66] px-3 py-4 text-white">
                  <div
                    className={
                      "flex items-center gap-2 " +
                      (navCollapsed ? "justify-center" : "justify-between")
                    }
                  >
                    {!navCollapsed && (
                      <div>
                        <h1 className="text-base font-bold">
                          {ar ? "الفندق الحالي" : "Current property"}
                        </h1>
                      </div>
                    )}
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/10 text-[#a6e8f5]">
                      <Building2 size={18} />
                    </span>
                  </div>
                </div>
                {!navCollapsed && (
                  <div className="space-y-3 p-4">
                    {access && access.items.length > 0 ? (
                      <>
                        <label className="grid min-w-0 gap-2 text-xs font-semibold text-muted-foreground">
                          {s.hotel}
                          <select
                            className="h-11 min-w-0 max-w-full rounded-xl border bg-background px-3 text-sm font-medium text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                            value={active?.property_id ?? ""}
                            disabled={busy}
                            onChange={(e) => {
                              const h = access.items.find(
                                (row) => row.property_id === e.target.value,
                              );
                              if (h) select(h);
                            }}
                          >
                            {!active && (
                              <option disabled value="">
                                {locale === "ar" ? "اختر الفندق" : "Select property"}
                              </option>
                            )}
                            {access.items.map((h) => (
                              <option key={h.property_id} value={h.property_id}>
                                {h.property_name}
                                {h.company_name.trim() !== h.property_name.trim()
                                  ? " · " + h.company_name
                                  : ""}
                                {access.items.filter(
                                  (other) =>
                                    other.property_name === h.property_name &&
                                    other.company_name === h.company_name,
                                ).length > 1
                                  ? " (" + h.property_code + ")"
                                  : ""}
                              </option>
                            ))}
                          </select>
                        </label>
                        {active && (
                          <Link
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 text-xs font-semibold text-primary transition hover:bg-primary/10"
                            to="/book"
                            search={{
                              companyId: active.company_id,
                              propertyId: active.property_id,
                            }}
                          >
                            <KeyRound size={15} />
                            {locale === "ar" ? "رابط بوابة الحجز" : "Booking portal link"}
                            <ArrowUpRight size={14} className="rtl:-scale-x-100" />
                          </Link>
                        )}
                        {access.count > access.items.length && (
                          <p className="text-xs text-muted-foreground">{m.limited}</p>
                        )}
                      </>
                    ) : access ? (
                      <p className="text-sm text-muted-foreground">
                        {locale === "ar"
                          ? "لا يوجد فندق مرتبط بحسابك حتى الآن."
                          : "No property is linked to this account yet."}
                      </p>
                    ) : (
                      !error && (
                        <p role="status" className="text-sm text-muted-foreground">
                          {s.working}
                        </p>
                      )
                    )}
                    <div className="flex gap-2 border-t pt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        disabled={busy}
                        onClick={() => {
                          open(false);
                          openStock(false);
                          showAccounts(false);
                          setAccess(null);
                          reload((n) => n + 1);
                        }}
                      >
                        <ClipboardList size={15} />
                        {s.refresh}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div
                className="work-portal-menu overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
                data-searching={!!navQuery.trim()}
              >
                <label className="work-portal-mobile-nav">
                  <span>{ar ? "أقسام الإدارة" : "Management sections"}</span>
                  <select
                    aria-label={ar ? "التنقل بين أقسام الإدارة" : "Navigate management sections"}
                    value={page ?? ""}
                    onChange={(event) => {
                      navigate(event.target.value);
                      setNavQuery("");
                    }}
                  >
                    {groupMeta.map((group) => {
                      const items = menu.filter((item) => item.group === group.id);
                      return items.length ? (
                        <optgroup key={group.id} label={group.title}>
                          {items.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.label}
                            </option>
                          ))}
                        </optgroup>
                      ) : null;
                    })}
                  </select>
                </label>
                {!navCollapsed && (
                  <div className="border-b p-3">
                    <label className="relative block">
                      <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <input
                        value={navQuery}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") {
                            setNavQuery("");
                            return;
                          }
                          if (
                            event.key !== "Enter" ||
                            event.nativeEvent.isComposing ||
                            !navQuery.trim()
                          )
                            return;
                          const options = visibleMenuGroups.flatMap((g) => g.items);
                          if (navigationCount === 1) {
                            event.preventDefault();
                            if (options[0]) navigate(options[0].id);
                            else if (directMatches[0] && active) {
                              select(active);
                              void openRoute({ to: directMatches[0].to });
                            }
                            setNavQuery("");
                          }
                        }}
                        onChange={(event) => setNavQuery(event.target.value)}
                        placeholder={ar ? "ابحث عن قسم أو مهمة" : "Find a section or task"}
                        aria-label={ar ? "ابحث في أقسام الإدارة" : "Search workspace sections"}
                        className="h-10 w-full rounded-xl border bg-background ps-9 pe-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </label>
                    {navQuery.trim() && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span role="status">
                          {navigationCount === 1
                            ? ar
                              ? "اضغط Enter للفتح"
                              : "Enter to open"
                            : (ar ? "نتائج البحث" : "Results") + " · " + navigationCount}
                        </span>
                        <button
                          type="button"
                          className="min-h-10 px-2 text-primary underline"
                          onClick={() => setNavQuery("")}
                        >
                          {ar ? "مسح البحث" : "Clear search"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
                <nav
                  aria-label={ar ? "أقسام الإدارة" : "Management sections"}
                  className="meridian-nav work-portal-main-nav max-h-64 space-y-4 overflow-y-auto p-2.5 xl:max-h-[calc(100dvh-20rem)]"
                >
                  {visibleMenuGroups.length ? (
                    visibleMenuGroups.map((group) => (
                      <section key={group.id}>
                        {!navCollapsed && (
                          <h2 className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                            {group.title}
                          </h2>
                        )}
                        <div className="space-y-1">
                          {group.items.map(({ id, label, icon: Icon }) => (
                            <button
                              key={id}
                              type="button"
                              aria-current={page === id ? "page" : undefined}
                              onClick={() => {
                                navigate(id);
                                setNavQuery("");
                              }}
                              title={label}
                              aria-label={label}
                              className={
                                "group relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start text-sm font-medium transition duration-150 " +
                                (navCollapsed ? "justify-center px-1" : "") +
                                (page === id
                                  ? "bg-[#172f66] text-white shadow-sm"
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground")
                              }
                            >
                              <Icon
                                size={18}
                                className={page === id ? "shrink-0 text-[#a6e8f5]" : "shrink-0"}
                              />
                              {!navCollapsed && <span className="min-w-0 flex-1">{label}</span>}
                              {!navCollapsed && page === id && (
                                <span className="size-1.5 rounded-full bg-[#a6e8f5]" />
                              )}
                            </button>
                          ))}
                        </div>
                      </section>
                    ))
                  ) : navigationCount === 0 ? (
                    <p className="px-2 py-5 text-center text-xs text-muted-foreground">
                      {ar ? "لا توجد أقسام مطابقة." : "No matching sections."}
                    </p>
                  ) : null}
                  {active && directMatches.length > 0 && (
                    <div className="space-y-1">
                      {directMatches.map(({ to, label, icon: Icon }) => (
                        <Link
                          key={to}
                          to={to}
                          onClick={() => {
                            select(active);
                            setNavQuery("");
                          }}
                          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm hover:bg-muted"
                        >
                          <Icon size={18} aria-hidden="true" />
                          <span className="flex-1">{label}</span>
                          <ArrowUpRight size={14} aria-hidden="true" className="rtl:-scale-x-100" />
                        </Link>
                      ))}
                    </div>
                  )}
                </nav>
                {active && !navQuery.trim() && (
                  <details className="work-portal-centers">
                    <summary>
                      <BarChart3 size={17} aria-hidden="true" />
                      <span>{ar ? "التقارير والسجلات" : "Reports & registers"}</span>
                    </summary>
                    <div>
                      {directPageLinks.map(({ to, label, icon: Icon }) => (
                        <Link key={to} to={to} onClick={() => select(active)}>
                          <Icon size={17} aria-hidden="true" />
                          <span>{label}</span>
                          <ArrowUpRight size={14} className="rtl:-scale-x-100" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  </details>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setNavQuery("");
                  setNavCollapsed((value) => !value);
                }}
                aria-expanded={!navCollapsed}
                className="hidden min-h-11 w-full items-center justify-center gap-2 rounded-xl border bg-card px-3 text-xs font-semibold text-muted-foreground shadow-sm transition hover:bg-muted xl:flex"
                title={
                  navCollapsed
                    ? ar
                      ? "توسيع القائمة"
                      : "Expand navigation"
                    : ar
                      ? "طيّ القائمة"
                      : "Collapse navigation"
                }
              >
                <PanelLeft size={16} className="rtl:-scale-x-100" />
                {!navCollapsed && (ar ? "طيّ القائمة" : "Collapse navigation")}
                {navCollapsed && (
                  <span className="sr-only">{ar ? "توسيع القائمة" : "Expand navigation"}</span>
                )}
              </button>
            </aside>
            <div className="work-portal-main min-w-0 space-y-5">
              {page !== "directory" && page !== "desk" && (
                <header className="work-portal-page-title">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-muted-foreground">
                        {active ? (
                          <bdi>{active.property_name}</bdi>
                        ) : portal === "platform" ? (
                          ar ? (
                            "إدارة المنصة"
                          ) : (
                            "Platform administration"
                          )
                        ) : ar ? (
                          "إدارة الفندق"
                        ) : (
                          "Hotel management"
                        )}
                      </p>
                      <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                        {menu.find((i) => i.id === page)?.label ??
                          (ar ? "مساحة العمل" : "Workspace")}
                      </h2>
                    </div>
                  </div>
                </header>
              )}
              {page === "home" && (
                <section className="space-y-4">
                  {active ? (
                    <>
                      {(active.can_manage || active.can_self) && (
                        <OverviewSnapshot
                          key={active.company_id + ":" + active.property_id}
                          token={token}
                          companyId={active.company_id}
                          propertyId={active.property_id}
                          ar={ar}
                          onOpen={(destination) => {
                            setDeskIntent({ property: active.property_id, destination });
                            navigate("desk");
                          }}
                        />
                      )}
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold">
                            {ar ? "ابدأ من المكان المناسب" : "Start from the right place"}
                          </h3>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {ar
                              ? "اختصارات لمساحات العمل المتاحة لهذا الفندق. كل مساحة تفتح سجلاتها وإجراءاتها الفعلية."
                              : "Shortcuts to this hotel's available workspaces. Each opens its operational records and actions."}
                          </p>
                        </div>
                        <span className="rounded-full border bg-card px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
                          {ar ? "الفندق المحدد" : "Selected property"} ·{" "}
                          <bdi>{active.property_code}</bdi>
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                        {homeActions.map(({ id, label, icon: Icon }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => navigate(id)}
                            className="group flex min-h-32 flex-col rounded-xl border border-border/80 bg-card p-3 text-start shadow-sm transition hover:border-primary/45 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="flex size-11 items-center justify-center rounded-xl bg-[#172f66]/10 text-primary transition group-hover:bg-[#172f66] group-hover:text-[#a6e8f5] dark:text-[#a6e8f5]">
                              <Icon size={21} />
                            </span>
                            <span className="mt-2 text-sm font-bold">{label}</span>
                            <span className="mt-1 flex-1 text-xs leading-5 text-muted-foreground">
                              {homeDescriptions[id] ??
                                (ar
                                  ? "افتح مساحة العمل المصرح بها."
                                  : "Open the authorized workspace.")}
                            </span>
                            <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                              {ar ? "فتح مساحة العمل" : "Open workspace"}
                              <ArrowUpRight size={14} className="rtl:-scale-x-100" />
                            </span>
                          </button>
                        ))}
                      </div>
                      <div className="mt-5">
                        <OperationsInbox token={token} ar={ar} defaultExpanded />
                      </div>
                    </>
                  ) : (
                    <section className="rounded-2xl border border-dashed bg-card px-5 py-12 text-center">
                      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
                        <Building2 size={25} />
                      </span>
                      <h3 className="mt-4 text-lg font-bold">
                        {ar ? "اختر الفندق لبدء الإدارة" : "Choose a hotel to start managing"}
                      </h3>
                      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
                        {ar
                          ? "حدد الفندق من قائمة نطاق التشغيل حتى تظهر لك مساحات العمل المرتبطة بصلاحيات حسابك."
                          : "Select a hotel in the operating scope panel to see the workspaces assigned to your account."}
                      </p>
                    </section>
                  )}
                </section>
              )}
              {page === "inbox" && access && <OperationsInbox token={token} ar={ar} />}
              {page === "directory" && portal === "platform" && access && (
                <>
                  <div className="portfolio-hub">
                    <h2>{ar ? "إدارة الفنادق والشركات" : "Hotels and companies"}</h2>
                    <nav aria-label={ar ? "مساحات الإدارة" : "Administration views"}>
                      {(
                        [
                          ["overview", DoorOpen, ar ? "الفنادق" : "Hotels"],
                          ["settings", Settings2, ar ? "الإعدادات" : "Settings"],
                          ["new", Plus, ar ? "إنشاء جديد" : "Create"],
                        ] as const
                      ).map(([id, Icon, title]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={view === id}
                          onClick={() => {
                            delegate(undefined);
                            switchView(id);
                            document
                              .querySelector(".portfolio-hub")
                              ?.scrollIntoView({ block: "start" });
                          }}
                        >
                          <Icon size={19} />
                          {title}
                        </button>
                      ))}
                    </nav>
                  </div>
                  {view === "overview" && (
                    <ExecutiveOverview
                      onManage={(company, hotel) => delegate({ company, hotel })}
                      token={token}
                      ar={ar}
                      allowed={access.items.map((h) => h.property_id)}
                      onOpen={(id) => {
                        const h = access.items.find((x) => x.property_id === id);
                        if (h) {
                          select(h);
                          navigate(h.can_manage || h.can_self ? "desk" : "home");
                        }
                      }}
                    />
                  )}
                  {view === "new" && (
                    <PlatformSetup
                      token={token}
                      ar={locale === "ar"}
                      empty={!access.items.length}
                      onCreated={(id) => {
                        switchView("overview");
                        setSection("desk");
                        setSelected(id);
                        setSession(null);
                        setManager(true);
                        open(false);
                        openStock(false);
                        showAccounts(false);
                        reload((n) => n + 1);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    />
                  )}
                  {(delegation || view === "settings") && (
                    <PlatformDirectory
                      key={delegation?.hotel ?? "registry"}
                      focus={delegation}
                      dismiss={() => delegate(undefined)}
                      token={token}
                      ar={locale === "ar"}
                      expired={() => {
                        clear();
                        setError(s.expired);
                      }}
                    />
                  )}
                </>
              )}
              {active && (
                <>
                  <div hidden={page !== "desk"}>
                    {(active.can_manage || active.can_self) && (
                      <RoomDesk
                        navigate={navigate}
                        intent={
                          deskIntent?.property === active.property_id
                            ? deskIntent.destination
                            : undefined
                        }
                        owner={portal === "platform"}
                        key={active.company_id + active.property_id}
                        token={token}
                        scope={{ companyId: active.company_id, propertyId: active.property_id }}
                        ar={locale === "ar"}
                        expire={() => {
                          clear();
                          setError(s.expired);
                        }}
                      />
                    )}
                  </div>
                  {page === "guests" && active.can_guest_crm && (
                    <GuestCrmWorkspace
                      key={active.company_id + ":" + active.property_id}
                      token={token}
                      scope={{ companyId: active.company_id, propertyId: active.property_id }}
                      ar={ar}
                      onExpired={() => {
                        clear();
                        setError(s.expired);
                      }}
                    />
                  )}
                  {page === "finance" && (
                    <OperationalFinance
                      key={"finance:" + active.company_id + active.property_id}
                      token={token}
                      scope={{ companyId: active.company_id, propertyId: active.property_id }}
                      ar={locale === "ar"}
                    />
                  )}
                  {page === "operations" && (active.can_manage || active.can_self) && (
                    <LiveOperations
                      key={active.company_id + ":" + active.property_id}
                      token={token}
                      scope={{ companyId: active.company_id, propertyId: active.property_id }}
                      ar={locale === "ar"}
                      onExpired={() => {
                        clear();
                        setError(s.expired);
                      }}
                    />
                  )}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {page === "team" && (
                      <>
                        {(active.can_manage || active.can_self) &&
                          employeeLinks.map(([to, title, Icon]) => (
                            <Link className={link} key={to} to={to} onClick={() => select(active)}>
                              <Icon size={20} />
                              {title}
                            </Link>
                          ))}
                        {active.can_manage && (
                          <button
                            type="button"
                            className={link}
                            aria-expanded={accounts}
                            onClick={() => showAccounts(!accounts)}
                          >
                            <KeyRound size={20} />
                            {locale === "ar"
                              ? "حسابات الموظفين والصلاحيات"
                              : "Staff accounts and access"}
                          </button>
                        )}
                      </>
                    )}
                    {page === "supply" && (
                      <>
                        {active.can_intake && (
                          <Link
                            className={link}
                            to="/procurement"
                            search={{ register: "live" }}
                            onClick={() => select(active)}
                          >
                            <Truck size={20} />
                            {m.intake}
                          </Link>
                        )}
                        {(active.can_intake || active.can_master) && (
                          <button
                            type="button"
                            className={link}
                            aria-expanded={catalog}
                            onClick={() => open(!catalog)}
                          >
                            <Warehouse size={20} />
                            {active.can_master ? m.manage : m.master}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  {page === "team" && active.can_manage && (
                    <IdentityProvisioning
                      key={active.company_id + ":" + active.property_id + ":identity"}
                      token={token}
                      ar={locale === "ar"}
                      mode="staff"
                      onCreated={() => refreshStaff((v) => v + 1)}
                      companyId={active.company_id}
                      propertyId={active.property_id}
                    />
                  )}
                  {page === "team" && active.can_manage && (
                    <EmployeeRecords
                      key={active.company_id + ":" + active.property_id + ":" + staffRevision}
                      token={token}
                      scope={{ companyId: active.company_id, propertyId: active.property_id }}
                      ar={locale === "ar"}
                    />
                  )}
                  {page === "team" && active.can_manage && accounts && (
                    <section className="min-w-0 space-y-3">
                      <p className="text-sm text-muted-foreground">
                        {locale === "ar"
                          ? "أنشئ حساب الموظف من النموذج أعلاه، ثم استخدم السجل لإدارة صلاحياته وسجل التغييرات."
                          : "Create the employee account using the form above, then use this register to manage access and review changes."}
                      </p>
                      <StaffAccessConsole
                        key={active.company_id + ":" + active.property_id}
                        token={token}
                        scope={{ companyId: active.company_id, propertyId: active.property_id }}
                        ar={locale === "ar"}
                        onExpired={() => {
                          clear();
                          setError(s.expired);
                        }}
                      />
                    </section>
                  )}
                  {page === "supply" && (
                    <>
                      {active.can_intake && (
                        <SourcingInbox
                          key={active.company_id + active.property_id}
                          hotel={active}
                          token={token}
                          onExpire={() => {
                            clear();
                            setError(s.expired);
                          }}
                        />
                      )}
                      {(active.can_intake || active.can_master) && (
                        <Button
                          id="inventory"
                          variant="outline"
                          aria-expanded={stock}
                          onClick={() => openStock(!stock)}
                        >
                          {purchasing.inventory}
                        </Button>
                      )}
                      {stock && (active.can_intake || active.can_master) && (
                        <WorkspaceTabs
                          key={active.company_id + ":" + active.property_id + ":stock"}
                          ar={ar}
                          label={messages.chooseInventory}
                          panels={[
                            {
                              id: "purchase",
                              label: messages.purchaseStock,
                              content: (
                                <LivePurchaseStock
                                  scope={{
                                    companyId: active.company_id,
                                    propertyId: active.property_id,
                                  }}
                                  token={token}
                                />
                              ),
                            },
                            {
                              id: "recipes",
                              label: messages.cafeRecipes,
                              allowed: active.can_manage || active.can_master,
                              content: (
                                <LiveCafeRecipes
                                  scope={{
                                    companyId: active.company_id,
                                    propertyId: active.property_id,
                                  }}
                                  token={token}
                                />
                              ),
                            },
                            {
                              id: "stock",
                              label: messages.stockMaster,
                              content: <StockMaster hotel={active} token={token} />,
                            },
                            {
                              id: "movements",
                              label: messages.stockMovements,
                              content: (
                                <StockMovementWorkspace
                                  scope={{
                                    companyId: active.company_id,
                                    propertyId: active.property_id,
                                  }}
                                  token={token}
                                  ar={ar}
                                />
                              ),
                            },
                          ]}
                        />
                      )}
                      {catalog && (active.can_intake || active.can_master) && (
                        <SupplierMaster
                          key={active.property_id + String(active.can_master)}
                          hotel={active}
                          token={token}
                          onExpire={() => {
                            clear();
                            setError(s.expired);
                          }}
                        />
                      )}
                    </>
                  )}
                </>
              )}
              {page === "finance" && <FundingLink token={token} className={link} />}
              {page === "supply" && (
                <Link className={link} to="/procurement" search={{ register: "requisitions" }}>
                  {purchasing.title}
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
