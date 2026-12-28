import {
  Bell,
  Compass,
  Heart,
  Tag,
  BedDouble,
  CalendarDays,
  CalendarPlus,
  UserRound,
  Luggage,
} from "lucide-react";
export function GuestNavigation({
  ar,
  section,
  onSelect,
  hotel = false,
}: {
  ar: boolean;
  section: string;
  onSelect: (id: string) => void;
  hotel?: boolean;
}) {
  const items = [
    ["market", ar ? "الفنادق والعروض" : "Hotels & deals", Compass],
    ["saved", ar ? "المفضلة" : "Favorites", Heart],
    ...(hotel
      ? ([
          ["new-booking", ar ? "حجز جديد" : "New booking", CalendarPlus],
          ["reservations", ar ? "حجوزاتي" : "My bookings", CalendarDays],
          ["stay", ar ? "إقامتي" : "My stay", BedDouble],
          ["offers", ar ? "العروض" : "Offers", Bell],
          ["profile", ar ? "ملفي الشخصي" : "My profile", UserRound],
        ] as const)
      : ([
          ["deals", ar ? "العروض الخاصة" : "Special deals", Tag],
          ["trips", ar ? "طلبات الحجز" : "Booking requests", CalendarDays],
          ["reservations", ar ? "حجوزاتي" : "My bookings", CalendarPlus],
          ["stay", ar ? "إقامتي" : "My stay", BedDouble],
          ["profile", ar ? "ملفي الشخصي" : "My profile", UserRound],
          ["alerts", ar ? "التنبيهات" : "Alerts", Bell],
        ] as const)),
  ] as const;
  return (
    <nav
      aria-label={ar ? "أقسام بوابة النزيل" : "Guest portal sections"}
      className="rounded-2xl border bg-card p-2 shadow-sm lg:sticky lg:top-20 lg:self-start lg:p-3"
    >
      <div className="mb-3 hidden items-center gap-3 rounded-xl bg-slate-900 p-4 text-white lg:flex">
        <Luggage className="text-teal-300" />
        <strong>{ar ? "رحلاتي" : "My trips"}</strong>
      </div>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
        {items.map(([id, label, Icon]) => (
          <a
            key={id}
            href={"#guest-" + id}
            aria-current={section === id ? "page" : undefined}
            onClick={() => onSelect(id)}
            className={
              "flex min-h-12 items-center gap-2 rounded-xl px-2 text-sm font-semibold focus-visible:ring-2 lg:px-3 " +
              (section === id ? "bg-teal-800 text-white" : "hover:bg-muted")
            }
          >
            <Icon size={18} className="shrink-0" />
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
