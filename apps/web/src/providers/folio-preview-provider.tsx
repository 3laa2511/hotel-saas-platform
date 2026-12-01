/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { sampleFolioRecords, type FolioRecord } from "@/fixtures/folio-simulation";

interface FolioPreviewContextValue {
  folios: FolioRecord[];
  setFolios: Dispatch<SetStateAction<FolioRecord[]>>;
}

const FolioPreviewContext = createContext<FolioPreviewContextValue | null>(null);

/** Shared in-memory folio state for the connected cashier preview journey only. */
export function FolioPreviewProvider({ children }: { children: ReactNode }) {
  const [folios, setFolios] = useState<FolioRecord[]>(() => sampleFolioRecords.map((folio) => ({
    ...folio, charges: [...folio.charges], payments: [...folio.payments], events: [...folio.events],
  })));
  const value = useMemo(() => ({ folios, setFolios }), [folios]);
  return <FolioPreviewContext.Provider value={value}>{children}</FolioPreviewContext.Provider>;
}

export function useFolioPreview() {
  const context = useContext(FolioPreviewContext);
  if (!context) throw new Error("useFolioPreview must be used inside FolioPreviewProvider");
  return context;
}
