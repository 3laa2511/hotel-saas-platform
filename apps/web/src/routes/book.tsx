import { Explorer } from "@/components/customer/market";
import { KeyRound, ChevronDown } from "lucide-react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { usePreferences } from "@/providers/preferences-provider";
import { CustomerOfferInbox } from "@/components/customer/customer-offer-inbox";
import { z } from "zod";
const hotelScope = z.object({ companyId: z.string().uuid(), propertyId: z.string().uuid() });
export const Route = createFileRoute("/book")({
  validateSearch: (raw: Record<string, unknown>): Partial<z.infer<typeof hotelScope>> =>
    hotelScope.safeParse(raw).data ?? {},
  component: BookingPage,
});
function BookingPage() {
  return <GuestEntry {...Route.useSearch()} />;
}
export function GuestEntry({ companyId, propertyId }: Partial<z.infer<typeof hotelScope>>) {
  const { locale } = usePreferences();
  const ar = locale === "ar";
  const navigate = useNavigate();
  const [error, setError] = useState(false);

  if (companyId && propertyId) return <CustomerOfferInbox key={companyId + propertyId} ar={ar} />;
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Explorer ar={ar} />
      <details className="stay-access">
        <summary>
          <KeyRound size={19} />
          <span>
            {ar ? "معك رابط من الفندق؟ افتح حجزك" : "Have a hotel link? Open your booking"}
          </span>
          <ChevronDown size={18} />
        </summary>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              const url = new URL(
                String(new FormData(e.currentTarget).get("address")).trim(),
                window.location.origin,
              );
              const q = url.searchParams;
              if (
                url.origin !== window.location.origin ||
                !["/book", "/access", "/guest/login"].includes(url.pathname) ||
                q.getAll("companyId").length !== 1 ||
                q.getAll("propertyId").length !== 1
              )
                throw Error();
              const search = hotelScope.parse({
                companyId: q.get("companyId"),
                propertyId: q.get("propertyId"),
              });
              setError(false);
              void navigate({ to: "/book", search });
            } catch {
              setError(true);
            }
          }}
        >
          <label className="grid gap-2">
            {ar ? "الصق رابط حجز الفندق" : "Paste your hotel booking link"}
            <input
              className="rounded-lg border bg-background p-3"
              name="address"
              dir="ltr"
              required
              maxLength={2048}
              autoComplete="off"
            />
          </label>
          {error && (
            <p role="alert">
              {ar
                ? "الرابط غير صالح. اطلب رابط الحجز من الفندق."
                : "Invalid link. Ask your hotel for its booking link."}
            </p>
          )}
          <button className="rounded-lg bg-primary p-3 text-primary-foreground">
            {ar ? "فتح صفحة الفندق" : "Open hotel page"}
          </button>
        </form>
        <Link
          className="mx-6 mb-6 inline-block text-sm font-semibold text-primary underline sm:mx-9"
          to="/about"
          search={{}}
        >
          {ar?"عن إقامتك":"About your stay"}
        </Link>
      </details>
    </div>
  );
}
