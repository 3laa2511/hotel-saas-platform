import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SmartHotelWorkspace } from "@/components/property/smart-hotel-workspace";
import { deskCatalog } from "@/lib/room-desk";
const a = "00000000-0000-4000-8000-000000000001",
  b = "00000000-0000-4000-8000-000000000002",
  t = "00000000-0000-4000-8000-000000000003";
const data = deskCatalog.parse({
  today: "2026-12-31",
  currency: "EGP",
  manage: true,
  smartWorkspace: true,
  pricing: false,
  buildings: [
    { id: a, name: "Main", floors: ["G", "1"] },
    { id: b, name: "Annex", floors: ["2"] },
  ],
  types: [{ id: t, name: "Suite", code: "S", capacity: 4 }],
  rooms: [],
  rates: [],
  reservations: [],
});
it("previews imports across buildings, blocks invalid rows and submits a single batch", () => {
  const onSave = vi.fn();
  render(<SmartHotelWorkspace data={data} ar={false} onSave={onSave} />);
  fireEvent.click(screen.getByRole("button", { name: "Hotel import" }));
  fireEvent.change(screen.getByLabelText("Hotel data"), {
    target: { value: "building,floor,room,type\nMain,G,001,Suite\nAnnex,2,001,Suite" },
  });
  expect(screen.getByRole("button", { name: "Review hotel import" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Hotel data"), {
    target: { value: "building,floor,room,type\nMain,G,001,Suite\nAnnex,2,VIP-01,Suite" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Review hotel import" }));
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Commit entire import" }));
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      op: "distributeHotel",
      items: [
        expect.objectContaining({ buildingId: a, code: "001" }),
        expect.objectContaining({ buildingId: b, code: "VIP-01" }),
      ],
    }),
  );
});
