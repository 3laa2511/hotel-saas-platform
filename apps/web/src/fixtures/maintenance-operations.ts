export type AssetStatus = "inService" | "underMaintenance" | "unavailable" | "retired";
export type WorkStatus = "reported" | "triaged" | "approved" | "assigned" | "inProgress" | "waitingParts" | "review" | "closed" | "cancelled";
export type WorkPriority = "urgent" | "high" | "normal" | "low";
export interface MaintenanceEvent { id: string; action: string; actor: string; at: string; reason?: string; }
export interface MaintenanceAsset { id: string; name: string; category: string; location: string; serial?: string; warrantyUntil?: string; status: AssetStatus; custodian: string; events: MaintenanceEvent[]; }
export interface WorkOrder { id: string; unitId?: string; assetId?: string; originGuestServiceRequestId?: string; location: string; issue: string; priority: WorkPriority; status: WorkStatus; reporter: string; assignee?: string | undefined; assignedEmployeeId?: string | undefined; originDefectId?: string | undefined; originHousekeepingTaskId?: string | undefined; dueDate?: string; diagnosis: string; workPerformed: string; parts: { name: string; quantity: number; unit: string; unitCost: number }[]; laborMinutes: number; contractor?: string; downtimeMinutes: number; events: MaintenanceEvent[]; }
export interface PreventivePlan { id: string; assetId: string; title: string; intervalDays: number; nextDue: string; checklist: string[]; enabled: boolean; }
export const WORK_TRANSITIONS: Record<WorkStatus, readonly WorkStatus[]> = {
 reported: ["triaged", "cancelled"], triaged: ["approved", "assigned", "cancelled"], approved: ["assigned", "cancelled"],
 assigned: ["inProgress", "waitingParts", "cancelled"], inProgress: ["waitingParts", "review", "assigned"],
 waitingParts: ["inProgress", "cancelled"], review: ["closed", "assigned"], closed: [], cancelled: [],
};
export function canTransitionWork(from: WorkStatus, to: WorkStatus) { return WORK_TRANSITIONS[from].includes(to); }
export function canCloseWorkOrder(order: WorkOrder) { return order.status === "review" && order.workPerformed.trim().length > 0; }
/** A work order is assignable only to a real employee account, not a legacy display name. */
export function canAssignWorkOrder(order: WorkOrder): boolean {
  return Boolean(order.assignedEmployeeId?.trim());
}
/** A technician may submit an active repair for review only with a meaningful work record. */
export function canSubmitWorkOrderForReview(order: WorkOrder, workPerformed: string): boolean {
  return order.status === "inProgress" && workPerformed.trim().length >= 8;
}
export function getRoomMaintenanceStateAfterWorkOrderChange(input: {
  status: WorkStatus;
  hasOtherOpenOrders: boolean;
  currentState: "clear" | "reported" | "outOfOrder" | "notApplicable";
}): "clear" | "reported" | "outOfOrder" | "notApplicable" {
  // A cancelled request is not a repair: preserve the room's previous maintenance state.
  if (input.status === "cancelled") return input.currentState;
  if (input.status === "closed") {
    if (!input.hasOtherOpenOrders) return "clear";
    return input.currentState === "outOfOrder" ? "outOfOrder" : "reported";
  }
  // Updating or progressing an open work order must never downgrade an existing
  // out-of-order restriction before the room has been released by a completed repair.
  if (input.currentState === "outOfOrder") return "outOfOrder";
  return "reported";
}


