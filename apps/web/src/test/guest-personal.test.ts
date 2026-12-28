import { it, expect } from "vitest";
import { profileCommand, phoneNumber, matches } from "@/lib/guest-personal";

it.each(["٠٥٠ ١٢٣ ٤٥٦٧", "۰۵۰۱۲۳۴۵۶۷", "050-123-4567"])(
  "normalizes the complete phone %s",
  (phone) => {
    expect(phoneNumber.parse(phone)).toBe("0501234567");
  },
);
it.each(["123", "0501234567%", "050xyz5678", "++123456789"])(
  "rejects incomplete or invalid lookups %s",
  (phone) => {
    expect(phoneNumber.safeParse(phone).success).toBe(false);
  },
);
it("does not accept a client-supplied owner or account email", () => {
  const base = {
    op: "save",
    revision: 0,
    name: "Example",
    phone: "0501234567",
    language: "ar",
    share: false,
  };
  expect(profileCommand.safeParse(base).success).toBe(true);
  for (const extra of [
    { userId: "another" },
    { email: "guest@example.invalid" },
    { revision: -1 },
    { share: "false" },
    { autoLink: "true" },
    { autolinkEmail: "guest@example.invalid" },
  ]) {
    expect(profileCommand.safeParse({ ...base, ...extra }).success).toBe(false);
  }
});
it("rejects private identity fields in desk matches", () => {
  expect(
    matches.safeParse([
      {
        name: "Example",
        phone: "0501234567",
        language: "ar",
        source: "account",
        email: "guest@example.invalid",
      },
    ]).success,
  ).toBe(false);
});
