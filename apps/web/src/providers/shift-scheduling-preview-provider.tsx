import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { ShiftAssignment, ShiftScheduleAuditEvent, ShiftSwapAuditEvent, ShiftSwapRequest, ShiftTemplate } from "@/services/shift-scheduling";\nimport type { AttendancePunch } from "@/services/attendance";
interface ShiftSchedulingPreviewValue {
  templates: ShiftTemplate[];
  assignments: ShiftAssignment[];
  setTemplates: Dispatch<SetStateAction<ShiftTemplate[]>>;
  setAssignments: Dispatch<SetStateAction<ShiftAssignment[]>>;
  history: ShiftScheduleAuditEvent[];
  setHistory: Dispatch<SetStateAction<ShiftScheduleAuditEvent[]>>;
  swapRequests: ShiftSwapRequest[];
  setSwapRequests: Dispatch<SetStateAction<ShiftSwapRequest[]>>;
  swapHistory: ShiftSwapAuditEvent[];
  setSwapHistory: Dispatch<SetStateAction<ShiftSwapAuditEvent[]>>;\n  punches: AttendancePunch[];\n  setPunches: Dispatch<SetStateAction<AttendancePunch[]>>;
}
const Context = createContext<ShiftSchedulingPreviewValue | null>(null);
/** Volatile schedule preview shared by managers and employee self-service. */
export function ShiftSchedulingPreviewProvider({ children }: { children: ReactNode }) {
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);
  const [assignments, setAssignments] = useState<ShiftAssignment[]>([]);
  const [history, setHistory] = useState<ShiftScheduleAuditEvent[]>([]);
  const [swapRequests, setSwapRequests] = useState<ShiftSwapRequest[]>([]);
  const [swapHistory, setSwapHistory] = useState<ShiftSwapAuditEvent[]>([]);\n  const [punches, setPunches] = useState<AttendancePunch[]>([]);
  const value = useMemo(() => ({ templates, assignments, setTemplates, setAssignments, history, setHistory, swapRequests, setSwapRequests, swapHistory, setSwapHistory, punches, setPunches }), [templates, assignments, history, swapRequests, swapHistory, punches]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useShiftSchedulingPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useShiftSchedulingPreview must be used inside ShiftSchedulingPreviewProvider");
  return value;
}
