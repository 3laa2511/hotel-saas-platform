import { CalendarDays, Info } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { usePreferences } from "@/providers/preferences-provider";
import type { DashboardSnapshot } from "@/types";

import { KpiGrid } from "./kpi-grid";
import { MovementsSummary } from "./movements-summary";
import { OccupancyTrend } from "./occupancy-trend";
import { RoomReadiness } from "./room-readiness";
import { UrgentTasks } from "./urgent-tasks";

/** Property Operations Dashboard. Pure presentation: everything it shows comes from the snapshot. */
export function OperationsDashboard({ snapshot }: { snapshot: DashboardSnapshot }) {
  const { t, format } = usePreferences();
  const sample = snapshot.isSample;

  return (
    <>
      <PageHeader
        crumb={t.nav.modules.overview}
        title={t.dashboard.title}
        subtitle={t.dashboard.subtitle}
        meta={
          <p className="flex items-center gap-2 rounded-md border bg-card px-3 py-1.5 text-[13px] shadow-xs">
            <CalendarDays aria-hidden="true" strokeWidth={1.75} className="size-4 text-brand-ink" />
            <span className="text-muted-foreground">{t.dashboard.businessDate}</span>
            <span className="font-medium">{format.longDate(snapshot.businessDate)}</span>
          </p>
        }
      />

      {sample ? (
        <p
          role="note"
          className="mb-4 flex items-start gap-2 rounded-md border border-dashed border-brand/60 bg-brand-soft/50 px-3 py-2 text-[13px] leading-5"
        >
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-ink" />
          {t.common.sampleDataBanner}
        </p>
      ) : null}

      <div className="space-y-4">
        <KpiGrid kpis={snapshot.kpis} sample={sample} />
        <div className="grid gap-4 xl:grid-cols-3">
          <OccupancyTrend points={snapshot.occupancyTrend} sample={sample} />
          <RoomReadiness buckets={snapshot.roomReadiness} sample={sample} />
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <MovementsSummary
            arrivals={snapshot.arrivals}
            departures={snapshot.departures}
            movements={snapshot.movements}
            sample={sample}
          />
          <UrgentTasks tasks={snapshot.urgentTasks} sample={sample} />
        </div>
      </div>
    </>
  );
}