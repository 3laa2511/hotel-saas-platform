export type Locale = 'en' | 'ar';

export type WorkspaceRole =
  | 'group_owner'
  | 'property_manager'
  | 'front_desk'
  | 'housekeeping_maintenance'
  | 'guest_portal'
  | 'platform_admin';

export type PropertyCategory = 'hotel' | 'serviced_apartment' | 'chalet' | 'guesthouse';

export interface Property {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  cityEn: string;
  cityAr: string;
  category: PropertyCategory;
  currency: string;
  timezone: string;
  vatRateBps: number;
  municipalityFeeBps: number;
  holdMinutes: number;
  status: 'active' | 'onboarding' | 'paused';
  heroImage: string;
  descriptionEn: string;
  descriptionAr: string;
  checkInTime: string;
  checkOutTime: string;
}

export interface RoomType {
  id: string;
  propertyId: string;
  code: string;
  nameEn: string;
  nameAr: string;
  maxAdults: number;
  maxChildren: number;
  bedConfigEn: string;
  bedConfigAr: string;
  baseRateMinor: number;
  weekendRateMinor: number;
  sizeSqm: number;
  image: string;
  amenitiesEn: string[];
  amenitiesAr: string[];
}

export type InventoryStatus = 'active' | 'closed' | 'out_of_service';
export type OccupancyStatus = 'vacant' | 'occupied';
export type HousekeepingStatus = 'clean' | 'dirty' | 'in_progress' | 'inspection';
export type MaintenanceStatus = 'clear' | 'reported' | 'in_progress';

export interface Room {
  id: string;
  propertyId: string;
  roomTypeId: string;
  roomNumber: string;
  floor: number;
  buildingEn: string;
  buildingAr: string;
  inventoryStatus: InventoryStatus;
  occupancyStatus: OccupancyStatus;
  housekeepingStatus: HousekeepingStatus;
  maintenanceStatus: MaintenanceStatus;
}

export type ReservationStatus =
  | 'hold'
  | 'confirmed'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled'
  | 'expired'
  | 'no_show';

export type BookingSource = 'direct_web' | 'walk_in' | 'phone' | 'corporate' | 'group_desk';

export interface RoomMoveEntry {
  roomId: string;
  roomNumber: string;
  movedAt: string;
  reason: string;
  actor: string;
}

export interface Reservation {
  id: string;
  reference: string;
  propertyId: string;
  roomTypeId: string;
  roomId: string | null;
  guestNameEn: string;
  guestNameAr: string;
  guestPhone: string;
  guestEmail: string;
  guestIdLast4: string;
  adults: number;
  children: number;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  status: ReservationStatus;
  source: BookingSource;
  ratePerNightMinor: number;
  roomSubtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  currency: string;
  holdExpiresAt: string | null;
  folioId: string | null;
  specialRequests: string;
  createdAt: string;
  roomHistory: RoomMoveEntry[];
}

export type FolioLineType = 'room_night' | 'service_charge' | 'tax' | 'adjustment' | 'reversal';
export type PaymentMethod = 'cash' | 'pos_card' | 'bank_transfer' | 'corporate_payer';

export interface FolioCharge {
  id: string;
  folioId: string;
  type: FolioLineType;
  descriptionEn: string;
  descriptionAr: string;
  amountMinor: number;
  sourceReference: string;
  createdAt: string;
  createdBy: string;
  reversedLineId: string | null;
}

export interface FolioPayment {
  id: string;
  folioId: string;
  method: PaymentMethod;
  amountMinor: number;
  payerName: string;
  referenceNumber: string;
  status: 'collected' | 'pending_verification' | 'reversed';
  createdAt: string;
  createdBy: string;
}

export interface Folio {
  id: string;
  propertyId: string;
  reservationId: string;
  reservationRef: string;
  currency: string;
  status: 'open' | 'settled' | 'closed';
  charges: FolioCharge[];
  payments: FolioPayment[];
}

export interface CashierShift {
  id: string;
  propertyId: string;
  cashierName: string;
  outletEn: string;
  outletAr: string;
  openedAt: string;
  closedAt: string | null;
  openingFloatMinor: number;
  expectedCashMinor: number;
  countedCashMinor: number | null;
  varianceMinor: number | null;
  varianceNote: string;
  status: 'open' | 'closed';
}

export type HousekeepingTaskStatus =
  | 'pending'
  | 'in_progress'
  | 'inspection'
  | 'clean'
  | 'reclean_required';

export interface HousekeepingTask {
  id: string;
  propertyId: string;
  roomId: string;
  roomNumber: string;
  taskType: 'turnover' | 'stayover' | 'deep_clean' | 'inspection';
  status: HousekeepingTaskStatus;
  assigneeName: string;
  priority: 'normal' | 'high' | 'vip';
  notes: string;
  updatedAt: string;
}

export type WorkOrderSeverity = 'low' | 'medium' | 'high' | 'urgent';
export type WorkOrderStatus = 'reported' | 'in_progress' | 'resolved' | 'cancelled';

export interface MaintenanceWorkOrder {
  id: string;
  propertyId: string;
  roomId: string | null;
  roomNumber: string | null;
  locationLabel: string;
  titleEn: string;
  titleAr: string;
  severity: WorkOrderSeverity;
  status: WorkOrderStatus;
  assigneeName: string;
  originTaskId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceCatalogItem {
  id: string;
  propertyId: string;
  category: 'housekeeping' | 'dining' | 'concierge' | 'maintenance';
  nameEn: string;
  nameAr: string;
  billingType: 'complimentary' | 'paid' | 'subject_to_confirmation';
  priceMinor: number;
  slaMinutes: number;
}

export type GuestServiceStatus =
  | 'new'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface GuestServiceRequest {
  id: string;
  propertyId: string;
  reservationId: string;
  reservationRef: string;
  roomId: string;
  roomNumber: string;
  serviceItemId: string;
  serviceNameEn: string;
  serviceNameAr: string;
  billingType: 'complimentary' | 'paid' | 'subject_to_confirmation';
  priceMinor: number;
  notes: string;
  status: GuestServiceStatus;
  assignedDepartment: string;
  postedToFolio: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformTenantControl {
  companyNameEn: string;
  companyNameAr: string;
  trialDays: number;
  graceDays: number;
  trialStatus: 'active_trial' | 'grace_period' | 'waived_rollout' | 'active_contract';
  trialEndsAt: string;
  maxProperties: number;
  maxRooms: number;
  overrideReason: string;
  lastUpdatedBy: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  propertyId: string;
  action: string;
  target: string;
  summaryEn: string;
  summaryAr: string;
}

export interface PropertyKPI {
  propertyId: string;
  totalRooms: number;
  sellableRooms: number;
  occupiedRooms: number;
  occupancyPct: number;
  adrMinor: number;
  revParMinor: number;
  collectedRevenueMinor: number;
  outstandingBalanceMinor: number;
  openHousekeepingCount: number;
  openMaintenanceCount: number;
  activeGuestRequestsCount: number;
}

export interface PlatformSnapshot {
  tenantControl: PlatformTenantControl;
  properties: Property[];
  roomTypes: RoomType[];
  rooms: Room[];
  reservations: Reservation[];
  folios: Folio[];
  cashierShifts: CashierShift[];
  housekeepingTasks: HousekeepingTask[];
  maintenanceOrders: MaintenanceWorkOrder[];
  serviceCatalog: ServiceCatalogItem[];
  guestRequests: GuestServiceRequest[];
  auditLog: AuditEvent[];
  kpisByProperty: Record<string, PropertyKPI>;
}
