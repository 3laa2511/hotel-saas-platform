import { PlaneLanding, PlaneTakeoff, type LucideIcon } from "lucide-react";

import { Panel } from "@/components/common/panel";
import { StatusBadge, type StatusTone } from "@/components/common/status-badge";
import { EmptyState } from "@/components/states";
import { usePreferences } from "@/providers/preferences-provider";
import type {
  ArrivalsSummary,
  DeparturesSummary,
  GuestMovement,
  MovementStatus,
} from "@/types";

const STATUS_TONES: Record<MovementStatus, StatusTone> = {
  expected: "info",
  checkedIn: "success",
  dueOut: "warning",
  checkedOut: "neutral",
  lateCheckout: "brand",
};

function ProgressBlock({
  icon: Icon,
  title,
  done,
  total,
  doneLabel,
  rows,
}: {
  icon: LucideIcon;
  title: string;
  done: number;
  total: number;
  doneLabel: string;
  rows: { label: string; value: number }[];
}) {
  const { t, format } = usePreferences();
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="rounded-md border bg-background/60 p-3.5">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Icon aria-hidden="true" strokeWidth={1.75} className="size-4 text-brand-ink" />
        {title}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        <span className="num text-2xl font-semibold text-foreground">{format.number(done)}</span>{" "}
        {t.common.of} <span className="num font-medium text-foreground">{format.number(total)}</span>{" "}
        {doneLabel}
      </p>
      <div
        role="progressbar"
        aria-label={`${title}: ${doneLabel}`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
      <dl className="mt-3 space-y-1 text-[13px]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="num font-medium">{format.number(row.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function MovementsSummary({
  arrivals,
  departures,
  movements,
  sample,
}: {
  arrivals: ArrivalsSummary;
  departures: DeparturesSummary;
  movements: GuestMovement[];
  sample: boolean;
}) {
  const { t, pick, format } = usePreferences();
  const copy = t.dashboard.movements;

  return (
    <Panel className="xl:col-span-2" title={copy.title} subtitle={copy.subtitle} sample={sample} bodyClassName="p-0">
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <ProgressBlock
          icon={PlaneLanding}
          title={copy.arrivals}
          done={arrivals.checkedIn}
          total={arrivals.expected}
          doneLabel={copy.checkedIn}
          rows={[
            { label: copy.pending, value: arrivals.pending },
            { label: copy.earlyArrival, value: arrivals.earlyArrivalRequests },
          ]}
        />
        <ProgressBlock
          icon={PlaneTakeoff}
          title={copy.departures}
          done={departures.checkedOut}
          total={departures.expected}
          doneLabel={copy.checkedOut}
          rows={[
            { label: copy.pending, value: departures.pending },
            { label: copy.lateCheckout, value: departures.lateCheckoutRequests },
          ]}
        />
      </div>

      <div className="border-t">
        <h3 className="px-4 pb-1 pt-3 text-xs font-medium text-muted-foreground">{copy.upcoming}</h3>
        {movements.length === 0 ? (
          <EmptyState compact />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th scope="col" className="px-4 py-2 text-start font-medium">{copy.time}</th>
                  <th scope="col" className="px-2 py-2 text-start font-medium">{copy.guest}</th>
                  <th scope="col" className="px-2 py-2 text-start font-medium">{copy.roomCol}</th>
                  <th scope="col" className="hidden px-2 py-2 text-start font-medium sm:table-cell">
                    {copy.type}
                  </th>
                  <th scope="col" className="hidden px-2 py-2 text-start font-medium sm:table-cell">
                    {copy.nights}
                  </th>
                  <th scope="col" className="px-4 py-2 text-start font-medium">{copy.status}</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id} className="border-t transition-colors hover:bg-muted/50">
                    <td className="px-4 py-2">
                      <span className="num font-medium">{movement.time}</span>
                    </td>
                    <td className="max-w-40 truncate px-2 py-2">{pick(movement.guestName)}</td>
                    <td className="px-2 py-2">
                      <span className="num">{movement.roomNumber}</span>
                    </td>
                    <td className="hidden px-2 py-2 text-muted-foreground sm:table-cell">
                      {copy.kinds[movement.kind]}
                    </td>
                    <td className="hidden px-2 py-2 sm:table-cell">
                      <span className="num">{format.number(movement.nights)}</span>
                    </td>
                    <td className="px-4 py-2">
                      <StatusBadge tone={STATUS_TONES[movement.status]}>
                        {copy.statuses[movement.status]}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Panel>
  );
}