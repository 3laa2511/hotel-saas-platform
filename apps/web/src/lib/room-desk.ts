import { z } from "zod";
const id = z.string().uuid(),
  date = z.iso.date(),
  str = z.string(),
  name = str.trim().min(1).max(100),
  code = name.max(32),
  capacity = z.number().int().min(1).max(30);
const stay = {
  arrival: date,
  departure: date,
  adults: capacity,
  children: z.number().int().min(0).max(29),
};
const money = z.number().int().nonnegative();
const operations = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("catalog") }),
  z.strictObject({ op: z.enum(["acceptWeb", "declineWeb"]), id }),
  z.strictObject({ op: z.enum(["pauseRoom", "resumeRoom"]), id, revision: money }),
  z.strictObject({ op: z.literal("editRoom"), id, revision: money, code, capacity }),
  z.strictObject({ op: z.literal("building"), name, floors: z.array(code).min(1).max(150) }),
  z.strictObject({ op: z.literal("type"), name, code, capacity }),
  z.strictObject({
    op: z.literal("room"),
    typeId: id,
    buildingId: id,
    floor: code,
    code,
    capacity,
  }),
  z.strictObject({
    op: z.literal("rate"),
    typeId: id,
    name,
    amount: money.min(1).max(1e9),
    tax: money.max(10000),
    start: date,
    end: date,
  }),
  z.strictObject({ op: z.literal("approve"), id }),
  z.strictObject({ op: z.literal("search"), typeId: id, ...stay }),
  z.strictObject({
    op: z.literal("book"),
    ...stay,
    roomId: id,
    planId: id,
    requestId: id,
    guest: name,
    phone: str.trim().min(3).max(64),
    source: z.enum(["direct", "phone", "walkIn"]),
    initial: z.enum(["hold", "confirmed"]),
    total: money,
  }),
  z.strictObject({ op: z.literal("confirm"), id, allocation: id }),
  z.strictObject({
    op: z.literal("cancel"),
    id,
    allocation: id,
    reason: str.trim().min(1).max(500),
  }),
]);
export const deskCommand = z.strictObject({
  action: z.literal("roomDesk"),
  companyId: id,
  propertyId: id,
  command: operations,
});
export const deskCatalog = z.object({
  today: date,
  currency: str,
  manage: z.boolean(),
  pricing: z.boolean(),
  buildings: z.array(z.object({ id, name: str, floors: z.array(str) })),
  types: z.array(z.object({ id, name: str, code: str, capacity })),
  requests: z
    .array(
      z.object({ id, ...stay, guest: str, category: str, plan: str, total: money, currency: str }),
    )
    .default([]),
  rooms: z.array(
    z.object({
      id: id.optional(),
      revision: money.optional(),
      paused: z.boolean().optional(),
      code: str,
      type: str,
      capacity,
      building: str.nullable(),
      floor: str.nullable(),
      state: str,
    }),
  ),
  rates: z.array(
    z.object({
      id,
      name: str,
      typeId: id,
      amount: money,
      tax: money,
      start: date,
      end: date,
      approved: z.boolean(),
      canApprove: z.boolean(),
    }),
  ),
  reservations: z.array(
    z.object({
      id,
      guest: str,
      status: z.enum(["confirmed", "hold"]),
      arrival: date,
      departure: date,
      allocation: id,
      code: str,
    }),
  ),
});
export const deskOffers = z.object({
  offers: z.array(
    z.object({
      roomId: id,
      planId: id,
      code: str,
      plan: str,
      quote: z.object({ totalMinor: money, currency: str, taxMinor: money, nights: capacity }),
    }),
  ),
});
export const deskReceipt = z.object({ id, status: z.enum(["confirmed", "cancelled"]).optional() });
export type DeskCatalog = z.infer<typeof deskCatalog>;
export type DeskOffer = z.infer<typeof deskOffers>["offers"][number];
