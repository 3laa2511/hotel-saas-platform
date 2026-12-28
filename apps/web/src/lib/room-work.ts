import { z } from "zod";
const id = z.string().uuid();
export const jobKind = z.enum(["cleaning", "repair", "delivery", "other"]);
const version = z.number().int().positive();
export const roomWorkCommand = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("room"), roomId: id }),
  z.strictObject({ op: z.literal("mine") }),
  z.strictObject({
    op: z.literal("assign"),
    roomId: id,
    reservationId: id.nullable(),
    ticketId: id.optional(),
    workerId: id,
    kind: jobKind,
    instruction: z.string().trim().min(1).max(500),
    requestId: id,
  }),
  z.strictObject({ op: z.enum(["start", "complete", "cancel"]), id, version }),
]);
const job = z.object({
  id,
  room: z.string(),
  kind: jobKind,
  instruction: z.string(),
  worker: z.string(),
  sender: z.string(),
  status: z.enum(["assigned", "inProgress", "completed", "cancelled"]),
  version,
  assignedAt: z.string(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  supply: z
    .object({ title: z.string(), qty: z.number().int().positive(), returnable: z.boolean() })
    .nullable()
    .optional(),
});
export const roomTasks = z.object({ tasks: z.array(job) });
export const roomContext = roomTasks.extend({
  roomId: id,
  bookings: z.array(
    z.object({
      id,
      guest: z.string(),
      status: z.enum(["hold", "confirmed"]),
      arrival: z.iso.date(),
      departure: z.iso.date(),
      inHouse: z.boolean(),
      grouped: z.boolean(),
    }),
  ),
  supplyRequests: z
    .array(
      z.object({
        id,
        reservationId: id,
        title: z.string(),
        qty: z.number().int().positive(),
        returnable: z.boolean(),
      }),
    )
    .optional(),
  workers: z.array(z.object({ id, name: z.string(), kinds: z.array(jobKind) })),
});
export const roomWorkReceipt = z.object({ id });
export type RoomContext = z.infer<typeof roomContext>;
export type Job = z.infer<typeof job>;
export async function roomWork(
  token: string,
  scope: { companyId: string; propertyId: string },
  payload: object,
  signal?: AbortSignal,
) {
  const r = await fetch("/api/customer/offers", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ ...scope, ...payload }),
    cache: "no-store",
    signal: signal ?? null,
    redirect: "error",
  });
  if (!r.ok) throw Error(r.status === 403 ? "denied" : r.status === 409 ? "conflict" : "failed");
  return r.json() as Promise<unknown>;
}

export const reactivationRole = z.enum([
  "employee",
  "maintenance",
  "frontDesk",
  "housekeeping",
  "foodBeverageStaff",
  "guestRelations",
]);
export const employeeRecordCommand = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("read") }),
  z.strictObject({
    op: z.literal("reactivate"),
    workerId: id,
    requestId: id,
    role: reactivationRole,
    reason: z.string().trim().min(1).max(500),
  }),
  z.strictObject({
    op: z.literal("deactivate"),
    workerId: id,
    requestId: id,
    reason: z.string().trim().min(1).max(500),
  }),
  z.strictObject({
    op: z.literal("save"),
    workerId: id,
    name: z.string().trim().min(1).max(120),
    monthlyMinor: z.number().int().min(0).max(100000000000),
    version: z.number().int().min(0),
  }),
]);
export const employeeRecords = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/),
  items: z.array(
    z.object({
      id,
      name: z.string(),
      monthlyMinor: z.number().int().nonnegative().nullable(),
      version: z.number().int().nonnegative(),
      active: z.boolean(),
      reactivationRoles: z.array(reactivationRole).optional(),
      departureBlocker: z
        .enum([
          "self",
          "elevated",
          "inactive",
          "drawer",
          "shift",
          "cleaning",
          "maintenance",
          "roomTasks",
        ])
        .nullable()
        .optional(),
    }),
  ),
});
