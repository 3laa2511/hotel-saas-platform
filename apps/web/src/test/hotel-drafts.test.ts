import { expect, it } from "vitest";
import { startTab, forgetTab } from "@/services/portal-session";
import {
  hotelDraftKey,
  readHotelDraft,
  writeHotelDraft,
  clearSavedFloor,
} from "@/lib/hotel-drafts";
const id = "00000000-0000-4000-8000-000000000001";
it("keeps drafts scoped to one authenticated tab and property and clears them on logout", () => {
  startTab();
  const key = hotelDraftKey({ companyId: id, propertyId: id }),
    other = hotelDraftKey({ companyId: id, propertyId: "other" });
  const floor = JSON.stringify([id, "1"]),
    floor2 = JSON.stringify([id, "2"]);
  const value = {
    typeId: id,
    raw: "001",
    capacity: 2,
    beds: 1,
    kind: "room" as const,
    wing: "",
    amenities: "",
  };
  expect(
    writeHotelDraft(key, {
      [floor]: { [id]: value },
      [floor2]: { [id]: { ...value, raw: "002" } },
    }),
  ).toBe(true);
  expect(readHotelDraft(key)[floor]?.[id]?.raw).toBe("001");
  expect(readHotelDraft(other)).toEqual({});
  clearSavedFloor(key, id, "1");
  expect(readHotelDraft(key)[floor]).toBeUndefined();
  expect(readHotelDraft(key)[floor2]?.[id]?.raw).toBe("002");
  forgetTab();
  expect(readHotelDraft(key)).toEqual({});
});
