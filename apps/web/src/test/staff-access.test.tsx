import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StaffAccessConsole } from "@/components/property/staff-access-console";
import { handleWorkforceRequest } from "@/server/identity.server";
import { MESSAGES } from "@/i18n/config";

const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const scope = { companyId: id(1), propertyId: id(2) };
const start = "2026-12-14T09:00:00.123456+00:00",
  end = "2027-01-15T09:00:00+00:00";
const departments = [
  { id: id(6), code: "frontOffice", role: "frontDesk", name: "Reception" },
  { id: id(7), code: "housekeeping", role: "housekeeping", name: "Floors" },
];
const worker = {
  user_id: id(4),
  department_id: id(6),
  role: "frontDesk",
  display_name: "Employee A",
  starts_at: start,
  ends_at: end,
  revoked_at: null,
};
const catalog = {
  timeZone: "Asia/Riyadh",
  departments,
  grants: [worker],
  invites: [],
  transfers: [],
};
const event = {
  request_id: id(10),
  worker_id: id(4),
  worker_name: "Employee A",
  actor_id: id(3),
  actor_name: "Manager M",
  source_department: id(6),
  source_role: "frontDesk",
  target_department: id(7),
  target_role: "housekeeping",
  reason: "Room coverage",
  occurred_at: start,
  access_ends_at: end,
};
const transfer = {
  ...scope,
  action: "staffTransfer",
  requestId: id(10),
  workerId: id(4),
  sourceDepartmentId: id(6),
  sourceRole: "frontDesk",
  expectedStart: start,
  targetDepartmentId: id(7),
  targetRole: "housekeeping",
  reason: event.reason,
};
const moved = {
  ...catalog,
  grants: [
    { ...worker, revoked_at: start },
    { ...worker, role: "housekeeping", department_id: id(7) },
  ],
  transfers: [event],
};
const m = MESSAGES.en.staffAccess;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const fill = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function open(initial: unknown = catalog) {
  const api = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(initial));
  vi.stubGlobal("fetch", api);
  const onExpired = vi.fn();
  render(
    <StaffAccessConsole scope={scope} token="test-session" ar={false} onExpired={onExpired} />,
  );
  click(m.load);
  await screen.findByRole("button", { name: m.refresh });
  return { api, onExpired };
}

function startTransfer() {
  click(m.transfer);
  fill(m.destination, id(7));
  fill(m.transferReason, " Room coverage ");
  fireEvent.click(screen.getByLabelText(m.confirmTransfer));
}

