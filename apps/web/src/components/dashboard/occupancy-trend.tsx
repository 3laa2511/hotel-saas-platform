import { Panel } from "@/components/common/panel";
import { EmptyState } from "@/components/states";
import { usePreferences } from "@/providers/preferences-provider";
import type { OccupancyPoint } from "@/types";

const AXIS_MIN = 40;
const AXIS_MAX = 100;
const TICKS = [100, 80, 60, 40];

/** Position of a value on the chart, 0 (bottom) to 100 (top). */
function toHeight(pct: number): number {
  const clamped = Math.min(AXIS_MAX, Math.max(AXIS_MIN, pct));
  return ((clamped - AXIS_MIN) / (AXIS_MAX - AXIS_MIN)) * 100;
}

/**
 * Occupancy line for the period. The drawing is decorative (aria-hidden) and mirrored in RTL so
 * time always runs from the inline start; the same figures are exposed as a table to screen readers.
 */
export function OccupancyTrend({ points, sample }: { points: OccupancyPoint[]; sample: boolean }) {
  const { t, format } = usePreferences();
  const copy = t.dashboard.trend;

  if (points.length === 0) {
    return (
      <Panel className="xl:col-span-2" title={copy.title} subtitle={copy.subtitle} sample={sample}>
        <EmptyState compact />
      </Panel>
    );
  }

  const values = points.map((point) => point.occupancyPct);
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const step = 100 / points.length;
  const coords = points.map((point, index) => ({
    x: step * (index + 0.5),
    y: 100 - toHeight(point.occupancyPct),
  }));
  const line = coords.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(" ");
  const firstX = coords[0]?.x ?? 0;
  const lastX = coords[coords.length - 1]?.x ?? 100;
  const area = `${line} L${lastX} 100 L${firstX} 100 Z`;

  const stats = [
    { label: copy.average, value: format.percent(average, 1) },
    { label: copy.peak, value: format.percent(Math.max(...values), 1) },
    { label: copy.low, value: format.percent(Math.min(...values), 1) },
  ];

  return (
    <Panel className="xl:col-span-2" title={copy.title} subtitle={copy.subtitle} sample={sample}>
      <dl className="mb-4 flex flex-wrap gap-x-8 gap-y-2">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="text-lg font-semibold leading-6">
              <span className="num">{stat.value}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div aria-hidden="true" className="flex gap-2">
        <div className="flex h-48 flex-col justify-between text-[11px] leading-none text-muted-foreground">
          {TICKS.map((tick) => (
            <span key={tick} className="num">
              {format.percent(tick)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-48">
            <div className="absolute inset-0 flex flex-col justify-between">
              {TICKS.map((tick) => (
                <span key={tick} className="block border-t border-dashed border-border" />
              ))}
            </div>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
            >
              <path d={area} className="fill-brand/10" />
              <path
                d={line}
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-brand"
              />
            </svg>
            <div className="absolute inset-0 flex">
              {points.map((point, index) => {
                const isLast = index === points.length - 1;
                const bottom = `${toHeight(point.occupancyPct)}%`;
                return (
                  <div key={point.date} className="group relative flex-1">
                    <span className="absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 bg-border group-hover:block" />
                    <span
                      style={{ bottom }}
                      className={`absolute left-1/2 size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-card bg-brand ${
                        isLast ? "" : "opacity-0 group-hover:opacity-100"
                      }`}
                    />
                    <span
                      style={{ bottom: `calc(${bottom} + 12px)` }}
                      className="pointer-events-none absolute left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-primary px-2 py-1 text-center text-[11px] leading-4 text-primary-foreground shadow-md group-hover:block"
                    >
                      <span className="block opacity-80">{format.shortDay(point.date)}</span>
                      <span className="num font-semibold">
                        {format.percent(point.occupancyPct, 1)}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-2 flex text-[11px] leading-none text-muted-foreground">
            {points.map((point, index) => (
              <span key={point.date} className="num flex-1 text-center">
                {(points.length - 1 - index) % 2 === 0 ? format.dayOfMonth(point.date) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>

      <table className="sr-only">
        <caption>{copy.tableCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{copy.date}</th>
            <th scope="col">{copy.occupancy}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <th scope="row">{format.shortDay(point.date)}</th>
              <td>{format.percent(point.occupancyPct, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}