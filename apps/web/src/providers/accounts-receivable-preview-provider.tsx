/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createReceivablesPreview, type ReceivablesPreviewState } from "@/services/accounts-receivable-preview";
import { useWorkspace } from "@/providers/workspace-provider";

interface Value { state: ReceivablesPreviewState; setState: Dispatch<SetStateAction<ReceivablesPreviewState>>; payerAccountLinks: Record<string, string>; setPayerAccountLinks: Dispatch<SetStateAction<Record<string, string>>> }
const Context = createContext<Value | null>(null);
function PropertyReceivablesScope({ propertyId, children }: { propertyId: string; children: ReactNode }) {
  const [state, setState] = useState<ReceivablesPreviewState>(() => createReceivablesPreview(propertyId));
  const [payerAccountLinks, setPayerAccountLinks] = useState<Record<string, string>>({});
  const value = useMemo(() => ({ state, setState, payerAccountLinks, setPayerAccountLinks }), [state, payerAccountLinks]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
/** Property-scoped shared receivables preview state. Local session only; not persisted. */
export function AccountsReceivablePreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId } = useWorkspace();
  return <PropertyReceivablesScope key={propertyId} propertyId={propertyId}>{children}</PropertyReceivablesScope>;
}
export function useAccountsReceivablePreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useAccountsReceivablePreview must be used inside AccountsReceivablePreviewProvider");
  return value;
}
