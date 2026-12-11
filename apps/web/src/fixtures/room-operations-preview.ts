import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";
import { initialVerificationRound, type VerificationRound } from "@/fixtures/physical-inventory";
import { createHousekeepingFixture, type HousekeepingDefect, type HousekeepingTask } from "@/fixtures/housekeeping-operations";
import { createMaintenanceFixture, type WorkOrder, type MaintenanceAsset } from "@/fixtures/maintenance-operations";

export interface RoomOperationsPreviewState {
  verificationRound: VerificationRound;
  housekeepingTasks: HousekeepingTask[];
  housekeepingDefects: HousekeepingDefect[];
  maintenanceAssets: MaintenanceAsset[];
  maintenanceOrders: WorkOrder[];
}

/** Only the designated pilot property receives sample operational records. Other properties start empty. */
export function createRoomOperationsPreviewState(propertyId: string): RoomOperationsPreviewState {
  if (propertyId === DEMO_PILOT_PROPERTY_ID) {
    const housekeeping = createHousekeepingFixture();
    const maintenance = createMaintenanceFixture();
    return {
      verificationRound: {
        ...initialVerificationRound,
        rooms: [...initialVerificationRound.rooms],
        observations: initialVerificationRound.observations.map((item) => ({ ...item, history: [...item.history] })),
        history: [...initialVerificationRound.history],
      },
      housekeepingTasks: housekeeping.tasks,
      housekeepingDefects: housekeeping.defects,
      maintenanceAssets: maintenance.assets,
      maintenanceOrders: maintenance.orders,
    };
  }
  return {
    verificationRound: {
      id: "VR-" + propertyId,
      propertyId,
      title: "Room verification",
      templateVersion: "ROOM-BASELINE v1.0",
      status: "draft",
      rooms: [],
      coordinator: "",
      verifier: "",
      reviewer: "",
      approver: "",
      observations: [],
      history: [],
    },
    housekeepingTasks: [],
    housekeepingDefects: [],
    maintenanceAssets: [],
    maintenanceOrders: [],
  };
}
