import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { ShiftAssignment, ShiftScheduleAuditEvent, ShiftSwapRequest, ShiftTemplate } from "@/services/shift-scheduling";
interface ShiftSchedulingPreviewValue {
  templates: ShiftTemplate[];
  assignments: ShiftAssignment[];
  setTemplates: Dispatch<SetStateAction<ShiftTemplate[]>>;
  setAssignments: Dispatch<SetStateAction<ShiftAssignment[]>>;
  history: ShiftScheduleAuditEvent[];
  setHistory: Dispatch<SetStateAction<ShiftScheduleAuditEvent[]>>;\n  swapRequests: ShiftSwapRequest[];\n  setSwapRequests: Dispatch<SetStateAction<ShiftSwapRequest[]>>;
}
const Context = createContext<ShiftSchedulingPreviewValue | null>(null);
/** Volatile schedule preview shared by managers and employee self-service. */
export function ShiftSchedulingPreviewProvider({ children }: { children: ReactNode }) {
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);
  const [assignments, setAssignments] = useState<ShiftAssignment[]>([]);
  const [history, setHistory] = useState<ShiftScheduleAuditEvent[]>([]);\n  const [swapRequests, setSwapRequests] = useState<ShiftSwapRequest[]>([]);
  const value = useMemo(() => ({ templates, assignments, setTemplates, setAssignments, history, setHistory, swapRequests, setSwapRequests }), [templates, assignments, history, swapRequests]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useShiftSchedulingPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useShiftSchedulingPreview must be used inside ShiftSchedulingPreviewProvider");
  return value;
}
