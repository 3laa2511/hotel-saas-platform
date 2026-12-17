import { z } from "zod";

const id = z.string().uuid();
const scope = { companyId: id, propertyId: id };
const line = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((s) => !Array.from(s).some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127));
const name = line(160),
  category = line(100),
  contact = line(200),
  reason = line(500);
export const supplierRequest = z.discriminatedUnion("action", [
  z.strictObject({ ...scope, action: z.literal("list") }),
  z.strictObject({ ...scope, action: z.literal("submit"), requestId: id, name, category, contact }),
  z.strictObject({
    ...scope,
    action: z.literal("review"),
    requestId: id,
    itemId: id,
    decision: z.enum(["verified", "returned"]),
    reason,
  }),
]);
const row = z
  .strictObject({
    id,
    business_name: name,
    category,
    contact,
    status: z.enum(["pending", "verified", "returned"]),
    submitted_at: z.string().datetime({ offset: true }),
    reviewed_at: z.string().datetime({ offset: true }).nullable(),
    review_reason: reason.nullable(),
    can_review: z.boolean(),
  })
  .refine((r) =>
    r.status === "pending"
      ? r.reviewed_at === null && r.review_reason === null
      : !r.can_review && r.reviewed_at !== null && r.review_reason !== null,
  );
export const supplierRegister = z
  .strictObject({ ...scope, items: z.array(row).max(100), count: z.number().int().nonnegative() })
  .refine(
    (r) =>
      r.items.length === Math.min(r.count, 100) &&
      new Set(r.items.map((x) => x.id)).size === r.items.length,
  );
export const supplierReceipt = z.strictObject({ id });
export type SupplierRegister = z.infer<typeof supplierRegister>;
export type SupplierRequest = z.infer<typeof supplierRequest>;
