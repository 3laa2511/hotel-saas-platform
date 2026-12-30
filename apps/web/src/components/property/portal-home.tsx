import { Link } from "@tanstack/react-router";
import { Hotel } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { WorkPortal } from "./work-portal";
import { LiveWorkforcePage } from "./live-workforce-page";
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
    <section className="portal-atrium mx-auto max-w-6xl space-y-5 py-4">
      <header className="stay-panorama portal-cover">
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-4">
            <Hotel size={34} />
            <h1 className="text-3xl font-bold sm:text-5xl">
              {ar ? "إقامتك تبدأ هنا" : "Your stay starts here"}
            </h1>
            <p>
              {ar
                ? "استكشف الفنادق والعروض، وتابع حجزك وتواصل معنا من مكان واحد."
                : "Explore hotels, track your stay and message us in one place."}
            </p>
          </div>
          <button className="rounded-xl border border-white/50 px-4 py-2" onClick={toggleLocale}>
            {t.topbar.languageShort}
          </button>
        </div>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["/book", "استكشف الفنادق", "Explore hotels"],
            ["/guest/login", "حساب النزيل وحجوزاتي", "Guest account and bookings"],
            ["/about", "راحتك وخصوصيتك", "Comfort and privacy"],
          ] as const
        ).map(([path, a, b]) => (
          <Link
            key={path}
            to={path}
            className="rounded-2xl border bg-card p-6 text-lg font-bold text-card-foreground shadow-sm hover:border-primary"
          >
            {ar ? a : b}
          </Link>
        ))}
      </div>
    </section>
  );
}
