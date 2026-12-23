import { z } from "zod";
const id = z.string().uuid();
const reason = z.string().trim().min(3).max(500);
const entry = {
  name: z.string().trim().min(1).max(200),
  code: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9-]{1,31}$/),
  email: z.string().trim().email().max(254),
  reason,
};
export const platformCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("platformList") }),
  z.strictObject({
    action: z.literal("platformExperience"),
    companyId: id,
    propertyId: id,
    brand: z.string().trim().min(1).max(100),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    onlineBooking: z.boolean(),
    guestOrders: z.boolean(),
    reason,
  }),
  z.strictObject({
    action: z.literal("platformGrant"),
    companyId: id,
    propertyId: id.optional(),
    email: entry.email,
    reason,
  }),
  z.strictObject({
    action: z.literal("platformRevoke"),
    companyId: id,
    propertyId: id.optional(),
    userId: id,
    reason,
  }),
  z.strictObject({ action: z.literal("platformCompany"), ...entry }),
  z.strictObject({
    action: z.literal("platformHotel"),
    ...entry,
    companyId: id,
    currency: z.string().regex(/^[A-Z]{3}$/),
    zone: z.string().trim().min(1).max(100),
  }),
  z.strictObject({
    action: z.literal("platformStatus"),
    companyId: id,
    propertyId: id.optional(),
    active: z.boolean(),
    reason,
  }),
]);
const managers = z.array(z.object({ id, email: z.string().nullable() })).default([]);
const base = z.strictObject({
  id,
  name: z.string(),
  code: z.string(),
  active: z.boolean(),
  managers,
});
const hotel = base.extend({
  brand: z.string().optional(),
  accent: z.string().optional(),
  onlineBooking: z.boolean().default(true),
  guestOrders: z.boolean().default(true),
  rooms: z.number().default(0),
  inHouse: z.number().default(0),
  arrivals: z.number().default(0),
  pending: z.number().default(0),
});
export const platformList = z.strictObject({
  companies: z.array(base.extend({ hotels: z.array(hotel), independent: z.boolean().optional() })),
});
export const platformSaved = z.strictObject({ ok: z.literal(true) });
export type Portfolio = z.infer<typeof platformList>;
