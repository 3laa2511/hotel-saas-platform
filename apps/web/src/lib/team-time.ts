import { z } from "zod";

export const states = [
  "online",
  "break",
  "meeting",
  "training",
  "offline",
  "bathroom",
  "field",
] as const;
export const recordedStates = [
  "bathroom",
  "online",
  "available",
  "busy",
  "field",
  "meeting",
  "training",
  "break",
  "meal",
  "offline",
] as const;
export type State = (typeof recordedStates)[number];
const state = z.enum(recordedStates);
const timestamp = z.string().datetime({ offset: true });
export const snapshot = z.object({
  at: timestamp,
  items: z.array(
    z.object({
      company: z.string().uuid(),
      property: z.string().uuid(),
      hotel: z.string(),
      worker: z.string().uuid(),
      name: z.string().nullable(),
      manager: z.boolean(),
      completed: z.number(),
      avgSeconds: z.number().nullable(),
      zone: z.string(),
      day: z.string(),
      start: timestamp,
      end: timestamp,
      flex: z.number(),
      singleHours: z.number().nullable(),
      verifiedUntil: timestamp.nullable(),
      passUntil: timestamp.nullable(),
      last: z
        .object({
          id: z.string().uuid(),
          state,
          from: timestamp,
          seen: timestamp,
          until: timestamp,
        })
        .nullable(),
      periods: z.array(z.object({ state, from: timestamp, to: timestamp })),
      shifts: z.array(
        z.object({
          id: z.string().uuid(),
          start: timestamp,
          end: timestamp,
          in: timestamp.nullable(),
          out: timestamp.nullable(),
          flex: z.boolean(),
        }),
      ),
    }),
  ),
});
export type Member = z.infer<typeof snapshot>["items"][number];
export function duration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
export function activity(row: Member, elapsed = 0) {
  const end = Date.parse(row.end) + elapsed,
    start = Date.parse(row.start),
    last = row.last;
  const active = last && Date.parse(last.until) > end;
  const current: State = last && active ? last.state : "offline";
  const since = last
    ? Date.parse(active || last.state === "offline" ? last.from : last.until)
    : null;
  const totals: Record<State, number> = {
    online: 0,
    available: 0,
    busy: 0,
    field: 0,
    meeting: 0,
    training: 0,
    break: 0,
    meal: 0,
    bathroom: 0,
    offline: 0,
  };
  const timeline: { state: State; from: number; to: number }[] = [];
  function add(k: State, a: number, b: number) {
    if (b <= a) return;
    totals[k] += b - a;
    const prev = timeline.at(-1);
    if (prev && prev.state === k && prev.to === a) prev.to = b;
    else timeline.push({ state: k, from: a, to: b });
  }
  let cursor: number | null = null;
  row.periods.forEach((s, i) => {
    const a = Date.parse(s.from);
    if (cursor !== null) add("offline", cursor, a);
    const b =
      last && i === row.periods.length - 1
        ? Math.min(end, Date.parse(last.until))
        : Date.parse(s.to);
    add(s.state, a, b);
    cursor = b;
  });
  if (cursor !== null) add("offline", cursor, end);
  const shifts = row.shifts;
  const open = shifts.find((s) => s.in && !s.out);
  const due = shifts.find(
    (s) => !s.in && Date.parse(s.start) - 1800000 <= end && Date.parse(s.end) > end,
  );
  const official = shifts.reduce(
    (sum, s) =>
      s.in
        ? sum +
          Math.max(
            0,
            Math.min(end, s.out ? Date.parse(s.out) : end) - Math.max(start, Date.parse(s.in)),
          )
        : sum,
    0,
  );
  const rest = totals.break + totals.meal;
  const connected = totals.online + totals.available + totals.busy;
  const other = totals.field + totals.training + totals.meeting;
  return {
    current,
    elapsed: since === null ? null : end - since,
    totals,
    timeline,
    connected,
    other,
    rest,
    official,
    open,
    due,
    late: shifts.some((s) => !s.in && Date.parse(s.start) < end),
    overdue: !!open && Date.parse(open.end) < end,
  };
}
export async function teamRequest(token: string, body: object) {
  const r = await fetch("/api/reservation/workforce", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) throw Error(String(r.status));
  return r.json() as Promise<unknown>;
}
