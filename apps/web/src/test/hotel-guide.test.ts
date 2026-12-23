import { describe, it, expect } from "vitest";
import { setupProgress } from "@/lib/setup-progress";
import { parseInvitation, pasteInvitation } from "@/components/customer/claim-paste";
import { deskCatalog } from "@/lib/room-desk";
const typeId = "00000000-0000-4000-8000-000000000001";
const id = "00000000-0000-4000-8000-000000000002";
const data = deskCatalog.parse({
  today: "2026-12-23",
  currency: "SAR",
  manage: true,
  pricing: true,
  buildings: [{ name: "B", id, floors: ["1"] }],
  types: [{ id: typeId, name: "Single", code: "S", capacity: 1 }],
  rooms: [
    { typeId, code: "001", capacity: 1, type: "Single", floor: "1", building: "B", state: "ready" },
  ],
  plans: [{ id, typeId, start: "2026-12-20", end: "2026-12-23", name: "Standard" }],
  rates: [],
  reservations: [],
});
describe("setup guidance", () => {
  it("counts a priced ready room on the final covered night", () =>
    expect(setupProgress(data)).toMatchObject({ completed: 5, next: -1 }));
  it("excludes expired plans and plans for other categories", () => {
    expect(setupProgress({ ...data, today: "2026-12-24" }).next).toBe(3);
    expect(
      setupProgress({ ...data, plans: data.plans.map((p) => ({ ...p, typeId: id })) }).next,
    ).toBe(3);
  });
  it("ignores suspended units and requires inspection", () => {
    expect(
      setupProgress({ ...data, rooms: data.rooms.map((r) => ({ ...r, paused: true })) }).next,
    ).toBe(2);
    expect(
      setupProgress({ ...data, rooms: data.rooms.map((r) => ({ ...r, state: "cleaned" })) }).next,
    ).toBe(4);
  });
  it("starts with a building for a new property", () =>
    expect(
      setupProgress({ ...data, buildings: [], types: [], rooms: [], plans: [] }),
    ).toMatchObject({ completed: 0, next: 0 }));
});
describe("private invitation", () => {
  const secret = "b".repeat(64);
  it("accepts a complete pair only", () => {
    expect(parseInvitation(id + "\n" + secret)).toEqual({ id, secret });
    for (const text of [
      id,
      secret,
      id + " " + secret + "x",
      "https://invalid/" + id + " " + secret,
    ])
      expect(parseInvitation(text)).toBeNull();
  });
  it("fills only the target form and suppresses raw paste", () => {
    const form = document.createElement("form");
    form.innerHTML = '<input name="reservationId"><input name="secret" type="password">';
    const preventDefault = () => {};
    pasteInvitation({
      currentTarget: form.elements[0],
      clipboardData: { getData: () => id + " " + secret },
      preventDefault,
    } as unknown as Parameters<typeof pasteInvitation>[0]);
    expect(new FormData(form).get("reservationId")).toBe(id);
    expect(new FormData(form).get("secret")).toBe(secret);
  });
});
