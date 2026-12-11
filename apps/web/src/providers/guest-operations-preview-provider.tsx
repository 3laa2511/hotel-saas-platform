/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createGuestServiceFixture, type GuestServiceRequest } from "@/fixtures/guest-services";
import { createGuestComplaintFixture, type GuestComplaint } from "@/fixtures/guest-complaints";
import { useWorkspace } from "@/providers/workspace-provider";
import { emptyLostFound,type LostFoundPreview } from "@/services/lost-found-preview";

import type {TransferRequest} from "@/services/transfer-request-preview";
import {emptyFleet,type FleetPreview} from "@/services/fleet-preview";
import {emptyEvents,type EventPreview} from "@/services/event-preview";
interface GuestOperationsValue {
 eventPreview:EventPreview;
 setEventPreview:Dispatch<SetStateAction<EventPreview>>;
 fleet:FleetPreview;
 setFleet:Dispatch<SetStateAction<FleetPreview>>;
 transfers:TransferRequest[];
 setTransfers:Dispatch<SetStateAction<TransferRequest[]>>;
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
  const [eventPreview,setEventPreview]=useState(emptyEvents);
  const [fleet,setFleet]=useState(emptyFleet);
  const [transfers,setTransfers]=useState<TransferRequest[]>([]);
  const [lostFound,setLostFound]=useState(emptyLostFound);
  const [requests, setRequests] = useState(() => createGuestServiceFixture(propertyId));
  const [complaints, setComplaints] = useState(() => createGuestComplaintFixture(propertyId));
  useEffect(() => {
    setLostFound(emptyLostFound());
    setTransfers([]);
    setFleet(emptyFleet());
    setEventPreview(emptyEvents());
    setRequests(createGuestServiceFixture(propertyId));
    setComplaints(createGuestComplaintFixture(propertyId));
  }, [propertyId]);
  const value = useMemo(() => ({ requests, setRequests, complaints, setComplaints,lostFound,setLostFound,transfers,setTransfers,fleet,setFleet,eventPreview,setEventPreview }), [requests, complaints,lostFound,transfers,fleet,eventPreview]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useGuestOperationsPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useGuestOperationsPreview must be used inside GuestOperationsPreviewProvider");
  return value;
}
