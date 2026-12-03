import { describe, expect, it } from "vitest";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { createRoomOperationsPreviewState } from "@/fixtures/room-operations-preview";

describe("property-scoped room operations preview", () => {
  it("loads the sample room operations only for the designated pilot property", () => {
    const state = createRoomOperationsPreviewState(DEMO_PILOT_PROPERTY_ID);
    expect(state.verificationRound.propertyId).toBe(DEMO_PILOT_PROPERTY_ID);
    expect(state.housekeepingTasks.length).toBeGreaterThan(0);
    expect(state.housekeepingDefects.length).toBeGreaterThan(0);
    expect(state.maintenanceOrders.length).toBeGreaterThan(0);
  });

  it("starts other properties with empty operational records and a correctly scoped draft round", () => {
    const state = createRoomOperationsPreviewState("property-secondary");
    expect(state.verificationRound.propertyId).toBe("property-secondary");
    expect(state.verificationRound.status).toBe("draft");
    expect(state.verificationRound.rooms).toEqual([]);
    expect(state.verificationRound.observations).toEqual([]);
    expect(state.housekeepingTasks).toEqual([]);
    expect(state.housekeepingDefects).toEqual([]);
    expect(state.maintenanceOrders).toEqual([]);
  });

  it("does not reuse pilot sample identifiers in another property", () => {
    const state = createRoomOperationsPreviewState("property-secondary");
    expect(state.housekeepingTasks.some((task) => task.id === "HK-26001")).toBe(false);
    expect(state.maintenanceOrders.some((order) => order.id === "WO-1038")).toBe(false);
  });
});
