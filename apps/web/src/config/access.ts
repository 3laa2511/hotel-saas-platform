import type { ModuleKey, Role, RoleDefinition } from "@/types";

/**
 * Configurable preview templates. These are illustrative role presets, not permission grants.
 * A real account may have multiple assignments and scopes; the backend remains authoritative.
 */
export const ROLE_DEFINITIONS: readonly RoleDefinition[] = [
  { id: "platformSuperAdmin", name: { ar: "مشرف المنصة العام", en: "Platform Super Admin" }, workspace: "platform", scope: "platform", description: { ar: "إدارة الشركات والخصائص والدعم وسجل المنصة", en: "Platform companies, entitlements, support and audit" } },
  { id: "companyOwner", name: { ar: "مالك الشركة / الإدارة التنفيذية", en: "Company Owner / Executive" }, workspace: "company", scope: "company", description: { ar: "نظرة شاملة على محفظة الفنادق والأداء", en: "Company portfolio and executive performance" } },
  { id: "headOfficeAdmin", name: { ar: "مسؤول الإدارة المركزية", en: "Head Office Administrator" }, workspace: "company", scope: "company", description: { ar: "إدارة الإدارات المركزية والأشخاص والسياسات", en: "Central departments, people and policies" } },
  { id: "operationsDirector", name: { ar: "مدير العمليات / المدير الإقليمي", en: "Operations Director / Regional Manager" }, workspace: "company", scope: "group", description: { ar: "متابعة تشغيل مجموعة فنادق أو منطقة", en: "Operations across a configured group or region" } },
  { id: "financeDirector", name: { ar: "مدير المالية / المحاسب", en: "Finance Director / Accountant" }, workspace: "company", scope: "company", description: { ar: "المالية والتقارير على النطاق المعيّن", en: "Finance and reporting within assigned scope" } },
  { id: "hrManager", name: { ar: "مدير الموارد البشرية / مسؤول HR", en: "HR Manager / Officer" }, workspace: "company", scope: "company", description: { ar: "ملفات الموظفين والهيكل والموارد البشرية", en: "Employee records, organization and HR" } },
  { id: "revenueManager", name: { ar: "مدير الإيرادات والحجوزات", en: "Revenue / Reservations Manager" }, workspace: "property", scope: "property", description: { ar: "الحجوزات والأسعار والإيرادات", en: "Reservations, rates and revenue" } },
  { id: "propertyManager", name: { ar: "مدير الفندق العام", en: "Property General Manager" }, workspace: "property", scope: "property", description: { ar: "إدارة الفندق ومتابعة جميع الإدارات", en: "Property-wide operations and departments" } },
  { id: "frontDeskManager", name: { ar: "مدير الاستقبال", en: "Front Office Manager" }, workspace: "property", scope: "department", description: { ar: "إدارة فريق الاستقبال ومهامه", en: "Front office team and workflows" } },
  { id: "frontDesk", name: { ar: "موظف الاستقبال", en: "Receptionist" }, workspace: "property", scope: "department", description: { ar: "مهام الاستقبال اليومية", en: "Daily front desk tasks" } },
  { id: "housekeepingManager", name: { ar: "مدير التدبير الفندقي", en: "Housekeeping Manager" }, workspace: "property", scope: "department", description: { ar: "توزيع مهام الغرف ومراقبة الجودة", en: "Room assignments and quality checks" } },
  { id: "housekeeping", name: { ar: "موظف التدبير الفندقي", en: "Housekeeping Staff" }, workspace: "property", scope: "department", description: { ar: "قائمة مهام التنظيف المسندة", en: "Assigned cleaning tasks" } },
  { id: "maintenanceManager", name: { ar: "مدير الصيانة", en: "Maintenance Manager" }, workspace: "property", scope: "department", description: { ar: "إدارة البلاغات وأوامر العمل", en: "Maintenance reports and work orders" } },
  { id: "maintenance", name: { ar: "فني الصيانة", en: "Maintenance Technician" }, workspace: "property", scope: "self", description: { ar: "أوامر العمل المسندة للفني", en: "Work orders assigned to the technician" } },
  { id: "foodBeverageManager", name: { ar: "مدير الأغذية والمشروبات", en: "F&B Manager" }, workspace: "property", scope: "department", description: { ar: "المنافذ والمطابخ وخدمة الغرف", en: "Outlets, kitchens and room service" } },
  { id: "foodBeverageStaff", name: { ar: "موظف الأغذية والمشروبات", en: "F&B Staff" }, workspace: "property", scope: "department", description: { ar: "المهام اليومية للمنافذ", en: "Daily outlet tasks" } },
  { id: "inventoryManager", name: { ar: "مدير المخازن والمخزون", en: "Store / Inventory Manager" }, workspace: "property", scope: "property", description: { ar: "المخازن والأصناف وحركة المخزون", en: "Stores, items and inventory movement" } },
  { id: "guestRelations", name: { ar: "المبيعات وعلاقات الضيوف", en: "Sales / Guest Relations / Support" }, workspace: "property", scope: "department", description: { ar: "علاقات الضيوف والدعم والمبيعات", en: "Guest relations, support and sales" } },
  { id: "internalAuditor", name: { ar: "مراجع داخلي / اطلاع فقط", en: "Internal Auditor / Read-only Reviewer" }, workspace: "company", scope: "company", description: { ar: "مراجعة السجلات والتقارير دون تنفيذ", en: "Review records and reports without execution" } },
  { id: "employee", name: { ar: "بوابة الموظف الذاتية", en: "Employee Self-service" }, workspace: "employee", scope: "self", description: { ar: "الملف الشخصي والطلبات والورديات", en: "Personal profile, requests and shifts" } },
  { id: "guest", name: { ar: "بوابة النزيل", en: "Guest Portal" }, workspace: "guest", scope: "guest", description: { ar: "الإقامة والخدمات والطلبات الخاصة بالنزيل", en: "Stay details, services and guest requests" } },
  { id: "ownerInvestor", name: { ar: "المالك / المستثمر / مجلس الإدارة", en: "Owner / Investor / Board" }, workspace: "owner", scope: "owner", description: { ar: "تقارير المحفظة والأداء المصرح به", en: "Authorized portfolio and performance reports" } },
];

