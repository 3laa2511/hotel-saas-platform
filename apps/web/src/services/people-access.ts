/**
 * People and access domain boundary.
 *
 * The current employee/account registry is preview data. Authorization must be
 * enforced by the backend when persistence and real sessions are introduced.
 */
export { createPeopleAccessFixture } from "@/fixtures/people-access";
export type {
  AccountStatus,
  AssignmentStatus,
  EmployeeRecord,
  EmploymentStatus,
  LoginAccount,
  PeopleEvent,
  RoleAssignment,
} from "@/fixtures/people-access";

import type { ScopeKind } from "@/types";
import type { AccountStatus } from "@/fixtures/people-access";
import type { OrganizationDepartment } from "@/fixtures/organization-structure";

export function validateEmployeePlacement(
  propertyId: string | undefined,
  departmentId: string,
  departments: OrganizationDepartment[],
): "department_not_found" | "central_department_requires_company" | "property_department_requires_property" | "department_property_mismatch" | null {
  const department = departments.find((item) => item.id === departmentId && item.status === "active");
  if (!department) return "department_not_found";
  if (department.scope === "central" && propertyId) return "central_department_requires_company";
  if (department.scope === "property" && !propertyId) return "property_department_requires_property";
  if (department.scope === "property" && department.propertyId !== propertyId) return "department_property_mismatch";
  return null;
}

export function validateRoleAssignmentPlacement(input: {
  scope: ScopeKind;
  scopeRef: string;
  employee: import("@/fixtures/people-access").EmployeeRecord;
  roleScope: ScopeKind;
  properties: Array<{ id: string; groupName?: string }>;
}): "role_scope_mismatch" | "department_scope_mismatch" | "property_scope_mismatch" | "group_scope_mismatch" | "self_scope_mismatch" | "company_scope_mismatch" | "platform_scope_mismatch" | "unsupported_scope" | null {
  const { scope, scopeRef, employee, roleScope, properties } = input;
  if (scope !== roleScope) return "role_scope_mismatch";
  if (scope === "department") return scopeRef === employee.departmentId ? null : "department_scope_mismatch";
  if (scope === "property") return employee.propertyId && scopeRef === employee.propertyId ? null : "property_scope_mismatch";
  if (scope === "group") {
    const property = properties.find((item) => item.id === employee.propertyId);
    return property?.groupName && scopeRef === property.groupName ? null : "group_scope_mismatch";
  }
  if (scope === "self") return scopeRef === employee.id ? null : "self_scope_mismatch";
  if (scope === "company") return !employee.propertyId && scopeRef === "COMP-DEMO-001" ? null : "company_scope_mismatch";
  if (scope === "platform") return scopeRef === "PLATFORM" ? null : "platform_scope_mismatch";
  return "unsupported_scope";
}

const loginAccountTransitions: Record<AccountStatus, readonly AccountStatus[]> = {
  invited: ["active", "revoked"],
  active: ["locked", "suspended", "revoked"],
  locked: ["active", "suspended", "revoked"],
  suspended: ["active", "locked", "revoked"],
  revoked: [],
};
export function getAllowedLoginAccountTransitions(status: AccountStatus): AccountStatus[] {
  return [...loginAccountTransitions[status]];
}
export function canTransitionLoginAccountStatus(from: AccountStatus, to: AccountStatus): boolean {
  return loginAccountTransitions[from].includes(to);
}


/** New role grants require an active employment relationship and an activated login identity. */
export function validateRoleAssignmentEligibility(
  employee: import("@/fixtures/people-access").EmployeeRecord,
  account: import("@/fixtures/people-access").LoginAccount | undefined,
): "employee_not_active" | "account_not_active" | "account_employee_mismatch" | null {
  if (employee.employmentStatus !== "active") return "employee_not_active";
  if (!account || account.status !== "active") return "account_not_active";
  if (employee.accountId !== account.id || (account.employeeId && account.employeeId !== employee.id)) return "account_employee_mismatch";
  return null;
}


