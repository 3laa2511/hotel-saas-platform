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
  fireEvent.click(screen.getByRole("button", { name: "1 0 rooms" }));
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "106,112" } });
  fireEvent.change(screen.getByLabelText("Another room type"), { target: { value: suite } });
  fireEvent.click(screen.getByRole("button", { name: "Add type to distribution" }));
  fireEvent.change(screen.getByLabelText("Suite"), { target: { value: "101,109" } });
  fireEvent.click(screen.getByRole("button", { name: "Review & add rooms" }));
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirm room creation" }));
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
  fireEvent.change(screen.getByLabelText("نوع آخر"), { target: { value: suite } });
  fireEvent.click(screen.getByRole("button", { name: "إضافة نوع للتوزيع" }));
  fireEvent.change(screen.getByLabelText("Suite"), { target: { value: "٠٠١" } });
  expect(screen.getByRole("alert")).toHaveTextContent("001");
  expect(screen.getByRole("button", { name: "مراجعة وإضافة الغرف" })).toBeDisabled();
  expect(onSave).not.toHaveBeenCalled();
});

it("keeps floor drafts separate when switching floors", () => {
  render(<SmartRoomDistribution data={data} ar={false} onSave={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "G01" } });
  fireEvent.click(screen.getByRole("button", { name: "1 0 rooms" }));
  expect(screen.getByLabelText("Single")).toHaveValue("");
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "101" } });
  fireEvent.click(screen.getByRole("button", { name: /G 0 rooms.*Draft/ }));
  expect(screen.getByLabelText("Single")).toHaveValue("G01");
});

it("prioritizes room entry, separates secondary tools and confirms 49 rooms in one request", () => {
  const onSave = vi.fn();
  render(<SmartRoomDistribution data={data} ar={false} onSave={onSave} />);
  const review = screen.getByRole("button", { name: "Review & add rooms" });
  expect(review).toBeDisabled();
  expect(screen.getByLabelText("Single")).toBeVisible();
  expect(
    screen.getByText("Import this floor or paste from Excel").closest("details"),
  ).not.toHaveAttribute("open");
  expect(screen.queryByLabelText("Search room number")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "001-049" } });
  expect(review).toBeEnabled();
  fireEvent.click(review);
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByText("001", { exact: true })).toBeVisible();
  expect(screen.getByText("049", { exact: true })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Back to edit" }));
  expect(screen.queryByRole("button", { name: "Confirm room creation" })).not.toBeInTheDocument();
  fireEvent.click(review);
  fireEvent.click(screen.getByRole("button", { name: "Confirm room creation" }));
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(onSave.mock.calls[0]?.[0].groups[0].codes).toHaveLength(49);
  expect(onSave.mock.calls[0]?.[0].groups[0].codes[0]).toBe("001");
  expect(onSave.mock.calls[0]?.[0].groups[0].codes[48]).toBe("049");
});
it("switches between addition and the room board without losing the draft", () => {
  render(<SmartRoomDistribution data={data} ar={false} onSave={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Single"), { target: { value: "G01" } });
  fireEvent.click(screen.getByRole("button", { name: "Registered rooms (0)" }));
  expect(screen.queryByLabelText("Single")).not.toBeInTheDocument();
  expect(screen.getByText("No rooms registered yet. Choose Add rooms.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Add rooms", exact: true }));
  expect(screen.getByLabelText("Single")).toHaveValue("G01");
});
