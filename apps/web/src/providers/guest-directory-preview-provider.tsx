/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { GuestProfilePreview } from "@/fixtures/guest-profiles";
import { useWorkspace } from "@/providers/workspace-provider";
interface Value { profiles: GuestProfilePreview[]; setProfiles: Dispatch<SetStateAction<GuestProfilePreview[]>> }
const Context = createContext<Value | null>(null);
export function GuestDirectoryPreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId } = useWorkspace();
  const [profiles, setProfiles] = useState<GuestProfilePreview[]>([]);
  useEffect(() => { setProfiles([]); }, [propertyId]);
  const value = useMemo(() => ({ profiles, setProfiles }), [profiles]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useGuestDirectoryPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useGuestDirectoryPreview must be used inside GuestDirectoryPreviewProvider");
  return value;
}
