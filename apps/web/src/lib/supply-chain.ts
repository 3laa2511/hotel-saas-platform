import { z } from "zod";

const id = z.string().uuid();
const decimal = z.string().regex(/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$/);
const positive = decimal.refine((v) => /[1-9]/.test(v));
const price = z.string().regex(/^[1-9][0-9]{0,15}$/);
const text = z.string().trim().min(1).max(500);
const short = text.max(160);
const req = { requestId: id };
const scope = { companyId: id, propertyId: id };
const read = z.strictObject({ action: z.literal("read") });
export const recipeLine = z.strictObject({ itemId: id, locationId: id, quantity: positive });
const purchaseCommand = z.discriminatedUnion("action", [
  read,
  z.strictObject({
    ...req,
    action: z.literal("issue"),
    requisitionId: id,
    supplierId: id,
    quoteRef: short,
    lines: z
      .array(z.strictObject({ lineId: id, priceMinor: price }))
      .min(1)
      .max(20),
  }),
  z.strictObject({ ...req, action: z.literal("approveOrder"), orderId: id, reason: text }),
  z.strictObject({ ...req, action: z.literal("rejectOrder"), orderId: id, reason: text }),
  z.strictObject({
    ...req,
    action: z.literal("receive"),
    orderId: id,
    lineId: id,
    locationId: id,
    lotCode: z
      .string()
      .trim()
      .max(64)
      .regex(/^([A-Za-z0-9][A-Za-z0-9_-]{0,63})?$/),
    expiresOn: z.iso.date().nullable(),
    supplierNote: short,
    received: positive,
    accepted: decimal,
    reason: text,
  }),
  z.strictObject({ ...req, action: z.literal("approveReceipt"), receiptId: id, reason: text }),
  z.strictObject({ ...req, action: z.literal("rejectReceipt"), receiptId: id, reason: text }),
]);
const recipeCommand = z.discriminatedUnion("action", [
  read,
  z.strictObject({
    ...req,
    action: z.literal("save"),
    menuId: id,
    version: z.number().int().min(0).max(2147483646),
    lines: z.array(recipeLine).min(1).max(20),
  }),
]);
export const supplyCommand = z.discriminatedUnion("domain", [
  z.strictObject({ ...scope, domain: z.literal("purchase"), command: purchaseCommand }),
  z.strictObject({ ...scope, domain: z.literal("recipe"), command: recipeCommand }),
]);
export type SupplyCommand = z.infer<typeof supplyCommand>;
export type PurchaseCommand = z.infer<typeof purchaseCommand>;
export type RecipeCommand = z.infer<typeof recipeCommand>;
export type RecipeLine = z.infer<typeof recipeLine>;
const name = z.strictObject({ id, name: z.string() });
const commonLine = {
  id,
  sku: z.string(),
  quantity: z.string(),
  unit: z.string(),
  price: z.string(),
};
const status = z.enum(["pending", "approved", "rejected"]);
export const purchaseStockPage = z.strictObject({
  ...scope,
  canReview: z.boolean(),
  requisitions: z.array(
    z.strictObject({
      id,
      currency: z.string(),
      budget: z.string(),
      title: z.string(),
      lines: z.array(z.strictObject(commonLine)),
    }),
  ),
  suppliers: z.array(name),
  locations: z.array(name),
  orders: z.array(
    z.strictObject({
      id,
      requisition_id: id,
      status,
      currency: z.string(),
      total: z.string(),
      quote_ref: z.string(),
      supplier: z.string(),
      can_review: z.boolean(),
      lines: z.array(
        z.strictObject({
          ...commonLine,
          tracking: z.enum(["none", "lot", "expiry"]),
          remaining: z.string(),
        }),
      ),
    }),
  ),
  receipts: z.array(
    z.strictObject({
      id,
      order_id: id,
      status,
      sku: z.string(),
      received: z.string(),
      accepted: z.string(),
      lot_code: z.string(),
      expires_on: z.string().nullable(),
      reason: z.string(),
      can_review: z.boolean(),
    }),
  ),
});
export const cafeRecipePage = z.strictObject({
  ...scope,
  menu: z.array(
    z.strictObject({
      id,
      title: z.string(),
      active: z.boolean(),
      capacity: z.number().int().nonnegative(),
      version: z.number().int().nonnegative(),
      lines: z.array(recipeLine),
    }),
  ),
  items: z.array(z.strictObject({ id, nameAr: z.string(), nameEn: z.string(), unit: z.string() })),
  locations: z.array(name),
});
export const supplyReceipt = z.strictObject({ id });
export function validateSupply(raw: unknown, req: SupplyCommand) {
  if (req.command.action === "read") {
    const data =
      req.domain === "purchase" ? purchaseStockPage.parse(raw) : cafeRecipePage.parse(raw);
    if (data.companyId !== req.companyId || data.propertyId !== req.propertyId)
      throw Error("scope");
    return data;
  }
  const result = supplyReceipt.parse(raw);
  const cmd = req.command;
  const expected =
    cmd.action === "approveOrder" || cmd.action === "rejectOrder"
      ? cmd.orderId
      : cmd.action === "approveReceipt" || cmd.action === "rejectReceipt"
        ? cmd.receiptId
        : cmd.requestId;
  if (result.id !== expected) throw Error("receipt");
  return result;
}
