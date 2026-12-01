import { describe, expect, it } from "vitest";
import { canCloseWorkOrder, canTransitionWork, createMaintenanceFixture, maintenanceCost } from "@/fixtures/maintenance-operations";
describe("asset and maintenance workflow",()=>{
 it("enforces the request-to-work-order state machine",()=>{expect(canTransitionWork("reported","triaged")).toBe(true);expect(canTransitionWork("assigned","inProgress")).toBe(true);expect(canTransitionWork("review","closed")).toBe(true);expect(canTransitionWork("reported","closed")).toBe(false);});
 it("requires recorded work before a work order can close",()=>{const o=createMaintenanceFixture().orders[0]!;expect(canCloseWorkOrder({...o,status:"review"})).toBe(false);expect(canCloseWorkOrder({...o,status:"review",workPerformed:"Replaced faulty component"})).toBe(true);});
 it("calculates parts cost without treating it as an accounting posting",()=>{const o=createMaintenanceFixture().orders[2]!;expect(maintenanceCost(o)).toBe(450);});
 it("links preventive plans to registered assets and retains sample lifecycle history",()=>{const f=createMaintenanceFixture();expect(f.plans.every(p=>f.assets.some(a=>a.id===p.assetId))).toBe(true);expect(f.assets.every(a=>a.events.length>0)).toBe(true);});
});