const PROPERTY_LEAD: readonly ModuleKey[] = [
  "overview", "reservations", "frontDesk", "rooms", "housekeeping", "maintenance",
  "guestServices", "guestDirectory", "folios", "finance", "reports", "settings", "approvals", "hr", "attendance",
  "scheduling", "procurement", "inventory", "laundry", "foodBeverage", "revenueManagement",
  "groupBookings", "assetsFacilities", "safety", "sustainability", "vendorManagement",
  "documents",
];
const COMPANY_LEAD: readonly ModuleKey[] = [
  "overview", "companyPortfolio", "peopleAccess", "centralDepartments", "approvals",
  "hr", "scheduling", "reservations", "folios", "finance", "reports", "settings", "procurement", "inventory",
  "revenueManagement", "groupBookings", "guestDirectory", "loyalty", "auditCompliance", "integrations",
  "analytics", "sustainability", "vendorManagement", "directBooking", "contactCenter",
  "privacy", "documents",
];
const DEPARTMENT: Record<string, readonly ModuleKey[]> = {
  frontDeskManager: ["overview", "myWork", "scheduling", "reservations", "frontDesk", "rooms", "guestDirectory", "guestServices", "folios", "groupBookings"],
  frontDesk: ["overview", "myWork", "reservations", "frontDesk", "rooms", "guestDirectory", "guestServices", "folios"],
  housekeepingManager: ["overview", "myWork", "scheduling", "rooms", "housekeeping", "laundry", "guestServices", "assetsFacilities"],
  housekeeping: ["overview", "myWork", "rooms", "housekeeping", "laundry"],
  maintenanceManager: ["overview", "myWork", "scheduling", "rooms", "maintenance", "guestServices", "assetsFacilities", "safety"],
  maintenance: ["overview", "myWork", "rooms", "maintenance", "assetsFacilities"],
  foodBeverageManager: ["overview", "myWork", "scheduling", "guestServices", "folios", "reports", "foodBeverage", "inventory"],
  foodBeverageStaff: ["overview", "myWork", "guestServices", "foodBeverage"],
  inventoryManager: ["overview", "reports", "settings", "inventory", "laundry", "procurement", "vendorManagement"],
  guestRelations: ["overview", "myWork", "reservations", "guestDirectory", "guestServices", "reports", "guestMessaging", "contactCenter", "loyalty"],
};

