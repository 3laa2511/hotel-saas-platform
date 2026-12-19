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
const hotel = z.strictObject({ id, name: z.string(), code: z.string(), active: z.boolean() });
export const platformList = z.strictObject({
  companies: z.array(hotel.extend({ hotels: z.array(hotel) })),
});
export const platformSaved = z.strictObject({ ok: z.literal(true) });
export type Portfolio = z.infer<typeof platformList>;
