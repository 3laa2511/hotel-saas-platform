import type { Role, ScopeKind } from "@/types";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";

export type EmploymentStatus = "applicant" | "onboarding" | "active" | "onLeave" | "suspended" | "ended";
export type AccountStatus = "invited" | "active" | "locked" | "suspended" | "revoked";
export type AssignmentStatus = "scheduled" | "active" | "expired" | "revoked";
export interface EmployeeRecord {
  id: string; name: { ar: string; en: string }; jobTitle: string; departmentId: string;
  propertyId?: string; employmentStatus: EmploymentStatus; accountId?: string;
  email?: string; phone?: string; hireDate?: string; employmentType?: string; sourceCandidateId?: string; sourceOfferId?: string;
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
    { id: "EMP-1005", name: { ar: "أحمد علي", en: "Ahmed Ali" }, jobTitle: "Room Attendant", departmentId: "PILOT-HK", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "active", accountId: "USR-1005" },
    { id: "EMP-1006", name: { ar: "منى سمير", en: "Mona Samir" }, jobTitle: "Housekeeping Supervisor", departmentId: "PILOT-HK", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "active", accountId: "USR-1006" },
    { id: "EMP-1007", name: { ar: "سارة محمود", en: "Sara Mahmoud" }, jobTitle: "Front Desk Agent", departmentId: "PILOT-FRONT", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "active", accountId: "USR-1007" },
    { id: "EMP-1008", name: { ar: "عمر حسن", en: "Omar Hassan" }, jobTitle: "Maintenance Technician", departmentId: "PILOT-ENG", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "active", accountId: "USR-1008" },
    { id: "EMP-1009", name: { ar: "خالد إبراهيم", en: "Khaled Ibrahim" }, jobTitle: "F&B Attendant", departmentId: "PILOT-FNB", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "active", accountId: "USR-1009" },
    { id: "EMP-1010", name: { ar: "نور أحمد", en: "Nour Ahmed" }, jobTitle: "Guest Services Agent", departmentId: "PILOT-GUEST", propertyId: DEMO_PILOT_PROPERTY_ID, employmentStatus: "active", accountId: "USR-1010" },
  ];
  const accounts: LoginAccount[] = [
    { id: "USR-1001", identifier: "ops-demo-user", status: "active", employeeId: "EMP-1001" },
    { id: "USR-1002", identifier: "frontdesk-demo-user", status: "invited", employeeId: "EMP-1002" },
    { id: "USR-1004", identifier: "former-demo-user", status: "suspended", employeeId: "EMP-1004" },
    { id: "USR-1005", identifier: "ahmed.hk@demo.hotel", status: "active", employeeId: "EMP-1005" },
    { id: "USR-1006", identifier: "mona.hk@demo.hotel", status: "active", employeeId: "EMP-1006" },
    { id: "USR-1007", identifier: "sara.frontdesk@demo.hotel", status: "active", employeeId: "EMP-1007" },
    { id: "USR-1008", identifier: "omar.maintenance@demo.hotel", status: "active", employeeId: "EMP-1008" },
    { id: "USR-1009", identifier: "khaled.fnb@demo.hotel", status: "active", employeeId: "EMP-1009" },
    { id: "USR-1010", identifier: "nour.guest@demo.hotel", status: "active", employeeId: "EMP-1010" },
  ];
  const assignments: RoleAssignment[] = [
    { id: "ASN-1001-A", accountId: "USR-1001", role: "operationsDirector", scope: "company", scopeRef: "COMP-DEMO-001", effectiveFrom: "2026-11-01", status: "active" },
    { id: "ASN-1001-B", accountId: "USR-1001", role: "propertyManager", scope: "property", scopeRef: DEMO_PILOT_PROPERTY_ID, effectiveFrom: "2026-11-15", status: "active" },
    { id: "ASN-1002-A", accountId: "USR-1002", role: "frontDeskManager", scope: "department", scopeRef: "PILOT-FRONT", effectiveFrom: "2026-11-20", status: "scheduled" },
    { id: "ASN-1004-A", accountId: "USR-1004", role: "frontDesk", scope: "department", scopeRef: "PILOT-FRONT", effectiveFrom: "2026-01-01", effectiveTo: "2026-10-31", status: "revoked" },
    { id: "ASN-1005-A", accountId: "USR-1005", role: "housekeeping", scope: "department", scopeRef: "PILOT-HK", effectiveFrom: "2026-11-25", status: "active" },
    { id: "ASN-1006-A", accountId: "USR-1006", role: "housekeepingManager", scope: "department", scopeRef: "PILOT-HK", effectiveFrom: "2026-11-25", status: "active" },
    { id: "ASN-1007-A", accountId: "USR-1007", role: "frontDesk", scope: "department", scopeRef: "PILOT-FRONT", effectiveFrom: "2026-11-25", status: "active" },
    { id: "ASN-1008-A", accountId: "USR-1008", role: "maintenance", scope: "department", scopeRef: "PILOT-ENG", effectiveFrom: "2026-11-25", status: "active" },
    { id: "ASN-1009-A", accountId: "USR-1009", role: "foodBeverageStaff", scope: "department", scopeRef: "PILOT-FNB", effectiveFrom: "2026-11-25", status: "active" },
    { id: "ASN-1010-A", accountId: "USR-1010", role: "guestRelations", scope: "department", scopeRef: "PILOT-GUEST", effectiveFrom: "2026-11-25", status: "active" },
  ];
  const events: PeopleEvent[] = [
    { id: "EVT-1001", employeeId: "EMP-1001", message: { ar: "تم ربط حساب دخول منفصل بالملف الوظيفي — حدث توضيحي", en: "Separate login account linked to the employee record — sample event" } },
    { id: "EVT-1002", employeeId: "EMP-1002", message: { ar: "تم إنشاء دعوة دخول تجريبية؛ لم يتم إرسالها فعليًا", en: "Sample login invitation created; nothing was actually sent" } },
    { id: "EVT-1004", employeeId: "EMP-1004", message: { ar: "انتهت علاقة العمل والحساب موقوف مع الاحتفاظ بالسجل", en: "Employment ended and account is suspended while history is retained" } },
  ];
  return { employees, accounts, assignments, events };
}
