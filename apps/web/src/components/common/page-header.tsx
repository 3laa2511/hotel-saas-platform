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
    <div className="meridian-surface mb-6 p-5 sm:p-7 flex min-w-0 w-full flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-full">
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
        <h1 className="mt-1.5 max-w-full break-words text-2xl font-bold leading-tight tracking-tight [overflow-wrap:anywhere] md:text-[28px]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 max-w-full break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">{subtitle}</p> : null}
      </div>
      {meta ? <div className="shrink-0">{meta}</div> : null}
    </div>
  );
}