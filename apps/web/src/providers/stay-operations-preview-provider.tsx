/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createStayOperationsFixture, type StayReservation } from "@/fixtures/stay-operations";
import { hasOperationalPreview } from "@/fixtures/properties";
import { useWorkspace } from "@/providers/workspace-provider";

interface StayOperationsPreviewValue {
  reservations: StayReservation[];
  setReservations: Dispatch<SetStateAction<StayReservation[]>>;
}
const StayOperationsPreviewContext = createContext<StayOperationsPreviewValue | null>(null);

function PropertyStayOperationsPreviewProvider({ propertyId, children }: { propertyId: string; children: ReactNode }) {
  const [reservations, setReservations] = useState<StayReservation[]>(() =>
    hasOperationalPreview(propertyId) ? createStayOperationsFixture().reservations : [],
  );
  const value = useMemo(() => ({ reservations, setReservations }), [reservations]);
  return <StayOperationsPreviewContext.Provider value={value}>{children}</StayOperationsPreviewContext.Provider>;
}

/** One property-scoped in-memory reservation source shared by Reservations, Front Desk and Stay Operations. */
export function StayOperationsPreviewProvider({ children }: { children: ReactNode }) {
  const { propertyId } = useWorkspace();
  return <PropertyStayOperationsPreviewProvider key={propertyId} propertyId={propertyId}>{children}</PropertyStayOperationsPreviewProvider>;
}
export function useStayOperationsPreview() {
  const context = useContext(StayOperationsPreviewContext);
  if (!context) throw new Error("useStayOperationsPreview must be used inside StayOperationsPreviewProvider");
  return context;
}
