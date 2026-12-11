import { describe, expect, it } from "vitest";

import { ROLE_DEFINITIONS, ROLE_MOBILE_PRIMARY, ROLE_MODULE_ACCESS, canAccessModule, canManageStayReservations, canOperateFrontDesk, canMutateFolioPreview, canViewPropertyFolioCashiering, canOperateCashierShift, canManagePeopleAccessPreview, canManageAttendancePreview, canManageLeaveManagementPreview, getRoleDefinition } from "@/config/access";
import { MODULES, NAV_GROUPS } from "@/config/navigation";
import { MODULE_KEYS, ROLES } from "@/types";

describe("workspace and navigation architecture", () => {
  it("defines a distinct template for every approved role family", () => {
    expect(ROLE_DEFINITIONS.map((role) => role.id)).toEqual([...ROLES]);
    expect(new Set(ROLE_DEFINITIONS.map((role) => role.id)).size).toBe(22);
  });

  it("represents all six workspaces and all supported scope levels", () => {
    expect(new Set(ROLE_DEFINITIONS.map((role) => role.workspace))).toEqual(
      new Set(["platform", "company", "property", "employee", "guest", "owner"]),
    );
    expect(new Set(ROLE_DEFINITIONS.map((role) => role.scope))).toEqual(
      new Set(["platform", "company", "group", "property", "department", "self", "guest", "owner"]),
    );
  });

  it("keeps platform, company, property, employee, guest and owner previews distinct", () => {
    expect(getRoleDefinition("platformSuperAdmin").workspace).toBe("platform");
    expect(getRoleDefinition("companyOwner").workspace).toBe("company");
    expect(getRoleDefinition("propertyManager").workspace).toBe("property");
    expect(getRoleDefinition("employee").workspace).toBe("employee");
    expect(getRoleDefinition("guest").workspace).toBe("guest");
    expect(getRoleDefinition("ownerInvestor").workspace).toBe("owner");
    expect(ROLE_MODULE_ACCESS.platformSuperAdmin).not.toEqual(ROLE_MODULE_ACCESS.companyOwner);
    expect(ROLE_MODULE_ACCESS.companyOwner).not.toEqual(ROLE_MODULE_ACCESS.propertyManager);
    expect(canAccessModule("financeDirector", "procurement")).toBe(true);
    expect(canAccessModule("internalAuditor", "procurement")).toBe(false);
  });

  it("defines every catalogue module once and keeps only real routes navigable", () => {
    expect(MODULES.map((module) => module.key)).toEqual([...MODULE_KEYS]);
    expect(new Set(MODULES.map((module) => module.key)).size).toBe(MODULE_KEYS.length);
    const routes = MODULES.flatMap((module) => module.to ? [module.to] : []);
    expect(new Set(routes).size).toBe(routes.length);
    expect(NAV_GROUPS.length).toBe(8);
  });

  it("assigns every role-visible module to that role's workspace", () => {
    for (const role of ROLES) {
      const workspace = getRoleDefinition(role).workspace;
      for (const key of ROLE_MODULE_ACCESS[role]) {
        expect(MODULES.find((module) => module.key === key)?.workspaces, `${role} -> ${key} (${workspace})`).toContain(workspace);
      }
    }
  });

  it("keeps every role's phone shortcuts to four or fewer real routes", () => {
    for (const role of ROLES) {
      const pinned = ROLE_MOBILE_PRIMARY[role];
      expect(pinned.length).toBeLessThanOrEqual(4);
      for (const key of pinned) {
        expect(canAccessModule(role, key)).toBe(true);
        expect(MODULES.find((module) => module.key === key)?.to).toBeTruthy();
      }
    }
  });

  it("distinguishes sample previews, partial screens and planned catalogue entries", () => {
    expect(MODULES.find((module) => module.key === "reservations")?.status).toBe("preview");
    expect(MODULES.find((module) => module.key === "housekeeping")?.status).toBe("partial");
    expect(MODULES.find((module) => module.key === "procurement")?.status).toBe("preview");
    expect(MODULES.find((module) => module.key === "procurement")?.to).toBe("/procurement");
    expect(MODULES.find((module) => module.key === "hr")?.to).toBe("/leave-management");
    for (const module of MODULES.filter((item) => item.status === "planned")) {
      expect(module.to).toBeUndefined();
    }
  });

  it("separates reservation management from physical front-desk operations", () => {
    expect(canManageStayReservations("revenueManager")).toBe(true);
    expect(canOperateFrontDesk("revenueManager")).toBe(false);
    expect(canOperateFrontDesk("frontDesk")).toBe(true);
    expect(canOperateFrontDesk("frontDeskManager")).toBe(true);
    expect(canOperateFrontDesk("propertyManager")).toBe(true);
    expect(canOperateFrontDesk("housekeepingManager")).toBe(false);
    expect(canOperateFrontDesk("maintenance")).toBe(false);
  });

  it("keeps the internal auditor read-only and limits cashier shift operations to front desk roles", () => {
    expect(canMutateFolioPreview("internalAuditor")).toBe(false);
    expect(canViewPropertyFolioCashiering("guest")).toBe(false);
    expect(canMutateFolioPreview("guest")).toBe(false);
    expect(canMutateFolioPreview("financeDirector")).toBe(true);
    expect(canMutateFolioPreview("frontDesk")).toBe(true);
    expect(canOperateCashierShift("frontDesk")).toBe(true);
    expect(canOperateCashierShift("frontDeskManager")).toBe(true);
    expect(canOperateCashierShift("propertyManager")).toBe(true);
    expect(canOperateCashierShift("financeDirector")).toBe(false);
    expect(canOperateCashierShift("internalAuditor")).toBe(false);
  });

  it("limits HR administration to designated managers and attendance exceptions to operational managers", () => {
    expect(canManagePeopleAccessPreview("hrManager")).toBe(true);
    expect(canManagePeopleAccessPreview("headOfficeAdmin")).toBe(true);
    expect(canManagePeopleAccessPreview("operationsDirector")).toBe(false);
    expect(canManagePeopleAccessPreview("internalAuditor")).toBe(false);
    expect(canManageAttendancePreview("hrManager", "company")).toBe(true);
    expect(canManageAttendancePreview("propertyManager", "property")).toBe(true);
    expect(canManageAttendancePreview("operationsDirector", "company")).toBe(true);
    expect(canManageAttendancePreview("employee", "employee")).toBe(false);
    expect(canManageAttendancePreview("internalAuditor", "company")).toBe(false);
  });

  it("keeps leave management inside company or property role scopes and self-service", () => {
    expect(canManageLeaveManagementPreview("hrManager", "company")).toBe(true);
    expect(canManageLeaveManagementPreview("companyOwner", "company")).toBe(true);
    expect(canManageLeaveManagementPreview("propertyManager", "property")).toBe(true);
    expect(canManageLeaveManagementPreview("operationsDirector", "property")).toBe(true);
    expect(canManageLeaveManagementPreview("propertyManager", "company")).toBe(false);
    expect(canManageLeaveManagementPreview("operationsDirector", "company")).toBe(false);
    expect(canManageLeaveManagementPreview("employee", "employee")).toBe(false);
    expect(canManageLeaveManagementPreview("internalAuditor", "company")).toBe(false);
  });

  it("gives every role the Overview", () => {
    for (const role of ROLES) expect(canAccessModule(role, "overview")).toBe(true);
  });
});
