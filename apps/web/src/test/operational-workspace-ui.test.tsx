import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { HousekeepingReadinessConsole } from "@/components/property/housekeeping-readiness-console";
import { CleaningTasksConsole } from "@/components/property/cleaning-tasks-console";
import { LiveOperations } from "@/components/property/live-operations";

vi.mock("@/components/property/cleaning-alerts", () => ({ CleaningAlerts: () => null }));
const id = (n: number) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const scope = { companyId: id(1), propertyId: id(2) };
const token = "test.session.token";
const room = {
  room_id: id(3), room_code: "106", inventory_status: "active", state: "cleaned",
  version: 7, changed_at: "2026-12-14T10:00:00Z", occupied: false,
  urgent_maintenance: false, priority: 3,
};
const roomList = { items: [room, { ...room, room_id: id(4), room_code: "107", occupied: true }], canEdit: true, canInspect: true, roomCount: 2 };
function payload(call: unknown[]) {
  return JSON.parse(String((call[1] as RequestInit).body)) as {action?: string; expectedVersion?: number; roomId?: string; target?: string; requestId?: string; lead?: string};
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("live hotel operations workspace", () => {
  it("shows readiness cards and keeps mutations in a confirmed, versioned room drawer", async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      return Response.json(body.action === "record" ? { eventId: id(9) } : roomList);
    });
    vi.stubGlobal("fetch", fetcher);
    render(<HousekeepingReadinessConsole scope={scope} token={token} ar={false} />);
    const card = await screen.findByRole("button", { name: /106/ });
    expect(screen.queryByLabelText("New status")).not.toBeInTheDocument();
    fireEvent.click(card);
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("New status"), { target: { value: "ready" } });
    fireEvent.change(within(dialog).getByLabelText("Update reason or inspection result"), { target: { value: "Checked" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Review update" }));
    expect(fetcher.mock.calls.some(call => payload(call).action === "record")).toBe(false);
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm status" }));
    await waitFor(() => expect(fetcher.mock.calls.some(call => {
      const body = payload(call);
      return body.action === "record" && body.expectedVersion === 7 && body.roomId === id(3) && body.target === "ready" && typeof body.requestId === "string";
    })).toBe(true));
  });

  it("does not expose readiness edits for occupied rooms, even for inspectors", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockImplementation(async () => Response.json(roomList)));
    render(<HousekeepingReadinessConsole scope={scope} token={token} ar={false} />);
    fireEvent.click(await screen.findByRole("button", { name: /107/ }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Physically occupied")).toBeInTheDocument();
    expect(within(dialog).queryByLabelText("New status")).not.toBeInTheDocument();
  });

  it("assigns a real candidate from the manager board through the unchanged team endpoint", async () => {
    const worker = id(5);
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (url) => Response.json(
      String(url).endsWith("operational-teams") ? { id: id(9) } : {
        items: [], workers: [worker], workerLabels: [{ id: worker, name: "Test employee" }],
        candidates: [{ room_id: id(3), room_code: "106", readiness_state: "dirty" }],
        canAssign: true, taskCount: 0,
      },
    ));
    vi.stubGlobal("fetch", fetcher);
    render(<CleaningTasksConsole scope={scope} token={token} ar={false} />);
    fireEvent.click(await screen.findByRole("button", { name: /106.*Review assignment/ }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Eligible employee (ID)"), { target: { value: worker } });
    fireEvent.change(within(dialog).getByLabelText("Assignment reason"), { target: { value: "Prepare room" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Review assignment" }));
    expect(fetcher.mock.calls.some(call => payload(call).action === "teamAssign")).toBe(false);
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm" }));
    await waitFor(() => expect(fetcher.mock.calls.some(call =>
      String(call[0]).endsWith("operational-teams") &&
      payload(call).action === "teamAssign" && payload(call).expectedVersion === 0 &&
      payload(call).roomId === id(3) && payload(call).lead === worker,
    )).toBe(true));
  });

  it("front-desk-only users see readiness, not cleaning management or workforce tabs", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockImplementation(async (url) => Response.json(
      String(url).endsWith("/api/workspace") ? {
        ...scope, cleaning: false, cleaningManager: false, maintenanceManager: false,
        technician: false, frontDesk: true, workforceManager: false, workforceSelf: false,
      } : { ...roomList, canInspect: false, canEdit: false },
    )));
    render(<LiveOperations scope={scope} token={token} ar={false} onExpired={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Housekeeping & readiness" }));
    expect(await screen.findByRole("tab", { name: "Room readiness" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Cleaning tasks" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Staff distribution" })).not.toBeInTheDocument();
  });
});

describe("room register and allocation calendar", () => {
  it("keeps room management actions in the selected room only, and uses the catalog for the calendar", async () => {
    const { RoomDesk } = await import("@/components/property/room-desk");
    const catalog = {
      today: "2026-12-26", currency: "SAR", manage: true, pricing: false,
      buildings: [{ id: id(10), name: "Main", floors: ["1"] }],
      types: [{ id: id(11), name: "Double", code: "DBL", capacity: 2 }],
      rooms: [
        { id: id(3), code: "106", type: "Double", capacity: 2, building: "Main", floor: "1", state: "ready", nights: ["2026-12-26"], paused: false, revision: 7 },
        { id: id(4), code: "107", type: "Double", capacity: 2, building: "Main", floor: "1", state: "dirty", nights: [], paused: false, revision: 8 },
      ],
      rates: [], reservations: [],
    };
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockImplementation(async () => Response.json(catalog)));
    render(<RoomDesk scope={scope} token={token} ar={false} owner={false} expire={() => {}} navigate={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: /106.*Room details/ }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: /Room details.*106/ })).toBeInTheDocument();
    expect(within(dialog).getByText("Edit", { exact: true })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Room allocation calendar" }));
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("Reserved")).toBeInTheDocument();
  });
});

describe("compact operational workspaces", () => {
  it("mounts only the selected allowed panel", async () => {
    const { WorkspaceTabs }=await import("@/components/common/workspace-tabs");
    render(<WorkspaceTabs ar={false} label="Test workspaces" panels={[
      {id:"first",label:"First",content:<p>First panel</p>},
      {id:"second",label:"Second",content:<p>Second panel</p>},
      {id:"restricted",label:"Restricted",allowed:false,content:<p>Private panel</p>},
    ]}/>);
    expect(screen.getByText("First panel")).toBeVisible();
    expect(screen.queryByText("Second panel")).not.toBeInTheDocument();
    expect(screen.queryByRole("tab",{name:"Restricted"})).not.toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("tab",{name:"Second"}),{button:0,ctrlKey:false});
    await waitFor(()=>expect(screen.getByText("Second panel")).toBeVisible());
    expect(screen.queryByText("First panel")).not.toBeInTheDocument();
  });
  it("does not submit check-in from the card before reviewing the actual booking in its drawer", async () => {
    const { FrontOfficeConsole }=await import("@/components/property/front-office-console");
    const item={reservation_id:id(15),allocation_id:id(16),room_id:id(3),room_code:"106",guest_name:"Test guest",arrival:"2026-12-26",departure:"2026-12-27",status:"arrivalDue",checked_in_at:null,checked_out_at:null,priority:1,pending_date_request:false};
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async (_url, init)=>{
      const body=JSON.parse(String(init?.body));
      return Response.json(body.action==="record"?{stay:{reservationId:id(15),status:"inHouse",checkedInAt:"2026-12-26T11:00:00Z",checkedOutAt:null}}:{businessDate:"2026-12-26",items:[item]});
    });
    vi.stubGlobal("fetch",fetcher);
    render(<FrontOfficeConsole scope={scope} token={token} ar={false}/>);
    fireEvent.click(await screen.findByRole("button",{name:"Review check-in"}));
    const dialog=await screen.findByRole("dialog");
    expect(within(dialog).getByRole("button",{name:"Confirm recording"})).toBeDisabled();
    expect(fetcher.mock.calls.some(call=>payload(call).action==="record")).toBe(false);
    fireEvent.click(within(dialog).getByRole("checkbox"));
    fireEvent.click(within(dialog).getByRole("button",{name:"Confirm recording"}));
    await waitFor(()=>expect(fetcher.mock.calls.some(call=>payload(call).action==="record"&&!!payload(call).requestId)).toBe(true));
  });
});

