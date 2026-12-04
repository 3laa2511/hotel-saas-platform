import type { PublicBookingRequest, PublicBookingRequestStatus } from "@/providers/booking-request-preview-provider";

/** Only stay requests explicitly addressed to the active property belong in its reservations queue. */
export function listPropertyStayRequests(
  requests: readonly PublicBookingRequest[],
  propertyId: string,
): PublicBookingRequest[] {
  if (!propertyId) return [];
  return requests.filter((request) => request.kind === "stay" && request.propertyId === propertyId);
}

const REQUEST_TRANSITIONS: Record<PublicBookingRequestStatus, readonly PublicBookingRequestStatus[]> = {
  new: ["reviewing", "declined"],
  reviewing: ["ready", "declined"],
  ready: ["reviewing", "declined", "converted"],
  converted: [],
  declined: [],
};

export function canTransitionPublicBookingRequest(
  from: PublicBookingRequestStatus,
  to: PublicBookingRequestStatus,
): boolean {
  return REQUEST_TRANSITIONS[from].includes(to);
}

/** Stable, time-sortable preview ID; the caller owns the monotonic sequence. */
export function createPublicBookingRequestId(timestamp: number, sequence: number): string {
  if (!Number.isSafeInteger(timestamp) || timestamp < 0 || !Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError("A non-negative timestamp and positive safe sequence are required.");
  }
  return `WEB-${timestamp.toString(36).toUpperCase()}-${sequence.toString(36).toUpperCase()}`;
}