export const ROLE_MODULE_ACCESS: Record<Role, readonly ModuleKey[]> = {
  platformSuperAdmin: ["overview", "platformControl", "companyPortfolio", "peopleAccess", "reports", "settings", "auditCompliance", "integrations", "privacy"],
  companyOwner: COMPANY_LEAD,
  headOfficeAdmin: COMPANY_LEAD,
  operationsDirector: ["overview", "myWork", "companyPortfolio", "centralDepartments", "peopleAccess", "reservations", "frontDesk", "rooms", "housekeeping", "maintenance", "guestServices", "reports", "approvals", "hr", "scheduling", "procurement", "inventory", "assetsFacilities", "safety", "vendorManagement"],
  financeDirector: ["overview", "companyPortfolio", "folios", "finance", "reports", "revenueManagement", "groupBookings", "analytics", "documents", "procurement"],
  hrManager: ["overview", "peopleAccess", "hr", "attendance", "scheduling", "approvals", "documents", "finance", "reports"],
  revenueManager: ["overview", "reservations", "folios", "reports", "revenueManagement", "groupBookings", "directBooking", "analytics"],
  propertyManager: [...PROPERTY_LEAD, "myWork"],
  frontDeskManager: DEPARTMENT["frontDeskManager"]!,
  frontDesk: DEPARTMENT["frontDesk"]!,
  housekeepingManager: DEPARTMENT["housekeepingManager"]!,
  housekeeping: DEPARTMENT["housekeeping"]!,
  maintenanceManager: DEPARTMENT["maintenanceManager"]!,
  maintenance: DEPARTMENT["maintenance"]!,
  foodBeverageManager: DEPARTMENT["foodBeverageManager"]!,
  foodBeverageStaff: DEPARTMENT["foodBeverageStaff"]!,
  inventoryManager: DEPARTMENT["inventoryManager"]!,
  guestRelations: DEPARTMENT["guestRelations"]!,
  internalAuditor: ["overview", "companyPortfolio", "folios", "reports", "auditCompliance", "privacy", "documents"],
  employee: ["overview", "myWork", "hr", "attendance", "scheduling", "documents"],
  guest: ["overview", "reservations", "guestServices", "folios", "guestPortal", "guestMessaging", "loyalty", "privacy"],
  ownerInvestor: ["overview", "companyPortfolio", "reports", "ownerReports", "analytics", "documents"],
};

/** Four or fewer real destinations; planned catalogue entries never occupy phone shortcuts. */
export const ROLE_MOBILE_PRIMARY: Record<Role, readonly ModuleKey[]> = Object.fromEntries(
  Object.entries(ROLE_MODULE_ACCESS).map(([role, modules]) => [
    role,
    modules.filter((key) => ["overview", "reservations", "frontDesk", "rooms", "housekeeping", "maintenance", "guestServices", "folios", "reports", "settings"].includes(key)).slice(0, 4),
  ]),
) as unknown as Record<Role, readonly ModuleKey[]>;

export const DEFAULT_PREVIEW_ROLE: Role = "propertyManager";

export function getRoleDefinition(role: Role): RoleDefinition {
  const definition = ROLE_DEFINITIONS.find((item) => item.id === role);
  if (!definition) throw new Error(`Unknown preview role: ${role}`);
  return definition;
}

export function canAccessModule(role: Role, module: ModuleKey): boolean {
  return ROLE_MODULE_ACCESS[role].includes(module);
}

/** Preview capability groups are UI affordances only; the backend must enforce these independently. */
export function canManageStayReservations(role: Role): boolean {
  return ["propertyManager", "frontDeskManager", "frontDesk", "revenueManager"].includes(role);
}

export function canOperateFrontDesk(role: Role): boolean {
  return ["propertyManager", "frontDeskManager", "frontDesk"].includes(role);
}

export function canViewPropertyFolioCashiering(role: Role): boolean {
  // Guest folios must be filtered to the authenticated guest; this property-wide preview is not that portal.
  return role !== "guest" && canAccessModule(role, "folios");
}

export function canMutateFolioPreview(role: Role): boolean {
  return role !== "internalAuditor" && canViewPropertyFolioCashiering(role);
}

export function canOperateCashierShift(role: Role): boolean {
  return ["propertyManager", "frontDeskManager", "frontDesk"].includes(role);
}

export function canManagePeopleAccessPreview(role: Role): boolean {
  return ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "hrManager"].includes(role);
}

export function canManageAttendancePreview(role: Role, workspace: string): boolean {
  return workspace !== "employee" && [
    "platformSuperAdmin", "companyOwner", "headOfficeAdmin", "operationsDirector", "propertyManager", "hrManager",
  ].includes(role);
}


/** Leave preview visibility follows the role's supported workspace boundary. Group-wide filtering is not implemented yet. */
export function canManageLeaveManagementPreview(role: Role, workspace: string): boolean {
  if (workspace === "company") {
    return ["companyOwner", "headOfficeAdmin", "hrManager"].includes(role);
  }
  if (workspace === "property") {
    return ["propertyManager", "operationsDirector"].includes(role);
  }
  return false;
}
