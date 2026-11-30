import { Eye } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_DEFINITIONS } from "@/config/access";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { ROLES, type Role } from "@/types";

/**
 * Developer-only role preview. Changes navigation only.
 * It is NOT authentication, a real user session, or authorization.
 */
export function RolePreviewOptions() {
  const { t, locale } = usePreferences();
  const { previewRole, setPreviewRole } = useWorkspace();

  return (
    <>
      <DropdownMenuLabel className="pb-0.5">{t.roles.previewLabel}</DropdownMenuLabel>
      <p className="px-2 pb-1.5 text-xs text-muted-foreground">{t.roles.previewNote}</p>
      <DropdownMenuRadioGroup value={previewRole} onValueChange={(value) => {
        const next = ROLES.find((role) => role === value);
        if (next) setPreviewRole(next satisfies Role);
      }}>
        {ROLE_DEFINITIONS.map((role) => (
          <DropdownMenuRadioItem key={role.id} value={role.id}>
            {role.name[locale]}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  );
}

/** Top-bar entry point for the role preview (desktop). The user menu carries it on smaller screens. */
export function RolePreviewMenu({ className }: { className?: string | undefined }) {
  const { t, locale } = usePreferences();
  const { previewRole } = useWorkspace();
  const selected = ROLE_DEFINITIONS.find((role) => role.id === previewRole);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(
        "h-9 cursor-pointer items-center gap-2 rounded-md border border-dashed border-brand/60 px-2.5 text-xs transition-colors hover:bg-brand-soft/60",
        className,
      )}>
        <Eye aria-hidden="true" strokeWidth={1.75} className="size-4 text-brand-ink" />
        <span className="text-muted-foreground">{t.roles.previewLabel}:</span>
        <span className="font-medium">{selected?.name[locale]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-h-[70vh] overflow-y-auto">
        <RolePreviewOptions />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
