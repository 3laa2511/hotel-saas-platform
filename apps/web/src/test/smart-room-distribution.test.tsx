import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SmartRoomDistribution } from "@/components/property/smart-room-distribution";
import { deskCatalog } from "@/lib/room-desk";
const buildingId = "00000000-0000-4000-8000-000000000001";
const single = "00000000-0000-4000-8000-000000000002";
const suite = "00000000-0000-4000-8000-000000000003";
const data = deskCatalog.parse({
  today: "2026-12-30",
  currency: "EGP",
  manage: true,
  pricing: false,
  smartDistribution: true,
  buildings: [{ id: buildingId, name: "Main", floors: ["G", "1", "2"] }],
  types: [
    { id: single, name: "Single", code: "S", capacity: 1 },
    { id: suite, name: "Suite", code: "SU", capacity: 3 },
  ],
  rooms: [],
  rates: [],
  reservations: [],
});
it("reviews different room types on a chosen floor and submits a single command", () => {
  const onSave = vi.fn();
  render(<SmartRoomDistribution data={data} ar={false} onSave={onSave} />);
  fireEvent.click(screen.getByRole("button", { name: "1 0 units · 0 guests" }));
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "106,112" } });
  fireEvent.change(screen.getByLabelText("Suite"), { target: { value: "101,109" } });
  fireEvent.click(screen.getByRole("button", { name: "Review distribution" }));
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Save all units" }));
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(onSave.mock.calls[0]?.[0]).toMatchObject({
    op: "distributeRooms",
    buildingId,
    floor: "1",
    groups: [
      { typeId: single, codes: ["106", "112"] },
      { typeId: suite, codes: ["101", "109"] },
    ],
  });
});
it("prevents duplicate localized codes across types in RTL", () => {
  const onSave = vi.fn();
  render(<SmartRoomDistribution data={data} ar onSave={onSave} />);
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "001" } });
  fireEvent.change(screen.getByLabelText("Suite"), { target: { value: "٠٠١" } });
  expect(screen.getByRole("alert")).toHaveTextContent("001");
  expect(screen.getByRole("button", { name: "مراجعة التوزيع" })).toBeDisabled();
  expect(onSave).not.toHaveBeenCalled();
});

it("keeps floor drafts separate when switching floors", () => {
  render(<SmartRoomDistribution data={data} ar={false} onSave={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "G01" } });
  fireEvent.click(screen.getByRole("button", { name: "1 0 units · 0 guests" }));
  expect(screen.getByLabelText("Single")).toHaveValue("");
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "101" } });
  fireEvent.click(screen.getByRole("button", { name: /G 0 units.*Draft/ }));
  expect(screen.getByLabelText("Single")).toHaveValue("G01");
});
