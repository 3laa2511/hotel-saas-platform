import type { Role, ScopeKind } from "@/types";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";

export type EmploymentStatus = "applicant" | "onboarding" | "active" | "onLeave" | "suspended" | "ended";
export type AccountStatus = "invited" | "active" | "locked" | "suspended" | "revoked";
export type AssignmentStatus = "scheduled" | "active" | "expired" | "revoked";
export interface EmployeeRecord {
  id: string; name: { ar: string; en: string }; jobTitle: string; departmentId: string;
  propertyId?: string; employmentStatus: EmploymentStatus; accountId?: string;
}
export interface LoginAccount {
  id: string; identifier: string; status: AccountStatus; employeeId?: string;
}
export interface RoleAssignment {
  id: string; accountId: string; role: Role; scope: ScopeKind; scopeRef: string;
  effectiveFrom: string; effectiveTo?: string; status: AssignmentStatus;
}
export interface PeopleEvent { id: string; employeeId: string; message: { ar: string; en: string }; }
export function createPeopleAccessFixture() {
  const employees: EmployeeRecord[] = [
    { id: "EMP-1001", name: { ar: "مسؤول تشغيل تجريبي", en: "Sample Operations Lead" }, jobTitle: "Operations Director", departmentId: "HQ-OPS", employmentStatus: "active", accountId: "USR-1001" },
    { id: "EMP-1002", name: { ar: "موظف استقبال تجريبي", en: "Sample Front Desk Employee" }, jobTitle: "Front Desk Manager", departmentId: "PILOT-FRONT", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "active", accountId: "USR-1002" },
    { id: "EMP-1003", name: { ar: "مشرف تدبير تجريبي", en: "Sample Housekeeping Lead" }, jobTitle: "Housekeeping Manager", departmentId: "PILOT-HK", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "onLeave" },
    { id: "EMP-1004", name: { ar: "موظف سابق تجريبي", en: "Former Sample Employee" }, jobTitle: "Receptionist", departmentId: "PILOT-FRONT", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "ended", accountId: "USR-1004" },
  ];
  const accounts: LoginAccount[] = [
    { id: "USR-1001", identifier: "ops-demo-user", status: "active", employeeId: "EMP-1001" },
    { id: "USR-1002", identifier: "frontdesk-demo-user", status: "invited", employeeId: "EMP-1002" },
    { id: "USR-1004", identifier: "former-demo-user", status: "suspended", employeeId: "EMP-1004" },
  ];
  const assignments: RoleAssignment[] = [
    { id: "ASN-1001-A", accountId: "USR-1001", role: "operationsDirector", scope: "company", scopeRef: "COMP-DEMO-001", effectiveFrom: "2026-11-01", status: "active" },
    { id: "ASN-1001-B", accountId: "USR-1001", role: "propertyManager", scope: "property", scopeRef: DEMO_PILOT_PROPERTY_ID, effectiveFrom: "2026-11-15", status: "active" },
    { id: "ASN-1002-A", accountId: "USR-1002", role: "frontDeskManager", scope: "department", scopeRef: "PILOT-FRONT", effectiveFrom: "2026-11-20", status: "scheduled" },
    { id: "ASN-1004-A", accountId: "USR-1004", role: "frontDesk", scope: "department", scopeRef: "PILOT-FRONT", effectiveFrom: "2026-01-01", effectiveTo: "2026-10-31", status: "revoked" },
  ];
  const events: PeopleEvent[] = [
    { id: "EVT-1001", employeeId: "EMP-1001", message: { ar: "تم ربط حساب دخول منفصل بالملف الوظيفي — حدث توضيحي", en: "Separate login account linked to the employee record — sample event" } },
    { id: "EVT-1002", employeeId: "EMP-1002", message: { ar: "تم إنشاء دعوة دخول تجريبية؛ لم يتم إرسالها فعليًا", en: "Sample login invitation created; nothing was actually sent" } },
    { id: "EVT-1004", employeeId: "EMP-1004", message: { ar: "انتهت علاقة العمل والحساب موقوف مع الاحتفاظ بالسجل", en: "Employment ended and account is suspended while history is retained" } },
  ];
  return { employees, accounts, assignments, events };
}
