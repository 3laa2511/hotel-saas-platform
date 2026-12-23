import { Link } from "@tanstack/react-router";
import { Building2, BriefcaseBusiness, CalendarDays, KeyRound, ArrowUpRight } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { WorkPortal } from "./work-portal";
import { LiveWorkforcePage } from "./live-workforce-page";
const entrances = [
  [
    "/platform/login",
    Building2,
    "إدارة المنصة",
    "Platform",
    "إنشاء الشركات والفنادق وإدارة محفظتك",
    "Set up companies and manage your hotel portfolio",
  ],
  [
    "/management/login",
    BriefcaseBusiness,
    "إدارة الشركة والفندق",
    "Management",
    "الغرف والأسعار والإتاحة والحجوزات والحسابات",
    "Rooms, rates, availability, reservations and accounts",
  ],
  [
    "/staff/login",
    CalendarDays,
    "الموظفون",
    "Staff",
    "وردية اليوم والحضور والطلبات",
    "Shifts, attendance and requests",
  ],
  [
    "/guest/login",
    KeyRound,
    "النزلاء",
    "Guests",
    "احجز إقامتك وتابع خدماتك عبر رابط الفندق",
    "Book and manage a stay with your hotel link",
  ],
] as const;
export function PortalHome({ entry }: { entry?: "platform" | "management" }) {
  const { locale, t, toggleLocale } = usePreferences();
  const { token, audience } = useWorkforceSession();
  const ar = locale === "ar";
  if (token && audience === "staff") return <LiveWorkforcePage section="attendance" />;
  if (token || entry)
    return (
      <WorkPortal
        portal={
          token ? (audience === "platform" ? "platform" : "management") : (entry ?? "management")
        }
      />
    );
  return (
    <section className="mx-auto max-w-5xl py-5 lg:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {ar ? "اختر بوابة الدخول" : "Choose your portal"}
        </h1>
        <button
          onClick={toggleLocale}
          className="rounded-lg border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          {t.topbar.languageShort}
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {entrances.map(([url, Icon, title, en, help, description], i) => (
          <Link
            key={url}
            to={url}
            className={
              "group flex min-h-44 flex-col justify-between gap-5 rounded-2xl border p-5 shadow-panel transition hover:border-brand focus-visible:ring-2 sm:p-6 " +
              (i === 0
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-card-foreground")
            }
          >
            <div className="flex items-center justify-between">
              <span
                className={
                  "grid size-12 place-items-center rounded-xl " +
                  (i === 0 ? "bg-primary-foreground/10" : "bg-brand-soft text-brand-ink")
                }
              >
                <Icon size={25} aria-hidden="true" />
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="opacity-60 group-hover:opacity-100 rtl:-scale-x-100"
              />
            </div>
            <div>
              <h2 className="text-xl font-semibold">{ar ? title : en}</h2>
              <p className="mt-2 text-sm leading-6 opacity-80">{ar ? help : description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
