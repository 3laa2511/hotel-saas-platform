import { z } from "zod";

export type GuestCrmScope = { companyId: string; propertyId: string };
const id = z.string().uuid();
const instant = z.string().datetime({ offset: true });
const contact = z.strictObject({
  id, kind: z.enum(["email", "phone"]), value: z.string().max(320),
  isPrimary: z.boolean(), verifiedAt: instant.nullable(),
});
export const guestCrmSummarySchema = z.strictObject({
  id, displayName: z.string().min(1).max(200), preferredLanguage: z.enum(["ar", "en", "fr"]),
  originPropertyId: id, createdAt: instant, updatedAt: instant,
  contacts: z.array(contact).max(40), reservationCount: z.number().int().nonnegative(),
});
export const guestCrmSearchSchema = z.strictObject({
  items: z.array(guestCrmSummarySchema).max(100), total: z.number().int().nonnegative(),
  limit: z.number().int().min(1).max(100), offset: z.number().int().nonnegative(),
});
export const guestCrmDetailSchema = z.strictObject({
  id, displayName: z.string().min(1).max(200), preferredLanguage: z.enum(["ar", "en", "fr"]),
  originPropertyId: id, createdAt: instant, updatedAt: instant,
  contacts: z.array(contact.extend({ createdAt: instant })).max(40),
  reservations: z.array(z.strictObject({
    reservationId: id,
    role: z.enum(["reservationHolder", "leadGuest", "occupant", "payer", "invoiceRecipient", "authorizedRepresentative"]),
    propertyId: id, status: z.string().max(40), linkedAt: instant,
  })).max(200),
  consents: z.array(z.strictObject({
    id, channel: z.enum(["email", "sms", "whatsapp"]), granted: z.boolean(),
    source: z.string().max(200), recordedAt: instant, contactId: id,
  })).max(200),
  mergeHistory: z.array(z.strictObject({
    sourceProfileId: id, targetProfileId: id, reason: z.string().max(500),
    mergedAt: instant, mergedBy: id,
  })).max(100),
});
export const guestCrmWriteSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("review_required"), potentialMatches: z.array(z.strictObject({
    profileId: id, displayName: z.string().min(1).max(200), matchedOn: z.array(z.enum(["name", "email", "phone"])).min(1).max(3),
  })).max(50) }),
  z.strictObject({ status: z.literal("created"), profileId: id }),
  z.strictObject({ status: z.literal("updated"), profileId: id }),
  z.strictObject({ status: z.literal("saved"), contactId: id }),
  z.strictObject({ status: z.literal("retired"), contactId: id }),
  z.strictObject({ status: z.literal("linked"), linkId: id }),
  z.strictObject({ status: z.literal("recorded"), consentId: id, granted: z.boolean() }),
  z.strictObject({ status: z.literal("merged"), sourceProfileId: id, targetProfileId: id,
    movedContacts: z.number().int().nonnegative(), duplicateContactsRetired: z.number().int().nonnegative(),
    movedReservationLinks: z.number().int().nonnegative(), duplicateReservationLinksRevoked: z.number().int().nonnegative() }),
  z.strictObject({ status: z.literal("archived"), profileId: id }),
]);
export type GuestCrmProfile = z.infer<typeof guestCrmSummarySchema>;
export type GuestCrmDetail = z.infer<typeof guestCrmDetailSchema>;
export type GuestCrmWriteResult = z.infer<typeof guestCrmWriteSchema>;
export type GuestCrmCommand =
  | { action: "search"; query: string; limit?: number; offset?: number }
  | { action: "get"; profileId: string }
  | { action: "create"; requestId: string; displayName: string; preferredLanguage?: "ar" | "en" | "fr"; email?: string; phone?: string; confirmDistinct?: boolean; matchReviewReason?: string }
  | { action: "update"; requestId: string; profileId: string; displayName: string; preferredLanguage: "ar" | "en" | "fr" }
  | { action: "contact_add"; requestId: string; profileId: string; kind: "email" | "phone"; value: string }
  | { action: "contact_retire"; requestId: string; profileId: string; contactId: string }
  | { action: "link_reservation"; requestId: string; profileId: string; reservationId: string; relationshipRole: "reservationHolder" | "leadGuest" | "occupant" | "payer" | "invoiceRecipient" | "authorizedRepresentative" }
  | { action: "consent"; requestId: string; profileId: string; contactId: string; channel: "email" | "sms" | "whatsapp"; granted: boolean; source: string; sourceReference?: string }
  | { action: "merge"; requestId: string; sourceProfileId: string; targetProfileId: string; reason: string }
  | { action: "archive"; requestId: string; profileId: string; reason: string };

export class GuestCrmError extends Error {
  constructor(readonly code: "expired" | "denied" | "conflict" | "invalid" | "failed") { super(code); }
}

export async function guestCrmRequest(
  token: string,
  scope: GuestCrmScope,
  command: GuestCrmCommand,
  signal?: AbortSignal,
): Promise<z.infer<typeof guestCrmSearchSchema> | GuestCrmDetail | GuestCrmWriteResult> {
  const response = await fetch("/api/guest-crm", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ ...scope, ...command }),
    cache: "no-store",
    redirect: "error",
    signal: signal ?? null,
  });
  if (!response.ok) {
    const code = response.status === 401 ? "expired" : response.status === 403 ? "denied"
      : response.status === 409 ? "conflict" : response.status === 400 ? "invalid" : "failed";
    throw new GuestCrmError(code);
  }
  const value: unknown = await response.json();
  if (command.action === "search") {
    const result = guestCrmSearchSchema.parse(value);
    if (result.limit !== (command.limit ?? 50) || result.offset !== (command.offset ?? 0) || result.items.length > result.limit) throw new GuestCrmError("failed");
    return result;
  }
  if (command.action === "get") {
    const result = guestCrmDetailSchema.parse(value);
    if (result.id !== command.profileId) throw new GuestCrmError("failed");
    return result;
  }
  return guestCrmWriteSchema.parse(value);
}
