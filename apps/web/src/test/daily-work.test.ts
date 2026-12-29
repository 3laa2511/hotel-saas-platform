import { it, expect } from "vitest";
import { searchKey, workspaceMatches, validWebStay } from "@/lib/daily-work";
it("accepts mixed digits, diacritics and variants without conflating room numbers", () => {
  expect(searchKey(" أُورَا  ١۰1 ")).toBe("اورا 101");
  expect(searchKey("۱۰۲")).not.toEqual(searchKey("١٠١"));
});
it("maps tasks to the right workspace in either language", () => {
  expect(workspaceMatches("desk", "Rooms", "تسكين")).toBe(true);
  expect(workspaceMatches("finance", "الحسابات", "Payroll")).toBe(true);
  expect(workspaceMatches("team", "Staff", "تسكين")).toBe(false);
});
it("enforces shared stay limits at the boundaries", () => {
  const stay = { arrival: "2030-12-31", departure: "2031-01-14", adults: 1, children: 29 };
  expect(validWebStay(stay)).toBe(true);
  expect(validWebStay({ ...stay, departure: "2031-01-15" })).toBe(false);
  expect(validWebStay({ ...stay, adults: 2 })).toBe(false);
  expect(validWebStay({ ...stay, children: 0, adults: 0 })).toBe(false);
  expect(validWebStay({ ...stay, departure: stay.arrival })).toBe(false);
});
