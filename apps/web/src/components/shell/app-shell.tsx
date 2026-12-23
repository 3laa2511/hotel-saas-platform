import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";

import { PermissionDenied } from "@/components/states";
import { getModuleByPath } from "@/config/navigation";
import { useWorkspace } from "@/providers/workspace-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePreferences } from "@/providers/preferences-provider";

import { AppSidebar } from "./app-sidebar";
import { MobileNav } from "./mobile-nav";
import { TopBar } from "./top-bar";

/**
 * Application frame: sidebar (desktop/tablet), top bar, page area and the phone bottom bar.
 * Layout uses logical properties only, so Arabic (RTL) and English (LTR) share one markup.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { t, locale } = usePreferences();
  const {canAccess}=useWorkspace();
  const [collapsed, setCollapsed] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isPublicEntry = pathname === "/access" || pathname === "/book";
  const module=getModuleByPath(pathname);
  // These pages render authenticated, server-scoped workspaces, not preview records.
  // The legacy People & Access demo must still honor preview-role restrictions.
  const peopleDemo = useRouterState({ select: (state) => {
    const search = state.location.search as Record<string, unknown>;
    return search["preview"] === "demo" || search["section"] === "hr-development";
  }});
  const liveWorkforceEntry = pathname === "/attendance" || pathname === "/shift-scheduling" ||
    pathname === "/leave-management" || (pathname === "/people-access" && !peopleDemo);
  const liveProcurement = useRouterState({ select: (state) =>
    state.location.pathname === "/procurement" &&
    ["live", "requisitions", "budgets"].includes(String((state.location.search as Record<string, unknown>)["register"])) });
  // The register resolves its own authenticated scope. Do not display the preview hotel's selector.
  if (liveProcurement) {
    return <main id="main-content" className="min-h-dvh bg-background px-4 py-6 sm:px-8 sm:py-10">{children}</main>;
  }
  const blocked=Boolean(module&&!liveWorkforceEntry&&!canAccess(module.key));

  if (isPublicEntry) {
    return (
      <div className="min-h-dvh bg-background">
        <header className="border-b bg-card/80 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link to="/access" className="flex items-center gap-2 font-semibold tracking-tight"><span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">H</span><span className={pathname === "/book" ? "hidden sm:inline" : ""}>Hospitality<span className="text-primary">OS</span></span></Link>
            <nav className="flex items-center gap-2 text-sm"><Link to="/book" className="rounded-md px-3 py-2 text-muted-foreground hover:bg-accent hover:text-foreground">{locale === "ar" ? "احجز إقامتك" : "Book a stay"}</Link>{pathname === "/book" && <Link to="/access" className="rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground hover:bg-primary/90">{locale === "ar" ? "تسجيل الدخول" : "Sign in"}</Link>}</nav>
          </div>
        </header>
        <main id="main-content" className="px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <footer className="border-t py-5 text-center text-xs text-muted-foreground">HospitalityOS · {new Date().getFullYear()}</footer>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        {t.common.skipToContent}
      </a>
      <div className="flex min-h-dvh w-full min-w-0 overflow-x-clip">
        <AppSidebar collapsed={collapsed} onToggle={() => setCollapsed((current) => !current)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 overflow-x-clip px-3 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 outline-hidden sm:px-4 sm:pt-5 md:px-6 lg:pb-10 md:pt-6"
          >
            {(liveWorkforceEntry || pathname === "/") && <Link to="/access" className="mx-auto mb-2 block max-w-4xl px-4 text-sm font-medium underline underline-offset-4">{t.workspacePortal.portal}</Link>}
            {blocked?<div className="panel"><PermissionDenied/></div>:children}
          </main>
        </div>
      </div>
      <MobileNav />
    </TooltipProvider>
  );
}