import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RoomWorkspace } from "@/components/property/room-workspace";
const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("selects the actual open supply request and assigns its scoped ticket to the employee", async () => {
  const roomId = id(3),
    reservationId = id(4),
    workerId = id(5),
    ticketId = id(6);
  const commandLog: unknown[] = [];
  const payload = {
    roomId,
    bookings: [
      {
        id: reservationId,
        guest: "Isolated guest",
        status: "confirmed",
        arrival: "2026-12-28",
        departure: "2026-12-29",
        inHouse: true,
        grouped: false,
      },
    ],
    workers: [{ id: workerId, name: "Delivery worker", kinds: ["delivery", "other"] }],
    supplyRequests: [{ id: ticketId, reservationId, title: "Tissues", qty: 2, returnable: false }],
    tasks: [],
  };
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      const command = JSON.parse(String(init?.body)).command;
      commandLog.push(command);
      return Response.json(command.op === "room" ? payload : { id: id(7) });
    }),
  );
  render(
    <RoomWorkspace
      scope={{ companyId: id(1), propertyId: id(2) }}
      token="test"
      roomId={roomId}
      ar={false}
      onBook={() => undefined}
      bookAllowed={false}
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Assign task" }));
  fireEvent.change(screen.getByLabelText("Task type"), { target: { value: "delivery" } });
  fireEvent.change(screen.getByLabelText("Assigned employee"), { target: { value: workerId } });
  fireEvent.change(screen.getByLabelText(/Link an accountable supply request/), {
    target: { value: ticketId },
  });
  expect(screen.getByLabelText("Instructions")).toHaveValue("Tissues × 2");
  fireEvent.click(screen.getByRole("button", { name: "Send task to employee" }));
  await waitFor(() =>
    expect(commandLog).toContainEqual(
      expect.objectContaining({
        op: "assign",
        roomId,
        reservationId,
        workerId,
        ticketId,
        kind: "delivery",
        instruction: "Tissues × 2",
      }),
    ),
  );
  await screen.findByText("Action recorded");
});
