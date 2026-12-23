import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import {
  Building2,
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
  const { locale, t } = usePreferences();
  const { audience, token, choices, selected } = useWorkforceSession();
  const { pathname, searchStr } = useRouterState({ select: (s) => s.location });
  const query = new URLSearchParams(searchStr);
  const search = { companyId: query.get("companyId"), propertyId: query.get("propertyId") };
  const ar = locale === "ar";
  const hotel = choices?.items.find((x) => x.property_id === selected);
  const guest =
    pathname === "/guest/login" || pathname === "/book" || !!(pathname === "/access" && search.companyId && search.propertyId);
  const signed = !!token && !guest && audience!=="staff";
  if (pathname === "/worker-cleaning") return <>{children}</>;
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
    "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted";
  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-dvh bg-background">
        <header className="border-b bg-card">
          <div className="mx-auto flex h-16 max-w-screen-2xl items-center justify-between gap-2 px-4 sm:px-6">
            <Link
              to="/access"
              search={{}}
              className="flex items-center gap-2 font-semibold tracking-tight"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Building2 size={21} />
              </span>
              <span className="hidden sm:inline">
                Hospitality<span className="text-primary">OS</span>
              </span>
            </Link>
            {signed && hotel && (
              <span className="truncate text-sm font-medium">
                <bdi>{hotel.company_name}</bdi> · <bdi>{hotel.property_name}</bdi>
              </span>
            )}
            {pathname === "/book" ? (
              <Link className={item} to="/access" search={{}}>
                {t.workspacePortal.portal}
              </Link>
            ) : (
              <Link to="/book" search={booking} className={item}>
                {ar ? "احجز إقامتك" : "Book a stay"}
              </Link>
            )}
          </div>
        </header>
        <div
          className={
            "mx-auto max-w-screen-2xl " +
            (signed ? "lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]" : "")
          }
        >
          {signed && (
            <aside className="border-b bg-card lg:min-h-[calc(100dvh-4rem)] lg:border-e lg:border-b-0">
              <nav
                aria-label={ar ? "التنقل الرئيسي" : "Main navigation"}
                className="flex gap-1 overflow-x-auto p-3 lg:sticky lg:top-0 lg:max-h-dvh lg:flex-col"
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
                      className={item + (pathname === to ? " bg-primary/10 text-primary" : "")}
                    >
                      <Icon size={17} />
                      {ar ? arabic : english}
                    </Link>
                  );
                })}
                {hotel && (
                  <Link to="/procurement" search={{ register: "requisitions" }} className={item}>
                    <ClipboardList size={17} />
                    {ar ? "طلبات الشراء" : "Requisitions"}
                  </Link>
                )}
                {(hotel?.can_master || hotel?.can_intake) && (
                  <Link to="/access" hash="inventory" className={item}>
                    <Warehouse size={17} />
                    {ar ? "المخازن" : "Inventory"}
                  </Link>
                )}
              </nav>
            </aside>
          )}
          <main id="main-content" className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
