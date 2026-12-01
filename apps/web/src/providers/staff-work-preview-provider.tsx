/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createStaffWorkFixture, type StaffWorkTask } from "@/fixtures/staff-work";

interface StaffWorkContextValue {
  tasks: StaffWorkTask[];
  setTasks: Dispatch<SetStateAction<StaffWorkTask[]>>;
}
const Context = createContext<StaffWorkContextValue | null>(null);
/** Shared in-memory preview inbox; replace with the staff-work API adapter when backend is approved. */
export function StaffWorkPreviewProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<StaffWorkTask[]>(() => createStaffWorkFixture().tasks);
  const value = useMemo(() => ({ tasks, setTasks }), [tasks]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useStaffWorkPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useStaffWorkPreview must be used inside StaffWorkPreviewProvider");
  return value;
}
