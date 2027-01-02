import { it, expect } from "vitest";
import { intent } from "@/components/customer/demand";
const list = [
  {
    propertyId: "example",
    name: "الفندق",
    facilities: "مسبح",
    deals: [{ room: "جناح", title: "الصيف" }],
  },
];
it.each([
  ["جناح", "room"],
  ["الصيف", "deal"],
  ["مسبح", "pool"],
  ["مسب", "amenity"],
  ["الفندق", "name"],
  ["", "browse"],
])("classifies %s locally", (q, k) => expect(intent(q, list)).toBe(k));
it("does not expose unmatched input", () => expect(intent("private", [])).toBe("empty"));
