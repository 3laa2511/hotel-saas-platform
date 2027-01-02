import { z } from "zod";
const id = z.string().uuid(),
  date = z.string().date(),
  stamp = z.string().datetime({ offset: true }),
  time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const slot = z
  .strictObject({ day: z.number().int().min(0).max(6), from: time, to: time })
  .refine((s) => s.from !== s.to);
const version = z.number().int().positive();
export const weeklyCommand = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("read"), offset: z.number().int().min(-6).max(11) }),
  z.strictObject({
    op: z.literal("plan"),
    week: date,
    mode: z.enum(["now", "thursday"]),
    worker: id,
    slots: z.array(slot).min(1).max(7),
    repeat: z.number().int().min(1).max(4),
    requestId: id,
  }),
  z.strictObject({ op: z.literal("withdraw"), id }),
  z.strictObject({ op: z.literal("ack"), id, version }),
  z.strictObject({
    op: z.literal("assign"),
    worker: id,
    title: z.string().trim().min(1).max(300),
    date,
    requestId: id,
  }),
  z.strictObject({
    op: z.enum(["start", "complete", "cancel"]),
    id,
    source: z.enum(["general", "room"]),
    version,
    note: z.string().trim().max(1000).optional(),
  }),
]);
export const weeklyData = z.object({
  today: date,
  week: date,
  zone: z.string(),
  bounds: z.array(stamp).length(8),
  owner: z.boolean(),
  people: z.array(z.object({ id, name: z.string() })),
  plans: z.array(
    z.object({
      id,
      worker: id,
      slots: z.array(slot),
      due: stamp,
      state: z.enum(["queued", "blocked"]),
    }),
  ),
  shifts: z.array(
    z.object({ id, worker: id, version, start: stamp, end: stamp, seen: stamp.nullable() }),
  ),
  tasks: z.array(
    z.object({
      id,
      title: z.string(),
      worker: id,
      day: date,
      created: stamp,
      started: stamp.nullable(),
      done: stamp.nullable(),
      note: z.string().nullable(),
      source: z.enum(["room", "general"]),
      version,
      personal: z.boolean(),
      can_cancel: z.boolean(),
    }),
  ),
});
export type Week = z.infer<typeof weeklyData>;
export type Slot = z.infer<typeof slot>;
export const addDay = (date: string, n: number) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
export const localDay = (stamp: string, zone: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(new Date(stamp));
export const wall = (stamp: string, zone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(stamp));
export function minutes(s: Slot) {
  const val = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3));
  return (val(s.to) - val(s.from) + 1440) % 1440;
}

// Use actual hotel midnights. DST days need not contain 1,440 minutes.
export function dailyCoverage(
  shifts: Pick<Week["shifts"][number], "start" | "end">[],
  begin: string,
  end: string,
) {
  const a = Date.parse(begin),
    b = Date.parse(end);
  const ranges = shifts
    .map((s) => ({ from: Math.max(a, Date.parse(s.start)), to: Math.min(b, Date.parse(s.end)) }))
    .filter((x) => x.to > x.from)
    .sort((x, y) => x.from - y.from);
  const gaps: { from: number; to: number }[] = [];
  let cursor = a;
  for (const x of ranges) {
    if (cursor < x.from) gaps.push({ from: cursor, to: x.from });
    cursor = Math.max(cursor, x.to);
  }
  if (cursor < b) gaps.push({ from: cursor, to: b });
  return { gaps, a, b };
}
