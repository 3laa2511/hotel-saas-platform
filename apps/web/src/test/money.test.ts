import { describe, expect, it } from "vitest";
import { formatMajorUnits, formatMinorUnits, getCurrencyMetadata, parseMoneyToMinorUnits } from "@/fixtures/money";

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

describe("legacy major-unit amount formatting", () => {
  it("formats major-unit preview balances using the property's currency precision", () => {
    expect(formatMajorUnits(3450, "EGP", "en")).toContain("3,450.00");
    expect(formatMajorUnits(3450, "JPY", "en")).toContain("3,450");
    expect(formatMajorUnits(3450, "KWD", "en")).toContain("3,450.000");
  });
  it("fails closed for unsupported currencies and unsafe amounts", () => {
    expect(formatMajorUnits(100, "XXX", "en")).toBe("—");
    expect(formatMajorUnits(Number.MAX_SAFE_INTEGER, "KWD", "en")).toBe("—");
  });
});
