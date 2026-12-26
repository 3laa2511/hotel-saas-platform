import { cn } from "@/lib/utils";

/** The product mark. public/favicon.svg is the same drawing; keep the two in sync. */
export function BrandMark({ className }: { className?: string | undefined }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="7" className="fill-primary" />
      <path
        d="M10 9v14M22 9v14M10 16h12"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="stroke-primary-foreground"
      />
      <circle cx="16" cy="16" r="1.9" className="fill-primary-foreground" />
    </svg>
  );
}