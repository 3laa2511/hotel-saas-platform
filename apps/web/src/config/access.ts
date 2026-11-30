import type { ModuleKey, Role } from "@/types";

/**
 * UI PREVIEW ONLY. Which modules each role sees in the navigation.
 * This is a placeholder for backend-issued permissions and is not a security boundary.
 */
const ALL: readonly ModuleKey[] = [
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
];

export const ROLE_MODULE_ACCESS: Record<Role, readonly ModuleKey[]> = {
  platformSuperAdmin: ALL,
  companyAdmin: ALL,
  propertyManager: ALL,
  frontDesk: ["overview", "reservations", "frontDesk", "rooms", "guestServices", "folios"],
  housekeeping: ["overview", "rooms", "housekeeping", "guestServices"],
  maintenance: ["overview", "rooms", "maintenance"],
  finance: ["overview", "reservations", "folios", "reports"],
};

/** The modules pinned to the phone's bottom bar for each role (task-first, at most four). */
export const ROLE_MOBILE_PRIMARY: Record<Role, readonly ModuleKey[]> = {
  platformSuperAdmin: ["overview", "reports", "reservations", "settings"],
  companyAdmin: ["overview", "reports", "reservations", "folios"],
  propertyManager: ["overview", "frontDesk", "housekeeping", "reports"],
  frontDesk: ["frontDesk", "reservations", "rooms", "guestServices"],
  housekeeping: ["housekeeping", "rooms", "guestServices", "overview"],
  maintenance: ["maintenance", "rooms", "overview"],
  finance: ["folios", "reports", "reservations", "overview"],
};

export const DEFAULT_PREVIEW_ROLE: Role = "propertyManager";

export function canAccessModule(role: Role, module: ModuleKey): boolean {
  return ROLE_MODULE_ACCESS[role].includes(module);
}