import {
  Activity,
  BadgePercent,
  BedDouble,
  BookOpenCheck,
  Building2,
  CalendarClock,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  ConciergeBell,
  ContactRound,
  FileCheck2,
  FileText,
  Gauge,
  Handshake,
  Headset,
  Hotel,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  Network,
  Package,
  ReceiptText,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  UserRoundCheck,
  Warehouse,
  Wallet,
  Wrench,
  WashingMachine,
  type LucideIcon,
} from "lucide-react";

import type { ModuleKey, ModuleStatus, NavGroupKey, WorkspaceKind } from "@/types";

export interface ModuleDefinition {
  key: ModuleKey;
  /** Planned modules have no route and render as disabled catalogue entries. */
  to?: ModulePath;
  icon: LucideIcon;
  group: NavGroupKey;
  workspaces: readonly WorkspaceKind[];
  status: ModuleStatus;
  catalogue?: boolean;
}

export type ModulePath =
  | "/"
  | "/reservations"
  | "/revenue-management"
  | "/front-desk"
  | "/rooms"
  | "/guest-directory"
  | "/housekeeping"
  | "/maintenance"
  | "/inventory"
  | "/laundry"
  | "/procurement"
  | "/guest-services"
  | "/folios"
  | "/finance"
  | "/reports"
  | "/settings"
  | "/platform-control"
  | "/company-lifecycle"
  | "/organization-structure"
  | "/people-access"
  | "/my-work"
  | "/shift-scheduling"
  | "/attendance"
  | "/leave-management";

