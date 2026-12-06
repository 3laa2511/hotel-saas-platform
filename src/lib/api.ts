import type {
  FolioCharge,
  GuestServiceStatus,
  HousekeepingTaskStatus,
  InventoryStatus,
  PaymentMethod,
  PlatformSnapshot,
  PlatformTenantControl,
  RoomType,
  WorkOrderSeverity,
  WorkOrderStatus,
} from '../types/domain';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export interface AvailabilityResult {
  roomType: RoomType;
  nights: number;
  capacityOk: boolean;
  availableCount: number;
  ratePerNightMinor: number;
  roomSubtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  currency: string;
}

export const api = {
  getSnapshot: () => requestJson<PlatformSnapshot>('/api/snapshot'),

  checkAvailability: (payload: {
    propertyId: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    children: number;
  }) => requestJson<{ results: AvailabilityResult[] }>('/api/availability', { method: 'POST', body: JSON.stringify(payload) }),

  createHold: (payload: {
    propertyId: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    children: number;
    guestNameEn: string;
    guestNameAr?: string;
    guestPhone: string;
    guestEmail: string;
    specialRequests?: string;
  }) => requestJson<{ reservation: PlatformSnapshot['reservations'][number]; snapshot: PlatformSnapshot }>('/api/holds', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  confirmReservation: (id: string, actor?: string) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/reservations/${id}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ actor }),
    }),

  cancelReservation: (id: string, actor?: string) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/reservations/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ actor }),
    }),

  createWalkIn: (payload: {
    propertyId: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    children: number;
    guestNameEn: string;
    guestPhone: string;
    guestEmail: string;
    guestIdLast4: string;
    checkInImmediately?: boolean;
  }) =>
    requestJson<{ snapshot: PlatformSnapshot }>('/api/reservations/walk-in', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  checkIn: (id: string, payload: { guestIdLast4?: string; managerOverride?: boolean; overrideReason?: string; actor?: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/stays/${id}/check-in`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  moveRoom: (id: string, payload: { targetRoomId: string; reason: string; actor?: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/stays/${id}/room-move`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  checkOut: (id: string, payload: { managerOverride?: boolean; overrideReason?: string; actor?: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/stays/${id}/check-out`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addFolioCharge: (
    folioId: string,
    payload: { descriptionEn: string; descriptionAr?: string; amountMinor: number; type?: FolioCharge['type']; actor?: string }
  ) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/folios/${folioId}/charges`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reverseFolioCharge: (folioId: string, chargeId: string, payload: { reason: string; actor?: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/folios/${folioId}/charges/${chargeId}/reverse`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recordPayment: (
    folioId: string,
    payload: { method: PaymentMethod; amountMinor: number; payerName: string; referenceNumber: string; actor?: string }
  ) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/folios/${folioId}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyTransfer: (folioId: string, paymentId: string) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/folios/${folioId}/payments/${paymentId}/verify`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  openCashierShift: (payload: { propertyId: string; cashierName: string; openingFloatMinor: number }) =>
    requestJson<{ snapshot: PlatformSnapshot }>('/api/cashier-shifts/open', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  closeCashierShift: (shiftId: string, payload: { countedCashMinor: number; varianceNote: string; actor?: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/cashier-shifts/${shiftId}/close`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateRoomInventory: (roomId: string, payload: { inventoryStatus: InventoryStatus; reason: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/rooms/${roomId}/inventory`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateHousekeepingTask: (taskId: string, payload: { status: HousekeepingTaskStatus; assigneeName?: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/housekeeping/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  createMaintenanceOrder: (payload: {
    propertyId: string;
    roomId: string | null;
    titleEn: string;
    titleAr?: string;
    severity: WorkOrderSeverity;
    assigneeName?: string;
    originTaskId?: string | null;
  }) =>
    requestJson<{ snapshot: PlatformSnapshot }>('/api/maintenance', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMaintenanceOrder: (workOrderId: string, payload: { status: WorkOrderStatus }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/maintenance/${workOrderId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  createGuestServiceRequest: (payload: { reservationId: string; serviceItemId: string; notes: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>('/api/guest-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateGuestServiceRequest: (id: string, payload: { status: GuestServiceStatus; postToFolio?: boolean; actor?: string }) =>
    requestJson<{ snapshot: PlatformSnapshot }>(`/api/guest-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updatePlatformControl: (payload: {
    trialStatus: PlatformTenantControl['trialStatus'];
    maxProperties: number;
    maxRooms: number;
    overrideReason: string;
  }) =>
    requestJson<{ snapshot: PlatformSnapshot }>('/api/platform/control', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
