/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createStaffWorkFixture, PROPERTY_STAFF, type StaffWorkTask } from "@/fixtures/staff-work";
import { createOperationalStaffTaskProjections } from "@/fixtures/staff-work-source-adapters";
import { createGuestServiceFixture } from "@/fixtures/guest-services";
import { createGuestComplaintFixture } from "@/fixtures/guest-complaints";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { useWorkspace } from "@/providers/workspace-provider";

interface StaffWorkContextValue {
  tasks: StaffWorkTask[];
  setTasks: Dispatch<SetStateAction<StaffWorkTask[]>>;
  activeEmployeeId: string;
  setActiveEmployeeId: Dispatch<SetStateAction<string>>;
}
const Context = createContext<StaffWorkContextValue | null>(null);
/** Shared in-memory preview inbox; replace with the staff-work API adapter when backend is approved. */
export function StaffWorkPreviewProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<StaffWorkTask[]>(() => createStaffWorkFixture().tasks);
  const [activeEmployeeId, setActiveEmployeeId] = useState(() => PROPERTY_STAFF[0]?.employeeId ?? "");
  const { propertyId } = useWorkspace();
  const { housekeepingTasks, maintenanceOrders } = useRoomOperationsPreview();
  const guestServiceRequests = useMemo(() => createGuestServiceFixture(propertyId), [propertyId]);
  const guestComplaints = useMemo(() => createGuestComplaintFixture(propertyId), [propertyId]);
  const sourceTasks = useMemo(() => createOperationalStaffTaskProjections({ propertyId, housekeepingTasks, maintenanceOrders, guestServiceRequests, guestComplaints }), [propertyId, housekeepingTasks, maintenanceOrders, guestServiceRequests, guestComplaints]);
  const combinedTasks = useMemo(() => [...tasks, ...sourceTasks], [tasks, sourceTasks]);
  const value = useMemo(() => ({ tasks: combinedTasks, setTasks, activeEmployeeId, setActiveEmployeeId }), [combinedTasks, activeEmployeeId]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useStaffWorkPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useStaffWorkPreview must be used inside StaffWorkPreviewProvider");
  return value;
}
