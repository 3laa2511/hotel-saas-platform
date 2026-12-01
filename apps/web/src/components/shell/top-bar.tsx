import { Languages, Moon, Sun } from "lucide-react";

import { BrandMark } from "@/components/common/brand-mark";
import { usePreferences } from "@/providers/preferences-provider";

import { GlobalSearch } from "./global-search";
import { NotificationsMenu } from "./notifications-menu";
import { PropertySelector } from "./property-selector";
import { RolePreviewMenu } from "./role-preview";
import { UserMenu } from "./user-menu";

const ICON_BUTTON =
  "flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

export function TopBar() {
  const { t, theme, toggleTheme, toggleLocale } = usePreferences();

  return (
    <header className="sticky top-0 z-30 flex h-14 min-w-0 shrink-0 items-center gap-1.5 border-b bg-background px-2 sm:gap-2 sm:px-3 md:gap-3 md:px-5">
      <BrandMark className="md:hidden" />
      <PropertySelector />
      <GlobalSearch />

      <div className="ms-auto flex items-center gap-0.5 sm:gap-1">
        <RolePreviewMenu className="me-1 hidden xl:flex" />
        <button
          type="button"
          onClick={toggleLocale}
          aria-label={t.topbar.switchLanguage}
          title={t.topbar.switchLanguage}
          className={`${ICON_BUTTON} gap-1.5 px-2 text-xs font-semibold`}
        >
          <Languages aria-hidden="true" strokeWidth={1.75} className="hidden size-[18px] sm:block" />
          {t.topbar.languageShort}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? t.topbar.themeToLight : t.topbar.themeToDark}
          title={theme === "dark" ? t.topbar.themeToLight : t.topbar.themeToDark}
          className={`${ICON_BUTTON} hidden w-9 sm:flex`}
        >
          {theme === "dark" ? (
            <Sun aria-hidden="true" strokeWidth={1.75} className="size-[18px]" />
          ) : (
            <Moon aria-hidden="true" strokeWidth={1.75} className="size-[18px]" />
          )}
        </button>
        <NotificationsMenu />
        <div className="ms-1">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}