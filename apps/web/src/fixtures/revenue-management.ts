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
  const occupancyKeys = (plan.occupancyRates ?? []).map((rule) => rule.occupancy);
  if (new Set(occupancyKeys).size !== occupancyKeys.length) errors.push("duplicate_occupancy_rate");
  if (plan.supplements?.childPolicy === "custom" && (plan.supplements.childRatePiasters === null || !Number.isSafeInteger(plan.supplements.childRatePiasters) || plan.supplements.childRatePiasters <= 0)) errors.push("invalid_child_rate");
  return errors;
}

export function canSubmitRatePlan(plan: RatePlanDraft): boolean {
  return validateRatePlan(plan).length === 0 && plan.baseRatePiasters !== null && plan.status === "draft";
}

export function canPublishRatePlan(plan: RatePlanDraft, actor: string): boolean {
  const authorizedPublishers = ["revenueManager", "financeDirector", "companyOwner", "headOfficeAdmin"];
  return plan.status === "approved" && Boolean(plan.approvedBy) && plan.approvedBy !== plan.createdBy && actor !== plan.createdBy && authorizedPublishers.includes(actor);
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
  propertyId: "demo-pilot-property",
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

export interface RatePlanQuoteInput {
  arrival: string;
  departure: string;
  adults: number;
  children: number;
  baseOccupancy: number;
}
export interface RatePlanQuote {
  subtotalPiasters: number | null;
  nightlyRatesPiasters: number[];
  errors: string[];
}

/** Resolve a local preview quote from one published plan; no tax or fee is inferred. */
export function calculateRatePlanQuote(plan: RatePlanDraft, input: RatePlanQuoteInput): RatePlanQuote {
  const errors = evaluateRateRestrictions({
    arrival: input.arrival, departure: input.departure,
    stopSell: plan.stopSell, closedToArrival: plan.closedToArrival, closedToDeparture: plan.closedToDeparture,
    minimumNights: plan.minimumNights, maximumNights: plan.maximumNights,
  });
  const nights = validNightCount(input.arrival, input.departure);
  const lastNight = nights > 0 ? new Date(Date.parse(input.departure + "T00:00:00Z") - 86_400_000).toISOString().slice(0, 10) : input.departure;
  if (input.arrival < plan.validFrom || lastNight > plan.validTo) errors.push("outside_effective_dates");
  if (plan.status !== "published") errors.push("rate_plan_not_published");
  if (!Number.isInteger(input.adults) || input.adults < 1 || !Number.isInteger(input.children) || input.children < 0) errors.push("invalid_guest_count");
  if (!Number.isInteger(input.baseOccupancy) || input.baseOccupancy < 1) errors.push("invalid_base_occupancy");
  if (errors.length || nights < 1) return { subtotalPiasters: null, nightlyRatesPiasters: [], errors: [...new Set(errors)] };

  const nightlyRatesPiasters: number[] = [];
  for (let offset = 0; offset < nights; offset += 1) {
    const date = new Date(Date.parse(input.arrival + "T00:00:00Z") + offset * 86_400_000).toISOString().slice(0, 10);
    const weekday = new Date(date + "T00:00:00Z").getUTCDay();
    const calendarMatches = (plan.calendarRules ?? []).filter((rule) =>
      date >= rule.validFrom && date <= rule.validTo &&
      (rule.kind !== "weekday" || rule.weekdays.includes(weekday)),
    );
    if (calendarMatches.length > 1) { errors.push("ambiguous_calendar_rule"); continue; }
    const occupancy = (plan.occupancyRates ?? []).filter((rule) => rule.occupancy === input.adults + input.children);
    if (occupancy.length > 1) { errors.push("duplicate_occupancy_rate"); continue; }
    const nightlyBase = calendarMatches[0]?.nightlyRatePiasters ?? plan.baseRatePiasters;
    if (nightlyBase === null) { errors.push("nightly_rate_not_configured"); continue; }
    if (occupancy[0]) {
      nightlyRatesPiasters.push(occupancy[0].nightlyRatePiasters);
      continue;
    }
    let total = nightlyBase;
    const extraAdults = Math.max(0, input.adults - input.baseOccupancy);
    if (extraAdults > 0) {
      if (plan.supplements?.extraPersonPiasters == null) { errors.push("extra_person_rate_not_configured"); continue; }
      total += extraAdults * plan.supplements.extraPersonPiasters;
    }
    if (input.children > 0) {
      const child = plan.supplements;
      if (!child || child.childPolicy === "unset") { errors.push("child_policy_not_configured"); continue; }
      if (child.childPolicy === "sameAsAdult") total += input.children * nightlyBase;
      if (child.childPolicy === "custom") {
        if (child.childRatePiasters == null) { errors.push("child_rate_not_configured"); continue; }
        total += input.children * child.childRatePiasters;
      }
    }
    nightlyRatesPiasters.push(total);
  }
  const uniqueErrors = [...new Set(errors)];
  return uniqueErrors.length || nightlyRatesPiasters.length !== nights
    ? { subtotalPiasters: null, nightlyRatesPiasters, errors: uniqueErrors }
    : { subtotalPiasters: nightlyRatesPiasters.reduce((sum, value) => sum + value, 0), nightlyRatesPiasters, errors: [] };
}

/** Checkout is exclusive: a plan valid through the final occupied night may end on checkout-1. */
export function ratePlanCoversStay(plan: RatePlanDraft, arrival: string, departure: string): boolean {
  const nights = validNightCount(arrival, departure);
  if (nights < 1) return false;
  const lastNight = new Date(Date.parse(departure + "T00:00:00Z") - 86_400_000).toISOString().slice(0, 10);
  return arrival >= plan.validFrom && lastNight <= plan.validTo;
}
