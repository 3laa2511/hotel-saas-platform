import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutGrid } from "lucide-react";
import { useState } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ROLE_MOBILE_PRIMARY } from "@/config/access";
import { getModule, getModuleByPath, type ModuleDefinition, type ModulePath } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import type { ModuleKey } from "@/types";

import { useVisibleModules } from "./use-visible-modules";

const TAB =
  "flex min-h-16 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 px-0.5 py-2 text-[10px] leading-4 transition-colors";

/** Phone navigation: the role's most-used modules as a bottom bar, everything else under "More". */
export function MobileNav() {
  const { t } = usePreferences();
  const { previewRole } = useWorkspace();
  const modules = useVisibleModules();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const routeSearch = useRouterState({ select: (state) => state.location.search as Record<string, unknown> });
  const activeKey = getModuleByPath(pathname)?.key ?? (pathname === "/ui-states" && typeof routeSearch["module"] === "string" ? routeSearch["module"] as ModuleKey : undefined);
  const primary = ROLE_MOBILE_PRIMARY[previewRole]
    .map(getModule)
    .filter((module): module is ModuleDefinition & { to: ModulePath } => module.to !== undefined);
  const activeInMore = activeKey !== undefined && !primary.some((m) => m.key === activeKey);

  return (
    <>
      <nav
        aria-label={t.nav.mobileLabel}
        className="fixed inset-x-0 bottom-0 z-40 flex min-h-16 border-t bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_oklch(0_0_0_/_8%)] lg:hidden"
      >
        {primary.map((module) => {
          const active = module.key === activeKey;
          const Icon = module.icon;
          const tab = (
            <>
              <Icon aria-hidden="true" strokeWidth={1.75} className={cn("size-5", active && "text-brand-ink")} />
              <span className="max-w-full truncate">{t.nav.modules[module.key]}</span>
            </>
          );
          return module.status === "planned" ? (
            <Link key={module.key} to="/ui-states" search={{module:module.key}} aria-current={active ? "page" : undefined} className={cn(TAB, active ? "font-semibold text-foreground" : "text-muted-foreground")}>{tab}</Link>
          ) : (
            <Link key={module.key} to={module.to} aria-current={active ? "page" : undefined} className={cn(TAB, active ? "font-semibold text-foreground" : "text-muted-foreground")}>{tab}</Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className={cn(TAB, activeInMore ? "font-semibold text-foreground" : "text-muted-foreground")}
        >
          <LayoutGrid
            aria-hidden="true"
            strokeWidth={1.75}
            className={cn("size-5", activeInMore && "text-brand-ink")}
          />
          <span>{t.common.more}</span>
        </button>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-xl p-4">
          <SheetHeader className="text-start">
            <SheetTitle className="text-base">{t.nav.allModules}</SheetTitle>
            <SheetDescription className="text-xs">{t.nav.allModulesHint}</SheetDescription>
          </SheetHeader>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {modules.map((module) => {
              const active = module.key === activeKey;
              const Icon = module.icon;
              const card = (
                <>
                  <Icon aria-hidden="true" strokeWidth={1.75} className="size-[18px] shrink-0 text-brand-ink" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{t.nav.modules[module.key]}</span>
                    <span className="block text-[10.5px] text-muted-foreground">
                      {module.status === "planned" ? t.common.soon : t.nav.status[module.status]}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={module.key}>
                  {module.status === "planned" ? (
                    <Link to="/ui-states" search={{module:module.key}} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={cn("flex h-full min-h-14 items-center gap-2.5 rounded-md border px-3 py-2 text-sm transition-colors", active ? "border-brand/60 bg-brand-soft/60 font-medium" : "bg-card hover:bg-accent")}>{card}</Link>
                  ) : module.to ? (
                    <Link to={module.to} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={cn("flex h-full min-h-14 items-center gap-2.5 rounded-md border px-3 py-2 text-sm transition-colors", active ? "border-brand/60 bg-brand-soft/60 font-medium" : "bg-card hover:bg-accent")}>{card}</Link>
                  ) : (
                    <div aria-disabled="true" className="flex h-full min-h-14 cursor-not-allowed items-center gap-2.5 rounded-md border border-dashed px-3 py-2 text-sm opacity-70">
                      {card}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}