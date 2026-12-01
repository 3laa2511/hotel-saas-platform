import { describe, expect, it } from "vitest";

import { createGuestProfilePreview, findGuestProfileNameMatches, normalizeGuestProfileName } from "@/services/guest-profiles";
import { createPeopleAccessFixture } from "@/services/people-access";

describe("guest profile service", () => {
  it("normalizes diacritics and punctuation before exact duplicate matching", () => {
    expect(normalizeGuestProfileName("  أَحْمَدُ، علي  ")).toBe("أحمد علي");
    const profiles = [
      { id: "G-1", propertyId: "P-1", displayName: "أحمد علي", email: "", phone: "", preferredLanguage: "ar" as const, createdAt: "2026-01-01" },
      { id: "G-2", propertyId: "P-2", displayName: "محمود حسن", email: "", phone: "", preferredLanguage: "ar" as const, createdAt: "2026-01-01" },
    ];
    expect(findGuestProfileNameMatches(profiles, "أَحْمَدُ علي").map((profile) => profile.id)).toEqual(["G-1"]);
    expect(findGuestProfileNameMatches(profiles, "   ")).toEqual([]);
  });

  it("creates a preview profile with a stable sequence id and timestamp", () => {
    const profile = createGuestProfilePreview({ propertyId: "P-1", displayName: "Guest", email: "", phone: "", preferredLanguage: "en" }, 7);
    expect(profile).toMatchObject({ id: "GUEST-PREVIEW-0007", propertyId: "P-1", displayName: "Guest" });
    expect(Number.isNaN(Date.parse(profile.createdAt))).toBe(false);
  });
});

describe("people access service", () => {
  it("provides separate employee, login and scoped role assignment records", () => {
    const data = createPeopleAccessFixture();
    expect(data.employees.some((employee) => employee.id === "EMP-1005" && employee.propertyId === "demo-pilot-property")).toBe(true);
    expect(data.accounts.some((account) => account.id === "USR-1005" && account.employeeId === "EMP-1005")).toBe(true);
    expect(data.assignments.some((assignment) => assignment.accountId === "USR-1005" && assignment.scope === "department" && assignment.status === "active")).toBe(true);
  });
});
