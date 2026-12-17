import { z } from "zod";

const id = z.string().uuid();
const quantity = z.string().regex(/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,3})?$/);
const total = z.string().regex(/^[0-9]{1,30}(\.[0-9]{1,3})?$/);
const reason = z.string().trim().min(1).max(500).refine((s) =>
  Array.from(s).every((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127),
);
const scope = { companyId: id, propertyId: id, orderId: id };
const line = z.strictObject({
  lineId: id, locationId: id, accepted: quantity, rejected: quantity, reason,
  batch: z.string().trim().min(1).max(120).nullable(),
  expiry: z.iso.date().nullable(),
}).refine((x) => Number(x.accepted) + Number(x.rejected) > 0);
export const receiptCommand = z.discriminatedUnion("action", [
  z.strictObject({ ...scope, action: z.literal("report"), lineId: id, skip: z.number().int().min(0).max(1000000) }),
  z.strictObject({ ...scope, action: z.literal("receive"), requestId: id,
    lines: z.array(line).min(1).max(20).refine((xs) => new Set(xs.map((x) => x.lineId.toLowerCase())).size === xs.length),
  }),
  z.strictObject({ ...scope, action: z.literal("return"), requestId: id,
    lineId: id, sourceId: id, quantity: quantity.refine((n) => Number(n) > 0),
    kind: z.enum(["return_accepted", "return_rejected"]), reason,
  }),
]);
export const receiptAck = z.strictObject({ id });
export const receiptReport = z.strictObject({
  ...scope, lineId: id,
  totals: z.strictObject({ ordered: total, delivered: total, accepted: total, rejected: total,
    returnedAccepted: total, returnedRejected: total, remaining: total }),
  events: z.array(z.strictObject({
    id, kind: z.enum(["receipt", "return_accepted", "return_rejected"]),
    delivered: total, accepted: total, rejected: total, returned: total, reason,
    source_id: id.nullable(), location_id: id, batch: z.string().nullable(), expiry: z.iso.date().nullable(),
    created_at: z.string().datetime({offset: true}), actor_id: id,
  })).max(50),
  more: z.boolean(),
}).refine((x) => new Set(x.events.map((e) => e.id)).size === x.events.length);
export type ReceiptCommand = z.infer<typeof receiptCommand>;
export type ReceiptReport = z.infer<typeof receiptReport>;
export type ReceiptWrite = Exclude<ReceiptCommand, {action: "report"}>;

export function checkedReport(raw: unknown, cmd: Extract<ReceiptCommand, {action: "report"}>) {
  const data = receiptReport.parse(raw);
  if (data.companyId !== cmd.companyId || data.propertyId !== cmd.propertyId ||
      data.orderId !== cmd.orderId || data.lineId !== cmd.lineId) throw Error("scope");
  return data;
}