/** Technicians only receive work orders assigned to their employee account. */
export function filterWorkOrdersForTechnician(
  orders: readonly WorkOrder[],
  employeeId: string,
  resolveAssigneeId?: (assignee: string | undefined) => string | undefined,
): WorkOrder[] {
  if (!employeeId) return [];
  return orders.filter((order) =>
    (order.assignedEmployeeId ?? resolveAssigneeId?.(order.assignee)) === employeeId,
  );
}
export function maintenanceCost(order: WorkOrder) { return order.parts.reduce((sum, part) => sum + part.quantity * part.unitCost, 0); }
export function createMaintenanceWorkOrderFromHousekeepingDefect(input: {
  defectId: string; taskId: string; description: string;
  severity: "critical" | "high" | "moderate" | "low" | "observation";
  roomId?: string; roomCode?: string; createdAt: string;
}): WorkOrder {
  const priority: WorkPriority = input.severity === "critical" ? "urgent"
    : input.severity === "high" ? "high"
    : input.severity === "moderate" ? "normal" : "low";
  return {
    id: "WO-HK-" + input.defectId,
    ...(input.roomId ? { unitId: input.roomId } : {}),
    location: input.roomCode ?? input.roomId ?? "Housekeeping report",
    issue: input.description,
    priority,
    status: "reported",
    reporter: "Housekeeping",
    diagnosis: "",
    workPerformed: "",
    parts: [],
    laborMinutes: 0,
    downtimeMinutes: 0,
    originDefectId: input.defectId,
    originHousekeepingTaskId: input.taskId,
    events: [{ id: "E1", action: "Created from housekeeping defect " + input.defectId, actor: "Housekeeping preview", at: input.createdAt }],
  };
}
export function createMaintenanceFixture() {
 const assets: MaintenanceAsset[] = [
  {id:"AST-EVT-001",name:"Sample portable projector",category:"Event equipment",location:"Sample AV store",status:"inService",custodian:"Engineering",events:[{id:"AE-EVT-001",action:"Asset registered — sample",actor:"Sample Engineer",at:"2026-11-15"}]},
  { id:"AST-001",name:"HVAC Unit 207",category:"HVAC",location:"Building A · Floor 2 · Room 207",serial:"SAMPLE-HVAC-207",warrantyUntil:"2027-06-30",status:"underMaintenance",custodian:"Engineering",events:[{id:"AE1",action:"Asset registered — sample",actor:"Sample Engineer",at:"2026-11-01"}]},
  { id:"AST-002",name:"Walk-in Cold Room",category:"Kitchen equipment",location:"Main Kitchen",serial:"SAMPLE-CR-02",status:"inService",custodian:"Food & Beverage",events:[{id:"AE2",action:"Asset registered — sample",actor:"Sample Engineer",at:"2026-10-12"}]},
  { id:"AST-003",name:"Passenger Elevator",category:"Elevator",location:"Building A · Core",status:"inService",custodian:"Engineering",events:[{id:"AE3",action:"Inspection recorded — sample",actor:"Sample Engineer",at:"2026-11-15"}]},
 ];
 const orders: WorkOrder[] = [
  {id:"WO-1038",assetId:"AST-001",location:"Room 207",issue:"Air conditioning not cooling",priority:"urgent",status:"assigned",reporter:"Front Desk",assignee:"Sample Technician A",diagnosis:"Pending diagnosis",workPerformed:"",parts:[],laborMinutes:0,downtimeMinutes:45,events:[{id:"W1",action:"Reported and triaged",actor:"Sample Supervisor",at:"2026-12-01T08:00"}]},
  {id:"WO-1039",location:"Floor 2 · Plumbing",issue:"Water pressure inspection",priority:"normal",status:"reported",reporter:"Housekeeping",diagnosis:"",workPerformed:"",parts:[],laborMinutes:0,downtimeMinutes:0,events:[{id:"W2",action:"Request reported",actor:"Sample Staff",at:"2026-12-01T08:30"}]},
  {id:"WO-1040",assetId:"AST-002",location:"Main Kitchen",issue:"Temperature sensor alert",priority:"high",status:"waitingParts",reporter:"Kitchen",assignee:"Sample Technician B",diagnosis:"Sensor suspected faulty",workPerformed:"",parts:[{name:"Sensor probe",quantity:1,unit:"piece",unitCost:450}],laborMinutes:30,downtimeMinutes:60,events:[{id:"W3",action:"Waiting for part",actor:"Sample Technician B",at:"2026-12-01T07:45"}]},
 ];
 const plans: PreventivePlan[] = [
  {id:"PM-001",assetId:"AST-001",title:"HVAC filter and coil inspection",intervalDays:30,nextDue:"2026-12-10",checklist:["Inspect filters","Check coil condition","Record operating readings"],enabled:true},
  {id:"PM-002",assetId:"AST-003",title:"Elevator safety inspection",intervalDays:90,nextDue:"2026-12-20",checklist:["Review inspection checklist","Record findings","Attach authorized service report"],enabled:true},
 ];
 return {assets,orders,plans,technicians:["Sample Technician A","Sample Technician B","Sample Engineering Lead"]};
}
