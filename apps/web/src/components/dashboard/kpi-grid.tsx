import {
  ClipboardList,
  DoorOpen,
  Percent,
  PlaneLanding,
  PlaneTakeoff,
  Users,
} from "lucide-react";

import { usePreferences } from "@/providers/preferences-provider";
import type { DashboardKpis } from "@/types";

import { KpiCard } from "./kpi-card";

function Num({ children }: { children: string }) {
  return <span className="num font-medium text-foreground">{children}</span>;
}

export function KpiGrid({ kpis, sample }: { kpis: DashboardKpis; sample: boolean }) {
  const { t, format } = usePreferences();
  const k = t.dashboard.kpis;
  const n = format.number;

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 2xl:grid-cols-6">
      <KpiCard
        label={k.occupancy}
        value={format.percent(kpis.occupancyPct, 1)}
        icon={Percent}
        sample={sample}
        detail={
          <>
            <Num>{format.signedPoints(kpis.occupancyDeltaPts)}</Num> {k.occupancyDelta}
          </>
        }
      />
      <KpiCard
        label={k.arrivals}
        value={n(kpis.arrivalsToday)}
        icon={PlaneLanding}
        sample={sample}
        detail={
          <>
            <Num>{n(kpis.arrivalsCheckedIn)}</Num> {t.common.of} <Num>{n(kpis.arrivalsToday)}</Num>{" "}
            {k.arrivalsDetail}
          </>
        }
      />
      <KpiCard
        label={k.departures}
        value={n(kpis.departuresToday)}
        icon={PlaneTakeoff}
        sample={sample}
        detail={
          <>
            <Num>{n(kpis.departuresCheckedOut)}</Num> {t.common.of}{" "}
            <Num>{n(kpis.departuresToday)}</Num> {k.departuresDetail}
          </>
        }
      />
      <KpiCard
        label={k.inHouse}
        value={n(kpis.inHouseGuests)}
        icon={Users}
        sample={sample}
        detail={
          <>
            <Num>{n(kpis.occupiedRooms)}</Num> {k.inHouseDetail}
          </>
        }
      />
      <KpiCard
        label={k.available}
        value={n(kpis.availableRooms)}
        icon={DoorOpen}
        sample={sample}
        detail={
          <>
            {t.common.of} <Num>{n(kpis.totalRooms)}</Num> {k.availableDetail}
          </>
        }
      />
      <KpiCard
        label={k.tasks}
        value={n(kpis.openServiceTasks)}
        icon={ClipboardList}
        sample={sample}
        detail={
          kpis.overdueServiceTasks > 0 ? (
            <span className="font-medium text-danger">
              <span className="num">{n(kpis.overdueServiceTasks)}</span> {k.tasksDetail}
            </span>
          ) : (
            <>
              <Num>{n(0)}</Num> {k.tasksDetail}
            </>
          )
        }
      />
    </div>
  );
}