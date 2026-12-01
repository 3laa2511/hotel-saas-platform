export type RatePlanStatus = "draft" | "pendingApproval" | "approved" | "published" | "retired";

export type RateCalendarRuleKind = "season" | "specialDate" | "weekday";
export interface RateCalendarRule { id: string; label: string; kind: RateCalendarRuleKind; validFrom: string; validTo: string; weekdays: number[]; nightlyRatePiasters: number; }
export interface OccupancyRateRule { occupancy: number; nightlyRatePiasters: number; }
export interface RateSupplements { extraPersonPiasters: number | null; extraBedPiasters: number | null; childPolicy: "unset" | "sameAsAdult" | "complimentary" | "custom"; childRatePiasters: number | null; }

export interface RatePlanDraft {
  id: string;
  propertyId: string;
  name: string;
  roomTypeId: string;
  currency: "EGP";
  baseRatePiasters: number | null;
  validFrom: string;
  validTo: string;
  minimumNights: number | null;
  maximumNights: number | null;
  closedToArrival: boolean;
  closedToDeparture: boolean;
  stopSell: boolean;
  refundable: boolean | null;
  cancellationDeadlineHours: number | null;
  depositPiasters: number | null;
  calendarRules?: RateCalendarRule[];
  occupancyRates?: OccupancyRateRule[];
  supplements?: RateSupplements;
  status: RatePlanStatus;
  createdBy: string;
  approvedBy?: string;
  history: { action: string; actor: string; at: string; reason?: string }[];
}

export function validateRateCalendarRule(rule: RateCalendarRule): string[] {
  const errors: string[] = [];
  if (!rule.label.trim()) errors.push("calendar_label_required");
  if (!isValidDate(rule.validFrom) || !isValidDate(rule.validTo) || rule.validTo < rule.validFrom) errors.push("invalid_calendar_dates");
  if (rule.kind === "weekday" && rule.weekdays.length === 0) errors.push("weekday_required");
  if (!Number.isSafeInteger(rule.nightlyRatePiasters) || rule.nightlyRatePiasters <= 0) errors.push("invalid_calendar_rate");
  return errors;
}
export function validateOccupancyRate(rule: OccupancyRateRule): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(rule.occupancy) || rule.occupancy < 1) errors.push("invalid_occupancy");
  if (!Number.isSafeInteger(rule.nightlyRatePiasters) || rule.nightlyRatePiasters <= 0) errors.push("invalid_occupancy_rate");
  return errors;
}
export function validateRatePlan(plan: RatePlanDraft): string[] {
  const errors: string[] = [];
  if (!plan.name.trim()) errors.push("name_required");
  if (!plan.roomTypeId) errors.push("room_type_required");
  if (!isValidDate(plan.validFrom) || !isValidDate(plan.validTo) || plan.validTo < plan.validFrom) errors.push("invalid_effective_dates");
  if (plan.baseRatePiasters !== null && (!Number.isInteger(plan.baseRatePiasters) || plan.baseRatePiasters <= 0)) errors.push("invalid_base_rate");
  if (plan.minimumNights !== null && (!Number.isInteger(plan.minimumNights) || plan.minimumNights < 1)) errors.push("invalid_minimum_nights");
  if (plan.maximumNights !== null && (!Number.isInteger(plan.maximumNights) || plan.maximumNights < 1)) errors.push("invalid_maximum_nights");
  if (plan.minimumNights !== null && plan.maximumNights !== null && plan.minimumNights > plan.maximumNights) errors.push("stay_range_conflict");
  if (plan.cancellationDeadlineHours !== null && (!Number.isInteger(plan.cancellationDeadlineHours) || plan.cancellationDeadlineHours < 0)) errors.push("invalid_cancellation_deadline");
  if (plan.depositPiasters !== null && (!Number.isInteger(plan.depositPiasters) || plan.depositPiasters < 0)) errors.push("invalid_deposit");
  for (const rule of plan.calendarRules ?? []) errors.push(...validateRateCalendarRule(rule));
  for (const rule of plan.occupancyRates ?? []) errors.push(...validateOccupancyRate(rule));
  if (plan.supplements?.childPolicy === "custom" && (plan.supplements.childRatePiasters === null || !Number.isSafeInteger(plan.supplements.childRatePiasters) || plan.supplements.childRatePiasters <= 0)) errors.push("invalid_child_rate");
  for (const rule of plan.calendarRules ?? []) errors.push(...validateRateCalendarRule(rule));
  for (const rule of plan.occupancyRates ?? []) errors.push(...validateOccupancyRate(rule));
  if (plan.supplements?.childPolicy === "custom" && (plan.supplements.childRatePiasters === null || !Number.isSafeInteger(plan.supplements.childRatePiasters) || plan.supplements.childRatePiasters <= 0)) errors.push("invalid_child_rate");
  return errors;
}

export function canSubmitRatePlan(plan: RatePlanDraft): boolean {
  return validateRatePlan(plan).length === 0 && plan.baseRatePiasters !== null && plan.status === "draft";
}

export function canPublishRatePlan(plan: RatePlanDraft, actor: string): boolean {
  return plan.status === "approved" && Boolean(plan.approvedBy) && plan.approvedBy !== plan.createdBy && actor !== plan.createdBy;
}

export function evaluateRateRestrictions(input: {
  arrival: string;
  departure: string;
  stopSell: boolean;
  closedToArrival: boolean;
  closedToDeparture: boolean;
  minimumNights: number | null;
  maximumNights: number | null;
}): string[] {
  const errors: string[] = [];
  if (!isValidDate(input.arrival) || !isValidDate(input.departure) || input.departure <= input.arrival) errors.push("invalid_dates");
  const nights = validNightCount(input.arrival, input.departure);
  if (input.stopSell) errors.push("stop_sell");
  if (input.closedToArrival) errors.push("closed_to_arrival");
  if (input.closedToDeparture) errors.push("closed_to_departure");
  if (input.minimumNights !== null && nights > 0 && nights < input.minimumNights) errors.push("below_minimum_stay");
  if (input.maximumNights !== null && nights > input.maximumNights) errors.push("above_maximum_stay");
  return errors;
}

function validNightCount(arrival: string, departure: string): number {
  if (!isValidDate(arrival) || !isValidDate(departure) || departure <= arrival) return 0;
  return Math.round((Date.parse(departure + "T00:00:00Z") - Date.parse(arrival + "T00:00:00Z")) / 86_400_000);
}
function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + "T00:00:00Z"));
}

export const sampleRatePlan: RatePlanDraft = {
  id: "RATE-DRAFT-001",
  propertyId: "property-demo",
  name: "Pilot rate plan — unpriced draft",
  roomTypeId: "RT-STD-K",
  currency: "EGP",
  baseRatePiasters: null,
  validFrom: "2026-12-01",
  validTo: "2026-12-31",
  minimumNights: null,
  maximumNights: null,
  closedToArrival: false,
  closedToDeparture: false,
  stopSell: false,
  refundable: null,
  cancellationDeadlineHours: null,
  depositPiasters: null,
  calendarRules: [],
  occupancyRates: [],
  supplements: { extraPersonPiasters: null, extraBedPiasters: null, childPolicy: "unset", childRatePiasters: null },
  status: "draft",
  createdBy: "revenue.manager",
  history: [{ action: "draft_created", actor: "revenue.manager", at: "2026-12-01T00:00:00.000Z" }],
};
