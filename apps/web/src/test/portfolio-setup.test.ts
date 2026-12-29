import { expect, it } from "vitest";
import { roomRange } from "@/lib/room-batch";
import { summarizePortfolio } from "@/components/property/executive-overview";
import { platformList } from "@/lib/platform-directory";
it("preserves room padding across localized digits and limits batches", () => {
  expect(roomRange("٠٠٩", "۰۱۱")).toEqual(["009", "010", "011"]);
  expect(roomRange("1", "100")).toHaveLength(100);
  for (const [first, last] of [
    ["3", "2"],
    ["1", "101"],
    ["a", "b"],
    ["", "3"],
  ] as const)
    expect(roomRange(first, last)).toBeNull();
});
it("counts active hotels only across the portfolio", () => {
  const base = () => ({ id: crypto.randomUUID(), active: true, name: "Property", code: "ab" });
  const hotel = () => ({ ...base(), rooms: 5, inHouse: 2, arrivals: 1, pending: 3 });
  const { companies } = platformList.parse({
    companies: [
      { ...base(), hotels: [hotel(), { ...hotel(), active: false }] },
      { ...base(), hotels: [hotel()] },
      { ...base(), active: false, hotels: [hotel()] },
    ],
  });
  expect(summarizePortfolio(companies)).toMatchObject({
    active: 2,
    rooms: 10,
    inHouse: 4,
    arrivals: 2,
    pending: 6,
  });
});
