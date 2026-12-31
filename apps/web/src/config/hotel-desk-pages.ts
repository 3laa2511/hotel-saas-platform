import {
  BedDouble,
  Building2,
  CalendarDays,
  CalendarPlus,
  ConciergeBell,
  DoorOpen,
  Globe2,
  ListChecks,
  Tags,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { DeskSection } from "@/lib/smart-desk";

export type Label = readonly [string, string];
type DeskPage = {
  id: DeskSection;
  group: "property" | "booking" | "stay";
  icon: LucideIcon;
  label: Label;
  hint: Label;
};
export const deskPages: DeskPage[] = [
  {
    id: "setup",
    group: "property",
    icon: Building2,
    label: ["إعداد الفندق", "Hotel setup"],
    hint: [
      "المباني والأدوار، أنواع الغرف وسياسات الإقامة.",
      "Buildings, floors, room types and stay policies.",
    ],
  },
  {
    id: "rooms",
    group: "property",
    icon: BedDouble,
    label: ["الغرف والإتاحة", "Rooms & availability"],
    hint: [
      "راجع جاهزية الغرف وحالة إشغالها خلال فترة الإقامة.",
      "Review room readiness and occupancy for your stay dates.",
    ],
  },
  {
    id: "rates",
    group: "property",
    icon: Tags,
    label: ["الأسعار", "Rates"],
    hint: [
      "أضف أسعار الليلة الشاملة للضرائب، وحدد فترة تطبيقها.",
      "Manage tax-inclusive nightly rates and validity dates.",
    ],
  },
  {
    id: "book",
    group: "booking",
    icon: CalendarPlus,
    label: ["حجز جديد", "New booking"],
    hint: [
      "حدد تواريخ الإقامة وعدد النزلاء للبحث عن الغرف المتاحة.",
      "Search available rooms by stay dates and guest count.",
    ],
  },
  {
    id: "list",
    group: "booking",
    icon: CalendarDays,
    label: ["الحجوزات", "Reservations"],
    hint: [
      "راجع الحجوزات المؤكدة والمؤقتة قبل الوصول.",
      "Review confirmed and held reservations before arrival.",
    ],
  },
  {
    id: "online",
    group: "booking",
    icon: Globe2,
    label: ["طلبات الموقع", "Web requests"],
    hint: [
      "راجع طلبات النزلاء الواردة من بوابة الحجز.",
      "Review incoming requests from the booking portal.",
    ],
  },
  {
    id: "desk",
    group: "stay",
    icon: DoorOpen,
    label: ["الاستقبال", "Reception"],
    hint: [
      "تسجيل الوصول والمغادرة ومتابعة حركة النزلاء.",
      "Record arrivals, departures and guest movements.",
    ],
  },
  {
    id: "center",
    group: "stay",
    icon: ListChecks,
    label: ["مركز الإقامات", "Stay center"],
    hint: [
      "تنبيهات الإقامة، المغادرات وسجل الإقامات.",
      "Stay alerts, departures and stay history.",
    ],
  },
  {
    id: "service",
    group: "stay",
    icon: ConciergeBell,
    label: ["خدمة النزلاء والعهد", "Guest services"],
    hint: [
      "تابع طلبات الغرف والعهد والخدمات المقدمة للنزلاء.",
      "Follow room requests, returnable items and guest services.",
    ],
  },
  {
    id: "payments",
    group: "stay",
    icon: Wallet,
    label: ["تسجيل التحصيل", "Record payment"],
    hint: [
      "سجّل المدفوعات وراجع الأرصدة المستحقة للحجوزات.",
      "Record payments and review outstanding booking balances.",
    ],
  },
];
