import { it, expect } from "vitest";
import { roomCodes } from "@/lib/room-batch";
it("preserves room identifiers across Arabic and English layouts", () => {
  expect(roomCodes("001، 002\ns-03")).toEqual(["001", "002", "S-03"]);
});
it("rejects duplicates, empty and over-limit batches", () => {
  for (const raw of [
    "  ",
    "a,A",
    Array.from({ length: 101 }, (_, i) => i).join(","),
    "a".repeat(33),
  ])
    expect(roomCodes(raw)).toBeNull();
});
