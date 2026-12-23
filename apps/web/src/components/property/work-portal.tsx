import { DoorOpen, Wallet, Inbox, Settings2, ClipboardList } from "lucide-react";
import { OperationsInbox } from "./operations-inbox";
import { PlatformSetup } from "./platform-setup";
import { portalHeaders } from "@/services/portal-session";
import { LivePurchaseStock, LiveCafeRecipes } from "./supply-chain-live";
import { StockMovementWorkspace } from "./stock-movement-page";
import { LiveOperations } from "./live-operations";
import { OperationalFinance } from "./operational-finance";
import { RoomDesk } from "./room-desk";
import { PlatformDirectory } from "./platform-directory";
import { StaffAccessConsole } from "./staff-access-console";
import { SourcingInbox } from "./sourcing-inbox";
import { FundingLink } from "./funding-page";
import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  CalendarRange,
  Clock3,
  Eye,
  EyeOff,
  Hotel as HotelIcon,
  KeyRound,
  LogOut,
  ShieldCheck,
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

const card = "rounded-2xl border bg-card p-5 shadow-sm sm:p-7";
const link =
  "flex min-h-16 min-w-0 items-center gap-3 rounded-xl border bg-card px-4 py-3 text-start text-sm font-medium hover:border-primary/50 hover:bg-accent/40 focus-visible:outline-primary disabled:opacity-50";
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
  const [accounts, showAccounts] = useState(false);
  const [section, setSection] = useState("desk");
  const ar = locale === "ar";
  function navigate(page: string) {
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
      const result = await authenticate(
        String(form.get("email")).trim(),
        String(form.get("password")),
        staffLogin ? String(form.get("branch")).trim() : undefined,
        portal,
      );
      const available = result.access.items;
      const initial = result.access.items.length === 1 ? result.access.items[0] : undefined;
      setChoices({ count: available.length, items: available });
      setSection("desk");
      setSelected(initial?.property_id ?? "");
      setManager(!!initial?.can_manage && !initial.can_self);
      setNotice("");
      setSession(null);
      setAccess(result.access);
      justVerified.current = true;
      setAudience(portal);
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
    setSection("desk");
    setSelected(h.property_id);
    setSession(null);
    setNotice("");
    setManager(h.can_manage && !h.can_self);
    open(false);
    openStock(false);
    showAccounts(false);
  }
  const menu = [
    ...(active && (active.can_manage || active.can_self)
      ? [
          { id: "desk", label: ar ? "الغرف والحجوزات" : "Rooms & bookings", icon: DoorOpen },
          { id: "operations", label: ar ? "تشغيل الفندق" : "Operations", icon: ClipboardList },
        ]
      : []),
    ...(active
      ? [
          { id: "finance", label: ar ? "الحسابات والتحصيل" : "Finance", icon: Wallet },
          { id: "team", label: ar ? "الفريق والصلاحيات" : "Team & access", icon: Users },
        ]
      : []),
    { id: "inbox", label: ar ? "مركز المتابعة" : "Inbox", icon: Inbox },
    { id: "supply", label: ar ? "المشتريات والمخازن" : "Procurement & stock", icon: Warehouse },
    ...(portal === "platform"
      ? [
          {
            id: "directory",
            label: ar ? "الشركات والفنادق" : "Hotels & companies",
            icon: Settings2,
          },
        ]
      : []),
  ];
  const page =
    !active && portal === "platform" && section === "desk"
      ? "directory"
      : menu.some((i) => i.id === section)
        ? section
        : menu[0]?.id;
  const employeeLinks = [
    ["/people-access", m.team, Users],
    ["/attendance", m.time, Clock3],
    ["/shift-scheduling", m.shift, CalendarRange],
    ["/leave-management", m.leave, CalendarDays],
  ] as const;
  return (
    <section data-testid="work-portal" className="mx-auto max-w-7xl space-y-6 py-3 sm:py-8">
      {!token && (
        <Link to="/access" className="text-sm underline">
          {locale === "ar" ? "كل البوابات" : "All portals"}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <ShieldCheck size={18} />
          {token ? m.verified : m.eyebrow}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" aria-label={topbar.switchLanguage} onClick={toggleLocale}>
            {topbar.languageShort}
          </Button>
          {token && (
            <Button variant="outline" disabled={busy} onClick={() => void logout()}>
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
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <div className="relative flex min-h-52 flex-col justify-between gap-7 overflow-hidden rounded-2xl bg-[#322920] p-6 text-[#fffaf1] sm:p-9">
            <HotelIcon
              size={196}
              strokeWidth={0.65}
              aria-hidden="true"
              className="pointer-events-none absolute -end-9 -top-6 text-[#c9a874]/15"
            />
            <div className="relative space-y-4">
              <span className="inline-flex rounded-xl border border-[#c9a874]/40 p-3 text-[#ead0a5]">
                <Building2 size={27} />
              </span>
              <h1 className="text-3xl font-semibold leading-snug">
                {portal === "platform"
                  ? locale === "ar"
                    ? "إدارة المنصة"
                    : "Platform administration"
                  : locale === "ar"
                    ? "إدارة الشركة والفندق"
                    : "Company & hotel management"}
              </h1>
              <p className="max-w-sm text-sm leading-7 text-[#eee2d2]">{m.intro}</p>
            </div>
            <Link
              to="/people-access"
              className="relative flex w-fit items-center gap-2 text-sm text-[#ead0a5] hover:underline"
            >
              <KeyRound size={16} />
              {m.invite}
            </Link>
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
                    const mode = e.target.value;
                    e.currentTarget.form?.reset();
                    setStaffLogin(mode === "staff");
                    setError("");
                    show(false);
                  }}
                >
                  <option value="staff">{locale === "ar" ? "مدير فندق" : "Hotel manager"}</option>
                  <option value="admin">
                    {locale === "ar" ? "إدارة الشركة" : "Company administrator"}
                  </option>
                </select>
              </label>
            )}
            {staffLogin && (
              <label className="grid gap-2 text-sm font-medium">
                {locale === "ar" ? "كود المنشأة" : "Hotel code"}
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
                    ? "لو الكود متكرر، اكتب كود الشركة/كود الفندق."
                    : "For shared codes use company/hotel."}
                </span>
              </label>
            )}
            <label className="grid gap-2 text-sm font-medium">
              {s.email}
              <Input
                required
                autoComplete="username"
                name="email"
                dir="ltr"
                type="email"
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
        </div>
      ) : (
        <>
          <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <aside className="min-w-0 space-y-3 lg:sticky lg:top-5">
              <div className={card + " space-y-3"}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="text-base font-semibold">{ar ? "مساحة العمل" : "Workspace"}</h1>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      open(false);
                      openStock(false);
                      showAccounts(false);
                      setAccess(null);
                      reload((n) => n + 1);
                    }}
                  >
                    {s.refresh}
                  </Button>
                </div>
                {access && access.items.length > 0 ? (
                  <>
                    <label className="grid min-w-0 gap-2 text-sm font-medium">
                      {s.hotel}
                      <select
                        className="h-11 min-w-0 max-w-full rounded-lg border bg-background px-3"
                        value={active?.property_id ?? ""}
                        disabled={busy}
                        onChange={(e) => {
                          const h = access.items.find((row) => row.property_id === e.target.value);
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
                            {h.company_name} · {h.property_name} ({h.property_code})
                          </option>
                        ))}
                      </select>
                    </label>
                    {active && (
                      <p className="break-words text-sm text-muted-foreground">
                        <bdi>{active.company_name}</bdi> · <bdi>{active.property_name}</bdi> ·{" "}
                        <bdi>{active.property_code}</bdi>
                      </p>
                    )}
                    {active && (
                      <Link
                        className="inline-block text-sm underline"
                        to="/book"
                        search={{ companyId: active.company_id, propertyId: active.property_id }}
                      >
                        {locale === "ar" ? "رابط حجز هذا الفندق" : "Property booking link"}
                      </Link>
                    )}
                    {access.count > access.items.length && <p>{m.limited}</p>}
                  </>
                ) : access ? (
                  <p>
                    {locale === "ar"
                      ? "لا يوجد فندق مرتبط بحسابك حتى الآن."
                      : "No property is linked to this account yet."}
                  </p>
                ) : (
                  !error && <p role="status">{s.working}</p>
                )}
              </div>
              <nav
                aria-label={ar ? "أقسام الإدارة" : "Management sections"}
                className="grid grid-cols-2 gap-1 rounded-2xl border bg-card p-2 sm:grid-cols-3 lg:grid-cols-1"
              >
                {menu.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-current={page === id ? "page" : undefined}
                    onClick={() => navigate(id)}
                    className={
                      "flex items-center gap-2 rounded-xl px-3 py-3 text-start text-sm font-medium " +
                      (page === id ? "bg-[#203e3a] text-white" : "hover:bg-muted")
                    }
                  >
                    <Icon size={17} className="shrink-0" />
                    {label}
                  </button>
                ))}
              </nav>
            </aside>
            <div className="min-w-0 space-y-4">
              {active && (
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-2xl font-semibold">{active.property_name}</h2>
                  <span className="text-sm text-muted-foreground">
                    {menu.find((i) => i.id === page)?.label}
                  </span>
                </header>
              )}
              {page === "inbox" && access && <OperationsInbox token={token} ar={ar} />}
              {page === "directory" && portal === "platform" && access && (
                <PlatformSetup
                  token={token}
                  ar={locale === "ar"}
                  empty={!access.items.length}
                  onCreated={(id) => {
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
              {active && (
                <>
                  <div hidden={page !== "desk"}>
                    {(active.can_manage || active.can_self) && (
                      <RoomDesk
                        navigate={navigate}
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
                  {page === "team" && active.can_manage && accounts && (
                    <section className="min-w-0 space-y-3">
                      <p className="text-sm text-muted-foreground">
                        {locale === "ar"
                          ? "حدّث السجل، ثم اختر القسم والدور لإصدار دعوة. سلّم بيانات الدعوة للموظف عبر قناة خاصة."
                          : "Refresh the register, then choose a department and role to issue an invitation. Share the invitation details privately."}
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
                        <div className="space-y-4">
                          <LivePurchaseStock
                            key={active.company_id + ":" + active.property_id + ":purchase"}
                            scope={{ companyId: active.company_id, propertyId: active.property_id }}
                            token={token}
                          />
                          {(active.can_manage || active.can_master) && (
                            <LiveCafeRecipes
                              key={active.company_id + ":" + active.property_id + ":recipes"}
                              scope={{
                                companyId: active.company_id,
                                propertyId: active.property_id,
                              }}
                              token={token}
                            />
                          )}
                          <StockMaster
                            key={active.company_id + active.property_id + String(active.can_master)}
                            hotel={active}
                            token={token}
                          />
                          <StockMovementWorkspace
                            key={active.company_id + ":" + active.property_id}
                            scope={{ companyId: active.company_id, propertyId: active.property_id }}
                            token={token}
                            ar={locale === "ar"}
                          />
                        </div>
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
              {page === "directory" && portal === "platform" && (
                <PlatformDirectory
                  token={token}
                  ar={locale === "ar"}
                  expired={() => {
                    clear();
                    setError(s.expired);
                  }}
                />
              )}
              {page === "finance" && <FundingLink token={token} className={link} />}
              {page === "supply" && (
                <Link className={link} to="/procurement" search={{ register: "requisitions" }}>
                  {purchasing.title}
                </Link>
              )}
              {page === "team" && (
                <Link
                  className="inline-block text-sm underline underline-offset-4"
                  to="/people-access"
                >
                  {m.invite}
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
