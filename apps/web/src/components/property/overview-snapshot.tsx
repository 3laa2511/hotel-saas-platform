import { useEffect, useState } from "react";
import {
  BedDouble,
  CalendarCheck,
  CalendarClock,
  DoorClosed,
  Globe2,
  CalendarDays,
} from "lucide-react";
import { roomDesk } from "@/services/live-workspace";
import { deskCatalog, type DeskCatalog } from "@/lib/room-desk";
import { MESSAGES } from "@/i18n/config";
import { smartDeskCopy } from "@/i18n/smart-desk";
import type { DeskDestination } from "@/lib/smart-desk";
import { Button } from "@/components/ui/button";

export function OverviewSnapshot({
  token,
  companyId,
  propertyId,
  ar,
  onOpen,
}: {
  token: string;
  companyId: string;
  propertyId: string;
  ar: boolean;
  onOpen: (destination: DeskDestination) => void;
}) {
  const m = MESSAGES[ar ? "ar" : "en"].meridian;
  const [data, setData] = useState<DeskCatalog>();
  const [failed, setFailed] = useState(false);
  const [revision, reload] = useState(0);
  useEffect(() => {
    let active = true;
    setData(undefined);
    setFailed(false);
    void roomDesk(token, { companyId, propertyId }, { op: "catalog" })
      .then((raw) => {
        if (active) setData(deskCatalog.parse(raw));
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [token, companyId, propertyId, revision]);
  const metrics: {
    title: string;
    value: number;
    icon: typeof BedDouble;
    color: string;
    destination: DeskDestination;
  }[] = data
    ? [
        {
          title: m.registeredRooms,
          value: data.rooms.length,
          icon: BedDouble,
          destination: { kind: "rooms", filter: "all" },
          color: "bg-brand-soft text-brand-ink",
        },
        {
          title: m.allocatedTonight,
          value: data.rooms.filter((r) => r.nights.includes(data.today)).length,
          icon: CalendarCheck,
          destination: { kind: "rooms", filter: "allocated" },
          color: "bg-brand-soft text-brand-ink",
        },
        {
          title: m.pausedRooms,
          value: data.rooms.filter((r) => r.paused).length,
          icon: DoorClosed,
          destination: { kind: "rooms", filter: "paused" },
          color: "bg-danger-soft text-danger",
        },
        {
          title: m.arrivalsInList,
          value: data.reservations.filter((r) => r.arrival === data.today).length,
          icon: CalendarDays,
          destination: { kind: "reservations", filter: "arrivals" },
          color: "bg-success-soft text-success",
        },
        {
          title: m.holdsInList,
          value: data.reservations.filter((r) => r.status === "hold").length,
          icon: CalendarClock,
          destination: { kind: "reservations", filter: "hold" },
          color: "bg-warning-soft text-warning",
        },
        {
          title: m.webRequests,
          value: data.requests.length,
          icon: Globe2,
          destination: { kind: "section", section: "online" },
          color: "bg-brand-soft text-brand-ink",
        },
      ]
    : [];
  return (
    <section className="space-y-3" aria-label={m.overviewSnapshot}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">{m.overviewSnapshot}</h3>
          {data && (
            <p className="text-xs text-muted-foreground">
              <bdi>{data.today}</bdi> · {m.snapshotNote}
            </p>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!data && !failed}
          onClick={() => reload((n) => n + 1)}
        >
          {m.refreshSnapshot}
        </Button>
      </div>
      {failed ? (
        <p role="alert" className="rounded-xl border bg-card p-4 text-sm">
          {m.snapshotUnavailable}
        </p>
      ) : !data ? (
        <p role="status" className="rounded-xl border bg-card p-4 text-sm">
          {m.loadingRooms}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          {metrics.map(({ title, value, icon: Icon, color, destination }) => (
            <button
              type="button"
              key={title}
              onClick={() => onOpen(destination)}
              aria-label={
                title + " · " + value + " · " + smartDeskCopy[ar ? "ar" : "en"].openDetails
              }
              className="min-w-0 text-start rounded-xl border bg-card p-3 shadow-sm transition hover:border-primary hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className={"inline-grid size-9 place-items-center rounded-lg " + color}>
                <Icon size={18} aria-hidden="true" />
              </span>
              <p className="mt-3 text-xs text-muted-foreground">{title}</p>
              <strong className="mt-1 block text-2xl tabular-nums">{value}</strong>
              <span className="mt-2 block text-xs font-medium text-primary">
                {smartDeskCopy[ar ? "ar" : "en"].openDetails}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