export const MODULES: readonly ModuleDefinition[] = [
  { key: "overview", to: "/", icon: LayoutDashboard, group: "operations", workspaces: ["platform", "company", "property", "employee", "guest", "owner"], status: "preview" },
  { key: "platformControl", to: "/platform-control", icon: Gauge, group: "platform", workspaces: ["platform"], status: "preview" },
  { key: "companyPortfolio", to: "/company-lifecycle", icon: Building2, group: "company", workspaces: ["platform", "company", "owner"], status: "preview" },
  { key: "peopleAccess", to: "/people-access", icon: Users, group: "company", workspaces: ["platform", "company"], status: "preview" },
  { key: "centralDepartments", to: "/organization-structure", icon: Network, group: "company", workspaces: ["company"], status: "preview" },
  { key: "approvals", catalogue: true, icon: ClipboardCheck, group: "governance", workspaces: ["company", "property"], status: "partial" },
  { key: "hr", to: "/leave-management", icon: ContactRound, group: "people", workspaces: ["company", "property", "employee"], status: "partial" },
  { key: "myWork", to: "/my-work", icon: ClipboardList, group: "people", workspaces: ["company", "property", "employee"], status: "preview" },
  { key: "attendance", to: "/attendance", icon: CalendarClock, group: "people", workspaces: ["company", "property", "employee"], status: "partial" },
  { key: "scheduling", to: "/shift-scheduling", icon: CalendarRange, group: "people", workspaces: ["company", "property", "employee"], status: "preview" },
  { key: "reservations", to: "/reservations", icon: CalendarRange, group: "operations", workspaces: ["company", "property", "guest"], status: "preview" },
  { key: "frontDesk", to: "/front-desk", icon: UserRoundCheck, group: "operations", workspaces: ["company", "property"], status: "preview" },
  { key: "rooms", to: "/rooms", icon: BedDouble, group: "operations", workspaces: ["company", "property"], status: "preview" },
  { key: "housekeeping", to: "/housekeeping", icon: Sparkles, group: "operations", workspaces: ["company", "property"], status: "partial" },
  { key: "maintenance", to: "/maintenance", icon: Wrench, group: "operations", workspaces: ["company", "property"], status: "partial" },
  { key: "guestDirectory", to: "/guest-directory", icon: Users, group: "guest", workspaces: ["company", "property"], status: "preview" },
  { key: "guestServices", to: "/guest-services", icon: ConciergeBell, group: "guest", workspaces: ["company", "property", "guest"], status: "partial" },
  { key: "folios", to: "/folios", icon: ReceiptText, group: "finance", workspaces: ["company", "property", "guest"], status: "preview" },
  { key: "finance", to: "/finance", icon: Wallet, group: "finance", workspaces: ["company", "property"], status: "partial" },
  { key: "reports", to: "/reports", icon: Activity, group: "finance", workspaces: ["platform", "company", "property", "owner"], status: "partial" },
  { key: "settings", to: "/settings", icon: Settings2, group: "governance", workspaces: ["platform", "company", "property"], status: "partial" },
  { key: "procurement", to: "/procurement", icon: BookOpenCheck, group: "supplyChain", workspaces: ["company", "property"], status: "preview" },
  { key: "inventory", to: "/inventory", icon: Warehouse, group: "supplyChain", workspaces: ["company", "property"], status: "partial" },
  { key: "laundry", to: "/laundry", icon: WashingMachine, group: "supplyChain", workspaces: ["property"], status: "partial" },
  { key: "foodBeverage", catalogue: true, icon: Package, group: "operations", workspaces: ["property"], status: "partial" },
  { key: "revenueManagement", to: "/revenue-management", icon: BadgePercent, group: "finance", workspaces: ["company", "property"], status: "partial" },
  { key: "groupBookings", catalogue: true, icon: Hotel, group: "operations", workspaces: ["company", "property"], status: "partial" },
  { key: "guestPortal", catalogue: true, icon: KeyRound, group: "guest", workspaces: ["guest"], status: "partial" },
  { key: "guestMessaging", catalogue: true, icon: Headset, group: "guest", workspaces: ["guest", "property"], status: "partial" },
  { key: "loyalty", catalogue: true, icon: BadgePercent, group: "guest", workspaces: ["guest", "company", "property"], status: "partial" },
  { key: "ownerReports", catalogue: true, icon: FileText, group: "finance", workspaces: ["owner"], status: "partial" },
  { key: "auditCompliance", catalogue: true, icon: ShieldCheck, group: "governance", workspaces: ["platform", "company"], status: "partial" },
  { key: "integrations", catalogue: true, icon: Network, group: "governance", workspaces: ["platform", "company"], status: "partial" },
  { key: "analytics", catalogue: true, icon: Gauge, group: "finance", workspaces: ["company", "property", "owner"], status: "partial" },
  { key: "assetsFacilities", catalogue: true, icon: Warehouse, group: "operations", workspaces: ["company", "property"], status: "partial" },
  { key: "safety", catalogue: true, icon: LockKeyhole, group: "governance", workspaces: ["company", "property"], status: "partial" },
  { key: "sustainability", catalogue: true, icon: Activity, group: "governance", workspaces: ["company", "property"], status: "partial" },
  { key: "vendorManagement", catalogue: true, icon: Handshake, group: "supplyChain", workspaces: ["company", "property"], status: "partial" },
  { key: "directBooking", catalogue: true, icon: Hotel, group: "guest", workspaces: ["company", "property"], status: "partial" },
  { key: "contactCenter", catalogue: true, icon: Headset, group: "guest", workspaces: ["company", "property"], status: "partial" },
  { key: "privacy", catalogue: true, icon: ShieldCheck, group: "governance", workspaces: ["platform", "company", "guest"], status: "partial" },
  { key: "documents", catalogue: true, icon: FileCheck2, group: "company", workspaces: ["company", "property", "employee", "owner"], status: "partial" },
];

export const NAV_GROUPS: readonly NavGroupKey[] = [
  "platform", "company", "operations", "guest", "people", "supplyChain", "finance", "governance",
];

export function getModule(key: ModuleKey): ModuleDefinition {
  const found = MODULES.find((module) => module.key === key);
  if (!found) throw new Error(`Unknown module: ${key}`);
  return found;
}

export function getModuleByPath(pathname: string): ModuleDefinition | undefined {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return MODULES.find((module) => module.to === normalized);
}
