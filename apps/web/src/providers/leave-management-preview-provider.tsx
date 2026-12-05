/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { LeaveRequestPreview, LeaveTypePreview } from "@/services/leave-management";

const initialLeaveTypes: LeaveTypePreview[] = [
  { id: "ANNUAL", name: { ar: "إجازة سنوية", en: "Annual leave" }, payTreatment: "unconfigured", consumesBalance: null, requiresEvidence: false, active: true },
  { id: "SICK", name: { ar: "إجازة مرضية", en: "Sick leave" }, payTreatment: "unconfigured", consumesBalance: null, requiresEvidence: false, active: true },
  { id: "UNPAID", name: { ar: "إجازة بدون أجر", en: "Unpaid leave" }, payTreatment: "unconfigured", consumesBalance: null, requiresEvidence: false, active: true },
];
interface LeaveManagementPreviewValue {
  leaveTypes: LeaveTypePreview[];
  setLeaveTypes: Dispatch<SetStateAction<LeaveTypePreview[]>>;
  requests: LeaveRequestPreview[];
  setRequests: Dispatch<SetStateAction<LeaveRequestPreview[]>>;
}
const Context = createContext<LeaveManagementPreviewValue | null>(null);
/** Volatile cross-route preview state; intentionally not durable or shared across sessions. */
export function LeaveManagementPreviewProvider({ children }: { children: ReactNode }) {
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypePreview[]>(initialLeaveTypes);
  const [requests, setRequests] = useState<LeaveRequestPreview[]>([]);
  const value = useMemo(() => ({ leaveTypes, setLeaveTypes, requests, setRequests }), [leaveTypes, requests]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useLeaveManagementPreview() {
  const value = useContext(Context);
  if (!value) throw new Error("useLeaveManagementPreview must be used inside LeaveManagementPreviewProvider");
  return value;
}
