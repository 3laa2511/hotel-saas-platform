import { queryOptions } from "@tanstack/react-query";

import { buildSampleFinanceReport, buildSampleOperationsReport } from "@/fixtures/reporting-simulation";
import { buildSampleReservationMovementReport } from "@/fixtures/reservation-movement-report";
import { hasOperationalPreview } from "@/fixtures/properties";

export interface ReportsSnapshotInput {
  propertyId: string;
  fromDate: string;
  toDate: string;
}
export interface ReportsSnapshot {
  operations: ReturnType<typeof buildSampleOperationsReport>;
  finance: ReturnType<typeof buildSampleFinanceReport>;
  movement: ReturnType<typeof buildSampleReservationMovementReport>;
}

/** Fixture-backed service boundary; replace its implementation with an authorized API query later. */
export async function getReportsSnapshot(input: ReportsSnapshotInput): Promise<ReportsSnapshot | null> {
  if (!hasOperationalPreview(input.propertyId)) return null;
  return {
    operations: buildSampleOperationsReport(),
    finance: buildSampleFinanceReport(),
    movement: buildSampleReservationMovementReport({ fromDate: input.fromDate, toDate: input.toDate }),
  };
}

export const reportsQueryOptions = (input: ReportsSnapshotInput) => queryOptions({
  queryKey: ["reports", input.propertyId, input.fromDate, input.toDate],
  queryFn: () => getReportsSnapshot(input),
  staleTime: 30_000,
});
