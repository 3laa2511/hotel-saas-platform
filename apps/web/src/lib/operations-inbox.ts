import { z } from "zod";
export const inboxQuery = z.strictObject({
  action: z.literal("operationsInbox"),
  offset: z.number().int().min(0).max(2147483600),
  closed: z.boolean(),
});
const text = z.string();
export const inboxRows = z
  .array(
    z.strictObject({
      id: z.string().uuid(),
      propertyId: z.string().uuid(),
      hotel: text,
      room: text,
      kind: z.enum(["maintenance", "cleaning", "message", "complaint", "cafe", "supply"]),
      status: text,
      created: z.iso.datetime({ offset: true }),
      response: z.iso.datetime({ offset: true }).nullable(),
      urgent: z.boolean(),
      resolved: z.boolean(),
      owner: text.nullable(),
      detail: text.nullable(),
      last: text.nullable(),
    }),
  )
  .max(51);
export type InboxRows = z.infer<typeof inboxRows>;