describe("Daily departure review",()=>{
 afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks()});
 it.each([1,2])("shows countdown and prevents incomplete printouts with %i departures",async dueToday=>{
  const {FrontOfficeConsole}=await import("@/components/property/front-office-console");
  const item={reservation_id:id(15),allocation_id:id(16),room_id:id(3),room_code:"106",guest_name:"<img src=x>",phone:"0500000000",arrival:"2026-12-25",departure:"2026-12-26",status:"inHouse",checked_in_at:"2026-12-25T14:00:00Z",checked_out_at:null,priority:0,pending_date_request:false,expected_at:"2026-12-26T12:00:00+03:00",oldest_order:"2026-12-26T08:00:00Z",open_orders:1,approvals:1};
  vi.stubGlobal("fetch",vi.fn(async()=>Response.json({businessDate:item.departure,serverTime:"2026-12-26T08:50:00Z",cutoff:"12:00",dueToday,items:[item]})));
  const doc=document.implementation.createHTMLDocument();
  const print=vi.fn();
  vi.spyOn(window,"open").mockReturnValue({document:doc,focus:vi.fn(),print} as unknown as Window);
  render(<FrontOfficeConsole scope={scope} token={token} ar={false}/>);
  await screen.findByText(/Checkout soon/);
  await screen.findByText(/Critical delay/);
  const btn=screen.getByRole("button",{name:"Print today's departures"});
  fireEvent.click(btn);
  if(dueToday===1){
   expect(print).toHaveBeenCalledOnce();
   expect(doc.body.textContent).toContain("0500000000");
   expect(doc.querySelector("img")).toBeNull();
  }else{
   expect(btn).toBeDisabled();
   expect(print).not.toHaveBeenCalled();
  }
 });
});
