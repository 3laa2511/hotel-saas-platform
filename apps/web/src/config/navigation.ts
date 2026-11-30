import {
  BarChart3,
  BedDouble,
  CalendarRange,
  ConciergeBell,
  LayoutDashboard,
  ReceiptText,
  Settings2,
  Sparkles,
  UserRoundCheck,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { ModuleKey, ModuleStatus, NavGroupKey } from "@/types";

export interface ModuleDefinition {
  key: ModuleKey;
  to: ModulePath;
  icon: LucideIcon;
  group: NavGroupKey;
  /** "planned" modules render the shared coming-soon state instead of a workflow. */
  status: ModuleStatus;
}

export type ModulePath =
  | "/"
  | "/reservations"
  | "/front-desk"
  | "/rooms"
  | "/housekeeping"
  | "/maintenance"
  | "/guest-services"
  | "/folios"
  | "/reports"
  | "/settings";

export const MODULES: readonly ModuleDefinition[] = [
  { key: "overview", to: "/", icon: LayoutDashboard, group: "operations", status: "available" },
  { key: "reservations", to: "/reservations", icon: CalendarRange, group: "operations", status: "available" },
  { key: "frontDesk", to: "/front-desk", icon: UserRoundCheck, group: "operations", status: "available" },
  { key: "rooms", to: "/rooms", icon: BedDouble, group: "operations", status: "available" },
  { key: "housekeeping", to: "/housekeeping", icon: Sparkles, group: "operations", status: "available" },
  { key: "maintenance", to: "/maintenance", icon: Wrench, group: "operations", status: "available" },
  { key: "guestServices", to: "/guest-services", icon: ConciergeBell, group: "operations", status: "available" },
  { key: "folios", to: "/folios", icon: ReceiptText, group: "finance", status: "available" },
  { key: "reports", to: "/reports", icon: BarChart3, group: "finance", status: "available" },
  { key: "settings", to: "/settings", icon: Settings2, group: "administration", status: "available" },
];

export const NAV_GROUPS: readonly NavGroupKey[] = ["operations", "finance", "administration"];

export function getModule(key: ModuleKey): ModuleDefinition {
  const found = MODULES.find((module) => module.key === key);
  if (!found) throw new Error(`Unknown module: ${key}`);
  return found;
}

export function getModuleByPath(pathname: string): ModuleDefinition | undefined {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return MODULES.find((module) => module.to === normalized);
}