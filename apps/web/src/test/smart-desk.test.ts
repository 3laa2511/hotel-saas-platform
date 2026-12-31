import { describe, expect, it } from "vitest";
import { deskCatalog } from "@/lib/room-desk";
import {
  smartDeskAllowed,
  smartDeskRecords,
  smartDeskRoomMatches,
  smartDeskSuggestions,
} from "@/lib/smart-desk";
const id = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const catalog = deskCatalog.parse({
  today: "2026-12-31",
  currency: "EGP",
  manage: true,
  pricing: true,
  buildings: [],
  types: [],
  rooms: [
    {
      id: id(1),
      code: "0106",
      type: "Suite",
      capacity: 3,
      building: "Aura",
      floor: "1",
      state: "ready",
      nights: ["2026-12-31"],
    },
    {
      id: id(2),
      code: "VIP-01",
      type: "VIP",
      capacity: 2,
      building: "Aura",
      floor: "2",
      state: "outOfService",
      paused: true,
    },
  ],
  rates: [
    {
      id: id(3),
      name: "Rate",
      typeId: id(4),
      amount: 500,
      tax: 0,
      start: "2026-12-01",
      end: "2027-01-01",
      approved: false,
      canApprove: true,
    },
  ],
  reservations: [
    {
      id: id(5),
      guest: "أحمد علي",
      code: "A012",
      arrival: "2026-12-31",
      departure: "2027-01-02",
      allocation: id(6),
      status: "hold",
    },
  ],
  requests: [
    {
      id: id(7),
      guest: "Sara",
      arrival: "2027-01-01",
      departure: "2027-01-03",
      adults: 2,
      children: 0,
      category: "Suite",
      plan: "Standard",
      total: 100,
      currency: "EGP",
    },
  ],
});
describe("smart hotel navigation", () => {
  it("matches Arabic numerals and preserves leading zeros and hyphenated identifiers", () => {
    expect(smartDeskRecords(catalog, "٠١٠٦", true).map((r) => r.destination)).toEqual([
      { kind: "room", key: id(1) },
    ]);
    expect(smartDeskRecords(catalog, "VIP-01", false).map((r) => r.destination)).toEqual([
      { kind: "room", key: id(2) },
    ]);
  });
  it("matches multiple words, translated room names, guests and booking references", () => {
    expect(smartDeskRecords(catalog, "احمد علي", true)[0]?.destination).toEqual({
      kind: "reservation",
      key: id(5),
    });
    expect(smartDeskRecords(catalog, "a012", false)[0]?.destination).toEqual({
      kind: "reservation",
      key: id(5),
    });
    expect(smartDeskRecords(catalog, "Sara Suite", false)[0]?.destination).toEqual({
      kind: "request",
      key: id(7),
    });
    expect(smartDeskRecords(catalog, "no matching guest", false)).toEqual([]);
    expect(smartDeskRecords(catalog, "", false)).toEqual([]);
  });
  it("uses existing permissions and actionable counts rather than fabricated actions", () => {
    expect(smartDeskSuggestions(catalog, true).map((r) => [r.key, r.count])).toEqual([
      ["pending", 1],
      ["arrivals", 1],
      ["holds", 1],
      ["approve", 1],
    ]);
    const staff = { ...catalog, manage: false, pricing: false };
    expect(smartDeskAllowed(staff, "setup")).toBe(false);
    expect(smartDeskAllowed(staff, "rates")).toBe(false);
    expect(smartDeskAllowed(staff, "rooms")).toBe(true);
    expect(smartDeskSuggestions(staff, true).map((r) => r.key)).not.toContain("approve");
  });
  it("uses precisely the same definitions for dashboard metrics and filters", () => {
    expect(
      catalog.rooms
        .filter((r) => smartDeskRoomMatches(r, "allocated", catalog.today))
        .map((r) => r.code),
    ).toEqual(["0106"]);
    expect(
      catalog.rooms
        .filter((r) => smartDeskRoomMatches(r, "paused", catalog.today))
        .map((r) => r.code),
    ).toEqual(["VIP-01"]);
    expect(catalog.rooms.filter((r) => smartDeskRoomMatches(r, "", catalog.today))).toHaveLength(2);
  });
});
