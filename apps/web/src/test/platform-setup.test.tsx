import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { PlatformSetup } from "@/components/property/platform-setup";
import { setupCommand } from "@/lib/platform-setup";
const companyId = "00000000-0000-4000-8000-000000000125";
const propertyId = "00000000-0000-4000-8000-000000000126";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function start() {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const calls: Record<string, string>[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      calls.push(body);
      return Response.json(
        body.action === "setupOptions"
          ? { companies: [] }
          : { companyId, propertyId: body.action === "setupCompany" ? null : propertyId },
      );
    }),
  );
  const onCreated = vi.fn();
  render(<PlatformSetup token="token" ar={true} empty={true} onCreated={onCreated} />);
  return { onCreated, calls };
}
function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
it("opens the standalone hotel only after the server confirms its ID", async () => {
  const { calls, onCreated } = start();
  await screen.findByText("فندق مستقل");
  fill("اسم الفندق", "فندقي");
  fill("الكود بالإنجليزية", "HOTEL1");
  fireEvent.click(screen.getByText("إنشاء الفندق وفتح مساحة العمل"));
  await waitFor(() => expect(onCreated).toHaveBeenCalledWith(propertyId));
  expect(calls[1]).toEqual({
    action: "setupStandalone",
    name: "فندقي",
    code: "hotel1",
    currency: "SAR",
    zone: "Asia/Riyadh",
  });
});
it("selects the new company and continues to hotel setup without another email", async () => {
  const { calls, onCreated } = start();
  fireEvent.click(await screen.findByText("شركة جديدة"));
  fill("اسم الشركة", "شركتي");
  fill("الكود بالإنجليزية", "group1");
  fireEvent.click(screen.getByText("إنشاء الشركة وإضافة فندق"));
  await screen.findByText("اسم الفندق");
  expect(onCreated).not.toHaveBeenCalled();
  fill("اسم الفندق", "الفندق");
  fill("الكود بالإنجليزية", "unit1");
  fireEvent.click(screen.getByText("إنشاء الفندق وفتح مساحة العمل"));
  await waitFor(() => expect(onCreated).toHaveBeenCalledWith(propertyId));
  expect(calls[2]).toMatchObject({ action: "setupHotel", companyId });
});
it("does not allow an actor override", () => {
  expect(
    setupCommand.safeParse({
      action: "setupCompany",
      name: "company",
      code: "co",
      userId: propertyId,
    }).success,
  ).toBe(false);
});
