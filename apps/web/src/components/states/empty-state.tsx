import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { usePreferences } from "@/providers/preferences-provider";

import { StateFrame } from "./state-frame";

export function EmptyState({
  icon = Inbox,
  title,
  body,
  compact = false,
  children,
}: {
  icon?: LucideIcon;
  title?: string;
  body?: string;
  compact?: boolean;
  children?: ReactNode;
}) {
  const { t } = usePreferences();
  return (
    <StateFrame
      icon={icon}
      title={title ?? t.states.emptyTitle}
      body={body ?? t.states.emptyBody}
      compact={compact}
    >
      {children}
    </StateFrame>
  );
}