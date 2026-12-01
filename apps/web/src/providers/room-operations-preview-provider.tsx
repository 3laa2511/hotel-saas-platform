/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { initialVerificationRound, type VerificationRound } from "@/fixtures/physical-inventory";
import { createHousekeepingFixture, type HousekeepingTask } from "@/fixtures/housekeeping-operations";
import { createMaintenanceFixture, type WorkOrder } from "@/fixtures/maintenance-operations";

interface RoomOperationsPreviewContextValue {
  verificationRound: VerificationRound;
  setVerificationRound: Dispatch<SetStateAction<VerificationRound>>;
  housekeepingTasks: HousekeepingTask[];
  setHousekeepingTasks: Dispatch<SetStateAction<HousekeepingTask[]>>;
  maintenanceOrders: WorkOrder[];
  setMaintenanceOrders: Dispatch<SetStateAction<WorkOrder[]>>;
}

const RoomOperationsPreviewContext = createContext<RoomOperationsPreviewContextValue | null>(null);

/** Shared in-memory room-readiness state for the connected pilot UI journey only. */
export function RoomOperationsPreviewProvider({ children }: { children: ReactNode }) {
  const [verificationRound, setVerificationRound] = useState<VerificationRound>(() => ({
    ...initialVerificationRound,
    rooms: [...initialVerificationRound.rooms],
    observations: initialVerificationRound.observations.map((item) => ({ ...item, history: [...item.history] })),
    history: [...initialVerificationRound.history],
  }));
  const [housekeepingTasks, setHousekeepingTasks] = useState<HousekeepingTask[]>(() => createHousekeepingFixture().tasks);
  const [maintenanceOrders, setMaintenanceOrders] = useState<WorkOrder[]>(() => createMaintenanceFixture().orders);
  const value = useMemo(() => ({
    verificationRound, setVerificationRound, housekeepingTasks, setHousekeepingTasks, maintenanceOrders, setMaintenanceOrders,
  }), [verificationRound, housekeepingTasks, maintenanceOrders]);
  return <RoomOperationsPreviewContext.Provider value={value}>{children}</RoomOperationsPreviewContext.Provider>;
}

export function useRoomOperationsPreview() {
  const context = useContext(RoomOperationsPreviewContext);
  if (!context) throw new Error("useRoomOperationsPreview must be used inside RoomOperationsPreviewProvider");
  return context;
}
