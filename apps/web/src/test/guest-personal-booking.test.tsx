import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { WebBooking } from "@/components/customer/web-booking";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("prefills a new request from the guest profile and permits a different name without editing the profile", async () => {
  const calls = vi.fn(async () =>
    Response.json({
      currency: "SAR",
      offers: [{ id: "type", name: "Suite", total: 5000 }],
      requests: [],
    }),
  );
  vi.stubGlobal("fetch", calls);
  render(
    <WebBooking
      ar={false}
      scope={{ companyId: "company", propertyId: "hotel" }}
      token="test"
      savedName="Returning guest"
    />,
  );
  fireEvent.change(screen.getByLabelText("Arrival"), { target: { value: "2030-05-02" } });
  fireEvent.change(screen.getByLabelText("Departure"), { target: { value: "2030-05-04" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  const guest = await screen.findByLabelText("Guest name");
  expect(guest).toHaveValue("Returning guest");
  fireEvent.change(guest, { target: { value: "Other guest" } });
  expect(guest).toHaveValue("Other guest");
  expect(calls).toHaveBeenCalledTimes(2);
});
