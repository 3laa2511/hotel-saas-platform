import { it, expect } from "vitest";
import { activity, duration, type Member } from "@/lib/team-time";
const time = (min: number) => new Date(Date.UTC(2026, 11, 1) + min * 60000).toISOString();
const base: Member = {
  worker: "a",
  property: "p",
  company: "c",
  hotel: "h",
  zone: "UTC",
  name: null,
  manager: false,
  flex: 0,
  singleHours: null,
  passUntil: null,
  verifiedUntil: null,
  day: "2026-12-01",
  start: time(0),
  end: time(100),
  last: null,
  periods: [],
  shifts: [],
  completed: 0,
  avgSeconds: null,
};
it("does not invent a duration before first contact", () =>
  expect(activity(base).elapsed).toBeNull());
it("separates reconnection gaps, breaks and official overnight attendance", () => {
  const a = activity({
    ...base,
    shifts: [{ id: "s", start: time(-60), end: time(90), in: time(-40), out: null, flex: false }],
    last: { id: "x", state: "break", from: time(80), seen: time(80), until: time(180) },
    periods: [
      { from: time(5), to: time(15), state: "available" },
      { from: time(25), to: time(80), state: "field" },
      { from: time(80), to: time(100), state: "break" },
    ],
  });
  expect(a.overdue).toBe(true);
  expect(a.official).toBe(6000000);
  expect(a.rest).toBe(1200000);
  expect(a.connected).toBe(600000);
  expect(a.totals.offline).toBe(600000);
  expect(a.other).toBe(3300000);
});
it("expires without extending online time between refreshes", () => {
  const a = activity(
    {
      ...base,
      last: { id: "v", state: "busy", from: time(90), seen: time(99), until: time(100.5) },
      periods: [{ from: time(90), to: time(100), state: "busy" }],
    },
    40000,
  );
  expect(a.current).toBe("offline");
  expect(a.elapsed).toBe(10000);
  expect(a.connected).toBe(630000);
});
it("selects the next scheduled shift 30 minutes early", () => {
  const s = { id: "a", start: time(130), end: time(600), in: null, out: null, flex: false };
  expect(activity({ ...base, shifts: [s] }).due?.id).toBe("a");
  expect(activity({ ...base, end: time(99), shifts: [s] }).due).toBeUndefined();
});
it("keeps elapsed hours without wrapping", () => expect(duration(90061000)).toBe("25:01:01"));
