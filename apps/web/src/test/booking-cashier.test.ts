import { describe, expect, it } from "vitest";
import { cashierCommand } from "@/lib/booking-cashier";

const id = "ad16290c-e3bd-4dbd-9ab0-478eba62d843";
const validate = (fields: Record<string, unknown>) =>
  cashierCommand.safeParse({
    action: "bookingCashier",
    companyId: id,
    propertyId: id,
    command: {
      op: "collect",
      shiftId: id,
      reservationId: id,
      requestId: id,
      expectedDue: 200,
      currency: "SAR",
      amountMinor: 100,
      reference: "POS-1",
      ...fields,
    },
  }).success;

describe("booking payment boundary", () => {
  it.each(["mada", "visa", "mastercard", "other"])("permits %s with the card method", (network) => {
    expect(validate({ method: "externalCard", network })).toBe(true);
  });
  it.each(["cash", "bankTransfer"])("rejects a card network for %s", (method) => {
    expect(validate({ method })).toBe(true);
    expect(validate({ method, network: "visa" })).toBe(false);
  });
  it.each([
    {},
    { method: "externalCard" },
    { method: "externalCard", network: "visa", cardNumber: "invalid" },
    { method: "cash", amountMinor: 201 },
    { method: "cash", amountMinor: 0 },
    { method: "cash", amountMinor: 0.3 },
    { method: "cash", shiftId: null },
    { method: "cash", requestId: null },
    { method: "bankTransfer", reference: "" },
  ])("rejects incomplete or inconsistent payment %#", (fields) => {
    expect(validate(fields)).toBe(false);
  });
});

it("accepts only the reservation and verified email for returning guest links", () => {
  const command = { op: "linkExisting", reservationId: id, email: "guest@example.invalid" };
  const input = { action: "bookingCashier", companyId: id, propertyId: id, command };
  expect(cashierCommand.safeParse(input).success).toBe(true);
  expect(cashierCommand.safeParse({ ...input, command: { ...command, userId: id } }).success).toBe(
    false,
  );
  expect(
    cashierCommand.safeParse({ ...input, command: { ...command, email: "0501234567" } }).success,
  ).toBe(false);
});
