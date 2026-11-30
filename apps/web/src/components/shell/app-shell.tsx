import { useState, type ReactNode } from "react";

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
  const { t } = usePreferences();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <TooltipProvider delayDuration={200}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        {t.common.skipToContent}
      </a>
      <div className="flex min-h-dvh w-full">
        <AppSidebar collapsed={collapsed} onToggle={() => setCollapsed((current) => !current)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-5 outline-hidden md:px-6 md:pb-10 md:pt-6"
          >
            {children}
          </main>
        </div>
      </div>
      <MobileNav />
    </TooltipProvider>
  );
}