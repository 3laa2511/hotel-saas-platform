import { expect, it } from "vitest";
import { readGroupPayerAccountLink as read, writeGroupPayerAccountLink as write } from "@/services/group-payer-account-links";

const a = { propertyId: "hotel-1", currency: "SAR", reviewKey: "review-A" };
const b = { ...a, reviewKey: "review-B" };
const accounts = [
  { id: "company-A", propertyId: "hotel-1", currency: "SAR", active: true },
  { id: "company-B", propertyId: "hotel-1", currency: "SAR", active: true },
  { id: "other-hotel", propertyId: "hotel-2", currency: "SAR", active: true },
  { id: "other-currency", propertyId: "hotel-1", currency: "EGP", active: true },
  { id: "inactive", propertyId: "hotel-1", currency: "SAR", active: false },
];

it("isolates identical payer IDs across reviewed groups", () => {
  const first = write({}, a, "GROUP-PAYER", "company-A", accounts);
  expect(read(first, b, "GROUP-PAYER", accounts)).toBe("");
  const both = write(first, b, "GROUP-PAYER", "company-B", accounts);
  expect(read(both, a, "GROUP-PAYER", accounts)).toBe("company-A");
  expect(read(both, b, "GROUP-PAYER", accounts)).toBe("company-B");
});
it("retains a shared payer account within one review only", () => {
  const links = write({}, a, "GROUP-PAYER", "company-A", accounts);
  expect(read(links, a, "GROUP-PAYER", accounts)).toBe("company-A");
  expect(read(links, a, "EXTERNAL-PAYER-ROOM-1", accounts)).toBe("");
});
it("rejects accounts outside the property, currency or active scope", () => {
  const initial = {};
  for (const id of ["other-hotel", "other-currency", "inactive", "unknown"]) {
    expect(write(initial, a, "GROUP-PAYER", id, accounts)).toBe(initial);
  }
});
it("invalidates a previously selected inactive account", () => {
  const links = write({}, a, "GROUP-PAYER", "company-A", accounts);
  const updated = accounts.map((account) => account.id === "company-A" ? { ...account, active: false } : account);
  expect(read(links, a, "GROUP-PAYER", updated)).toBe("");
});
it("clears only the selected group link without mutating earlier state", () => {
  const one = write({}, a, "GROUP-PAYER", "company-A", accounts);
  const two = write(one, b, "GROUP-PAYER", "company-B", accounts);
  const cleared = write(two, a, "GROUP-PAYER", "", accounts);
  expect(read(cleared, a, "GROUP-PAYER", accounts)).toBe("");
  expect(read(cleared, b, "GROUP-PAYER", accounts)).toBe("company-B");
  expect(read(two, a, "GROUP-PAYER", accounts)).toBe("company-A");
});
it("invalidates the link when property, currency or review changes", () => {
  const links = write({}, a, "GROUP-PAYER", "company-A", accounts);
  for (const scope of [b, { ...a, propertyId: "hotel-2" }, { ...a, currency: "EGP" }, { ...a, reviewKey: "" }]) {
    expect(read(links, scope, "GROUP-PAYER", accounts)).toBe("");
  }
});
it("rejects empty review and payer keys and ignores legacy unscoped links", () => {
  const legacy = { "GROUP-PAYER": "company-A" };
  expect(read(legacy, a, "GROUP-PAYER", accounts)).toBe("");
  expect(write(legacy, { ...a, reviewKey: "" }, "GROUP-PAYER", "company-A", accounts)).toBe(legacy);
  expect(write(legacy, a, " ", "company-A", accounts)).toBe(legacy);
});
