import { it, expect } from "vitest";
import { nearby, zoneSchema } from "@/lib/nearby";
const h = {
  name: "Test",
  companyId: "group",
  propertyId: "unit",
  zones: [{ name: "Zone", lat: 18, lng: 42, km: 10 }],
  deals: [{ id: "id", title: "Deal", ends: "2030-01-01T00:00:00Z" }],
};
const pos = { latitude: 18, longitude: 42, accuracy: 25 };
it("matches only when the accuracy circle fits the zone", () => {
  expect(nearby([h], pos, [], 0)?.area).toBe("Zone");
  expect(nearby([h], { ...pos, latitude: 19 }, [], 0)).toBeUndefined();
  expect(nearby([h], { ...pos, latitude: 18.089, accuracy: 300 }, [], 0)).toBeUndefined();
  expect(nearby([h], { ...pos, accuracy: 6000 }, [], 0)).toBeUndefined();
});
it("ignores expired offers and disabled areas", () => {
  expect(nearby([h], pos, [], Date.parse(h.deals[0]!.ends))).toBeUndefined();
  expect(nearby([{ ...h, zones: [] }], pos, [], 0)).toBeUndefined();
});
it("ranks favorites within range only", () => {
  const favorite = { ...h, propertyId: "fav", zones: [{ ...h.zones[0]!, lat: 18.05 }] };
  expect(nearby([h, favorite], pos, ["fav"], 0)?.hotel.propertyId).toBe("fav");
  expect(nearby([h, favorite], pos, [], 0)?.hotel.propertyId).toBe("unit");
});
it("rejects invalid marketing areas", () => {
  for (const invalid of [{ km: 151 }, { lat: 91 }, { lng: -181 }, { name: " " }, { guest: "id" }])
    expect(zoneSchema.safeParse({ ...h.zones[0], ...invalid }).success).toBe(false);
});
