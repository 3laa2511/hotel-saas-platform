import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { canTransitionPublicBookingRequest, createPublicBookingRequestId } from "@/fixtures/booking-request-workflow";

export type PublicBookingRequestStatus = "new" | "reviewing" | "ready" | "converted" | "declined";
export interface PublicBookingQuoteSnapshot {
  version: 1;
  currency: string;
  arrival: string;
  departure: string;
  ratePlanId: string;
  nightlyRatesPiasters: number[];
  roomSubtotalPiasters: number;
  taxesPiasters: number;
  feesPiasters: number;
  totalPiasters: number;
  capturedAt: string;
}
export interface PublicBookingRequest {
  id: string;
  createdAt: string;
  status: PublicBookingRequestStatus;
  kind: "stay" | "service";
  guestName: string;
  email: string;
  phone: string;
  destination: string;
  propertyId?: string;
  propertyName?: string;
  arrival?: string;
  departure?: string;
  rooms?: { roomTypeId: string; roomName: string; adults: number; children: number; childAges: number[] }[];
  roomRatePlans?: { roomTypeId: string; ratePlanId: string; mealPlanId: string; refundable: boolean | null; cancellationDeadlineHours: number | null; depositPiasters: number | null }[];
  quoteSnapshot?: PublicBookingQuoteSnapshot;
  extraIds?: string[];
  extras?: string[];
  serviceName?: string;
  providerName?: string;
  serviceDate?: string;
  serviceTime?: string;
  participants?: number;
  paymentPreference: string;
  specialRequests: string;
}
interface BookingRequestContextValue {
  requests: PublicBookingRequest[];
  addRequest: (request: Omit<PublicBookingRequest, "id" | "createdAt" | "status">) => string;
  updateRequestStatus: (id: string, status: PublicBookingRequestStatus) => void;
}
const BookingRequestContext = createContext<BookingRequestContextValue | null>(null);

/** Shared in-memory bridge between public booking and the internal reservations workspace. */
export function BookingRequestPreviewProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<PublicBookingRequest[]>([]);
  const requestSequence = useRef(0);
  const value = useMemo<BookingRequestContextValue>(() => ({
    requests,
    addRequest: (request) => {
      const timestamp = Date.now().toString(36).toUpperCase();
      let id: string;
      do {
        requestSequence.current += 1;
        id = createPublicBookingRequestId(Date.now(), requestSequence.current);
      } while (requests.some((existing) => existing.id === id));
      setRequests((current) => [{ ...request, id, createdAt: new Date().toISOString(), status: "new" }, ...current]);
      return id;
    },
    updateRequestStatus: (id, status) => setRequests((current) => current.map((request) => request.id === id && canTransitionPublicBookingRequest(request.status, status) ? { ...request, status } : request)),
  }), [requests]);
  return <BookingRequestContext.Provider value={value}>{children}</BookingRequestContext.Provider>;
}
export function useBookingRequestPreview() {
  const context = useContext(BookingRequestContext);
  if (!context) throw new Error("useBookingRequestPreview must be used inside BookingRequestPreviewProvider");
  return context;
}
