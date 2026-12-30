import { z } from "zod";
import { PasswordRecovery } from "@/components/customer/password-recovery";
import { PortalHome } from "@/components/property/portal-home";
import { CustomerOfferInbox } from "@/components/customer/customer-offer-inbox";
import { createFileRoute, Link } from "@tanstack/react-router";
import { usePreferences } from "@/providers/preferences-provider";

export const Route = createFileRoute("/access")({
  head: () => ({
    meta: [
      { title: "Your stay · Hotel Platform" },
      { name: "description", content: "Hotel stays, guest bookings and support." },
    ],
  }),
  validateSearch: (q: Record<string, unknown>): { companyId?: string; propertyId?: string } => ({
    ...(z.object({ companyId: z.string().uuid(), propertyId: z.string().uuid() }).safeParse(q)
      .data ?? {}),
  }),
  component: AccessPage,
});

function AccessPage() {
  const { t, locale } = usePreferences();
  const query = Route.useSearch();
  if (query.companyId && query.propertyId)
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Link className="underline" to="/about" search={{}}>
          {locale === "ar" ? "عن إقامتك" : "About your stay"}
        </Link>
        <p>{t.workspacePortal.guestHelp}</p>
        <CustomerOfferInbox key={query.companyId + query.propertyId} ar={locale === "ar"} />
      </div>
    );
  return (
    <>
      <PortalHome />
      <div className="mx-auto max-w-xl">
        <PasswordRecovery ar={locale === "ar"} allowCompletion />
      </div>
    </>
  );
}
