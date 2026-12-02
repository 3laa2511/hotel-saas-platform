import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { createPeopleAccessFixture, type AccountStatus, type EmploymentStatus } from "@/fixtures/people-access";

export type StaffDepartmentId = "PILOT-FRONT" | "PILOT-HK" | "PILOT-ENG" | "PILOT-FNB" | "PILOT-GUEST";
export type StaffTaskPriority = "urgent" | "high" | "normal" | "low";
export type StaffTaskStatus = "assigned" | "accepted" | "inProgress" | "blocked" | "completed" | "verified" | "cancelled";
export interface PropertyStaffMember {
  employeeId: string; accountId: string; email: string; name: { ar: string; en: string };
  jobTitle: { ar: string; en: string }; role: "frontDesk" | "housekeeping" | "housekeepingManager" | "maintenance" | "foodBeverageStaff" | "guestRelations";
  propertyId: string; departmentId: StaffDepartmentId; employmentStatus: EmploymentStatus;
  accountStatus: AccountStatus;
}
export interface StaffTaskEvent { id: string; action: string; actorEmployeeId: string; at: string; note?: string; }
export interface StaffWorkTask {
  id: string; propertyId: string; source: "frontDesk" | "guestRequest" | "housekeeping" | "maintenance" | "foodBeverage" | "general";
  sourceReference?: string; title: string; description: string; location: string; priority: StaffTaskPriority;
  targetDepartmentId: StaffDepartmentId; assignedEmployeeId?: string; reportedByEmployeeId: string;
  status: StaffTaskStatus; dueAt?: string; createdAt: string; events: StaffTaskEvent[];
}
export const STAFF_DEPARTMENTS: { id: StaffDepartmentId; ar: string; en: string }[] = [
  { id: "PILOT-FRONT", ar: "الاستقبال", en: "Front Office" },
  { id: "PILOT-HK", ar: "التدبير الفندقي", en: "Housekeeping" },
  { id: "PILOT-ENG", ar: "الصيانة والهندسة", en: "Maintenance & Engineering" },
  { id: "PILOT-FNB", ar: "الأغذية والمشروبات", en: "Food & Beverage" },
  { id: "PILOT-GUEST", ar: "خدمات الضيوف", en: "Guest Services" },
];
const roleIds: PropertyStaffMember["role"][] = ["frontDesk", "housekeeping", "housekeepingManager", "maintenance", "foodBeverageStaff", "guestRelations"];
const roleTitles: Record<PropertyStaffMember["role"], { ar: string; en: string }> = {
  frontDesk: { ar: "موظف استقبال", en: "Front Desk Agent" },
  housekeeping: { ar: "عامل تدبير فندقي", en: "Room Attendant" },
  housekeepingManager: { ar: "مشرف التدبير الفندقي", en: "Housekeeping Supervisor" },
  maintenance: { ar: "فني صيانة", en: "Maintenance Technician" },
  foodBeverageStaff: { ar: "موظف أغذية ومشروبات", en: "F&B Attendant" },
  guestRelations: { ar: "موظف خدمات الضيوف", en: "Guest Services Agent" },
};
/** Derive operational staff from the current employee, account and scoped-role preview records. */
export function isRoleAssignmentEffectiveOn(assignment: { status: string; effectiveFrom: string; effectiveTo?: string }, date: string): boolean {
  return assignment.status === "active" &&
    /^\\d{4}-\\d{2}-\\d{2}$/.test(assignment.effectiveFrom) &&
    assignment.effectiveFrom <= date &&
    (!assignment.effectiveTo || (/^\\d{4}-\\d{2}-\\d{2}$/.test(assignment.effectiveTo) && assignment.effectiveTo >= date));
}

