import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { SupplierIntakePage } from "@/components/property/supplier-intake-page";
import { MESSAGES } from "@/i18n/config";
import { directory } from "@/services/live-workspace";
import { readSuppliers, saveSupplier } from "@/services/supplier-intake";

const session = vi.hoisted(() => ({
  token: "session-a" as string | null,
  selected: "",
  busy: false,
  session: null,
  setToken: vi.fn(),
  setChoices: vi.fn(),
  setSelected: vi.fn(),
  setManager: vi.fn(),
  setSession: vi.fn(),
  setBusy: vi.fn(),
  setNotice: vi.fn(),
}));
vi.mock("@/providers/workforce-session-provider", () => ({
  useWorkforceSession: () => session,
}));
vi.mock("@/providers/preferences-provider", async () => {
  const { MESSAGES } = await import("@/i18n/config");
  return {
    usePreferences: () => ({ t: MESSAGES.en, toggleLocale: vi.fn(), locale: "en" }),
  };
});
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/property/workforce-push-settings", () => ({
  disableWorkforceDevicePush: vi.fn(),
}));
vi.mock("@/services/live-workspace", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/live-workspace")>()),
  directory: vi.fn(),
}));
vi.mock("@/services/supplier-intake", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/supplier-intake")>()),
  readSuppliers: vi.fn(),
  saveSupplier: vi.fn(),
}));

const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const scope = { companyId: id(1), propertyId: id(2) };
const hotel = {
  company_id: scope.companyId,
  property_id: scope.propertyId,
  company_name: "Company A",
  property_name: "Hotel A",
  property_code: "H-A",
  can_intake: true,
  can_master: false,
  can_manage: false,
  can_self: false,
};
const register = {
  ...scope,
  count: 1,
  items: [
    {
      id: id(3),
      business_name: "Private supplier A",
      category: "Linen",
      contact: "private@example.test",
      status: "pending" as const,
      submitted_at: "2026-12-18T00:00:00Z",
      reviewed_at: null,
      review_reason: null,
      can_review: false,
    },
  ],
};
const m = MESSAGES.en.suppliers;
const button = (name: string) => screen.getByRole("button", { name });
async function open() {
  vi.mocked(directory).mockResolvedValue({ count: 1, items: [hotel] });
  vi.mocked(readSuppliers).mockResolvedValue(register);
  const view = render(<SupplierIntakePage />);
  fireEvent.click(await screen.findByRole("button", { name: m.load }));
  await screen.findByText("Private supplier A");
  return view;
}
function fillSubmission(name: string) {
  for (const [label, value] of [
    [m.name, name],
    [m.category, "Laundry"],
    [m.contact, "qa@example.test"],
  ] as const) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(button(m.submit));
}
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  session.token = "session-a";
});

describe("supplier register session and retry boundaries", () => {
  it("never renders the previous session's register or hotel directory", async () => {
    const view = await open();
    vi.mocked(directory).mockResolvedValue({ count: 1, items: [hotel] });
    session.token = "session-b";
    view.rerender(<SupplierIntakePage />);
    expect(screen.queryByText("Private supplier A")).toBeNull();
    await screen.findByRole("button", { name: m.load });
    expect(screen.queryByText("Private supplier A")).toBeNull();
    vi.mocked(readSuppliers).mockResolvedValue({ ...scope, items: [], count: 0 });
    fireEvent.click(button(m.load));
    await screen.findByText(m.empty);
    expect(vi.mocked(readSuppliers).mock.calls.at(-1)?.[0]).toBe("session-b");
  });

  it("reuses an unconfirmed submission's key, then clears it after a receipt", async () => {
    await open();
    vi.mocked(saveSupplier)
      .mockRejectedValueOnce(new Error("unknown result"))
      .mockResolvedValue(id(4));
    fillSubmission("Synthetic Linen");
    await screen.findByText(m.unknown);
    fireEvent.click(button(m.load));
    await screen.findByText("Private supplier A");
    fillSubmission("Synthetic Linen");
    await screen.findByText(m.saved);
    const first = vi.mocked(saveSupplier).mock.calls[0]?.[1];
    expect(first).toEqual(vi.mocked(saveSupplier).mock.calls[1]?.[1]);
    fillSubmission("Synthetic Linen");
    expect(vi.mocked(saveSupplier).mock.calls[2]?.[1].requestId).not.toBe(first?.requestId);
    await screen.findByText(m.saved);
  });

  it("never reuses a key for a changed command", async () => {
    await open();
    vi.mocked(saveSupplier)
      .mockRejectedValueOnce(new Error("unknown result"))
      .mockResolvedValue(id(4));
    fillSubmission("Synthetic Linen");
    await screen.findByText(m.unknown);
    fireEvent.click(button(m.load));
    await screen.findByText("Private supplier A");
    fillSubmission("Different Supplier");
    await screen.findByText(m.saved);
    const calls = vi.mocked(saveSupplier).mock.calls;
    expect(calls[0]?.[1].requestId).not.toBe(calls[1]?.[1].requestId);
  });
});
