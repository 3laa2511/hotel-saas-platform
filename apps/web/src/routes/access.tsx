import { z } from "zod";
import { PasswordRecovery } from "@/components/customer/password-recovery";
import { WorkPortal } from "@/components/property/work-portal";
import { CustomerOfferInbox } from "@/components/customer/customer-offer-inbox";
import { createFileRoute, Link } from "@tanstack/react-router";
import { usePreferences } from "@/providers/preferences-provider";

export const Route = createFileRoute("/access")({
  head: () => ({
    meta: [
      { title: "Sign in & accounts · Hotel Platform" },
      { name: "description", content: "Guest, staff and company account access." },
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
      <div className="mx-auto max-w-xl space-y-4">
        <Link className="underline" to="/access" search={{}}>
          {t.workspacePortal.portal}
        </Link>
        <p>{t.workspacePortal.guestHelp}</p>
        <CustomerOfferInbox key={query.companyId + query.propertyId} ar={locale === "ar"} />
      </div>
    );
  return (
    <>
      <div className="mx-auto max-w-xl">
        <PasswordRecovery ar={locale === "ar"} allowCompletion />
      </div>
      <WorkPortal />
    </>
  );
}