/** Derive operational staff only from correctly linked accounts and currently effective department grants. */
export function buildPropertyStaffRegistry(
  people: Pick<ReturnType<typeof createPeopleAccessFixture>, "employees" | "accounts" | "assignments"> = createPeopleAccessFixture(),
  asOfDate = new Date().toISOString().slice(0, 10),
): PropertyStaffMember[] {
  return people.employees.flatMap((employee) => {
    if (!employee.propertyId || !STAFF_DEPARTMENTS.some((department) => department.id === employee.departmentId)) return [];
    const account = people.accounts.find((item) => item.id === employee.accountId && item.employeeId === employee.id);
    if (!account) return [];
    const assignment = people.assignments.find((item) =>
      item.accountId === account.id && isRoleAssignmentEffectiveOn(item, asOfDate) &&
      item.scope === "department" && item.scopeRef === employee.departmentId
    );
    if (!assignment || !roleIds.includes(assignment.role as PropertyStaffMember["role"])) return [];
    const role = assignment.role as PropertyStaffMember["role"];
    return [{
      employeeId: employee.id, accountId: account.id, email: account.identifier, name: employee.name,
      jobTitle: roleTitles[role], role, propertyId: employee.propertyId,
      departmentId: employee.departmentId as StaffDepartmentId,
      employmentStatus: employee.employmentStatus, accountStatus: account.status,
    }];
  });
}
export const PROPERTY_STAFF: readonly PropertyStaffMember[] = buildPropertyStaffRegistry();
const event = (id: string, action: string, actorEmployeeId: string, at: string, note?: string): StaffTaskEvent => ({ id, action, actorEmployeeId, at, ...(note ? { note } : {}) });
export function createStaffWorkFixture() {
  const tasks: StaffWorkTask[] = [
    { id: "TASK-26001", propertyId: DEMO_PILOT_PROPERTY_ID, source: "frontDesk", sourceReference: "FD-REPORT-001", title: "تنظيف الغرفة بعد مغادرة النزيل", description: "الاستقبال أبلغ عن مغادرة الغرفة ويطلب تجهيزها للنزيل التالي.", location: "Room 0101", priority: "high", targetDepartmentId: "PILOT-HK", assignedEmployeeId: "EMP-1005", reportedByEmployeeId: "EMP-1007", status: "assigned", createdAt: "2026-12-01T07:45:00.000Z", events: [event("TASK-26001-E1", "Created by Front Office and assigned to Housekeeping", "EMP-1007", "2026-12-01T07:45:00.000Z")] },
    { id: "TASK-26002", propertyId: DEMO_PILOT_PROPERTY_ID, source: "guestRequest", title: "توصيل مناشف إضافية", description: "طلب النزيل مناشف إضافية إلى الغرفة.", location: "Room 0102", priority: "normal", targetDepartmentId: "PILOT-HK", assignedEmployeeId: "EMP-1005", reportedByEmployeeId: "EMP-1010", status: "accepted", createdAt: "2026-12-01T08:10:00.000Z", events: [event("TASK-26002-E1", "Guest request routed to Housekeeping", "EMP-1010", "2026-12-01T08:10:00.000Z"), event("TASK-26002-E2", "Accepted", "EMP-1005", "2026-12-01T08:15:00.000Z")] },
    { id: "TASK-26003", propertyId: DEMO_PILOT_PROPERTY_ID, source: "frontDesk", sourceReference: "FD-REPORT-002", title: "التكييف لا يعمل", description: "بلاغ من الاستقبال عن عدم استجابة وحدة التكييف.", location: "Room 0202", priority: "urgent", targetDepartmentId: "PILOT-ENG", assignedEmployeeId: "EMP-1008", reportedByEmployeeId: "EMP-1007", status: "inProgress", createdAt: "2026-12-01T08:20:00.000Z", events: [event("TASK-26003-E1", "Front Desk report routed to Maintenance", "EMP-1007", "2026-12-01T08:20:00.000Z"), event("TASK-26003-E2", "Work started", "EMP-1008", "2026-12-01T08:30:00.000Z")] },
    { id: "TASK-26004", propertyId: DEMO_PILOT_PROPERTY_ID, source: "foodBeverage", title: "تجهيز طلب خدمة الغرف", description: "طلب طعام تم تسجيله ويحتاج متابعة فريق الأغذية والمشروبات.", location: "Room 0103", priority: "normal", targetDepartmentId: "PILOT-FNB", assignedEmployeeId: "EMP-1009", reportedByEmployeeId: "EMP-1010", status: "assigned", createdAt: "2026-12-01T08:35:00.000Z", events: [event("TASK-26004-E1", "Room-service request assigned", "EMP-1010", "2026-12-01T08:35:00.000Z")] },
  ];
  return { staff: [...PROPERTY_STAFF], tasks };
}
export function resolvePropertyEmployeeId(propertyId: string, displayName: string, registry: readonly PropertyStaffMember[] = PROPERTY_STAFF): string | undefined {
  const normalized = displayName.trim().toLocaleLowerCase();
  if (!normalized) return undefined;
  const matches = registry.filter((employee) =>
    employee.propertyId === propertyId &&
    (employee.name.en.trim().toLocaleLowerCase() === normalized || employee.name.ar.trim().toLocaleLowerCase() === normalized || employee.email.trim().toLocaleLowerCase() === normalized)
  );
  return matches.length === 1 ? matches[0]!.employeeId : undefined;
}
export function isStaffEligibleForWorkAssignment(employmentStatus: EmploymentStatus, accountStatus: AccountStatus): boolean {
  return employmentStatus === "active" && accountStatus === "active";
}
export function getActivePropertyStaff(propertyId: string, registry: readonly PropertyStaffMember[] = PROPERTY_STAFF): PropertyStaffMember[] {
  return registry.filter((employee) => employee.propertyId === propertyId && isStaffEligibleForWorkAssignment(employee.employmentStatus, employee.accountStatus));
}
export function getAssignablePropertyStaff(propertyId: string, departmentId: StaffDepartmentId, registry: readonly PropertyStaffMember[] = PROPERTY_STAFF): PropertyStaffMember[] {
  return getActivePropertyStaff(propertyId, registry).filter((employee) => employee.departmentId === departmentId);
}
export function validateStaffTaskAssignment(task: StaffWorkTask, employee: PropertyStaffMember | undefined): string | null {
  if (!employee) return "employee_not_found";
  if (employee.propertyId !== task.propertyId) return "cross_property_assignment";
  if (employee.departmentId !== task.targetDepartmentId) return "department_mismatch";
  if (employee.employmentStatus !== "active") return "employee_not_active";
  if (employee.accountStatus !== "active") return "account_not_active";
  return null;
}
export function canTransitionStaffTask(from: StaffTaskStatus, to: StaffTaskStatus): boolean {
  const transitions: Record<StaffTaskStatus, readonly StaffTaskStatus[]> = {
    assigned: ["accepted", "cancelled"], accepted: ["inProgress", "blocked", "cancelled"],
    inProgress: ["blocked", "completed"], blocked: ["inProgress", "cancelled"],
    completed: ["verified", "inProgress"], verified: [], cancelled: [],
  };
  return transitions[from].includes(to);
}

export type StaffWorkViewFilter = "mine" | "department" | "all";
export function filterStaffWorkTasks(tasks: readonly StaffWorkTask[], input: {
  propertyId: string;
  employeeId: string;
  departmentId?: StaffDepartmentId;
  filter: StaffWorkViewFilter;
  employeeWorkspace: boolean;
  canViewAll: boolean;
}): StaffWorkTask[] {
  return tasks.filter((task) => {
    if (task.propertyId !== input.propertyId) return false;
    if (input.employeeWorkspace) return task.assignedEmployeeId === input.employeeId;
    if (input.filter === "mine") return task.assignedEmployeeId === input.employeeId || task.reportedByEmployeeId === input.employeeId;
    if (input.filter === "department") return Boolean(input.departmentId) && task.targetDepartmentId === input.departmentId;
    return input.canViewAll;
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
