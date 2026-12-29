import { expect, it, vi, afterEach } from "vitest";
import { render, fireEvent, screen, cleanup } from "@testing-library/react";
import { Market } from "@/components/customer/market";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("limits guest comparison to three hotels and allows swapping them", async () => {
  const hotels = Array.from({ length: 4 }, (_, i) => ({
    companyId: crypto.randomUUID(),
    propertyId: crypto.randomUUID(),
    name: "Hotel " + i,
    currency: "SAR",
    deals: [],
  }));
  vi.stubGlobal("fetch", async () => Response.json(hotels));
  render(<Market ar={false} />);
  const boxes = await screen.findAllByLabelText("Add to comparison");
  for (const box of boxes.slice(0, 3)) fireEvent.click(box);
  expect(boxes[3]).toBeDisabled();
  expect(screen.getAllByText("No published deals")).toHaveLength(3);
  fireEvent.click(screen.getByRole("button", { name: "Remove Hotel 0" }));
  expect(boxes[3]).toBeEnabled();
});
