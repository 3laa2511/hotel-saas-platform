import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { SampleBadge } from "@/components/common/sample-badge";

/** One headline figure. `sample` must be true whenever the value comes from fixtures. */
export function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
  sample,
}: {
  label: string;
  value: string;
  detail: ReactNode;
  icon: LucideIcon;
  sample: boolean;
}) {
  return (
    <article className="panel flex min-w-0 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[13px] font-medium leading-5 text-muted-foreground">{label}</h3>
        <Icon aria-hidden="true" strokeWidth={1.75} className="size-[18px] shrink-0 text-brand-ink" />
      </div>
      <p className="mt-2 text-[30px] font-semibold leading-9 tracking-tight">
        <span className="num">{value}</span>
      </p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
      {sample ? (
        <div className="mt-auto pt-3">
          <SampleBadge />
        </div>
      ) : null}
    </article>
  );
}