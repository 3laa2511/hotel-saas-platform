import { describe, expect, it } from "vitest";

import { ROLE_DEFINITIONS, ROLE_MOBILE_PRIMARY, ROLE_MODULE_ACCESS, canAccessModule, getRoleDefinition } from "@/config/access";
import { MODULES } from "@/config/navigation";
import { MODULE_KEYS, ROLES } from "@/types";

describe("role and workspace preview model", () => {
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
  });

  it("retains one unique route for each current navigation module", () => {
    expect(MODULES.map((module) => module.key)).toEqual([...MODULE_KEYS]);
    expect(new Set(MODULES.map((module) => module.to)).size).toBe(MODULE_KEYS.length);
  });

  it("gives every role the Overview", () => {
    for (const role of ROLES) expect(canAccessModule(role, "overview")).toBe(true);
  });

  it("pins at most four mobile shortcuts, all visible to that preview role", () => {
    for (const role of ROLES) {
      const pinned = ROLE_MOBILE_PRIMARY[role];
      expect(pinned.length).toBeLessThanOrEqual(4);
      for (const module of pinned) expect(canAccessModule(role, module)).toBe(true);
    }
  });

  it("marks the first property operations slice as available in navigation", () => {
    const implemented = ["settings", "rooms", "reservations", "frontDesk", "folios"] as const;
    for (const key of implemented) {
      expect(MODULES.find((module) => module.key === key)?.status).toBe("available");
    }
    for (const key of ["housekeeping", "maintenance", "guestServices"] as const) {
      expect(MODULES.find((module) => module.key === key)?.status).toBe("available");
    }
    expect(MODULES.find((module) => module.key === "reports")?.status).toBe("available");
  });
});
