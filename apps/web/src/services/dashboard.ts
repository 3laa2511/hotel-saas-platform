import { queryOptions } from "@tanstack/react-query";

import { demoDashboardSnapshot } from "@/fixtures/dashboard";
import type { DashboardSnapshot } from "@/types";

/** TODO(backend): replace with the property operations dashboard endpoint. */
export async function getDashboardSnapshot(propertyId: string): Promise<DashboardSnapshot> {
  return { ...demoDashboardSnapshot, propertyId };
}

export const dashboardQueryOptions = (propertyId: string) =>
  queryOptions({
    queryKey: ["dashboard", propertyId],
    queryFn: () => getDashboardSnapshot(propertyId),
    staleTime: 60_000,
  });