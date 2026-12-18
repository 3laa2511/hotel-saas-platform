import { z } from "zod";
const id = z.string().uuid();
const line = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((s) => !Array.from(s).some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127));
const version = z.number().int().min(1).max(2147483646);
const scope = { companyId: id, propertyId: id, departmentId: id };
export const requisitionPayload = z
  .strictObject({
    costCenterId: id,
    requiredBy: z.iso.date(),
    priority: z.enum(["normal", "high", "urgent"]),
    deliveryLocation: line(200),
    justification: line(500),
    lines: z
      .array(
        z.strictObject({
          itemId: id,
          unitId: id,
          quantity: z.number().int().min(1).max(1000000),
          estimatedUnitCostMinor: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
        }),
      )
      .min(1)
      .max(20),
  })
  .refine((p) =>
    Number.isSafeInteger(
      p.lines.reduce((sum, l) => sum + l.quantity * l.estimatedUnitCostMinor, 0),
    ),
  );
export const requisitionCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("scopes") }),
  z.strictObject({ action: z.literal("inbox"), companyId: id, propertyId: id }),
  z.strictObject({ ...scope, action: z.literal("notices") }),
  z.strictObject({ ...scope, action: z.literal("readNotice"), itemId: id, version }),
  z.strictObject({ ...scope, action: z.literal("list") }),
  z.strictObject({ ...scope, action: z.literal("options") }),
  z.strictObject({ ...scope, action: z.literal("submit"), requestId: id, itemId: id, version }),
  z.strictObject({
    ...scope,
    action: z.enum([
      "approve",
      "return",
      "reject",
      "withdraw",
      "handoff",
      "requestRelease",
      "approveRelease",
      "denyRelease",
    ]),
    requestId: id,
    itemId: id,
    version,
    reason: line(500),
  }),
  z.strictObject({ ...scope, action: z.literal("history"), itemId: id }),
  z.strictObject({
    ...scope,
    action: z.literal("create"),
    requestId: id,
    payload: requisitionPayload,
  }),
  z.strictObject({
    ...scope,
    action: z.literal("edit"),
    requestId: id,
    itemId: id,
    version,
    payload: requisitionPayload,
  }),
  z.strictObject({
    ...scope,
    action: z.literal("cancel"),
    requestId: id,
    itemId: id,
    version,
    reason: line(500),
  }),
]);
const currency = z.string().regex(/^[A-Z]{3}$/);
export const requisitionScopes = z.strictObject({
  scopes: z
    .array(
      z.strictObject({
        company_id: id,
        property_id: id,
        department_id: id,
        property_name: line(200),
        department_name: line(200),
        currency,
      }),
    )
    .max(200),
});
export const requisitionNotices = z.strictObject({
  ...scope,
  items: z
    .array(
      z
        .strictObject({
          item_id: id,
          version,
          subject: line(500),
          operation: z.enum([
            "submit",
            "requestRelease",
            "approve",
            "return",
            "reject",
            "approveRelease",
            "denyRelease",
          ]),
          reason: line(500).nullable(),
          occurred_at: z.string().datetime({ offset: true }),
        })
        .refine((n) => (n.operation === "submit") === (n.reason === null)),
    )
    .max(100)
    .refine((rows) => new Set(rows.map((n) => n.item_id + "-" + n.version)).size === rows.length),
});
export const requisitionList = z.strictObject({
  ...scope,
  items: z
    .array(
      z.strictObject({
        id,
        version,
        status: z.enum([
          "draft",
          "cancelled",
          "submitted",
          "approved",
          "rejected",
          "release_pending",
          "sourcing",
        ]),
        payload: requisitionPayload,
        currency,
        updated_at: z.string().datetime({ offset: true }),
      }),
    )
    .max(100),
});
export const requisitionReceipt = z.strictObject({ id, version });
export const requisitionHistory = z.strictObject({
  id,
  history: z
    .array(
      z.strictObject({
        version,
        operation: z.enum([
          "create",
          "edit",
          "cancel",
          "submit",
          "approve",
          "return",
          "reject",
          "withdraw",
          "handoff",
          "requestRelease",
          "approveRelease",
          "denyRelease",
        ]),
        snapshot: z.strictObject({
          status: z.enum([
            "draft",
            "cancelled",
            "submitted",
            "approved",
            "rejected",
            "release_pending",
            "sourcing",
          ]),
          payload: requisitionPayload,
          reason: line(500).nullable(),
        }),
        occurred_at: z.string().datetime({ offset: true }),
      }),
    )
    .max(100),
});
export type RequisitionCommand = z.infer<typeof requisitionCommand>;
export type RequisitionPayload = z.infer<typeof requisitionPayload>;

export const requisitionOptions = z.strictObject({
  ...scope,
  centers: z.array(z.strictObject({ id, name: line(160), valid_until: z.iso.date() })).max(200),
  catalog: z
    .array(
      z.strictObject({
        id,
        sku: line(64),
        name_ar: line(160),
        name_en: line(160),
        unit_id: id,
        code: line(64),
        unit_ar: line(160),
        unit_en: line(160),
      }),
    )
    .max(500),
  releases: z
    .array(
      requisitionList.shape.items.element.extend({
        status: z.literal("release_pending"),
        release_reason: line(500),
      }),
    )
    .max(100),
  queue: requisitionList.shape.items.refine((rows) => rows.every((x) => x.status === "submitted")),
});

const sourcingLine = requisitionPayload.shape.lines.element
  .omit({ itemId: true, unitId: true })
  .extend({
    lineId: id,
    sku: line(64),
    nameAr: line(160),
    nameEn: line(160),
    unit: line(64),
  });
export const sourcingInbox = z.strictObject({
  companyId: id,
  propertyId: id,
  items: z
    .array(
      z
        .strictObject({
          id,
          version,
          currency,
          updated_at: z.string().datetime({ offset: true }),
          reserved_minor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
          department_name: line(200),
          required_by: z.iso.date(),
          delivery_location: line(200),
          justification: line(500),
          reason: line(500),
          lines: z.array(sourcingLine).min(1).max(20),
        })
        .refine(
          (row) =>
            new Set(row.lines.map((l) => l.lineId)).size === row.lines.length &&
            row.lines.reduce((s, l) => s + l.quantity * l.estimatedUnitCostMinor, 0) ===
              row.reserved_minor,
        ),
    )
    .max(100)
    .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length),
});

// Parse cost in the hotel's currency without rounding an extra decimal or floating multiplication.
export function parseRequisitionPrice(input: string, digits: number): number | null {
  if (!Number.isInteger(digits) || digits < 0 || digits > 6 || input.length > 32) return null;
  const normalized = input
    .trim()
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 1632))
    .replace("٫", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  if (fraction.length > digits) return null;
  const minor = Number(whole + fraction.padEnd(digits, "0"));
  return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
}
export function requisitionPriceText(minor: number, digits: number) {
  const value = String(minor).padStart(digits + 1, "0");
  return digits === 0 ? value : value.slice(0, -digits) + "." + value.slice(-digits);
}
