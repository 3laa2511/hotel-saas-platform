/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type ReactNode, type Dispatch, type SetStateAction } from "react";
import { useWorkspace } from "@/providers/workspace-provider";
import type { GroupExperienceItem } from "@/services/group-experience-preview";
const Context = createContext<{ items: GroupExperienceItem[]; setItems: Dispatch<SetStateAction<GroupExperienceItem[]>> } | null>(null);
function Scope({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<GroupExperienceItem[]>([]);
  const value = useMemo(() => ({ items, setItems }), [items]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function GroupExperiencePreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId } = useWorkspace();
  return <Scope key={propertyId}>{children}</Scope>;
}
export function useGroupExperiencePreview() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing GroupExperiencePreviewProvider");
  return value;
}
