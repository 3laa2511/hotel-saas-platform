import { ComingSoon, PermissionDenied } from "@/components/states";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import type { ModuleKey } from "@/types";

import { PageHeader } from "./page-header";

/**
 * Body of every not-yet-built module route: page header plus either the coming-soon state
 * or, when the previewed role lacks the module, the permission-denied state.
 */
export function ModulePage({ moduleKey }: { moduleKey: ModuleKey }) {
  const { t } = usePreferences();
  const { canAccess } = useWorkspace();
  const label = t.nav.modules[moduleKey];

  return (
    <>
      <PageHeader crumb={label} title={label} subtitle={t.nav.moduleSummaries[moduleKey]} />
      <div className="panel">
        {canAccess(moduleKey) ? <ComingSoon moduleKey={moduleKey} /> : <PermissionDenied />}
      </div>
    </>
  );
}