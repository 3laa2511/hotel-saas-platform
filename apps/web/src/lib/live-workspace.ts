import { z } from "zod";
const id = z.string().uuid(),
  instant = z.string().datetime({ offset: true });
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine(
      (value) => !Array.from(value).some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127),
    );
const scope = { companyId: id, propertyId: id };
const hotels = z
  .array(id)
  .nonempty()
  .max(200)
  .refine((ids) => new Set(ids).size === ids.length);
const write = { ...scope, itemId: id, requestId: id, reason: text(500) };
const update = { ...write, version: z.number().int().positive().max(2147483646) };
const evidence = { proof: text(160), expiry: z.iso.date() };
const page = z.number().int().min(0).max(1000000);
const term = z
  .string()
  .trim()
  .max(100)
  .refine(
    (value) => !Array.from(value).some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127),
  );
const eventSchema = z.strictObject({
  version: z.number().int().positive(),
  operation: z.enum(["qualify", "renew", "suspend", "rescope"]),
  actor_id: id,
  occurred_at: instant,
  properties: hotels,
  valid_until: z.iso.date(),
  evidence: text(160).nullable(),
  reason: text(500),
});
export const historySchema = z.strictObject({
  ...scope,
  itemId: id,
  history: z.array(eventSchema).min(1).max(20),
});
export type HistoryPage = z.infer<typeof historySchema>;
export function validateHistory(
  raw: unknown,
  query: Extract<WorkspaceCommand, { action: "history" }>,
) {
  const result = historySchema.parse(raw);
  if (
    result.companyId !== query.companyId ||
    result.propertyId !== query.propertyId ||
    result.itemId !== query.itemId ||
    result.history.length !== Math.min(query.before - 1, 20) ||
    !result.history.every((e, index) => e.version === query.before - 1 - index)
  )
    throw Error("history");
  return result;
}
export const workspaceCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("directory") }),
  z.strictObject({ ...scope, action: z.literal("catalog") }),
  z.strictObject({ ...scope, action: z.literal("page"), term, listing: page, waiting: page, statusFilter: z.enum(["all", "qualified", "unqualified", "expired", "suspended"]).optional() }),
  z.strictObject({
    ...scope,
    action: z.literal("history"),
    itemId: id,
    before: z.number().int().min(2).max(2147483647),
  }),
  z.strictObject({
    ...write,
    ...evidence,
    action: z.literal("qualify"),
    version: z.literal(0),
    targets: hotels,
  }),
  z.strictObject({ ...write, action: z.literal("linkDuplicate"), version: z.literal(0) }),
  z.strictObject({ ...update, action: z.literal("rescope"), targets: hotels }),
  z.strictObject({ ...update, action: z.literal("suspend") }),
  z.strictObject({ ...update, ...evidence, action: z.literal("renew") }),
]);
const unique = (ids: string[]) => new Set(ids).size === ids.length;
export const directorySchema = z
  .strictObject({
    count: z.number().int().nonnegative(),
    items: z
      .array(
        z
          .strictObject({
            company_id: id,
            property_id: id,
            company_name: text(200),
            property_name: text(200),
            property_code: text(32),
            can_self: z.boolean(),
            can_manage: z.boolean(),
            can_intake: z.boolean(),
            can_master: z.boolean(),
            can_guest_crm: z.boolean().optional(),
          })
          .refine((r) => r.can_self || r.can_manage || r.can_intake || r.can_master || r.can_guest_crm === true),
      )
      .max(200),
  })
  .refine(
    (q) => q.items.length === Math.min(q.count, 200) && unique(q.items.map((x) => x.property_id)),
  );
const supplier = { id, business_name: text(160), category: text(100), contact: text(200) };
export const catalogSchema = z
  .strictObject({
    ...scope,
    canManage: z.boolean(),
    hotels: z.array(z.strictObject({ id, name: text(200), code: text(32) })),
    pending: z
      .array(
        z.strictObject({
          ...supplier,
          property_id: id,
          reviewed_at: instant,
          can_qualify: z.boolean(),
          duplicate: z.boolean(),
        }),
      )
      .max(100),
    items: z
      .array(
        z.strictObject({
          ...supplier,
          version: z.number().int().positive(),
          status: z.enum(["qualified", "unqualified", "expired", "suspended"]),
          updated_at: instant,
          valid_until: z.iso.date(),
          properties: hotels,
          history: z.array(eventSchema).max(20),
        }),
      )
      .max(100),
  })
  .refine(
    (r) =>
      unique(r.hotels.map((x) => x.id)) &&
      unique(r.items.map((x) => x.id)) &&
      unique(r.pending.map((x) => x.id)) &&
      (r.canManage
        ? r.hotels.some((x) => x.id === r.propertyId) &&
          r.pending.every((s) => r.hotels.some((h) => h.id === s.property_id)) &&
          r.items.every((x) => x.history[0]?.version === x.version)
        : r.hotels.length === 0 &&
          !r.pending.length &&
          r.items.every(
            (x) =>
              !x.history.length &&
              x.properties.length === 1 &&
              x.properties[0] === r.propertyId &&
              x.status === "qualified",
          )),
  );
export type WorkspaceCommand = z.infer<typeof workspaceCommand>;
export const pageSchema = catalogSchema
  .safeExtend({ listing: page, waiting: page, morePending: z.boolean(), moreItems: z.boolean() })
  .refine(
    (r) =>
      r.items.length <= 20 &&
      r.pending.length <= 20 &&
      (!r.moreItems || r.items.length === 20) &&
      (!r.morePending || r.pending.length === 20) &&
      (r.canManage || (!r.waiting && !r.morePending)) &&
      r.items.every(
        (item) =>
          !r.canManage ||
          (item.history.length === Math.min(item.version, 20) &&
            item.history.every((e, i) => e.version === item.version - i)),
      ),
  );
export type Catalog = z.infer<typeof pageSchema>;
export type PageFilter = Pick<
  Extract<WorkspaceCommand, { action: "page" }>,
  "term" | "listing" | "waiting" | "statusFilter"
>;
export type Directory = z.infer<typeof directorySchema>;
export type Hotel = Directory["items"][number];
