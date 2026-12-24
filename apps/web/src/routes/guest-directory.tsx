import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Building2, Users } from "lucide-react";
import { GuestCrmWorkspace } from "@/components/property/guest-crm-workspace";
import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { pageHead } from "@/config/head";

export const Route = createFileRoute("/guest-directory")({
  head: () => pageHead("دليل النزلاء", "Guest CRM", "Live company-scoped Guest CRM / Customer 360"),
  component: GuestDirectoryPage,
});

function GuestDirectoryPage() {
  const { locale } = usePreferences();
  const {
    token, choices, selected, audience, restoring,
    setToken, setChoices, setSession, setSelected, setManager,
  } = useWorkforceSession();
  const ar = locale === "ar";
  const hotel = choices?.items.find(item => item.property_id === selected);
  const expire = () => {
    setToken(null);
    setChoices(null);
    setSession(null);
    setSelected("");
    setManager(false);
  };

  if (restoring) return <div className="panel p-6 text-center text-sm text-muted-foreground">{ar ? "جارٍ استعادة جلسة الإدارة…" : "Restoring management session…"}</div>;

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        crumb={ar ? "الضيوف" : "Guests"}
        title={ar ? "إدارة علاقات النزلاء" : "Guest relationship management"}
        subtitle={ar ? "سجل موحد مرتبط بصلاحيات حسابك والفندق المحدد." : "A canonical guest register scoped to your account and selected property."}
        meta={<Link to="/management/login" className="inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold hover:bg-muted"><ArrowLeft size={14}/>{ar ? "بوابة الإدارة" : "Management portal"}</Link>}
      />
      {token && audience === "management" && hotel?.can_guest_crm ? (
        <GuestCrmWorkspace
          key={hotel.company_id + ":" + hotel.property_id}
          token={token}
          scope={{ companyId: hotel.company_id, propertyId: hotel.property_id }}
          ar={ar}
          onExpired={expire}
        />
      ) : token && audience === "management" && hotel ? (
        <div className="panel space-y-3 p-5">
          <PermissionDenied />
          <p className="text-xs text-muted-foreground">{ar ? "هذا الفندق لا يظهر ضمن نطاق صلاحيات إدارة علاقات النزلاء لهذا الحساب." : "This property is outside this account's Guest CRM permission scope."}</p>
        </div>
      ) : (
        <section className="rounded-2xl border border-dashed bg-card p-7 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground"><Building2 size={25}/></span>
          <h2 className="mt-4 text-lg font-semibold">{ar ? "سجّل الدخول أولًا" : "Sign in to continue"}</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">{ar ? "افتح بوابة الإدارة وسجّل الدخول، ثم اختر الفندق الذي تملك صلاحية إدارة ملفات نزلائه." : "Open the management portal, sign in, then select a property where your account can manage guest profiles."}</p>
          <Link to="/management/login" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"><Users size={16}/>{ar ? "فتح بوابة الإدارة" : "Open management portal"}</Link>
        </section>
      )}
    </div>
  );
}
