import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EmployeeRecords } from "@/components/property/employee-records";
import { employeeRecordCommand } from "@/lib/room-work";

const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const scope = { companyId: id(1), propertyId: id(2) };
const worker = {
  id: id(3),
  name: "Service worker",
  monthlyMinor: 220000,
  version: 1,
  active: true,
  departureBlocker: null,
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("employee profile offboarding", () => {
  it("requires confirmation and reason; retains inactive salary and supports filtering", async () => {
    const commands: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
        const body = JSON.parse(String(init?.body));
        commands.push(body.command);
        const departed = body.command.op === "deactivate";
        return Response.json({
          currency: "SAR",
          items: [departed ? { ...worker, active: false, departureBlocker: "inactive" } : worker],
        });
      }),
    );
    render(<EmployeeRecords scope={scope} token="test" ar={false} />);
    fireEvent.click(await screen.findByRole("button", { name: /Service worker/ }));
    fireEvent.click(screen.getByRole("button", { name: "Disable hotel access" }));
    expect(commands).toHaveLength(1);
    const confirm = screen.getByRole("button", { name: "Confirm deactivation" });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "Employment ended" } });
    fireEvent.click(confirm);
    await screen.findByText("Employee access in this hotel disabled; records retained.");
    await waitFor(() => expect(commands).toHaveLength(2));
    expect(commands[1]).toMatchObject({
      op: "deactivate",
      workerId: worker.id,
      reason: "Employment ended",
    });
    expect(screen.queryByRole("button", { name: "Disable hotel access" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^0 Active$/ }));
    expect(screen.queryByRole("button", { name: /Service worker/ })).not.toBeInTheDocument();
  });
  it("shows the operational blocker instead of an unsafe action", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json({ currency: "SAR", items: [{ ...worker, departureBlocker: "drawer" }] }),
        ),
    );
    render(<EmployeeRecords scope={scope} token="test" ar={false} />);
    fireEvent.click(await screen.findByRole("button", { name: /Service worker/ }));
    expect(screen.getByText("Close the cashier shift first.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Disable hotel access" })).not.toBeInTheDocument();
  });
  it("rejects client-supplied global access changes", () => {
    const command = {
      op: "deactivate",
      workerId: worker.id,
      requestId: id(4),
      reason: "Departure",
    };
    expect(employeeRecordCommand.safeParse(command).success).toBe(true);
    expect(employeeRecordCommand.safeParse({ ...command, allHotels: true }).success).toBe(false);
    expect(employeeRecordCommand.safeParse({ ...command, reason: " " }).success).toBe(false);
  });
});
