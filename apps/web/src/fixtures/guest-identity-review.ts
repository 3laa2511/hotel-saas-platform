export interface GuestNameEntry {
  roomId: number;
  roomNumber: number;
  guestIndex: number;
  displayName: string;
}

export interface GuestNameDuplicateCandidate {
  key: string;
  normalizedName: string;
  displayName: string;
  entries: GuestNameEntry[];
}

/**
 * Finds exact normalized-name collisions in a rooming list.
 * A collision is a review signal only; names are not proof of identity.
 */
export function findGuestNameDuplicateCandidates(entries: GuestNameEntry[]): GuestNameDuplicateCandidate[] {
  const byName = new Map<string, GuestNameEntry[]>();
  for (const entry of entries) {
    const normalizedName = normalizeGuestName(entry.displayName);
    if (!normalizedName) continue;
    const matches = byName.get(normalizedName) ?? [];
    matches.push(entry);
    byName.set(normalizedName, matches);
  }

  return [...byName.entries()]
    .filter(([, matches]) => matches.length > 1)
    .map(([normalizedName, matches]) => ({
      key: normalizedName,
      normalizedName,
      displayName: matches[0]?.displayName.trim() ?? normalizedName,
      entries: matches,
    }));
}

export function normalizeGuestName(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
