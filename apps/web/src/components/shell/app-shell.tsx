import { TeamClock } from "@/components/property/team-clock";
import { usePresence } from "@/components/customer/demand";
import { GuestSession } from "@/components/customer/guest-session";
import { Concierge } from "@/components/customer/concierge";
import { useState, type ReactNode } from "react";
import { BrandMark } from "@/components/common/brand-mark";
import { Link, useRouterState } from "@tanstack/react-router";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import {
  Languages,
  PanelLeft,
  ChartColumn,
  ClipboardList,
  Clock,
  House,
  CalendarDays,
  Receipt,
  Users,
  Wallet,
  Warehouse,
} from "lucide-react";

export function AppShell({ children }: { children: ReactNode }) {
  const { locale, t, toggleLocale } = usePreferences();
  const guestState = useState<string | null>(null);
  const [guestKey] = guestState;
  const [routeChat, route] = useState<{ token: string; propertyId: string } | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const { audience, token, choices, selected } = useWorkforceSession();
  const { pathname, searchStr } = useRouterState({ select: (s) => s.location });
  usePresence(
    token &&
      (pathname === "/platform/login" ||
        pathname === "/management/login" ||
        pathname === "/staff/login")
      ? "/work"
      : pathname,
  );
  const query = new URLSearchParams(searchStr);
  const search = { companyId: query.get("companyId"), propertyId: query.get("propertyId") };
  const ar = locale === "ar";
  // The public product site has its own navigation, separate from operational and guest portals.
  if (pathname === "/") return <>{children}</>;
  const hotel = choices?.items.find((x) => x.property_id === selected);
  const guest =
    pathname === "/about" ||
    (pathname === "/access" && !token) ||
    pathname === "/guest/login" ||
    pathname === "/book" ||
    !!(pathname === "/access" && search.companyId && search.propertyId);
  const signed = !!token && !guest && audience !== "staff";
  // The authenticated management/platform portal provides its own task-oriented navigation.
  // Avoid rendering a second, unrelated global menu around that workspace.
  const weekly = ["/team-planner", "/my-week", "/my-tasks"].includes(pathname);
  const dedicatedPortal =
    weekly ||
    pathname === "/team-time" ||
    pathname === "/live-demand" ||
    pathname === "/management/login" ||
    pathname === "/platform/login";
  const showOuterNavigation = signed && !dedicatedPortal;
  if (guestKey && !guest)
    return (
      <div className="mx-auto max-w-lg p-8">
        <p>{ar ? "الجلسة الحالية مخصصة للنزلاء." : "This session is for guests."}</p>
        <Link className="text-primary underline" to="/guest/login">
          {ar ? "العودة لحسابي" : "Back to my account"}
        </Link>
      </div>
    );
  if (pathname === "/worker-cleaning")
    return (
      <div className="meridian-workspace">
        {children}
        {audience === "platform" && <Concierge ar={ar} guest={false} token={token} />}
      </div>
    );
  const booking =
    guest && search.companyId && search.propertyId
      ? { companyId: String(search.companyId), propertyId: String(search.propertyId) }
      : hotel
        ? { companyId: hotel.company_id, propertyId: hotel.property_id }
        : {};
  const links = [
    ["/access", House, "لوحة العمل", "Workspace"],
    ["/finance", Wallet, "الحسابات", "Finance"],
    ["/reports", ChartColumn, "التقارير", "Reports"],
    ["/cashier-shift", Clock, "وردية الصندوق", "Cashier shift"],
    ["/folios", Receipt, "حسابات النزلاء", "Guest folios"],
    ["/procurement", ClipboardList, "المشتريات", "Procurement"],
    ["/people-access", Users, "الموظفون", "Staff"],
    ["/attendance", Clock, "الحضور والانصراف", "Attendance"],
    ["/shift-scheduling", CalendarDays, "الورديات", "Shifts"],
    ["/leave-management", CalendarDays, "الإجازات", "Leave"],
  ] as const;
  const item =
    "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
  return (
    <GuestSession.Provider value={guestState}>
      <TooltipProvider delayDuration={200}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          {t.common.skipToContent}
        </a>
        <div className="meridian-workspace min-h-dvh bg-background">
          <header className="sticky top-0 z-30 border-b bg-card/95 shadow-xs backdrop-blur">
            <div className="mx-auto flex h-16 max-w-screen-2xl items-center justify-between gap-2 px-4 sm:px-6">
              <Link
                to={guest ? "/about" : "/access"}
                search={{}}
                aria-label={t.app.name}
                className="flex items-center gap-2 font-semibold tracking-tight"
              >
                <BrandMark className="size-9" />
                <span className="hidden text-sm min-[420px]:block sm:text-base">
                  Hospitality<span className="text-primary">OS</span>
                </span>
              </Link>
              {signed && hotel && pathname !== "/team-planner" && (
                <div className="min-w-0 flex-1 border-s ps-3 text-sm">
                  <p className="truncate font-semibold">
                    <bdi>{hotel.property_name}</bdi>
                  </p>
                  {hotel.company_name.trim() !== hotel.property_name.trim() && (
                    <p className="truncate text-xs text-muted-foreground">
                      <bdi>{hotel.company_name}</bdi>
                    </p>
                  )}
                </div>
              )}
              <div className="flex shrink-0 items-center gap-2">
                {(!dedicatedPortal || weekly) && pathname !== "/access" && pathname !== "/staff/login" && (
                  <button
                    type="button"
                    onClick={toggleLocale}
                    aria-label={t.topbar.switchLanguage}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border bg-card px-3 text-xs font-semibold hover:bg-muted"
                  >
                    <Languages size={16} />
                    <span className="hidden sm:inline">{t.topbar.languageShort}</span>
                  </button>
                )}
                {weekly ? null : pathname === "/book" ? (
                  <Link
                    className="rounded-xl border bg-card px-3 py-2.5 text-sm font-medium hover:bg-muted"
                    to="/about"
                    search={{}}
                  >
                    {ar ? "عن إقامتك" : "About your stay"}
                  </Link>
                ) : (
                  <Link
                    to="/book"
                    search={booking}
                    className="rounded-xl bg-primary px-3 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:text-sm"
                  >
                    {dedicatedPortal
                      ? ar
                        ? "بوابة الحجز"
                        : "Booking portal"
                      : ar
                        ? "احجز إقامتك"
                        : "Book a stay"}
                  </Link>
                )}
              </div>
            </div>
          </header>
          <div
            className={
              "mx-auto max-w-screen-2xl " +
              (showOuterNavigation
                ? collapsed
                  ? "lg:grid lg:grid-cols-[4.5rem_minmax(0,1fr)]"
                  : "lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]"
                : "")
            }
          >
            {showOuterNavigation && (
              <aside className="border-b bg-sidebar text-sidebar-foreground lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:flex-col lg:border-e lg:border-b-0">
                <nav
                  aria-label={t.nav.primaryLabel}
                  className="meridian-nav meridian-tabs flex gap-1 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto"
                >
                  {links.map(([to, Icon, arabic, english]) => {
                    if (!hotel && to !== "/access") return null;
                    if (to === "/procurement" && !hotel?.can_intake) return null;
                    if (
                      [
                        "/people-access",
                        "/attendance",
                        "/shift-scheduling",
                        "/leave-management",
                      ].includes(to) &&
                      !hotel?.can_self &&
                      !hotel?.can_manage
                    )
                      return null;
                    return (
                      <Link
                        key={to}
                        to={to}
                        title={ar ? arabic : english}
                        aria-current={pathname === to && to !== "/procurement" ? "page" : undefined}
                        className={
                          item +
                          (pathname === to
                            ? " bg-sidebar-accent text-sidebar-accent-foreground"
                            : "") +
                          (collapsed ? " lg:justify-center" : "")
                        }
                      >
                        <Icon size={18} className="shrink-0" aria-hidden="true" />
                        <span className={collapsed ? "lg:sr-only" : ""}>
                          {ar ? arabic : english}
                        </span>
                      </Link>
                    );
                  })}
                  {hotel && (
                    <Link
                      to="/procurement"
                      search={{ register: "requisitions" }}
                      className={item + (collapsed ? " lg:justify-center" : "")}
                      title={ar ? "طلبات الشراء" : "Requisitions"}
                    >
                      <ClipboardList size={18} className="shrink-0" aria-hidden="true" />
                      <span className={collapsed ? "lg:sr-only" : ""}>
                        {ar ? "طلبات الشراء" : "Requisitions"}
                      </span>
                    </Link>
                  )}
                  {(hotel?.can_master || hotel?.can_intake) && (
                    <Link
                      to="/access"
                      hash="inventory"
                      className={item + (collapsed ? " lg:justify-center" : "")}
                      title={ar ? "المخازن" : "Inventory"}
                    >
                      <Warehouse size={18} className="shrink-0" aria-hidden="true" />
                      <span className={collapsed ? "lg:sr-only" : ""}>
                        {ar ? "المخازن" : "Inventory"}
                      </span>
                    </Link>
                  )}
                </nav>
                <div className="hidden border-t border-sidebar-border p-3 lg:block">
                  <button
                    type="button"
                    onClick={() => setCollapsed((v) => !v)}
                    aria-expanded={!collapsed}
                    className={item + " w-full" + (collapsed ? " justify-center" : "")}
                    title={collapsed ? t.nav.expand : t.nav.collapse}
                  >
                    <PanelLeft size={18} className="shrink-0 rtl:-scale-x-100" aria-hidden="true" />
                    <span className={collapsed ? "sr-only" : ""}>
                      {collapsed ? t.nav.expand : t.nav.collapse}
                    </span>
                  </button>
                </div>
              </aside>
            )}
            <main
              id="main-content"
              tabIndex={-1}
              style={{ paddingBottom: "6rem" }}
              className={
                "mx-auto w-full min-w-0 outline-hidden " +
                (dedicatedPortal
                  ? "max-w-none px-0 py-3 sm:px-2 lg:py-4"
                  : "max-w-[1440px] px-3 py-5 sm:px-6 lg:py-8")
              }
            >
              {!guest && <TeamClock route={route} />}
              {children}
            </main>
          </div>
        </div>
        {(guest ||
          audience === "platform" ||
          (routeChat?.token === token && routeChat?.propertyId === selected)) && (
          <Concierge
            key={(guest ? "guest" : audience) + (guest ? guestKey : token)}
            ar={ar}
            guest={guest}
            token={guest ? guestKey : token}
          />
        )}
      </TooltipProvider>
    </GuestSession.Provider>
  );
}
