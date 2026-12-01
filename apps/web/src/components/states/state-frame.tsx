import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type StateTone = "neutral" | "brand" | "danger" | "warning";

const ICON_TONES: Record<StateTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  brand: "bg-brand-soft text-brand-ink",
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
};

/** Shared layout for empty, error, permission-denied and coming-soon states. */
export function StateFrame({
  icon: Icon,
  tone = "neutral",
  title,
  body,
  role,
  compact = false,
  className,
  children,
}: {
  icon: LucideIcon;
  tone?: StateTone;
  title: string;
  body?: string;
  role?: "alert" | "status";
  compact?: boolean;
  className?: string | undefined;
  children?: ReactNode;
}) {
  return (
    <div
      role={role}
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "px-4 py-8" : "px-6 py-14 md:py-20",
        className,
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-full",
          compact ? "size-10" : "size-14",
          ICON_TONES[tone],
        )}
      >
        <Icon aria-hidden="true" className={compact ? "size-5" : "size-6"} strokeWidth={1.75} />
      </span>
      <h2 className={cn("mt-4 font-semibold", compact ? "text-sm" : "text-lg")}>{title}</h2>
      {body ? (
        <p className="mt-1.5 max-w-md text-pretty text-sm text-muted-foreground">{body}</p>
      ) : null}
      {children ? <div className="mt-5 flex flex-col items-center gap-3">{children}</div> : null}
    </div>
  );
}