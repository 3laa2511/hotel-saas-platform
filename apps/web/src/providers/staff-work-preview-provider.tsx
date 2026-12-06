/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { buildPropertyStaffRegistry, createStaffWorkFixture, type PropertyStaffMember, type StaffWorkTask } from "@/services/staff";
import { createOperationalStaffTaskProjections } from "@/fixtures/staff-work-source-adapters";
import { useGuestOperationsPreview } from "@/providers/guest-operations-preview-provider";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { getPropertyLocalDate } from "@/services/reservation-booking";
import { usePeopleAccessPreview } from "@/providers/people-access-preview-provider";

interface StaffWorkContextValue {
  tasks: StaffWorkTask[];
  staff: PropertyStaffMember[];
  setTasks: Dispatch<SetStateAction<StaffWorkTask[]>>;
  activeEmployeeId: string;
  setActiveEmployeeId: Dispatch<SetStateAction<string>>;
}
const Context = createContext<StaffWorkContextValue | null>(null);
/** Shared in-memory preview inbox; replace with the staff-work API adapter when backend is approved. */
export function StaffWorkPreviewProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<StaffWorkTask[]>(() => createStaffWorkFixture().tasks);
  const [activeEmployeeId, setActiveEmployeeId] = useState("");
  const { propertyId, property } = useWorkspace();
  const people = usePeopleAccessPreview();
  const staffBusinessDate = getPropertyLocalDate(new Date(), property?.timeZone);
  const staff = useMemo(() => buildPropertyStaffRegistry(people, staffBusinessDate), [people, staffBusinessDate]);
  const { housekeepingTasks, maintenanceOrders } = useRoomOperationsPreview();
  const { requests: guestServiceRequests, complaints: guestComplaints } = useGuestOperationsPreview();
  const sourceTasks = useMemo(() => createOperationalStaffTaskProjections({ propertyId, housekeepingTasks, maintenanceOrders, guestServiceRequests, guestComplaints }), [propertyId, housekeepingTasks, maintenanceOrders, guestServiceRequests, guestComplaints]);
  const combinedTasks = useMemo(() => [...tasks, ...sourceTasks], [tasks, sourceTasks]);
  const value = useMemo(() => ({ tasks: combinedTasks, staff, setTasks, activeEmployeeId, setActiveEmployeeId }), [combinedTasks, staff, activeEmployeeId]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useStaffWorkPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useStaffWorkPreview must be used inside StaffWorkPreviewProvider");
  return value;
}
