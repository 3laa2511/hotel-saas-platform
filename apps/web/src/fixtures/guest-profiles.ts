export type GuestPreferredLanguage = "ar" | "en" | "fr";
export interface GuestProfilePreview {
  id: string; propertyId: string; displayName: string; email: string; phone: string;
  preferredLanguage: GuestPreferredLanguage; createdAt: string;
  marketingConsent?: boolean; marketingConsentAt?: string; marketingConsentSource?: string; marketingConsentEvents?: GuestMarketingConsentEvent[];
  loyaltyPoints?: number; loyaltyEvents?: GuestLoyaltyEvent[];
}
export function normalizeGuestProfileName(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\p{P}\p{S}]+/gu, " ").replace(/\s+/g, " ").trim();
}
export function findGuestProfileNameMatches(profiles: GuestProfilePreview[], displayName: string) {
  const normalized = normalizeGuestProfileName(displayName);
  return normalized ? profiles.filter(p => normalizeGuestProfileName(p.displayName) === normalized) : [];
}
export function createGuestProfilePreview(input: Omit<GuestProfilePreview, "id" | "createdAt">, sequence: number): GuestProfilePreview {
  return { ...input, marketingConsent: input.marketingConsent ?? false, loyaltyPoints: input.loyaltyPoints ?? 0, loyaltyEvents: input.loyaltyEvents ?? [], id: "GUEST-PREVIEW-" + String(sequence).padStart(4, "0"), createdAt: new Date().toISOString() };
}


export type GuestProfileMatch = { profile: GuestProfilePreview; matchedOn: ("name" | "email" | "phone")[] };
/** Detects possible duplicate identities without merging or treating a match as proof of identity. */
export function findGuestProfilePotentialMatches(
  profiles: readonly GuestProfilePreview[],
  input: { displayName: string; email?: string; phone?: string },
): GuestProfileMatch[] {
  const name = normalizeGuestProfileName(input.displayName);
  const email = input.email?.trim().toLocaleLowerCase() ?? "";
  const phone = input.phone?.replace(/\D/g, "") ?? "";
  return profiles.flatMap((profile) => {
    const matchedOn: GuestProfileMatch["matchedOn"] = [];
    if (name && normalizeGuestProfileName(profile.displayName) === name) matchedOn.push("name");
    if (email && profile.email.trim().toLocaleLowerCase() === email) matchedOn.push("email");
    const existingPhone = profile.phone.replace(/\D/g, "");
    if (phone && existingPhone && existingPhone === phone) matchedOn.push("phone");
    return matchedOn.length ? [{ profile, matchedOn }] : [];
  });
}


export interface GuestMarketingConsentEvent { id: string; granted: boolean; source: string; actorId: string; occurredAt: string; }
export interface GuestLoyaltyEvent {
  id: string; deltaPoints: number; balanceAfter: number; reason: string;
  actorId: string; approvedBy: string; occurredAt: string;
}
export type GuestRelationshipError = "actor_required" | "consent_source_required" | "invalid_timestamp"
  | "campaign_fields_required" | "no_eligible_recipients" | "invalid_points" | "loyalty_reason_required"
  | "independent_approval_required" | "insufficient_points";
export function recordGuestMarketingConsent(input: {
  profile: GuestProfilePreview; granted: boolean; source: string; actorId: string; occurredAt: string;
}): GuestProfilePreview | GuestRelationshipError {
  if (!input.actorId.trim()) return "actor_required";
  if (!input.source.trim()) return "consent_source_required";
  if (!Number.isFinite(Date.parse(input.occurredAt))) return "invalid_timestamp";
  return {
    ...input.profile, marketingConsent: input.granted, marketingConsentAt: input.occurredAt,
    marketingConsentSource: input.source.trim(),
    marketingConsentEvents: [...(input.profile.marketingConsentEvents ?? []), { id: "CONSENT-" + (input.profile.id) + "-" + ((input.profile.marketingConsentEvents ?? []).length + 1), granted: input.granted, source: input.source.trim(), actorId: input.actorId.trim(), occurredAt: input.occurredAt }],
  };
}
export interface GuestMarketingCampaignPreview {
  id: string; propertyId: string; name: string; channel: "email" | "sms";
  message: string; eligibleGuestIds: string[]; excludedGuestIds: string[];
  status: "draft_preview"; createdBy: string; createdAt: string;
}
/** Audience preview only: consent is mandatory and no communication is sent. */
export function buildGuestMarketingCampaignPreview(input: {
  id: string; propertyId: string; name: string; channel: "email" | "sms";
  message: string; profiles: readonly GuestProfilePreview[]; actorId: string; createdAt: string;
}): GuestMarketingCampaignPreview | GuestRelationshipError {
  if (!input.actorId.trim()) return "actor_required";
  if (!input.propertyId.trim() || !input.name.trim() || !input.message.trim()) return "campaign_fields_required";
  if (!Number.isFinite(Date.parse(input.createdAt))) return "invalid_timestamp";
  const guests = input.profiles.filter((profile) => profile.propertyId === input.propertyId);
  const eligible = guests.filter((profile) => profile.marketingConsent === true
    && (input.channel === "email" ? Boolean(profile.email.trim()) : Boolean(profile.phone.trim())));
  if (!eligible.length) return "no_eligible_recipients";
  return {
    id: input.id, propertyId: input.propertyId, name: input.name.trim(), channel: input.channel,
    message: input.message.trim(), eligibleGuestIds: eligible.map((profile) => profile.id),
    excludedGuestIds: guests.filter((profile) => !eligible.some((item) => item.id === profile.id)).map((profile) => profile.id),
    status: "draft_preview", createdBy: input.actorId.trim(), createdAt: input.createdAt,
  };
}
/** Manual points adjustments only. No earning, expiry, tier or monetary conversion rule is assumed. */
export function adjustGuestLoyaltyPoints(input: {
  profile: GuestProfilePreview; id: string; deltaPoints: number; reason: string;
  actorId: string; approvedBy: string; occurredAt: string;
}): GuestProfilePreview | GuestRelationshipError {
  if (!input.actorId.trim() || !input.approvedBy.trim()) return "actor_required";
  if (input.actorId.trim() === input.approvedBy.trim()) return "independent_approval_required";
  if (!Number.isSafeInteger(input.deltaPoints) || input.deltaPoints === 0) return "invalid_points";
  if (input.reason.trim().length < 8) return "loyalty_reason_required";
  if (!Number.isFinite(Date.parse(input.occurredAt))) return "invalid_timestamp";
  const current = input.profile.loyaltyPoints ?? 0;
  const balanceAfter = current + input.deltaPoints;
  if (!Number.isSafeInteger(balanceAfter)) return "invalid_points";
  if (balanceAfter < 0) return "insufficient_points";
  const event: GuestLoyaltyEvent = {
    id: input.id, deltaPoints: input.deltaPoints, balanceAfter, reason: input.reason.trim(),
    actorId: input.actorId.trim(), approvedBy: input.approvedBy.trim(), occurredAt: input.occurredAt,
  };
  return { ...input.profile, loyaltyPoints: balanceAfter, loyaltyEvents: [...(input.profile.loyaltyEvents ?? []), event] };
}
