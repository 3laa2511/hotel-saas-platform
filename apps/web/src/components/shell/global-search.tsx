import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePreferences } from "@/providers/preferences-provider";

import { useVisibleModules } from "./use-visible-modules";

/**
 * Global search (Ctrl/⌘ + K). For now it only jumps between modules; record search
 * (reservations, guests, rooms) needs the backend and says so instead of faking results.
 */
export function GlobalSearch() {
  const { t } = usePreferences();
  const modules = useVisibleModules();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.topbar.searchTitle}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground md:h-9 md:w-64 md:justify-start md:border md:bg-card md:px-2.5 md:shadow-xs lg:w-72"
      >
        <Search aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
        <span className="hidden flex-1 truncate text-start md:block">{t.topbar.searchPlaceholder}</span>
        <kbd className="num hidden rounded-sm border bg-muted px-1.5 text-[10.5px] font-medium md:block">
          Ctrl K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[20%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">{t.topbar.searchTitle}</DialogTitle>
          <DialogDescription className="sr-only">{t.topbar.searchNote}</DialogDescription>
          <Command>
            <CommandInput placeholder={t.topbar.searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{t.topbar.searchEmpty}</CommandEmpty>
              <CommandGroup heading={t.topbar.searchModules}>
                {modules.map((module) => {
                  const Icon = module.icon;
                  return (
                    <CommandItem
                      key={module.key}
                      value={`${t.nav.modules[module.key]} ${module.key}`}
                      disabled={!module.to && !module.catalogue}
                      onSelect={() => {
                        setOpen(false);
                        if (module.catalogue) { void navigate({to:"/ui-states",search:{module:module.key}}); return; }
                        if (module.to) void navigate({ to: module.to });
                      }}
                    >
                      <Icon aria-hidden="true" strokeWidth={1.75} />
                      <span>{t.nav.modules[module.key]}</span>
                      <span className="ms-auto text-xs text-muted-foreground">
                        {module.status === "planned" ? t.common.soon : t.nav.status[module.status]}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
            <p className="border-t px-3 py-2.5 text-xs text-muted-foreground">
              {t.topbar.searchNote}
            </p>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}