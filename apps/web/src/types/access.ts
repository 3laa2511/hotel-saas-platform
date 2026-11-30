/**
 * Roles and modules used by the navigation.
 * UI PREVIEW ONLY: these drive what the shell shows, they are not authorization.
 * Real permissions must come from the backend and be enforced there.
 */
export const ROLES = [
  "platformSuperAdmin",
  "companyAdmin",
  "propertyManager",
  "frontDesk",
  "housekeeping",
  "maintenance",
  "finance",
] as const;
export type Role = (typeof ROLES)[number];

export const MODULE_KEYS = [
  "overview",
  "reservations",
  "frontDesk",
  "rooms",
  "housekeeping",
  "maintenance",
  "guestServices",
  "folios",
  "reports",
  "settings",
] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export type ModuleStatus = "available" | "planned";
export type NavGroupKey = "operations" | "finance" | "administration";