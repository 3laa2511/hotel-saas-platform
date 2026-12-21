/**
 * UI preview roles and navigation modules.
 * These models only shape the prototype; they are NOT authentication or authorization.
 * The backend must independently resolve identity, scope, and permissions.
 */
export const ROLES = [
  "platformSuperAdmin",
  "companyOwner",
  "headOfficeAdmin",
  "operationsDirector",
  "financeDirector",
  "hrManager",
  "revenueManager",
  "propertyManager",
  "frontDeskManager",
  "frontDesk",
  "housekeepingManager",
  "housekeeping",
  "maintenanceManager",
  "maintenance",
  "foodBeverageManager",
  "foodBeverageStaff",
  "inventoryManager",
  "guestRelations",
  "internalAuditor",
  "employee",
  "guest",
  "ownerInvestor",
] as const;
export type Role = (typeof ROLES)[number];

export type WorkspaceKind = "platform" | "company" | "property" | "employee" | "guest" | "owner";
export type ScopeKind = "platform" | "company" | "group" | "property" | "department" | "self" | "guest" | "owner";

export interface RoleDefinition {
  id: Role;
  name: { ar: string; en: string };
  workspace: WorkspaceKind;
  scope: ScopeKind;
  description: { ar: string; en: string };
}

export const MODULE_KEYS = [
  "overview",
  "platformControl",
  "companyPortfolio",
  "peopleAccess",
  "centralDepartments",
  "approvals",
  "hr",
  "myWork",
  "attendance",
  "scheduling",
  "reservations",
  "frontDesk",
  "rooms",
  "housekeeping",
  "maintenance",
  "guestDirectory",
  "guestServices",
  "folios",
  "finance",
  "reports",
  "settings",
  "procurement",
  "inventory",
  "laundry",
  "foodBeverage",
  "revenueManagement",
  "groupBookings",
  "guestPortal",
  "guestMessaging",
  "loyalty",
  "ownerReports",
  "auditCompliance",
  "integrations",
  "analytics",
  "assetsFacilities",
  "safety",
  "sustainability",
  "vendorManagement",
  "directBooking",
  "contactCenter",
  "privacy",
  "documents",
] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

/** Preview means a sample workflow exists; partial means only a narrow UI slice exists. */
export type ModuleStatus = "preview" | "partial" | "planned";
export type NavGroupKey =
  | "platform"
  | "company"
  | "operations"
  | "guest"
  | "people"
  | "supplyChain"
  | "finance"
  | "governance";
