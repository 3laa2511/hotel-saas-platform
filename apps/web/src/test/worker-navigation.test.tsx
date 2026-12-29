import { it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act, cleanup } from "@testing-library/react";
import { RoomTaskInbox } from "@/components/property/room-workspace";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const id = "20000000-1111-4111-8222-333333333333";
const job = {
  id,
  room: "101",
  instruction: "Fresh linen",
  worker: "Worker",
  sender: "Desk",
  kind: "delivery",
  version: 1,
  assignedAt: "2030-01-01T12:00:00Z",
  status: "assigned",
  startedAt: null,
  completedAt: null,
  cancelledAt: null,
};
const scope = { companyId: id, propertyId: id };
it.each([
  ["ar", "بحث في المهام"],
  ["en", "Search tasks"],
  ["hi", "कार्य खोजें"],
  ["bn", "কাজ খুঁজুন"],
])("filters worker tasks in %s with local digits", async (language, label) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ tasks: [job] })),
  );
  render(<RoomTaskInbox scope={scope} token="test" ar={language === "ar"} language={language} />);
  const search = await screen.findByLabelText(label);
  fireEvent.change(search, { target: { value: "١٠٢" } });
  expect(screen.queryByText(job.instruction)).toBeNull();
  fireEvent.change(search, { target: { value: "١٠١" } });
  expect(screen.getByText(job.instruction)).toBeVisible();
});
it("keeps the latest worker action when a prior poll finishes later", async () => {
  let resolve!: (value: Response) => void;
  const slow = new Promise<Response>((done) => {
    resolve = done;
  });
  const calls = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ tasks: [job] }))
    .mockReturnValueOnce(slow)
    .mockResolvedValueOnce(Response.json({ id }))
    .mockResolvedValueOnce(
      Response.json({ tasks: [{ ...job, status: "inProgress", version: 2 }] }),
    );
  vi.stubGlobal("fetch", calls);
  render(<RoomTaskInbox scope={scope} token="test" ar={false} />);
  const start = await screen.findByRole("button", { name: "Arrived / start" });
  fireEvent(document, new Event("visibilitychange"));
  expect(calls).toHaveBeenCalledTimes(2);
  fireEvent.click(start);
  expect(await screen.findByRole("button", { name: "Complete" })).toBeVisible();
  await act(async () => {
    resolve(Response.json({ tasks: [job] }));
    await slow;
  });
  expect(screen.getByRole("button", { name: "Complete" })).toBeVisible();
});
