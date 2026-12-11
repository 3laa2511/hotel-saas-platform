/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createGuestServiceFixture, type GuestServiceRequest } from "@/fixtures/guest-services";
import { createGuestComplaintFixture, type GuestComplaint } from "@/fixtures/guest-complaints";
import { useWorkspace } from "@/providers/workspace-provider";
import { emptyLostFound,type LostFoundPreview } from "@/services/lost-found-preview";

interface GuestOperationsValue {
  lostFound:LostFoundPreview;
  setLostFound:Dispatch<SetStateAction<LostFoundPreview>>;
  requests: GuestServiceRequest[];
  setRequests: Dispatch<SetStateAction<GuestServiceRequest[]>>;
  complaints: GuestComplaint[];
  setComplaints: Dispatch<SetStateAction<GuestComplaint[]>>;
}
const Context = createContext<GuestOperationsValue | null>(null);
export function GuestOperationsPreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId } = useWorkspace();
  const [lostFound,setLostFound]=useState(emptyLostFound);
  const [requests, setRequests] = useState(() => createGuestServiceFixture(propertyId));
  const [complaints, setComplaints] = useState(() => createGuestComplaintFixture(propertyId));
  useEffect(() => {
    setLostFound(emptyLostFound());
    setRequests(createGuestServiceFixture(propertyId));
    setComplaints(createGuestComplaintFixture(propertyId));
  }, [propertyId]);
  const value = useMemo(() => ({ requests, setRequests, complaints, setComplaints,lostFound,setLostFound }), [requests, complaints,lostFound]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useGuestOperationsPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useGuestOperationsPreview must be used inside GuestOperationsPreviewProvider");
  return value;
}
