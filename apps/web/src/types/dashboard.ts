import type { ClockTime, IsoDate, LocalizedText } from "./common";

export interface DashboardKpis {
  occupancyPct: number;
  /** Change versus the same weekday last week, in percentage points. */
  occupancyDeltaPts: number;
  occupiedRooms: number;
  totalRooms: number;
  arrivalsToday: number;
  arrivalsCheckedIn: number;
  departuresToday: number;
  departuresCheckedOut: number;
  inHouseGuests: number;
  availableRooms: number;
  openServiceTasks: number;
  overdueServiceTasks: number;
}

export interface OccupancyPoint {
  date: IsoDate;
  occupancyPct: number;
}

export interface ArrivalsSummary {
  expected: number;
  checkedIn: number;
  pending: number;
  earlyArrivalRequests: number;
}

export interface DeparturesSummary {
  expected: number;
  checkedOut: number;
  pending: number;
  lateCheckoutRequests: number;
}

export type MovementKind = "arrival" | "departure";
export type MovementStatus = "expected" | "checkedIn" | "dueOut" | "checkedOut" | "lateCheckout";

export interface GuestMovement {
  id: string;
  kind: MovementKind;
  guestName: LocalizedText;
  roomNumber: string;
  time: ClockTime;
  nights: number;
  status: MovementStatus;
}

export type RoomReadinessStatus =
  | "inspected"
  | "clean"
  | "inProgress"
  | "dirty"
  | "outOfOrder"
  | "outOfService";

export interface RoomReadinessBucket {
  status: RoomReadinessStatus;
  rooms: number;
}

export type TaskPriority = "critical" | "high" | "normal";
export type TaskDepartment = "housekeeping" | "maintenance" | "guestServices" | "frontDesk";
export type TaskStatus = "open" | "inProgress" | "overdue";

export interface ServiceTask {
  id: string;
  title: LocalizedText;
  department: TaskDepartment;
  priority: TaskPriority;
  status: TaskStatus;
  roomNumber: string | null;
  dueAt: ClockTime;
  assignee: LocalizedText | null;
}

export interface DashboardSnapshot {
  propertyId: string;
  businessDate: IsoDate;
  /** True when the figures come from fixtures. The UI must label them as sample data. */
  isSample: boolean;
  kpis: DashboardKpis;
  occupancyTrend: OccupancyPoint[];
  arrivals: ArrivalsSummary;
  departures: DeparturesSummary;
  movements: GuestMovement[];
  roomReadiness: RoomReadinessBucket[];
  urgentTasks: ServiceTask[];
}