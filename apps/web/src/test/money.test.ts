import { describe, expect, it } from "vitest";
import { formatMinorUnits, getCurrencyMetadata, parseMoneyToMinorUnits } from "@/fixtures/money";

describe("currency-aware minor units", () => {
  it("uses two minor-unit decimals for EGP and preserves the pilot amount scale", () => {
    expect(parseMoneyToMinorUnits("125.50", "EGP")).toBe(12550);
    expect(formatMinorUnits(12550, "EGP", "en")).toContain("125.50");
  });
  it("supports currencies with zero and three minor-unit decimals", () => {
    expect(parseMoneyToMinorUnits("125", "JPY")).toBe(125);
    expect(parseMoneyToMinorUnits("125.500", "KWD")).toBe(125500);
    expect(parseMoneyToMinorUnits("125.50", "KWD")).toBe(125500);
    expect(parseMoneyToMinorUnits("125.5", "JPY")).toBeNull();
  });
  it("rejects unknown currencies, excessive precision and unsafe amounts", () => {
    expect(getCurrencyMetadata("XXX")).toBeNull();
    expect(parseMoneyToMinorUnits("1.001", "EGP")).toBeNull();
    expect(parseMoneyToMinorUnits("1", "XXX")).toBeNull();
    expect(parseMoneyToMinorUnits("999999999999999999", "EGP")).toBeNull();
  });
});
