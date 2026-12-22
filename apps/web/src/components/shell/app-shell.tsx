import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePreferences } from "@/providers/preferences-provider";

export function AppShell({ children }: { children: ReactNode }) {
  const { locale, t } = usePreferences();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (pathname === "/worker-cleaning") return <>{children}</>;
  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-dvh bg-background">
        <header className="border-b bg-card/80 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link to="/access" className="flex items-center gap-2 font-semibold tracking-tight"><span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">H</span><span className={pathname === "/book" ? "hidden sm:inline" : ""}>Hospitality<span className="text-primary">OS</span></span></Link>
            <nav className="flex items-center gap-2 text-sm"><Link to="/book" className="rounded-md px-3 py-2 text-muted-foreground hover:bg-accent hover:text-foreground">{locale === "ar" ? "احجز إقامتك" : "Book a stay"}</Link>{pathname === "/book" && <Link to="/access" className="rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground hover:bg-primary/90">{locale === "ar" ? "تسجيل الدخول" : "Sign in"}</Link>}</nav>
          </div>
        </header>
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          {pathname !== "/access" && <Link to="/access" className="mb-4 inline-block text-sm underline">{t.workspacePortal.portal}</Link>}
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
