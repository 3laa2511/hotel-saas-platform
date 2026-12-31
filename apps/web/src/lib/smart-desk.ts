import { searchKey } from "./daily-work";
import type { DeskCatalog } from "./room-desk";
import { smartDeskCopy } from "@/i18n/smart-desk";

export type DeskSection =
  | "setup"
  | "rooms"
  | "rates"
  | "book"
  | "list"
  | "online"
  | "desk"
  | "center"
  | "service"
  | "payments";
export type DeskDestination =
  | { kind: "section"; section: DeskSection; setupStage?: number }
  | { kind: "room"; key: string }
  | { kind: "reservation"; key: string }
  | { kind: "request"; key: string }
  | { kind: "rooms"; filter: "all" | "allocated" | "paused" }
  | { kind: "reservations"; filter: "arrivals" | "hold" };

export type DeskResult = {
  key: string;
  title: string;
  detail: string;
  destination: DeskDestination;
  search: string;
  count?: number;
};

export function smartDeskAllowed(data: DeskCatalog, section: DeskSection) {
  return (section !== "setup" || data.manage) && (section !== "rates" || data.pricing);
}

export function smartDeskSuggestions(data: DeskCatalog, ar: boolean): DeskResult[] {
  const m = smartDeskCopy[ar ? "ar" : "en"];
  const items: DeskResult[] = [];
  function add(key: string, title: string, count: number, destination: DeskDestination) {
    if (count) items.push({ key, title, detail: "", search: title, destination, count });
  }
  add("pending", m.pendingRequests, data.requests.length, { kind: "section", section: "online" });
  add("arrivals", m.arrivals, data.reservations.filter((r) => r.arrival === data.today).length, {
    kind: "reservations",
    filter: "arrivals",
  });
  add("holds", m.holds, data.reservations.filter((r) => r.status === "hold").length, {
    kind: "reservations",
    filter: "hold",
  });
  if (data.pricing)
    add("approve", m.reviewRates, data.rates.filter((r) => !r.approved && r.canApprove).length, {
      kind: "section",
      section: "rates",
    });
  if (data.manage && data.rooms.length === 0)
    add("setup", m.setupRooms, 1, {
      kind: "section",
      section: "setup",
      setupStage: !data.buildings.length ? 0 : !data.types.length ? 1 : 2,
    });
  return items;
}

export function smartDeskRecords(data: DeskCatalog, query: string, ar: boolean): DeskResult[] {
  const words = searchKey(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const m = smartDeskCopy[ar ? "ar" : "en"];
  const results: DeskResult[] = [
    ...data.rooms.map((r) => ({
      key: "room:" + (r.id ?? r.code),
      title: m.room + " " + r.code,
      detail: [r.type, r.building, r.floor].filter(Boolean).join(" · "),
      search: [r.code, r.type, r.building, r.floor, r.wing, m.room, "room غرفة"].join(" "),
      destination: { kind: "room", key: r.id ?? r.code } as const,
    })),
    ...data.reservations.map((r) => ({
      key: "reservation:" + r.id,
      title: r.guest + " · " + r.code,
      detail:
        m.reservation +
        " · " +
        m.arrival +
        " " +
        r.arrival +
        " · " +
        m.departure +
        " " +
        r.departure,
      search: [r.guest, r.code, r.arrival, r.departure, "حجز booking reservation"].join(" "),
      destination: { kind: "reservation", key: r.id } as const,
    })),
    ...data.requests.map((r) => ({
      key: "request:" + r.id,
      title: r.guest + " · " + r.id.slice(0, 8).toUpperCase(),
      detail: m.request + " · " + r.category + " · " + r.arrival,
      search: [
        r.guest,
        r.id.slice(0, 8),
        r.category,
        r.plan,
        r.arrival,
        "طلب موقع web request",
      ].join(" "),
      destination: { kind: "request", key: r.id } as const,
    })),
  ];
  return results
    .filter((r) => words.every((word) => searchKey(r.search).includes(word)))
    .sort(
      (a, b) =>
        Number(searchKey(b.title).split(" ").includes(searchKey(query))) -
        Number(searchKey(a.title).split(" ").includes(searchKey(query))),
    )
    .slice(0, 30);
}

export function smartDeskRoomMatches(
  room: DeskCatalog["rooms"][number],
  filter: "" | "allocated" | "paused",
  today: string,
) {
  return filter === "allocated"
    ? room.nights.includes(today)
    : filter === "paused"
      ? room.paused === true
      : true;
}
