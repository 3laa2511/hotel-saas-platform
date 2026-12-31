import { ChevronDown, Menu } from "lucide-react";
import type { DeskCatalog } from "@/lib/room-desk";
import { smartDeskAllowed } from "@/lib/smart-desk";
import { deskPages, type Label } from "@/config/hotel-desk-pages";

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
  const available = deskPages.filter((page) => smartDeskAllowed(data, page.id));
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
  const page = deskPages.find((p) => p.id === selected);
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
