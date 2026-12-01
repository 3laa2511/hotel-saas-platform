import { queryOptions } from "@tanstack/react-query";

import { demoDashboardSnapshot } from "@/fixtures/dashboard";
import { hasOperationalPreview } from "@/fixtures/properties";
import type { DashboardSnapshot } from "@/types";

export async function getDashboardSnapshot(propertyId: string): Promise<DashboardSnapshot> {
  if (hasOperationalPreview(propertyId)) return { ...demoDashboardSnapshot, propertyId };
  return {
    ...demoDashboardSnapshot, propertyId, isSample: true,
    kpis: { occupancyPct: 0, occupancyDeltaPts: 0, occupiedRooms: 0, totalRooms: 0, arrivalsToday: 0, arrivalsCheckedIn: 0, departuresToday: 0, departuresCheckedOut: 0, inHouseGuests: 0, availableRooms: 0, openServiceTasks: 0, overdueServiceTasks: 0 },
    occupancyTrend: [],
    arrivals: { expected: 0, checkedIn: 0, pending: 0, earlyArrivalRequests: 0 },
    departures: { expected: 0, checkedOut: 0, pending: 0, lateCheckoutRequests: 0 },
    movements: [], roomReadiness: [], urgentTasks: [],
  };
}
export const dashboardQueryOptions = (propertyId: string) => queryOptions({ queryKey: ["dashboard", propertyId], queryFn: () => getDashboardSnapshot(propertyId), staleTime: 60_000 });
