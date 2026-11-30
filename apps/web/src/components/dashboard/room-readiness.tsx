import { Panel } from "@/components/common/panel";
import { EmptyState } from "@/components/states";
import { usePreferences } from "@/providers/preferences-provider";
import type { RoomReadinessBucket, RoomReadinessStatus } from "@/types";

const STATUS_COLORS: Record<RoomReadinessStatus, string> = {
  inspected: "bg-success",
  clean: "bg-brand",
  inProgress: "bg-info",
  dirty: "bg-warning",
  outOfOrder: "bg-danger",
  outOfService: "bg-neutral-status",
};

export function RoomReadiness({
  buckets,
  sample,
}: {
  buckets: RoomReadinessBucket[];
  sample: boolean;
}) {
  const { t, format } = usePreferences();
  const copy = t.dashboard.readiness;
  const total = buckets.reduce((sum, bucket) => sum + bucket.rooms, 0);

  return (
    <Panel
      title={copy.title}
      subtitle={copy.subtitle}
      sample={sample}
      aside={
        total > 0 ? (
          <span className="text-xs text-muted-foreground">
            <span className="num font-medium text-foreground">{format.number(total)}</span>{" "}
            {t.common.rooms}
          </span>
        ) : null
      }
    >
      {total === 0 ? (
        <EmptyState compact />
      ) : (
        <>
          <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
            {buckets.map((bucket) =>
              bucket.rooms > 0 ? (
                <span
                  key={bucket.status}
                  className={STATUS_COLORS[bucket.status]}
                  style={{ width: `${(bucket.rooms / total) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <ul className="mt-4 divide-y">
            {buckets.map((bucket) => (
              <li key={bucket.status} className="flex items-center gap-2.5 py-2 text-[13px]">
                <span
                  aria-hidden="true"
                  className={`size-2.5 shrink-0 rounded-[3px] ${STATUS_COLORS[bucket.status]}`}
                />
                <span className="min-w-0 flex-1 truncate">{copy.statuses[bucket.status]}</span>
                <span className="num font-semibold">{format.number(bucket.rooms)}</span>
                <span className="num w-11 text-end text-xs text-muted-foreground">
                  {format.percent((bucket.rooms / total) * 100)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}