import { Link } from "@tanstack/react-router";
import {
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  KeyRound,
  ArrowUpRight,
  Hotel,
} from "lucide-react";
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
    "استكشف الفنادق واحجز إقامتك وتابع طلباتك",
    "Explore hotels, book a stay and track your requests",
  ],
] as const;
export function PortalHome({ entry }: { entry?: "platform" | "management" }) {
  const { locale, t, toggleLocale } = usePreferences();
  const { token, audience } = useWorkforceSession();
  const ar = locale === "ar";
  if (token && audience === "staff") return <LiveWorkforcePage section="reception" />;
  if (token || entry)
    return (
      <WorkPortal
        portal={
          token ? (audience === "platform" ? "platform" : "management") : (entry ?? "management")
        }
      />
    );
  return (
    <section className="portal-atrium mx-auto max-w-6xl py-4 sm:py-8">
      <div className="stay-panorama portal-cover relative isolate overflow-hidden rounded-3xl px-6 py-10 sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-20 -top-24 size-80 rounded-full border-[50px] border-white/5"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl">
            <span className="meridian-hero-icon mb-5 inline-grid size-14 place-items-center rounded-2xl">
              <Hotel size={29} strokeWidth={1.6} />
            </span>
            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {ar ? "اختر بوابة الدخول" : "Choose your portal"}
            </h1>
            <p className="mt-3 max-w-lg text-base leading-7 text-white/80">
              {ar
                ? "انتقل مباشرة إلى مساحة العمل المناسبة لدورك في الفندق."
                : "Go directly to the workspace that matches your role at the hotel."}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleLocale}
            className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20"
          >
            {t.topbar.languageShort}
          </button>
        </div>
      </div>
      <div className="portal-grid mt-5 grid gap-4 sm:grid-cols-2">
        {entrances.map(([url, Icon, title, en, help, description], i) => (
          <Link
            key={url}
            to={url}
            data-portal={["platform", "management", "staff", "guest"][i]}
            className="meridian-entry group focus-visible:ring-2"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="meridian-entry-icon">
                <Icon size={27} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="grid size-10 place-items-center rounded-full border text-primary transition group-hover:bg-brand-soft">
                <ArrowUpRight size={20} aria-hidden="true" className="rtl:-scale-x-100" />
              </span>
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{ar ? title : en}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {ar ? help : description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