/** Resolve an effective-dated role grant against a caller-supplied property-local business date. */
export function getRoleAssignmentLifecycleStatus(
  effectiveFrom: string,
  effectiveTo: string | undefined,
  businessDate: string,
): "scheduled" | "active" | "expired" | null {
  const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + "T00:00:00Z")) && new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
  if (!validDate(effectiveFrom) || !validDate(businessDate) || (effectiveTo && !validDate(effectiveTo))) return null;
  if (effectiveTo && effectiveTo < effectiveFrom) return null;
  if (effectiveFrom > businessDate) return "scheduled";
  if (effectiveTo && effectiveTo < businessDate) return "expired";
  return "active";
}


export type EmploymentTransitionError = "employee_not_found" | "employment_transition_not_allowed" | "employment_reason_required" | "employment_timestamp_invalid" | "employment_start_date_invalid" | "employment_start_date_not_reached";

/** Employment status changes are explicit, reasoned and auditable. Ending employment triggers a separate access review; it does not silently mutate login identity. */
export function transitionEmploymentStatus(input: {
  employee: import("@/fixtures/people-access").EmployeeRecord | undefined;
  nextStatus: import("@/fixtures/people-access").EmploymentStatus;
  reason: string;
  actorEmployeeId: string;
  occurredAt: string;
  eventId: string;
  businessDate?: string;
}): { employee: import("@/fixtures/people-access").EmployeeRecord; event: import("@/fixtures/people-access").PeopleEvent; accessReviewRequired: boolean } | EmploymentTransitionError {
  const employee = input.employee;
  if (!employee) return "employee_not_found";
  if (!input.reason.trim()) return "employment_reason_required";
  if (!input.actorEmployeeId.trim() || !Number.isFinite(Date.parse(input.occurredAt))) return "employment_timestamp_invalid";
  const validBusinessDate = (value: string) => /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) && Number.isFinite(Date.parse(value + "T00:00:00.000Z")) && new Date(value + "T00:00:00.000Z").toISOString().slice(0, 10) === value;
  if (input.businessDate && !validBusinessDate(input.businessDate)) return "employment_timestamp_invalid";
  if (input.nextStatus === "active" && employee.employmentStatus === "onboarding" && employee.hireDate) {
    if (!validBusinessDate(employee.hireDate)) return "employment_start_date_invalid";
    const businessDate = input.businessDate ?? input.occurredAt.slice(0, 10);
    if (!validBusinessDate(businessDate)) return "employment_timestamp_invalid";
    if (businessDate < employee.hireDate) return "employment_start_date_not_reached";
  }
  const transitions: Record<import("@/fixtures/people-access").EmploymentStatus, readonly import("@/fixtures/people-access").EmploymentStatus[]> = {
    applicant: ["onboarding", "ended"],
    onboarding: ["active", "ended"],
    active: ["onLeave", "suspended", "ended"],
    onLeave: ["active", "suspended", "ended"],
    suspended: ["active", "onLeave", "ended"],
    ended: [],
  };
  if (!transitions[employee.employmentStatus].includes(input.nextStatus)) return "employment_transition_not_allowed";
  const employeeNext = { ...employee, employmentStatus: input.nextStatus };
  const accessReviewRequired = input.nextStatus === "ended" || input.nextStatus === "suspended";
  const message = {
    ar: "تغيير حالة العمل من " + employee.employmentStatus + " إلى " + input.nextStatus + ". السبب: " + input.reason.trim() + (accessReviewRequired ? " — مطلوب إجراء مراجعة وصول منفصلة." : ""),
    en: "Employment changed from " + employee.employmentStatus + " to " + input.nextStatus + ". Reason: " + input.reason.trim() + (accessReviewRequired ? " — a separate access review is required." : ""),
  };
  return {
    employee: employeeNext,
    event: { id: input.eventId, employeeId: employee.id, message },
    accessReviewRequired,
  };
}
