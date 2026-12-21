import { z } from "zod";

const id = z.string().uuid();
const scope = { companyId: id, propertyId: id };
const reason = z.string().trim().min(1).max(500).refine((s) =>
  Array.from(s).every((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127),
);
export const movementKinds = ["issue", "transfer", "count", "waste", "expiry_writeoff", "reserve"] as const;
export const movementOperations = ["approve", "reject", "post", "dispatch", "receive", "release"] as const;
export const movementReadKinds = ["requests", "balances", "events", "items", "locations", "lots", "departments", "guestSources"] as const;
export const movementCommand = z.discriminatedUnion("action", [
  z.strictObject({
    ...scope, action: z.literal("read"), kind: z.enum(movementReadKinds),
    term: z.string().trim().max(100), page: z.number().int().min(0).max(10000),
  }),
  z.strictObject({
    ...scope, action: z.literal("submit"), requestId: id, kind: z.enum(movementKinds),
    locationId: id, destinationId: id.nullable(), itemId: id, lotKey: z.union([z.literal(""), z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,63}$/)]),
    departmentId: id.nullable(), quantity: z.string().regex(/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$/), reason,
    countMode: z.enum(['periodic','surprise','spot','full']).optional(),
  }).refine((d) => (d.kind === "transfer") === (d.destinationId !== null) &&
    d.locationId !== d.destinationId && (d.kind !== "issue" || d.departmentId !== null) &&
    (d.kind !== "expiry_writeoff" || d.lotKey !== "") && (d.kind === "count" || /[1-9]/.test(d.quantity)) && (d.kind === 'count' || d.countMode === undefined)),
  z.strictObject({
    ...scope, action: z.literal("submitConsumption"), requestId: id, guestTicket: id,
    locationId: id, itemId: id, lotKey: z.union([z.literal(""), z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,63}$/)]),
    departmentId: id, quantityPerUnit: z.string().regex(/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$/).refine(n => /[1-9]/.test(n)), reason,
  }),
  z.strictObject({
    ...scope, action: z.literal("transition"), requestId: id, itemId: id,
    operation: z.enum(movementOperations), reason,
    receivedQuantity: z.string().regex(/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$/).optional(),
  }).refine(d=>d.receivedQuantity===undefined || (d.operation==='receive' && /[1-9]/.test(d.receivedQuantity))),
  z.strictObject({ ...scope, action:z.literal('requestReversal'), requestId:id, eventId:id, reason }),
]);
export type MovementCommand = z.infer<typeof movementCommand>;
export type MovementReadKind = (typeof movementReadKinds)[number];
export type MovementOperation = (typeof movementOperations)[number];
export type MovementKind = (typeof movementKinds)[number];
const row = z.record(z.string(), z.union([z.string(), z.boolean(), z.null()]));
export type MovementRow = z.infer<typeof row>;
export const movementPage = z.strictObject({
  ...scope, kind: z.enum(movementReadKinds), page: z.number().int().nonnegative(),
  more: z.boolean(), items: z.array(row).max(50),
});
export const movementReceipt = z.strictObject({
  id, status: z.enum(["pending", "approved", "rejected", "in_transit", "posted", "released"]).optional(),
});
export function validateMovementResponse(raw: unknown, request: MovementCommand) {
  if (request.action === "read") {
    const response = movementPage.parse(raw);
    if (response.companyId !== request.companyId || response.propertyId !== request.propertyId ||
      response.kind !== request.kind || response.page !== request.page) throw Error("scope_mismatch");
    return response;
  }
  const receipt = movementReceipt.parse(raw);
  if (request.action === "transition" && (receipt.id !== request.itemId || !receipt.status)) throw Error("receipt_mismatch");
  return receipt;
}
