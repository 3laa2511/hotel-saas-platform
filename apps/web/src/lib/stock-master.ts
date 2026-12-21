import { z } from "zod";
const id = z.string().uuid();
const name = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .refine(
    (value) => !Array.from(value).some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127),
  );
const code = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/);
const decimal = z.string().regex(/^\d{1,12}(\.\d{1,6})?$/);
const names = { name_ar: name, name_en: name };
const version = z.number().int().min(1).max(2147483646);
const scope = { companyId: id, propertyId: id };
export const stockKinds = [
  "category",
  "unit",
  "item",
  "conversion",
  "warehouse",
  "location",
  "policy",
  "lot",
  "property",
  "department",
  "reorder",
  "balance",
] as const;
export const stockKind = z.enum(stockKinds);
const write = { ...scope, action: z.literal("write"), requestId: id };
export const stockCommand = z.union([
  z.strictObject({
    ...scope,
    action: z.literal("read"),
    kind: stockKind,
    term: z.string().trim().max(100),
    page: z.number().int().min(0).max(10000),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("category"),
    data: z.strictObject({ ...names, code }),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("unit"),
    data: z.strictObject({
      ...names,
      code,
      dimension: z.enum(["count", "mass", "volume", "length"]),
    }),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("item"),
    data: z
      .strictObject({
        ...names,
        sku: code,
        barcode: code.nullable(),
        category_id: id,
        base_unit_id: id,
        tracking: z.enum(["none", "lot", "expiry"]),
        item_type: z.enum(["stock", "service", "asset"]),
        cafe_consumable: z.boolean().optional(),
      })
      .refine((d) => !d.cafe_consumable || d.item_type === "stock"),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("item_update"),
    data: z.strictObject({
      ...names,
      item_id: id,
      version,
      active: z.boolean(),
      cafe_consumable: z.boolean().optional(),
    }),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("conversion"),
    data: z.strictObject({ item_id: id, unit_id: id, factor: decimal }),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("warehouse"),
    data: z.strictObject({
      ...names,
      code,
      kind: z.enum(["central", "property", "department"]),
      property_id: id.nullable(),
      department_id: id.nullable(),
    }),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("location"),
    data: z.strictObject({ ...names, code, warehouse_id: id, parent_id: id.nullable() }),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("policy"),
    data: z.strictObject({
      item_id: id,
      location_id: id,
      minimum: decimal,
      reorder_point: decimal,
      maximum: decimal,
      version: z.number().int().min(0).max(2147483646),
    }),
  }),
  z.strictObject({
    ...write,
    kind: z.literal("lot"),
    data: z.strictObject({ item_id: id, code, expires_on: z.iso.date().nullable() }),
  }),
]);
export type StockCommand = z.infer<typeof stockCommand>;
export type StockKind = z.infer<typeof stockKind>;
export const stockPage = z.strictObject({
  ...scope,
  kind: stockKind,
  page: z.number().int().nonnegative(),
  canManage: z.boolean(),
  more: z.boolean(),
  items: z
    .array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])))
    .max(50),
});
export type StockPage = z.infer<typeof stockPage>;
