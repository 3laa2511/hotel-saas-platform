/**
 * Guest directory domain boundary.
 *
 * These deterministic helpers back the current property-scoped preview. Keep
 * guest profile matching and creation out of route components.
 */
export {
  createGuestProfilePreview,
  findGuestProfileNameMatches,
  normalizeGuestProfileName,
} from "@/fixtures/guest-profiles";
export type { GuestPreferredLanguage, GuestProfilePreview } from "@/fixtures/guest-profiles";
