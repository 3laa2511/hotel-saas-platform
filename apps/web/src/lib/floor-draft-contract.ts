import { z } from "zod";
export const floorDraftEntry = z.strictObject({
  typeId: z.string().uuid(),
  raw: z.string().max(32000),
  capacity: z.number().int().min(0).max(1000),
  beds: z.number().int().min(0).max(1000),
  kind: z.enum(["room", "suite", "apartment", "chalet"]),
  wing: z.string().max(64),
  amenities: z.string().max(500),
});
export const floorDraftResponse = z.strictObject({
  revision: z.number().int().nonnegative(),
  draft: z.record(z.string(), floorDraftEntry),
  conflict: z.boolean().optional(),
});
export type FloorDraftResponse = z.infer<typeof floorDraftResponse>;

// JSONB may reorder object keys; compare the complete semantic snapshot, not serialization order.
export function sameFloorDraft(a: FloorDraftResponse["draft"], b: FloorDraftResponse["draft"]) {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => {
      const x = a[key],
        y = b[key];
      return (
        !!x &&
        !!y &&
        x.typeId === y.typeId &&
        x.raw === y.raw &&
        x.capacity === y.capacity &&
        x.beds === y.beds &&
        x.kind === y.kind &&
        x.wing === y.wing &&
        x.amenities === y.amenities
      );
    })
  );
}
