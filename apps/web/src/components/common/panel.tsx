import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { SampleBadge } from "./sample-badge";

/** Titled surface used for every dashboard block. Pass `sample` whenever the content is fixture data. */
export function Panel({
  title,
  subtitle,
  sample = false,
  aside,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  subtitle?: string;
  sample?: boolean;
  aside?: ReactNode;
  className?: string | undefined;
  bodyClassName?: string | undefined;
  children: ReactNode;
}) {
  return (
    <section className={cn("panel flex min-w-0 flex-col", className)}>
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-6">{title}</h2>
          {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {aside}
          {sample ? <SampleBadge /> : null}
        </div>
      </header>
      <div className={cn("min-w-0 flex-1 p-4", bodyClassName)}>{children}</div>
    </section>
  );
}