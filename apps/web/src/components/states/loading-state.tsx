import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences-provider";

/** Skeleton placeholder announced to assistive technology as a loading region. */
export function LoadingState({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string | undefined;
}) {
  const { t } = usePreferences();
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={cn("space-y-3", className)}>
      <span className="sr-only">{t.states.loading}</span>
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-9 w-full" />
      ))}
    </div>
  );
}