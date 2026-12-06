export type GuestPreferredLanguage = "ar" | "en" | "fr";
export interface GuestProfilePreview {
  id: string; propertyId: string; displayName: string; email: string; phone: string;
  preferredLanguage: GuestPreferredLanguage; createdAt: string;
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
  return { ...input, id: "GUEST-PREVIEW-" + String(sequence).padStart(4, "0"), createdAt: new Date().toISOString() };
}


export type GuestProfileMatch = { profile: GuestProfilePreview; matchedOn: ("name" | "email" | "phone")[] };
/** Detects possible duplicate identities without merging or treating a match as proof of identity. */
export function findGuestProfilePotentialMatches(
  profiles: readonly GuestProfilePreview[],
  input: { displayName: string; email?: string; phone?: string },
): GuestProfileMatch[] {
  const name = normalizeGuestProfileName(input.displayName);
  const email = input.email?.trim().toLocaleLowerCase() ?? "";
  const phone = input.phone?.replace(/\\D/g, "") ?? "";
  return profiles.flatMap((profile) => {
    const matchedOn: GuestProfileMatch["matchedOn"] = [];
    if (name && normalizeGuestProfileName(profile.displayName) === name) matchedOn.push("name");
    if (email && profile.email.trim().toLocaleLowerCase() === email) matchedOn.push("email");
    const existingPhone = profile.phone.replace(/\\D/g, "");
    if (phone && existingPhone && existingPhone === phone) matchedOn.push("phone");
    return matchedOn.length ? [{ profile, matchedOn }] : [];
  });
}
