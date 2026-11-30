import { Link } from "@tanstack/react-router";

import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { getModule } from "@/config/navigation";
import { usePreferences } from "@/providers/preferences-provider";
import type { ModuleKey } from "@/types";

import { StateFrame } from "./state-frame";

/** Honest placeholder for a module that exists in the navigation but has no workflow yet. */
export function ComingSoon({ moduleKey }: { moduleKey: ModuleKey }) {
  const { t } = usePreferences();
  const module = getModule(moduleKey);
  return (
    <StateFrame
      icon={module.icon}
      tone="brand"
      title={t.states.comingSoonTitle}
      body={t.states.comingSoonBody}
    >
      <div className="max-w-md rounded-md border bg-card px-4 py-3 text-start">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-muted-foreground">{t.states.plannedScope}</p>
          <StatusBadge tone="brand">{t.common.soon}</StatusBadge>
        </div>
        <p className="mt-1.5 text-sm">{t.nav.moduleSummaries[moduleKey]}</p>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link to="/">{t.common.backToOverview}</Link>
      </Button>
    </StateFrame>
  );
}