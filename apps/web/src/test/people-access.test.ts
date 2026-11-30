import { describe, expect, it } from "vitest";

import { createPeopleAccessFixture } from "@/fixtures/people-access";

describe("people, identity and access model", () => {
  it("keeps employee records separate from login accounts", () => {
    const { employees, accounts } = createPeopleAccessFixture();
    expect(employees.some((item) => item.id === "EMP-1003" && !item.accountId)).toBe(true);
    expect(accounts.every((account) => employees.some((employee) => employee.accountId === account.id))).toBe(true);
  });
  it("supports multiple scoped role assignments for one account", () => {
    const { assignments } = createPeopleAccessFixture();
    const userAssignments = assignments.filter((item) => item.accountId === "USR-1001");
    expect(userAssignments).toHaveLength(2);
    expect(new Set(userAssignments.map((item) => item.scope)).size).toBe(2);
  });
  it("keeps employment status independent from login account status", () => {
    const { employees, accounts } = createPeopleAccessFixture();
    const ended = employees.find((item) => item.id === "EMP-1004");
    const account = accounts.find((item) => item.id === ended?.accountId);
    expect(ended?.employmentStatus).toBe("ended");
    expect(account?.status).toBe("suspended");
  });
  it("preserves expired or revoked assignments instead of deleting their history", () => {
    const { assignments } = createPeopleAccessFixture();
    expect(assignments.some((item) => item.status === "revoked" && item.effectiveTo)).toBe(true);
  });
});
