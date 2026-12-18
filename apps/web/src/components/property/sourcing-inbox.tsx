import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { sourcingInbox } from "@/lib/requisition-draft";
import { usePreferences } from "@/providers/preferences-provider";
import { requestRequisition } from "@/services/requisitions";
type Props = {
  hotel: { company_id: string; property_id: string };
  token: string;
  onExpire: () => void;
};
export function SourcingInbox({ hotel, token, onExpire }: Props) {
  const {
    locale,
    t: { purchasing: m },
  } = usePreferences();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<z.infer<typeof sourcingInbox>["items"] | null>(null);
  const [error, setError] = useState<"inboxDenied" | "failed" | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      controller.current?.abort();
    },
    [token],
  );
  async function load() {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setItems(null);
    setError(null);
    const companyId = hotel.company_id,
      propertyId = hotel.property_id;
    try {
      const response = sourcingInbox.parse(
        await requestRequisition(token, { action: "inbox", companyId, propertyId }, request.signal),
      );
      if (request.signal.aborted) return;
      if (response.companyId !== companyId || response.propertyId !== propertyId)
        throw Error("scope");
      setItems(response.items);
    } catch (e) {
      if (request.signal.aborted) return;
      if (e instanceof Error && e.message === "401") onExpire();
      else setError(e instanceof Error && e.message === "403" ? "inboxDenied" : "failed");
    }
  }
  return (
    <div className="min-w-0 space-y-3">
      <Button
        variant="outline"
        aria-expanded={open}
        onClick={() => {
          if (!open) void load();
          else {
            controller.current?.abort();
            setItems(null);
          }
          setOpen(!open);
        }}
      >
        {m.inbox}
      </Button>
      {open && (
        <section
          aria-label={m.inbox}
          data-testid="sourcing-inbox"
          className="min-w-0 space-y-4 rounded-2xl border bg-card p-4 text-sm [overflow-wrap:anywhere] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              {m.inbox}
              {items && " · " + items.length}
            </h2>
            <Button
              variant="outline"
              size="sm"
              disabled={!items && !error}
              onClick={() => void load()}
            >
              {m.refresh}
            </Button>
          </div>
          <p className="text-muted-foreground">{m.inboxNote}</p>
          {error ? (
            <p role="alert">{m[error]}</p>
          ) : !items ? (
            <p role="status">{m.loading}</p>
          ) : !items.length ? (
            <p>{m.empty}</p>
          ) : (
            items.map((row) => {
              const format = new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en", {
                style: "currency",
                currency: row.currency,
              });
              const money = (n: number) =>
                format.format(n / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
              return (
                <article key={row.id} className="space-y-2 border-t pt-4">
                  <div className="flex flex-wrap justify-between gap-2 font-semibold">
                    <h3>
                      {row.department_name} · {row.justification}
                    </h3>
                    <p>
                      {m.reserved} · <bdi>{money(row.reserved_minor)}</bdi>
                    </p>
                  </div>
                  <p>
                    {m.requiredBy} · <bdi>{row.required_by}</bdi> · {row.delivery_location}
                  </p>
                  <p>
                    {m.reason} · {row.reason}
                  </p>
                  <ul className="space-y-2 rounded-xl bg-muted/50 p-3">
                    {row.lines.map((l) => (
                      <li className="flex flex-wrap justify-between gap-2" key={l.lineId}>
                        <span>
                          {locale === "ar" ? l.nameAr : l.nameEn} · <bdi>{l.sku}</bdi>
                        </span>
                        <span>
                          <bdi>
                            {l.quantity} {l.unit}
                          </bdi>{" "}
                          × <bdi>{money(l.estimatedUnitCostMinor)}</bdi>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <bdi className="block text-xs text-muted-foreground">{row.id}</bdi>
                </article>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}
