/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useWorkspace } from "@/providers/workspace-provider";
import type { SavedGroupDraft } from "@/services/group-draft-preview";

interface Value { drafts: SavedGroupDraft[]; setDrafts: Dispatch<SetStateAction<SavedGroupDraft[]>> }
const Context = createContext<Value | null>(null);
function PropertyGroupDraftScope({ children }: { children: ReactNode }) {
  const [drafts, setDrafts] = useState<SavedGroupDraft[]>([]);
  const value = useMemo(() => ({ drafts, setDrafts }), [drafts]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
/** Shared only within the current property and browser session; never persisted. */
export function GroupDraftPreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId } = useWorkspace();
  return <PropertyGroupDraftScope key={propertyId}>{children}</PropertyGroupDraftScope>;
}
export function useGroupDraftPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useGroupDraftPreview must be used inside GroupDraftPreviewProvider");
  return value;
}
