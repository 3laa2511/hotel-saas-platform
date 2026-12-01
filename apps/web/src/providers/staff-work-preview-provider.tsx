/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createStaffWorkFixture, PROPERTY_STAFF, type StaffWorkTask } from "@/fixtures/staff-work";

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
  const value = useMemo(() => ({ tasks, setTasks, activeEmployeeId, setActiveEmployeeId }), [tasks, activeEmployeeId]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useStaffWorkPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useStaffWorkPreview must be used inside StaffWorkPreviewProvider");
  return value;
}
