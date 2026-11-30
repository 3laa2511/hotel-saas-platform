import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";

/** Breadcrumb (property › page), page title and optional meta, shared by every screen. */
export function PageHeader({
  crumb,
  title,
  subtitle,
  meta,
}: {
  /** Short page name for the breadcrumb, e.g. the module label. */
  crumb: string;
  title: string;
  subtitle?: string;
  meta?: ReactNode;
}) {
  const { pick, t } = usePreferences();
  const { property } = useWorkspace();

  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <nav aria-label="breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            <li>{property ? pick(property.name) : t.app.name}</li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5 rtl:rotate-180" />
            </li>
            <li aria-current="page" className="font-medium text-foreground">
              {crumb}
            </li>
          </ol>
        </nav>
        <h1 className="mt-1.5 text-2xl font-semibold leading-tight tracking-tight md:text-[28px]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {meta ? <div className="shrink-0">{meta}</div> : null}
    </div>
  );
}