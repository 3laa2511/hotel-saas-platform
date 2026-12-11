import { Link } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePreferences } from "@/providers/preferences-provider";

import { StateFrame } from "./state-frame";

/**
 * Shown when the previewed role may not open a module.
 * UI PREVIEW ONLY: the real decision belongs to the backend.
 */
export function PermissionDenied({
  compact = false,
  showHomeLink = true,
}: {
  compact?: boolean;
  showHomeLink?: boolean;
}) {
  const { t } = usePreferences();
  return (
    <StateFrame
      icon={LockKeyhole}
      tone="warning"
      title={t.states.deniedTitle}
      body={t.states.deniedBody}
      compact={compact}
    >
      <p data-testid="permission-denied-preview" className="max-w-md rounded-md border border-dashed px-3 py-1.5 text-xs text-muted-foreground">
        {t.states.deniedPreviewNote}
      </p>
      {showHomeLink ? (
        <Button asChild variant="outline" size="sm">
          <Link to="/">{t.common.backToOverview}</Link>
        </Button>
      ) : null}
    </StateFrame>
  );
}