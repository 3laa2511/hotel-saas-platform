import { describe, it, expect } from "vitest";
import { minutes, weeklyCommand, localDay, wall, addDay, dailyCoverage } from "@/lib/weekly";
const iso = (hour: number) => new Date(Date.UTC(2027, 0, 1, hour)).toISOString();
const shift = (a: number, b: number) => ({ start: iso(a), end: iso(b) });
describe("24-hour weekly planner", () => {
  it("counts custom overnight shifts across Friday", () => {
    expect(minutes({ day: 6, from: "23:55", to: "07:05" })).toBe(430);
    expect(minutes({ day: 6, from: "23:59", to: "00:00" })).toBe(1);
    expect(addDay("2027-01-01", 1)).toBe("2027-01-02");
  });
  it("uses hotel midnight rather than device date", () => {
    expect(localDay(iso(21), "Asia/Riyadh")).toBe("2027-01-02");
    expect(wall(iso(21), "Asia/Riyadh")).toBe("00:00");
  });
  it("merges concurrent shifts, counts spillover and excludes adjacent days", () => {
    const { gaps } = dailyCoverage(
      [shift(7, 15), shift(-1, 7), shift(10, 11), shift(16, 25), shift(24, 30)],
      iso(0),
      iso(24),
    );
    expect(gaps).toEqual([{ from: Date.parse(iso(15)), to: Date.parse(iso(16)) }]);
  });
  it("distinguishes continuous coverage from an empty day, including a short DST day", () => {
    expect(
      dailyCoverage([shift(-1, 7), shift(7, 15), shift(15, 23)], iso(0), iso(23)).gaps,
    ).toEqual([]);
    expect(dailyCoverage([], iso(0), iso(25)).gaps).toEqual([
      { from: Date.parse(iso(0)), to: Date.parse(iso(25)) },
    ]);
  });
  it("rejects ambiguous equal times, invalid hours, excessive repeat and forged metadata", () => {
    const cmd = {
      op: "plan",
      week: "2027-01-02",
      mode: "thursday",
      worker: crypto.randomUUID(),
      requestId: crypto.randomUUID(),
      repeat: 4,
      slots: [{ day: 6, from: "00:00", to: "08:00" }],
    };
    expect(weeklyCommand.safeParse(cmd).success).toBe(true);
    for (const patch of [
      { repeat: 5 },
      { author: cmd.worker },
      ...["00:00", "24:00", "25:99"].map((to) => ({ slots: [{ day: 6, from: "00:00", to }] })),
    ]) {
      expect(weeklyCommand.safeParse({ ...cmd, ...patch }).success).toBe(false);
    }
  });
});
