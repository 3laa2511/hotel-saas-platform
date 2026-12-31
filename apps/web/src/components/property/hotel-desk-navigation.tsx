import {
  BedDouble,
  ChevronDown,
  Menu,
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
import type { DeskCatalog } from "@/lib/room-desk";

type Label = readonly [string, string];
type DeskPage = {
  id: string;
  group: "property" | "booking" | "stay";
  icon: LucideIcon;
  label: Label;
  hint: Label;
};
const pages: DeskPage[] = [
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

export function HotelDeskNavigation({
  data,
  ar,
  label,
  selected,
  onSelect,
  disabled,
}: {
  data: DeskCatalog;
  ar: boolean;
  label: string;
  selected: string;
  onSelect: (id: string) => void;
  disabled: boolean;
}) {
  const t = (copy: Label) => copy[ar ? 0 : 1];
  const available = pages.filter(
    (page) => (page.id !== "setup" || data.manage) && (page.id !== "rates" || data.pricing),
  );
  const groups = [
    { id: "property", label: ["الإعداد والإتاحة", "Setup & availability"] },
    { id: "booking", label: ["إدارة الحجوزات", "Reservations"] },
    { id: "stay", label: ["التشغيل اليومي", "Daily operations"] },
  ] as const;
  return (
    <nav className="hotel-desk-nav" aria-label={label}>
      <label className="hotel-desk-nav-picker">
        <Menu size={19} aria-hidden="true" />
        <span>{ar ? "انتقل إلى" : "Go to"}</span>
        <select
          aria-label={ar ? "اختيار القسم" : "Choose section"}
          value={selected}
          disabled={disabled}
          onChange={(event) => onSelect(event.target.value)}
        >
          {groups.map((group) => (
            <optgroup key={group.id} label={t(group.label)}>
              {available
                .filter((page) => page.group === group.id)
                .map((page) => (
                  <option key={page.id} value={page.id}>
                    {t(page.label)}
                    {page.id === "online" ? " (" + data.requests.length + ")" : ""}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </label>
      {groups.map((group) => (
        <div className="hotel-desk-nav-group" key={group.id}>
          <p className="hotel-desk-nav-label">{t(group.label)}</p>
          <div className="hotel-desk-nav-links">
            {available
              .filter((page) => page.group === group.id)
              .map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  className="hotel-desk-nav-item"
                  aria-pressed={selected === id}
                  disabled={disabled}
                  onClick={() => onSelect(id)}
                >
                  <Icon aria-hidden="true" size={18} />
                  <span>
                    {t(label)}
                    {id === "online" && " (" + data.requests.length + ")"}
                  </span>
                </button>
              ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function HotelDeskPageHeader({
  selected,
  ar,
  data,
}: {
  selected: string;
  ar: boolean;
  data: DeskCatalog;
}) {
  const page = pages.find((p) => p.id === selected);
  if (!page) return null;
  const t = (copy: Label) => copy[ar ? 0 : 1];
  const Icon = page.icon;
  const facts: { label: Label; value: number }[] =
    selected === "rates"
      ? [
          {
            label: ["أسعار معتمدة", "Approved rates"],
            value: data.rates.filter((r) => r.approved).length,
          },
          {
            label: ["بانتظار الاعتماد", "Pending approval"],
            value: data.rates.filter((r) => !r.approved).length,
          },
        ]
      : selected === "online"
        ? [{ label: ["طلبات معلقة", "Pending requests"], value: data.requests.length }]
        : selected === "list"
          ? [
              {
                label: ["حجوزات مؤكدة", "Confirmed bookings"],
                value: data.reservations.filter((r) => r.status === "confirmed").length,
              },
              {
                label: ["حجوزات مؤقتة", "Held bookings"],
                value: data.reservations.filter((r) => r.status === "hold").length,
              },
            ]
          : [];
  return (
    <header className="hotel-desk-page-header">
      <div className="hotel-desk-page-heading">
        <div className="hotel-desk-page-icon">
          <Icon size={23} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="text-xl font-bold break-words">{t(page.label)}</h3>
          <p className="text-sm text-muted-foreground">{t(page.hint)}</p>
        </div>
      </div>
      {facts.length > 0 && (
        <div className="hotel-desk-facts">
          {facts.map((fact) => (
            <div key={fact.label[1]}>
              <strong>{fact.value}</strong>
              <span>{t(fact.label)}</span>
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
