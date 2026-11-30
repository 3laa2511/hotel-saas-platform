import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { DEFAULT_PREVIEW_ROLE, canAccessModule } from "@/config/access";
import { DEFAULT_PROPERTY_ID } from "@/services/properties";
import type { ModuleKey, Property, Role } from "@/types";

interface WorkspaceContextValue {
  /** UI PREVIEW ONLY: the role chosen in the developer role preview, not an authenticated role. */
  previewRole: Role;
  setPreviewRole: (role: Role) => void;
  canAccess: (module: ModuleKey) => boolean;
  properties: Property[];
  propertyId: string;
  property: Property | undefined;
  setPropertyId: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

/** Property context and the developer role preview shared by the whole shell. */
export function WorkspaceProvider({
  properties,
  children,
}: {
  properties: Property[];
  children: ReactNode;
}) {
  const [previewRole, setPreviewRole] = useState<Role>(DEFAULT_PREVIEW_ROLE);
  const [propertyId, setPropertyId] = useState<string>(DEFAULT_PROPERTY_ID);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      previewRole,
      setPreviewRole,
      canAccess: (module) => canAccessModule(previewRole, module),
      properties,
      propertyId,
      property: properties.find((item) => item.id === propertyId),
      setPropertyId,
    }),
    [previewRole, propertyId, properties],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}