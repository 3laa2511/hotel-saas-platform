import { FlaskConical } from "lucide-react";

import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences-provider";

/** Marks any figure, list or record that comes from fixtures. Required wherever demo data is shown. */
export function SampleBadge({ className }: { className?: string | undefined }) {
  const { t } = usePreferences();
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-sm border border-dashed border-brand/60 bg-brand-soft/60 px-1.5 py-0.5 text-[10.5px] font-medium leading-4 text-brand-ink",
        className,
      )}
    >
      <FlaskConical aria-hidden="true" className="size-3" />
      {t.common.sampleData}
    </span>
  );
}