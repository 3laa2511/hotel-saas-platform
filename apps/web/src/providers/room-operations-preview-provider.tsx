/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useWorkspace } from "@/providers/workspace-provider";
import { createRoomOperationsPreviewState } from "@/fixtures/room-operations-preview";

import type { VerificationRound } from "@/services/physical-inventory";
import type { HousekeepingDefect, HousekeepingTask } from "@/fixtures/housekeeping-operations";
import type { WorkOrder, MaintenanceAsset } from "@/fixtures/maintenance-operations";

interface RoomOperationsPreviewContextValue {
  verificationRound: VerificationRound;
  setVerificationRound: Dispatch<SetStateAction<VerificationRound>>;
  housekeepingTasks: HousekeepingTask[];
  setHousekeepingTasks: Dispatch<SetStateAction<HousekeepingTask[]>>;
  housekeepingDefects: HousekeepingDefect[];
  setHousekeepingDefects: Dispatch<SetStateAction<HousekeepingDefect[]>>;
  maintenanceAssets: MaintenanceAsset[];
  setMaintenanceAssets: Dispatch<SetStateAction<MaintenanceAsset[]>>;
  maintenanceOrders: WorkOrder[];
  setMaintenanceOrders: Dispatch<SetStateAction<WorkOrder[]>>;
}

const RoomOperationsPreviewContext = createContext<RoomOperationsPreviewContextValue | null>(null);

/** Shared in-memory room-readiness state, remounted whenever the selected property changes. */
export function RoomOperationsPreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId } = useWorkspace();
  return <PropertyRoomOperationsPreview key={propertyId} propertyId={propertyId}>{children}</PropertyRoomOperationsPreview>;
}

function PropertyRoomOperationsPreview({ propertyId, children }: { propertyId: string; children: ReactNode }) {
  const [initial] = useState(() => createRoomOperationsPreviewState(propertyId));
  const [verificationRound, setVerificationRound] = useState<VerificationRound>(initial.verificationRound);
  const [housekeepingTasks, setHousekeepingTasks] = useState<HousekeepingTask[]>(initial.housekeepingTasks);
  const [housekeepingDefects, setHousekeepingDefects] = useState<HousekeepingDefect[]>(initial.housekeepingDefects);
  const [maintenanceAssets,setMaintenanceAssets]=useState<MaintenanceAsset[]>(initial.maintenanceAssets);
  const [maintenanceOrders, setMaintenanceOrders] = useState<WorkOrder[]>(initial.maintenanceOrders);
  const value = useMemo(() => ({
    verificationRound, setVerificationRound, housekeepingTasks, setHousekeepingTasks, housekeepingDefects, setHousekeepingDefects, maintenanceAssets,setMaintenanceAssets,maintenanceOrders, setMaintenanceOrders,
  }), [verificationRound, housekeepingTasks, housekeepingDefects, maintenanceAssets, maintenanceOrders]);
  return <RoomOperationsPreviewContext.Provider value={value}>{children}</RoomOperationsPreviewContext.Provider>;
}

export function useRoomOperationsPreview() {
  const context = useContext(RoomOperationsPreviewContext);
  if (!context) throw new Error("useRoomOperationsPreview must be used inside RoomOperationsPreviewProvider");
  return context;
}
