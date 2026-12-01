import {
  Activity,
  BadgePercent,
  BedDouble,
  BookOpenCheck,
  Building2,
  CalendarClock,
  CalendarRange,
  ClipboardCheck,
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
  Wrench,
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
  | "/housekeeping"
  | "/maintenance"
  | "/guest-services"
  | "/folios"
  | "/reports"
  | "/settings"
  | "/platform-control"
  | "/company-lifecycle"
  | "/organization-structure"
  | "/people-access"
  | "/module-catalogue";

export const MODULES: readonly ModuleDefinition[] = [
  { key: "overview", to: "/", icon: LayoutDashboard, group: "operations", workspaces: ["platform", "company", "property", "employee", "guest", "owner"], status: "preview" },
  { key: "platformControl", to: "/platform-control", icon: Gauge, group: "platform", workspaces: ["platform"], status: "preview" },
  { key: "companyPortfolio", to: "/company-lifecycle", icon: Building2, group: "company", workspaces: ["platform", "company", "owner"], status: "preview" },
  { key: "peopleAccess", to: "/people-access", icon: Users, group: "company", workspaces: ["platform", "company"], status: "preview" },
  { key: "centralDepartments", to: "/organization-structure", icon: Network, group: "company", workspaces: ["company"], status: "preview" },
  { key: "approvals", catalogue: true, icon: ClipboardCheck, group: "governance", workspaces: ["company", "property"], status: "planned" },
  { key: "hr", icon: ContactRound, group: "people", workspaces: ["company", "property", "employee"], status: "partial" },
  { key: "attendance", to: "/module-catalogue", icon: CalendarClock, group: "people", workspaces: ["company", "property", "employee"], status: "planned" },
  { key: "scheduling", to: "/module-catalogue", icon: CalendarRange, group: "people", workspaces: ["company", "property", "employee"], status: "planned" },
  { key: "reservations", to: "/reservations", icon: CalendarRange, group: "operations", workspaces: ["company", "property", "guest"], status: "preview" },
  { key: "frontDesk", to: "/front-desk", icon: UserRoundCheck, group: "operations", workspaces: ["company", "property"], status: "preview" },
  { key: "rooms", to: "/rooms", icon: BedDouble, group: "operations", workspaces: ["company", "property"], status: "preview" },
  { key: "housekeeping", to: "/housekeeping", icon: Sparkles, group: "operations", workspaces: ["company", "property"], status: "partial" },
  { key: "maintenance", to: "/maintenance", icon: Wrench, group: "operations", workspaces: ["company", "property"], status: "partial" },
  { key: "guestServices", to: "/guest-services", icon: ConciergeBell, group: "guest", workspaces: ["company", "property", "guest"], status: "partial" },
  { key: "folios", to: "/folios", icon: ReceiptText, group: "finance", workspaces: ["company", "property", "guest"], status: "preview" },
  { key: "reports", to: "/reports", icon: Activity, group: "finance", workspaces: ["platform", "company", "property", "owner"], status: "partial" },
  { key: "settings", to: "/settings", icon: Settings2, group: "governance", workspaces: ["platform", "company", "property"], status: "partial" },
  { key: "procurement", to: "/module-catalogue", icon: BookOpenCheck, group: "supplyChain", workspaces: ["company", "property"], status: "planned" },
  { key: "inventory", to: "/module-catalogue", icon: Warehouse, group: "supplyChain", workspaces: ["company", "property"], status: "planned" },
  { key: "foodBeverage", to: "/module-catalogue", icon: Package, group: "operations", workspaces: ["property"], status: "planned" },
  { key: "revenueManagement", to: "/revenue-management", icon: BadgePercent, group: "finance", workspaces: ["company", "property"], status: "partial" },
  { key: "groupBookings", to: "/module-catalogue", icon: Hotel, group: "operations", workspaces: ["company", "property"], status: "planned" },
  { key: "guestPortal", to: "/module-catalogue", icon: KeyRound, group: "guest", workspaces: ["guest"], status: "planned" },
  { key: "guestMessaging", to: "/module-catalogue", icon: Headset, group: "guest", workspaces: ["guest", "property"], status: "planned" },
  { key: "loyalty", to: "/module-catalogue", icon: BadgePercent, group: "guest", workspaces: ["guest", "company", "property"], status: "planned" },
  { key: "ownerReports", to: "/module-catalogue", icon: FileText, group: "finance", workspaces: ["owner"], status: "planned" },
  { key: "auditCompliance", to: "/module-catalogue", icon: ShieldCheck, group: "governance", workspaces: ["platform", "company"], status: "planned" },
  { key: "integrations", to: "/module-catalogue", icon: Network, group: "governance", workspaces: ["platform", "company"], status: "planned" },
  { key: "analytics", to: "/module-catalogue", icon: Gauge, group: "finance", workspaces: ["company", "property", "owner"], status: "planned" },
  { key: "assetsFacilities", to: "/module-catalogue", icon: Warehouse, group: "operations", workspaces: ["company", "property"], status: "planned" },
  { key: "safety", to: "/module-catalogue", icon: LockKeyhole, group: "governance", workspaces: ["company", "property"], status: "planned" },
  { key: "sustainability", to: "/module-catalogue", icon: Activity, group: "governance", workspaces: ["company", "property"], status: "planned" },
  { key: "vendorManagement", to: "/module-catalogue", icon: Handshake, group: "supplyChain", workspaces: ["company", "property"], status: "planned" },
  { key: "directBooking", to: "/module-catalogue", icon: Hotel, group: "guest", workspaces: ["company", "property"], status: "planned" },
  { key: "contactCenter", to: "/module-catalogue", icon: Headset, group: "guest", workspaces: ["company", "property"], status: "planned" },
  { key: "privacy", to: "/module-catalogue", icon: ShieldCheck, group: "governance", workspaces: ["platform", "company", "guest"], status: "planned" },
  { key: "documents", to: "/module-catalogue", icon: FileCheck2, group: "company", workspaces: ["company", "property", "employee", "owner"], status: "planned" },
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
