import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CopyFloor } from "@/components/property/copy-floor";
import { deskCatalog } from "@/lib/room-desk";
const a = "00000000-0000-4000-8000-000000000001",
  ty = "00000000-0000-4000-8000-000000000003";
const data = deskCatalog.parse({
  today: "2026-12-31",
  currency: "EGP",
  manage: true,
  pricing: false,
  buildings: [{ id: a, name: "Main", floors: ["1", "2"] }],
  types: [{ id: ty, name: "Suite", code: "S", capacity: 4 }],
  rooms: [
    {
      id: "00000000-0000-4000-8000-000000000004",
      code: "001",
      type: "Suite",
      typeId: ty,
      buildingId: a,
      building: "Main",
      floor: "1",
      capacity: 3,
      beds: 2,
      kind: "suite",
      state: "ready",
    },
  ],
  rates: [],
  reservations: [],
});
it("requires new unique room codes before copying a floor", () => {
  const onSave = vi.fn();
  render(<CopyFloor data={data} ar={false} onSave={onSave} />);
  fireEvent.change(screen.getByLabelText("Source floor"), {
    target: { value: JSON.stringify([a, "1"]) },
  });
  fireEvent.change(screen.getByLabelText("Destination floor"), {
    target: { value: JSON.stringify([a, "2"]) },
  });
  fireEvent.change(screen.getByLabelText("New number for 001"), { target: { value: "001" } });
  expect(screen.getByRole("button", { name: "Review floor copy (1)" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("New number for 001"), { target: { value: "0201" } });
  fireEvent.click(screen.getByRole("button", { name: "Review floor copy (1)" }));
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Commit floor copy" }));
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      op: "distributeHotel",
      items: [
        expect.objectContaining({ floor: "2", code: "0201", capacity: 3, beds: 2, kind: "suite" }),
      ],
    }),
  );
});
