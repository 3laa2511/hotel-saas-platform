import { z } from "zod";
const id = z.string().uuid();
const base = {
  name: z.string().trim().min(1).max(200),
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,31}$/),
};
const hotel = {
  ...base,
  currency: z.string().regex(/^[A-Z]{3}$/),
  zone: z.string().trim().min(1).max(100),
};
export const setupCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("setupOptions") }),
  z.strictObject({ action: z.literal("setupCompany"), ...base }),
  z.strictObject({ action: z.literal("setupStandalone"), ...hotel }),
  z.strictObject({ action: z.literal("setupHotel"), companyId: id, ...hotel }),
]);
export const setupOptions = z.strictObject({
  companies: z.array(z.strictObject({ id, name: z.string(), code: z.string() })),
});
export const setupReceipt = z.strictObject({ companyId: id, propertyId: id.nullable() });
