/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { createFolioPreviewState, type FolioRecord } from "@/fixtures/folio-simulation";
import { useWorkspace } from "@/providers/workspace-provider";

interface FolioPreviewContextValue {
  folios: FolioRecord[];
  setFolios: Dispatch<SetStateAction<FolioRecord[]>>;
}

const FolioPreviewContext = createContext<FolioPreviewContextValue | null>(null);

/** Property-scoped in-memory folio state for the connected cashier preview journey only. */
function PropertyFolioPreviewProvider({ propertyId, children }: { propertyId: string; children: ReactNode }) {
  const [folios, setFolios] = useState<FolioRecord[]>(() => createFolioPreviewState(propertyId));
  const value = useMemo(() => ({ folios, setFolios }), [folios]);
  return <FolioPreviewContext.Provider value={value}>{children}</FolioPreviewContext.Provider>;
}

export function FolioPreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId } = useWorkspace();
  return <PropertyFolioPreviewProvider key={propertyId} propertyId={propertyId}>{children}</PropertyFolioPreviewProvider>;
}

export function useFolioPreview() {
  const context = useContext(FolioPreviewContext);
  if (!context) throw new Error("useFolioPreview must be used inside FolioPreviewProvider");
  return context;
}
