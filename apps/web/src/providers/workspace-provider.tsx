/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { DEFAULT_PREVIEW_ROLE, canAccessModule, getRoleDefinition } from "@/config/access";
import { DEFAULT_PROPERTY_ID } from "@/services/properties";
import type { ModuleKey, Property, Role, ScopeKind, WorkspaceKind } from "@/types";

interface WorkspaceContextValue {
  /** UI PREVIEW ONLY: not an authenticated identity or authorization context. */
  previewRole: Role;
  setPreviewRole: (role: Role) => void;
  workspace: WorkspaceKind;
  scope: ScopeKind;
  canAccess: (module: ModuleKey) => boolean;
  properties: Property[];
  propertyId: string;
  property: Property | undefined;
  setPropertyId: (id: string) => void;
  registerProperty: (property: Property) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ properties, children }: { properties: Property[]; children: ReactNode }) {
  const [previewRole, setPreviewRole] = useState<Role>(DEFAULT_PREVIEW_ROLE);
  const [availableProperties, setAvailableProperties] = useState(properties);
  const [propertyId, setPropertyId] = useState<string>(DEFAULT_PROPERTY_ID);
  const registerProperty = useCallback((next: Property) => {
    setAvailableProperties((current) => {
      const existing = current.find((item) => item.id === next.id);
      if (existing && existing.code === next.code && existing.totalRooms === next.totalRooms && existing.name.en === next.name.en && existing.location.en === next.location.en && existing.currency === next.currency && existing.timeZone === next.timeZone && existing.accommodationType === next.accommodationType && existing.status === next.status) return current;
      return existing ? current.map((item) => item.id === next.id ? next : item) : [...current, next];
    });
  }, []);

  const value = useMemo<WorkspaceContextValue>(() => {
    const definition = getRoleDefinition(previewRole);
    return {
      previewRole,
      setPreviewRole,
      workspace: definition.workspace,
      scope: definition.scope,
      canAccess: (module) => canAccessModule(previewRole, module),
      properties: availableProperties,
      propertyId,
      property: availableProperties.find((item) => item.id === propertyId),
      setPropertyId,
      registerProperty,
    };
  }, [previewRole, propertyId, availableProperties, registerProperty]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}
