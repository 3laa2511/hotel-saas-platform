import { RotateCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePreferences } from "@/providers/preferences-provider";

import { StateFrame } from "./state-frame";

/** Recoverable failure. Shows a retry control only when the caller can actually retry. */
export function ErrorState({
  title,
  body,
  onRetry,
  compact = false,
}: {
  title?: string;
  body?: string;
  onRetry?: (() => void) | undefined;
  compact?: boolean;
}) {
  const { t } = usePreferences();
  return (
    <StateFrame
      icon={TriangleAlert}
      tone="danger"
      role="alert"
      title={title ?? t.states.errorTitle}
      body={body ?? t.states.errorBody}
      compact={compact}
    >
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw aria-hidden="true" />
          {t.common.retry}
        </Button>
      ) : null}
    </StateFrame>
  );
}