import { describe, expect, it } from "vitest";
import { canCloseWorkOrder, canAssignWorkOrder, canSubmitWorkOrderForReview, canTransitionWork, createMaintenanceFixture, createMaintenanceWorkOrderFromHousekeepingDefect, filterWorkOrdersForTechnician, getRoomMaintenanceStateAfterWorkOrderChange, maintenanceCost } from "@/fixtures/maintenance-operations";
describe("asset and maintenance workflow",()=>{
 it("enforces the request-to-work-order state machine",()=>{expect(canTransitionWork("reported","triaged")).toBe(true);expect(canTransitionWork("assigned","inProgress")).toBe(true);expect(canTransitionWork("review","closed")).toBe(true);expect(canTransitionWork("reported","closed")).toBe(false);});
 it("limits technicians to work orders assigned to their employee account",()=>{const orders=createMaintenanceFixture().orders;const visible=filterWorkOrdersForTechnician(orders,"ENG-A",(assignee)=>assignee==="Sample Technician A"?"ENG-A":assignee==="Sample Technician B"?"ENG-B":undefined);expect(visible.map(order=>order.id)).toEqual(["WO-1038"]);expect(filterWorkOrdersForTechnician(orders,"")).toEqual([]);});
 it("requires recorded work before a work order can close",()=>{const o=createMaintenanceFixture().orders[0]!;expect(canCloseWorkOrder({...o,status:"review"})).toBe(false);expect(canCloseWorkOrder({...o,status:"review",workPerformed:"Replaced faulty component"})).toBe(true);});
 it("requires a linked employee account before assignment",()=>{const o=createMaintenanceFixture().orders[0]!;expect(canAssignWorkOrder(o)).toBe(false);expect(canAssignWorkOrder({...o,assignee:"Old free-text technician"})).toBe(false);expect(canAssignWorkOrder({...o,assignedEmployeeId:"EMP-01"})).toBe(true);});
 it("requires meaningful work evidence before an in-progress order can be submitted for review",()=>{const o=createMaintenanceFixture().orders[0]!;expect(canSubmitWorkOrderForReview({...o,status:"inProgress"},"")).toBe(false);expect(canSubmitWorkOrderForReview({...o,status:"inProgress"},"fixed")).toBe(false);expect(canSubmitWorkOrderForReview({...o,status:"inProgress"},"Replaced faulty component")).toBe(true);expect(canSubmitWorkOrderForReview({...o,status:"assigned"},"Replaced faulty component")).toBe(false);});
 it("creates a stable maintenance work order linked to the originating housekeeping defect",()=>{const input={defectId:"DEF-26099",taskId:"HK-26004",description:"Broken bathroom fixture",severity:"critical" as const,roomId:"UNIT-0202",roomCode:"0202",createdAt:"2026-12-01T09:00:00.000Z"};const order=createMaintenanceWorkOrderFromHousekeepingDefect(input);expect(order.id).toBe("WO-HK-DEF-26099");expect(order.originDefectId).toBe(input.defectId);expect(order.originHousekeepingTaskId).toBe(input.taskId);expect(order.unitId).toBe(input.roomId);expect(order.priority).toBe("urgent");expect(order.status).toBe("reported");expect(createMaintenanceWorkOrderFromHousekeepingDefect(input).id).toBe(order.id);});
 it("does not clear a room's maintenance state when a work order is cancelled",()=>{
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"cancelled",hasOtherOpenOrders:false,currentState:"reported"})).toBe("reported");
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"cancelled",hasOtherOpenOrders:false,currentState:"outOfOrder"})).toBe("outOfOrder");
 });
 it("clears maintenance only after a closed repair and retains restrictions for other open work",()=>{
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"closed",hasOtherOpenOrders:false,currentState:"reported"})).toBe("clear");
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"closed",hasOtherOpenOrders:true,currentState:"reported"})).toBe("reported");
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"inProgress",hasOtherOpenOrders:false,currentState:"clear"})).toBe("reported");
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"assigned",hasOtherOpenOrders:false,currentState:"outOfOrder"})).toBe("outOfOrder");
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"closed",hasOtherOpenOrders:true,currentState:"outOfOrder"})).toBe("outOfOrder");
 });
 it("never downgrades an out-of-order room when a new maintenance report is opened",()=>{
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"reported",hasOtherOpenOrders:true,currentState:"outOfOrder"})).toBe("outOfOrder");
  expect(getRoomMaintenanceStateAfterWorkOrderChange({status:"reported",hasOtherOpenOrders:false,currentState:"clear"})).toBe("reported");
 });
 it("calculates parts cost without treating it as an accounting posting",()=>{const o=createMaintenanceFixture().orders[2]!;expect(maintenanceCost(o)).toBe(450);});
 it("links preventive plans to registered assets and retains sample lifecycle history",()=>{const f=createMaintenanceFixture();expect(f.plans.every(p=>f.assets.some(a=>a.id===p.assetId))).toBe(true);expect(f.assets.every(a=>a.events.length>0)).toBe(true);});
});
