import { Building2, Check, ChevronsUpDown } from "lucide-react";

import { SampleBadge } from "@/components/common/sample-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

/** Property context for the whole shell. Lists whatever the properties service returns. */
export function PropertySelector() {
  const { t, pick } = usePreferences();
  const { properties, property, propertyId, setPropertyId } = useWorkspace();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${t.topbar.propertyLabel}: ${property ? pick(property.name) : ""}`}
        className="flex h-9 min-w-0 max-w-[min(13rem,42vw)] cursor-pointer items-center gap-1.5 rounded-md border bg-card px-2 text-start text-xs shadow-xs transition-colors hover:bg-accent sm:max-w-[16rem] sm:gap-2 sm:px-2.5 sm:text-sm"
      >
        <Building2 aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-brand-ink" />
        <span className="min-w-0 flex-1 truncate font-medium">
          {property ? pick(property.name) : "—"}
        </span>
        {property ? (
          <span className="num hidden text-[11px] text-muted-foreground sm:inline">
            {property.code}
          </span>
        ) : null}
        <ChevronsUpDown aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel className="flex items-center justify-between gap-2">
          {t.topbar.propertyMenuTitle}
          <SampleBadge />
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {properties.map((item) => (
          <DropdownMenuItem
            key={item.id}
            onSelect={() => setPropertyId(item.id)}
            className="items-start gap-2.5 py-2"
          >
            <Building2 aria-hidden="true" className="mt-0.5 size-4 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{pick(item.name)}</span>
              <span className="block text-xs text-muted-foreground">
                <span className="num">{item.code}</span>
                {" · "}
                {item.isPilot ? t.topbar.pilot : pick(item.location)}
              </span>
            </span>
            {item.id === propertyId ? <Check aria-hidden="true" className="mt-0.5 size-4" /> : null}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-xs text-muted-foreground">{t.topbar.propertyNote}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}