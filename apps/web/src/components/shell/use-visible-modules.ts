import { MODULES, type ModuleDefinition } from "@/config/navigation";
import { useWorkspace } from "@/providers/workspace-provider";

/** Modules the previewed role may see, in navigation order. UI preview only. */
export function useVisibleModules(): ModuleDefinition[] {
  const { canAccess } = useWorkspace();
  return MODULES.filter((module) => canAccess(module.key));
}