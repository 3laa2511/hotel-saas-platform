import { describe, expect, it } from "vitest";
import {
  distributionCodes,
  importFloorRows,
  prepareDistribution,
  type DistributionDraft,
} from "@/lib/smart-hotel-builder";
import { deskCommand } from "@/lib/room-desk";
const id = "00000000-0000-4000-8000-000000000154";
const make = (raw: string, typeId = id): DistributionDraft => ({
  typeId,
  raw,
  capacity: 2,
  beds: 1,
  kind: "room",
  wing: "",
  amenities: "",
});
describe("smart hotel distribution", () => {
  it("handles localized digits, separators, ranges, leading zeroes and literal alpha codes", () => {
    expect(distributionCodes("٠٠١، ۰۱۲ / A101 وB205 VIP-01 G02\n005-007")).toEqual([
      "001",
      "012",
      "A101",
      "B205",
      "VIP-01",
      "G02",
      "005",
      "006",
      "007",
    ]);
  });
  it("rejects invalid ranges, overlaps, duplicates and over-limit entries", () => {
    for (const raw of ["1-101", "3-1", "001,٠٠١", "1-3,2", "a,A", "", "X".repeat(33)])
      expect(distributionCodes(raw)).toBeNull();
  });
  it("previews mixed non-sequential types and blocks duplicates across groups and existing stock", () => {
    expect(prepareDistribution([make("106 112"), make("101, 109", "other")], [])).toMatchObject({
      valid: true,
      total: 4,
    });
    expect(prepareDistribution([make("106"), make("١٠٦", "other")], []).duplicates).toEqual([
      "106",
    ]);
    expect(prepareDistribution([make("001")], ["٠٠١"]).valid).toBe(false);
    expect(prepareDistribution([make("1-100"), make("101", "other")], []).valid).toBe(false);
  });
  it("allows exactly 100 and rejects duplicate or oversized API requests", () => {
    const { groups } = prepareDistribution([make("001-100")], []);
    const command = {
      action: "roomDesk",
      companyId: id,
      propertyId: id,
      command: { op: "distributeRooms", requestId: id, buildingId: id, floor: "1", groups },
    };
    expect(deskCommand.safeParse(command).success).toBe(true);
    expect(
      deskCommand.safeParse({
        ...command,
        command: { ...command.command, groups: [...groups, ...groups] },
      }).success,
    ).toBe(false);
  });
});

it("imports CSV and Excel paste without silently accepting unknown types", () => {
  const types = [
    { id, name: "Suite, premium" },
    { id: "single", name: "Single" },
  ];
  expect(importFloorRows('room,type\n001,"Suite, premium"\nG02,Single', types)).toEqual({
    groups: { [id]: ["001"], single: ["G02"] },
    errors: [],
  });
  expect(importFloorRows("room\ttype\n001\tSingle\n002\tUnknown", types).errors).toEqual([3]);
});
