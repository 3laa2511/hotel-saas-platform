import { Skeleton } from "@/components/ui/skeleton";
import { usePreferences } from "@/providers/preferences-provider";

/** Loading layout that mirrors the dashboard so content doesn't jump when data arrives. */
export function DashboardSkeleton() {
  const { t } = usePreferences();
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">{t.states.loading}</span>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-8 w-72" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 2xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-36" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Skeleton className="h-80 xl:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}