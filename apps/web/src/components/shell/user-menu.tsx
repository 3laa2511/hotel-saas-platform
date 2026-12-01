import { Link } from "@tanstack/react-router";
import { LogOut, Moon, Shapes, Sun } from "lucide-react";

import { SampleBadge } from "@/components/common/sample-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_DEFINITIONS } from "@/config/access";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { previewUser } from "@/services/session";

import { RolePreviewOptions } from "./role-preview";

export function UserMenu() {
  const { t, pick, locale, theme, toggleTheme } = usePreferences();
  const { previewRole } = useWorkspace();
  const selectedRole = ROLE_DEFINITIONS.find((role) => role.id === previewRole);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t.topbar.userMenu}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        {pick(previewUser.initials)}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <div className="flex items-start justify-between gap-2 px-2 py-1.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{pick(previewUser.name)}</p>
            <p className="truncate text-xs text-muted-foreground">{selectedRole?.name[locale]}</p>
          </div>
          <SampleBadge />
        </div>
        <DropdownMenuSeparator />
        <RolePreviewOptions />
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          {t.topbar.developer}
        </DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link to="/ui-states">
            <Shapes aria-hidden="true" />
            {t.topbar.uiStates}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={toggleTheme} className="sm:hidden">
          {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          {theme === "dark" ? t.topbar.themeLight : t.topbar.themeDark}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <LogOut aria-hidden="true" className="rtl:-scale-x-100" />
          {t.topbar.signOut}
          <span className="ms-auto text-xs">{t.common.notConnected}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
