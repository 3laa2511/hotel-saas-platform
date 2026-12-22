import { createFileRoute, Link } from "@tanstack/react-router";
import { usePreferences } from "@/providers/preferences-provider";
import { CustomerOfferInbox } from "@/components/customer/customer-offer-inbox";
import { z } from "zod";

const hotelScope = z.object({companyId:z.string().uuid(),propertyId:z.string().uuid()});
export const Route = createFileRoute("/book")({
  validateSearch: (raw: Record<string,unknown>): Partial<z.infer<typeof hotelScope>> =>
    hotelScope.safeParse(raw).data ?? {},
  component: BookingPage,
});

function BookingPage(){
  const {locale,t} = usePreferences();
  const {companyId, propertyId} = Route.useSearch();
  if (companyId && propertyId) return <CustomerOfferInbox key={companyId+propertyId} ar={locale==="ar"}/>;
  return <section className="mx-auto max-w-xl space-y-4 rounded-xl border bg-card p-6">
    <h1 className="text-xl font-semibold">{t.workspacePortal.booking}</h1>
    <p>{t.workspacePortal.guestHelp}</p>
    <Link className="underline" to="/access">{t.workspacePortal.portal}</Link>
  </section>;
}
