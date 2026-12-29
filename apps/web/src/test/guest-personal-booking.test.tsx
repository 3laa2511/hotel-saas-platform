import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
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
  fireEvent.click(await screen.findByRole("button", { name: "Choose room" }));
  const guest = await screen.findByLabelText("Guest name");
  expect(guest).toHaveValue("Returning guest");
  fireEvent.change(guest, { target: { value: "Other guest" } });
  expect(guest).toHaveValue("Other guest");
  expect(calls).toHaveBeenCalledTimes(2);
});

it("suggests checkout, rejects excessive stays, and invalidates the previous quote", async () => {
  const calls = vi.fn(async () =>
    Response.json({
      currency: "SAR",
      offers: [{ id: "room", name: "Suite", total: 10000 }],
      requests: [],
    }),
  );
  vi.stubGlobal("fetch", calls);
  render(
    <WebBooking ar={false} scope={{ companyId: "company", propertyId: "hotel" }} token="test" />,
  );
  fireEvent.change(screen.getByLabelText("Arrival"), { target: { value: "2030-12-31" } });
  expect(screen.getByLabelText("Departure")).toHaveValue("2031-01-01");
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  fireEvent.click(await screen.findByRole("button", { name: "Choose room" }));
  expect(screen.getByRole("button", { name: "Submit request" })).toBeVisible();
  fireEvent.change(screen.getByLabelText("Departure"), { target: { value: "2031-01-20" } });
  expect(screen.queryByRole("button", { name: "Submit request" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(screen.getByRole("status")).toHaveTextContent("1–14");
  expect(calls).toHaveBeenCalledTimes(2);
});

it("recovers from a failed history request without showing a false empty state", async () => {
  const calls = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ currency: "SAR", offers: [], requests: [] }));
  vi.stubGlobal("fetch", calls);
  render(
    <WebBooking
      ar={false}
      historyOnly
      scope={{ companyId: "company", propertyId: "hotel" }}
      token="test"
    />,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Refresh failed");
  expect(screen.queryByText("No requests at this hotel.")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(await screen.findByText("No requests at this hotel.")).toBeVisible();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("does not let a late history response replace a newer confirmation", async () => {
  let finish!: (r: Response) => void;
  const delayed = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const feed = (status: string) =>
    Response.json({
      currency: "SAR",
      offers: [],
      requests: [
        {
          id: "10559933",
          arrival: "2030-05-02",
          departure: "2030-05-03",
          total: 5000,
          currency: "SAR",
          status,
          reservation: null,
        },
      ],
    });
  const calls = vi.fn().mockReturnValueOnce(delayed).mockResolvedValueOnce(feed("confirmed"));
  vi.stubGlobal("fetch", calls);
  render(
    <WebBooking ar={false} scope={{ companyId: "company", propertyId: "hotel" }} token="test" />,
  );
  fireEvent.change(screen.getByLabelText("Arrival"), { target: { value: "2030-05-02" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(await screen.findByText("confirmed")).toBeVisible();
  await act(async () => {
    finish(feed("pending"));
    await delayed;
  });
  expect(screen.queryByText("pending")).toBeNull();
  expect(screen.getByText("confirmed")).toBeVisible();
});
it("updates departure across month boundaries with one tap", () => {
  render(<WebBooking token="" ar={false} scope={{ companyId: "company", propertyId: "hotel" }} />);
  fireEvent.change(screen.getByLabelText("Arrival"), { target: { value: "2030-01-31" } });
  fireEvent.click(screen.getByRole("button", { name: "3" }));
  expect(screen.getByLabelText("Departure")).toHaveValue("2030-02-03");
});
