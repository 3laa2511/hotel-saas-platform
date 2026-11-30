import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { OperationsDashboard } from "@/components/dashboard/operations-dashboard";
import { ErrorState, PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { useWorkspace } from "@/providers/workspace-provider";
import { dashboardQueryOptions } from "@/services/dashboard";
import { DEFAULT_PROPERTY_ID } from "@/services/properties";

export const Route = createFileRoute("/")({
  head: () => moduleHead("overview"),
  // Loads the default property so the first paint has data; the component follows the selector.
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(dashboardQueryOptions(DEFAULT_PROPERTY_ID)),
  component: OverviewPage,
  pendingComponent: DashboardSkeleton,
  errorComponent: OverviewError,
});

function OverviewPage() {
  const { propertyId, canAccess } = useWorkspace();
  const initial = Route.useLoaderData();
  const options = dashboardQueryOptions(propertyId);
  // The router carries loader data to the browser; seeding the cache avoids a refetch on hydration.
  const { data } = useSuspenseQuery(
    initial && initial.propertyId === propertyId ? { ...options, initialData: initial } : options,
  );

  if (!canAccess("overview")) {
    return (
      <div className="panel">
        <PermissionDenied showHomeLink={false} />
      </div>
    );
  }
  return <OperationsDashboard snapshot={data} />;
}

function OverviewError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="panel">
      <ErrorState
        onRetry={() => {
          void router.invalidate();
          reset();
        }}
      />
    </div>
  );
}