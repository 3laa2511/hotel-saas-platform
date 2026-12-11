import { Link, useRouterState } from "@tanstack/react-router";
import { PanelLeft } from "lucide-react";

import { BrandMark } from "@/components/common/brand-mark";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NAV_GROUPS, getModuleByPath } from "@/config/navigation";
import type { ModuleKey } from "@/types";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences-provider";

import { useVisibleModules } from "./use-visible-modules";

/**
 * Desktop and tablet navigation. Sits at the inline start (right in Arabic, left in English).
 * The desktop navigation starts at the large breakpoint; narrower screens use the bottom navigation.
 */
export function AppSidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { t, dir } = usePreferences();
  const modules = useVisibleModules();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const routeSearch = useRouterState({ select: (state) => state.location.search as Record<string, unknown> });
  const activeKey = getModuleByPath(pathname)?.key ?? (pathname === "/ui-states" && typeof routeSearch["module"] === "string" ? routeSearch["module"] as ModuleKey : undefined);

  // Labels stay in the accessibility tree when the rail hides them visually.
  const label = collapsed ? "sr-only" : "sr-only lg:not-sr-only";
  const railOnlyTooltip = collapsed ? "" : "lg:hidden";

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex",
        collapsed ? "w-16" : "w-16 lg:w-60",
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4">
        <BrandMark />
        <div className={cn("min-w-0", label)}>
          <p className="truncate text-sm font-semibold leading-5">{t.app.name}</p>
          <p className="truncate text-[11px] leading-4 text-muted-foreground">
            {t.app.previewBuild}
          </p>
        </div>
      </div>

      <nav aria-label={t.nav.primaryLabel} className="flex-1 overflow-y-auto px-2.5 py-3">
        {NAV_GROUPS.map((group) => {
          const items = modules.filter((module) => module.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="mb-4 last:mb-0">
              <p
                className={cn(
                  "mb-1 px-2.5 text-[11px] font-medium tracking-wide text-muted-foreground",
                  label,
                )}
              >
                {t.nav.groups[group]}
              </p>
              <ul className="space-y-0.5">
                {items.map((module) => {
                  const active = module.key === activeKey;
                  const Icon = module.icon;
                  const itemClass = cn(
                    "relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
                    active
                      ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                      : (module.to || module.catalogue)
                        ? "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                        : "cursor-not-allowed text-muted-foreground/70",
                  );
                  const contents = (
                    <>
                      {active ? <span aria-hidden="true" className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-brand" /> : null}
                      <Icon aria-hidden="true" strokeWidth={1.75} className={cn("size-[18px] shrink-0", active && "text-brand-ink")} />
                      <span className={cn("min-w-0 flex-1 truncate", label)}>{t.nav.modules[module.key]}</span>
                      <span className={cn("text-[10px] text-muted-foreground", label)}>
                        {module.status === "planned" ? t.common.soon : t.nav.status[module.status]}
                      </span>
                    </>
                  );
                  return (
                    <li key={module.key}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          {module.status === "planned" ? (
                            <Link to="/ui-states" search={{module:module.key}} aria-current={active ? "page" : undefined} className={itemClass}>
                              {contents}
                            </Link>
                          ) : module.to ? (
                            <Link to={module.to} aria-current={active ? "page" : undefined} className={itemClass}>
                              {contents}
                            </Link>
                          ) : (
                            <span aria-disabled="true" className={itemClass}>{contents}</span>
                          )}
                        </TooltipTrigger>
                        <TooltipContent side={dir === "rtl" ? "left" : "right"} className={railOnlyTooltip}>
                          {t.nav.modules[module.key]} · {module.status === "planned" ? t.common.soon : t.nav.status[module.status]}
                        </TooltipContent>
                      </Tooltip>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="hidden shrink-0 border-t border-sidebar-border p-2.5 lg:block">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          <PanelLeft aria-hidden="true" strokeWidth={1.75} className="size-[18px] shrink-0 rtl:-scale-x-100" />
          <span className={collapsed ? "sr-only" : undefined}>
            {collapsed ? t.nav.expand : t.nav.collapse}
          </span>
        </button>
      </div>
    </aside>
  );
}