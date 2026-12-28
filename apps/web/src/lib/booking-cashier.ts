import { z } from "zod";
const id = z.string().uuid(),
  amount = z.number().int().nonnegative().safe();
export const networks = ["mada", "visa", "mastercard", "other"] as const;
const network = z.enum(networks),
  method = z.enum(["cash", "externalCard", "bankTransfer"]);
export const cashierCommand = z.strictObject({
  action: z.literal("bookingCashier"),
  companyId: id,
  propertyId: id,
  command: z.discriminatedUnion("op", [
    z.strictObject({ op: z.literal("access") }),
    z.strictObject({ op: z.literal("balance"), reservationId: id }),
    z.strictObject({
      op: z.literal("invite"),
      reservationId: id,
      email: z.string().trim().email().max(254),
    }),
    z.strictObject({
      op: z.literal("linkExisting"),
      reservationId: id,
      email: z.string().trim().email().max(254),
    }),
    z
      .strictObject({
        op: z.literal("collect"),
        reservationId: id,
        requestId: id,
        shiftId: id,
        expectedDue: amount.positive(),
        amountMinor: amount.positive().max(28000000000),
        currency: z.string().regex(/^[A-Z]{3}$/),
        method,
        network: network.optional(),
        reference: z.string().regex(/^[A-Za-z0-9_.:-]{1,120}$/),
      })
      .refine(
        (d) =>
          d.amountMinor <= d.expectedDue &&
          (d.method === "externalCard") === (d.network !== undefined),
      ),
  ]),
});
export const cashierBalance = z.object({
  id,
  guest: z.string(),
  status: z.string(),
  shiftId: id.nullable(),
  entryId: id.nullable(),
  linked: z.boolean(),
  summary: z.object({
    currency: z.string(),
    totalMinor: amount,
    recordedNetMinor: z.number().int(),
    dueMinor: amount.nullable(),
    creditMinor: amount.nullable(),
    reviewRequired: z.boolean(),
  }),
  receipts: z.array(
    z.object({
      id,
      method,
      network: network.nullable(),
      amount,
      reference: z.string(),
      at: z.string(),
      kind: z.enum(["receipt", "refund"]),
    }),
  ),
});
export const invitation = z.object({ code: z.string().regex(/^[a-f0-9]{64}$/) });
export const receptionAccess = z.object({ reception: z.boolean() });

export const returningLink = z.strictObject({ linked: z.boolean() });
