import { expect, it } from "vitest";
import { importHotelRows, workbookRowsToCsv } from "@/lib/hotel-workspace";
import { deskCatalog, deskCommand } from "@/lib/room-desk";
const a = "00000000-0000-4000-8000-000000000001",
  b = "00000000-0000-4000-8000-000000000002",
  t = "00000000-0000-4000-8000-000000000003";
const data = deskCatalog.parse({
  today: "2026-12-31",
  currency: "EGP",
  manage: true,
  pricing: false,
  buildings: [
    { id: a, name: "Main", floors: ["G", "1"] },
    { id: b, name: "Annex", floors: ["2"] },
  ],
  types: [{ id: t, name: "Suite", code: "S", capacity: 4 }],
  rooms: [],
  rates: [],
  reservations: [],
});
it("imports different floors, localized codes and mapped headers without losing zeros", () => {
  const parsed = importHotelRows(
    "type,room,floor,building,beds\nSuite,٠٠١,G,Main,2\nSuite,VIP-01,2,Annex,3",
    data,
  );
  expect(parsed.errors).toEqual([]);
  expect(parsed.items.map((x) => [x.code, x.buildingId, x.floor, x.beds])).toEqual([
    ["001", a, "G", 2],
    ["VIP-01", b, "2", 3],
  ]);
  expect(
    deskCommand.safeParse({
      action: "roomDesk",
      companyId: a,
      propertyId: b,
      command: { op: "distributeHotel", requestId: t, items: parsed.items },
    }).success,
  ).toBe(true);
});
it("reports rows with unknown floors, duplicates, ranges and invalid capacity", () => {
  const parsed = importHotelRows(
    "building,floor,room,type,capacity\nMain,G,001,Suite,2\nAnnex,2,٠٠١,Suite,2\nAnnex,3,002,Suite,2\nMain,G,1-2,Suite,2\nMain,1,003,Suite,8",
    data,
  );
  expect(parsed.errors).toEqual([
    { row: 3, reason: "duplicate" },
    { row: 4, reason: "location" },
    { row: 5, reason: "code" },
    { row: 6, reason: "capacity" },
  ]);
});

it("preserves XLSX text identifiers and rejects numeric identifiers that may have lost leading zeros", () => {
  const header = ["building", "floor", "room", "type"];
  const csv = workbookRowsToCsv([header, ["Main", "G", "001", "Suite"]]);
  expect(importHotelRows(csv, data).items[0]?.code).toBe("001");
  expect(() => workbookRowsToCsv([header, ["Main", "G", 1, "Suite"]])).toThrow("room text");
});
