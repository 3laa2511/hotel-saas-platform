import { describe, expect, it } from "vitest";

import { ROLE_MOBILE_PRIMARY, ROLE_MODULE_ACCESS, canAccessModule } from "@/config/access";
import { MODULES } from "@/config/navigation";
import { MODULE_KEYS, ROLES } from "@/types";

// The role preview only shapes navigation (it is not authorization), but the shell relies on
// these invariants to never strand a role without a way in.
describe("role preview navigation", () => {
  it("lists the ten requested modules, one route each", () => {
    expect(MODULES.map((module) => module.key)).toEqual([...MODULE_KEYS]);
    expect(new Set(MODULES.map((module) => module.to)).size).toBe(10);
  });

  it("gives every role the Overview", () => {
    for (const role of ROLES) expect(canAccessModule(role, "overview")).toBe(true);
  });

  it("shows every module to admins and the property manager", () => {
    for (const role of ["platformSuperAdmin", "companyAdmin", "propertyManager"] as const) {
      expect([...ROLE_MODULE_ACCESS[role]].sort()).toEqual([...MODULE_KEYS].sort());
    }
  });

  it("pins at most four phone shortcuts, all of them modules the role can open", () => {
    for (const role of ROLES) {
      const pinned = ROLE_MOBILE_PRIMARY[role];
      expect(pinned.length).toBeLessThanOrEqual(4);
      for (const module of pinned) expect(canAccessModule(role, module)).toBe(true);
    }
  });
});