describe("manager access controls", () => {
  it("reuses the request ID after an unknown result, keeps precision and shows the updated history", async () => {
    const { api } = await open();
    api
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(Response.json({ id: id(4) }))
      .mockResolvedValueOnce(Response.json(moved));
    startTransfer();
    click(m.save);
    await screen.findByText(m.unknown);
    click(m.save);
    await screen.findByText(m.saved);
    const sent = api.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
    expect(sent[1]).toEqual({ ...transfer, requestId: expect.any(String) });
    expect(sent[1]).toEqual(sent[2]);
    expect(sent[3]).toEqual({ ...scope, action: "accessCatalog" });
    expect(screen.queryByText(/Reception ·/)).toBeNull();
    expect(screen.getByText(/Floors ·/)).toBeVisible();
    click(/Transfer history/);
    expect(screen.getByText(event.actor_name)).toBeVisible();
    expect(screen.getByText(event.reason)).toBeVisible();
    expect(screen.getByText("Asia/Riyadh")).toBeVisible();
    expect(screen.getAllByText(/12:00 PM/).map((node) => node.getAttribute("datetime"))).toEqual([
      start,
      end,
    ]);
    fill(m.search, "Reception");
    expect(screen.getByText(event.reason)).toBeVisible();
    fill(m.search, "other");
    expect(screen.getByText(m.noResults)).toBeVisible();
  });
  it("retains the source on conflict and hides stale controls if reloading a confirmed move fails", async () => {
    const { api } = await open();
    api
      .mockResolvedValueOnce(new Response(null, { status: 409 }))
      .mockResolvedValueOnce(Response.json({ id: id(4) }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    startTransfer();
    click(m.save);
    await screen.findByText(m.conflict);
    expect(screen.getByText(/Reception ·/)).toBeVisible();
    click(m.save);
    await screen.findByText(m.savedStale);
    expect(screen.queryByText("Employee A")).toBeNull();
    expect(screen.queryByRole("button", { name: m.save })).toBeNull();
    expect(screen.getByRole("button", { name: m.load })).toBeEnabled();
  });
  it("keeps multi-role workers out of single-role transfers and separates departure from revocation", async () => {
    const { api } = await open({ ...catalog, grants: [worker, moved.grants[1]] });
    expect(screen.queryByRole("button", { name: m.transfer })).toBeNull();
    expect(screen.getAllByRole("button", { name: m.revoke })).toHaveLength(2);
    click(m.depart);
    fill(m.reason, "End of assignment");
    fireEvent.click(screen.getByLabelText(m.confirmDepart));
    api
      .mockResolvedValueOnce(Response.json({ id: id(4) }))
      .mockResolvedValueOnce(Response.json({ ...catalog, grants: [] }));
    click(m.save);
    await screen.findByText(m.saved);
    expect(JSON.parse(String(api.mock.calls[1]?.[1]?.body))).toEqual({
      ...scope,
      action: "staffDepart",
      workerId: id(4),
      reason: "End of assignment",
      requestId: expect.any(String),
    });
    expect(screen.getByText(m.noResults)).toBeVisible();
  });
  it("does not reuse confirmation for a different destination or submit whitespace", async () => {
    const { api } = await open({
      ...catalog,
      departments: [
        ...departments,
        { id: id(8), code: "guestRelations", role: "guestRelations", name: "Lobby" },
      ],
    });
    startTransfer();
    fill(m.destination, id(8));
    expect(screen.getByLabelText(m.confirmTransfer)).not.toBeChecked();
    fireEvent.click(screen.getByLabelText(m.confirmTransfer));
    fill(m.transferReason, "   ");
    click(m.save);
    expect(screen.getByText(m.required)).toBeVisible();
    expect(api).toHaveBeenCalledTimes(1);
  });
  it("distinguishes role revocation from departure and filters the revoked row", async () => {
    const { api } = await open();
    api
      .mockResolvedValueOnce(Response.json({ id: worker.user_id }))
      .mockResolvedValueOnce(
        Response.json({ ...catalog, grants: [{ ...worker, revoked_at: start }] }),
      );
    click(m.revoke);
    fill(m.reason, "End of cover");
    fireEvent.click(screen.getByLabelText(m.confirmRevoke));
    click(m.save);
    await screen.findByText(m.saved);
    expect(JSON.parse(String(api.mock.calls[1]?.[1]?.body))).toEqual({
      ...scope,
      action: "grantRevoke",
      departmentId: worker.department_id,
      role: worker.role,
      workerId: worker.user_id,
      reason: "End of cover",
      requestId: expect.any(String),
    });
    expect(screen.getByText(m.noResults)).toBeVisible();
    fill(m.filter, "revoked");
    expect(screen.getByText("Employee A")).toBeVisible();
    expect(screen.queryByRole("button", { name: m.depart })).toBeNull();
  });

  it("keeps the one-time code out of the list and clears it when the invitation is revoked", async () => {
    const { api } = await open();
    const invitation = {
      id: id(11),
      recipient_email: "worker@example.test",
      assigned_role: "frontDesk",
      department_id: id(6),
      issued_at: start,
      expires_at: end,
      status: "pending",
    };
    const token = "3".repeat(64);
    api
      .mockResolvedValueOnce(Response.json({ invitationId: id(11), token, expiresAt: end }))
      .mockResolvedValueOnce(Response.json({ ...catalog, invites: [invitation] }))
      .mockResolvedValueOnce(Response.json({ ok: true }))
      .mockResolvedValueOnce(
        Response.json({ ...catalog, invites: [{ ...invitation, status: "revoked" }] }),
      );
    click(/^Invitations/);
    fill(m.department, invitation.department_id);
    fill(m.email, invitation.recipient_email);
    click(m.issue);
    await screen.findByText(token);
    expect(screen.getByRole("button", { name: m.issue })).toBeDisabled();
    click(m.revokeInvite);
    await waitFor(() => expect(screen.queryByText(token)).toBeNull());
    expect(screen.queryByRole("button", { name: m.revokeInvite })).toBeNull();
    expect(JSON.parse(String(api.mock.calls[3]?.[1]?.body))).toEqual({
      ...scope,
      action: "inviteRevoke",
      invitationId: invitation.id,
    });
  });

  it("removes confidential data after authentication expires", async () => {
    const { api, onExpired } = await open();
    api.mockResolvedValueOnce(new Response(null, { status: 401 }));
    click(m.refresh);
    await waitFor(() => expect(onExpired).toHaveBeenCalledOnce());
    expect(screen.queryByText("Employee A")).toBeNull();
  });
});

describe("staff access API", () => {
  const request = (body: unknown) =>
    new Request("https://hotel.example/api/reservation/workforce", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer abc.def.ghi" },
      body: JSON.stringify(body),
    });
  const config = { url: "https://hoteltest.supabase.co", publishableKey: "sb_publishable_test" };
  const load = async (value: unknown) => {
    const provider = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ id: id(3), is_anonymous: false }))
      .mockResolvedValueOnce(Response.json(true))
      .mockResolvedValueOnce(Response.json(value));
    return handleWorkforceRequest(request({ ...scope, action: "accessCatalog" }), config, provider);
  };
  it("preserves the history and expiry, strips extra fields, rejects contradictory or duplicate results", async () => {
    const response = await load({ ...moved, transfers: [{ ...event, secret: "invalid" }] });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual(moved);
    for (const invalid of [
      { transfers: [event, event] },
      { grants: [worker, worker] },
      { grants: [{ ...worker, ends_at: "invalid" }] },
      { transfers: [{ ...event, actor_id: event.worker_id }] },
      { transfers: [{ ...event, target_department: event.source_department }] },
    ])
      expect((await load({ ...catalog, ...invalid })).status).toBe(503);
  });
  it("rejects same department transfers before contacting the provider", async () => {
    const provider = vi.fn<typeof fetch>();
    const r = await handleWorkforceRequest(
      request({ ...transfer, targetDepartmentId: transfer.sourceDepartmentId }),
      config,
      provider,
    );
    expect(r.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });
});
