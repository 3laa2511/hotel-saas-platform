import { Eye } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { ROLES, type Role } from "@/types";

/**
 * Developer-only role preview. Changes which navigation the shell shows.
 * It is NOT authentication or authorization and must be removed or gated once sign-in exists.
 */
export function RolePreviewOptions() {
  const { t } = usePreferences();
  const { previewRole, setPreviewRole } = useWorkspace();

  return (
    <>
      <DropdownMenuLabel className="pb-0.5">{t.roles.previewLabel}</DropdownMenuLabel>
      <p className="px-2 pb-1.5 text-xs text-muted-foreground">{t.roles.previewNote}</p>
      <DropdownMenuRadioGroup
        value={previewRole}
        onValueChange={(value) => {
          const next = ROLES.find((role) => role === value);
          if (next) setPreviewRole(next satisfies Role);
        }}
      >
        {ROLES.map((role) => (
          <DropdownMenuRadioItem key={role} value={role}>
            {t.roles.names[role]}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  );
}

/** Top-bar entry point for the role preview (desktop). The user menu carries it on smaller screens. */
export function RolePreviewMenu({ className }: { className?: string | undefined }) {
  const { t } = usePreferences();
  const { previewRole } = useWorkspace();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "h-9 cursor-pointer items-center gap-2 rounded-md border border-dashed border-brand/60 px-2.5 text-xs transition-colors hover:bg-brand-soft/60",
          className,
        )}
      >
        <Eye aria-hidden="true" strokeWidth={1.75} className="size-4 text-brand-ink" />
        <span className="text-muted-foreground">{t.roles.previewLabel}:</span>
        <span className="font-medium">{t.roles.names[previewRole]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <RolePreviewOptions />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}