import { Link, Navigate } from "@tanstack/react-router";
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
export function PortalHome({
  entry,
  shared = false,
}: {
  entry?: "platform" | "management" | "staff";
  shared?: boolean;
}) {
  const { locale, t, toggleLocale } = usePreferences();
  const { token, audience } = useWorkforceSession();
  const ar = locale === "ar";
  const current = token ? audience : entry;
  // A URL never changes the audience of an existing session. Dedicated entry
  // routes redirect to its actual portal; the shared access page keeps recovery.
  if (token && entry && !shared && audience !== entry) {
    if (audience === "platform") return <Navigate to="/platform/login" replace />;
    if (audience === "management") return <Navigate to="/management/login" replace />;
    return <Navigate to="/staff/login" replace />;
  }
  if (current === "staff") return <LiveWorkforcePage section="attendance" />;
  if (current) return <WorkPortal portal={current} />;
  return (
    <section className="mx-auto max-w-5xl py-6 lg:py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">
          {ar ? "اختر بوابة الدخول" : "Choose your portal"}
        </h1>
        <button onClick={toggleLocale} className="rounded-full border px-4 py-2 text-sm">
          {t.topbar.languageShort}
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {entrances.map(([url, Icon, title, en, help, description], i) => (
          <Link
            key={url}
            to={url}
            className={
              "group flex min-h-48 flex-col justify-between gap-6 rounded-2xl border p-6 transition hover:border-primary focus-visible:ring-2 " +
              (i === 0 ? "bg-[#302820] text-[#fffaf1]" : "bg-card")
            }
          >
            <div className="flex items-center justify-between">
              <Icon size={28} />
              <ArrowUpRight className="opacity-60 group-hover:opacity-100 rtl:-scale-x-100" />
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
