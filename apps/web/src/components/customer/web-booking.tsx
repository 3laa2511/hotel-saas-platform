import { useState, useEffect } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
const str = z.string(),
  amount = z.number().int();
const feed = z.object({
  currency: str,
  transfer: z.boolean().optional(),
  offers: z.array(
    z.object({
      id: str,
      name: str,
      total: amount,
      promotion: str.nullable().optional(),
      title: str.nullable().optional(),
    }),
  ),
  requests: z.array(
    z.object({
      id: str,
      arrival: str,
      departure: str,
      total: amount,
      currency: str,
      status: str,
      reservation: str.nullable(),
      tender: str.optional(),
      destination: z.object({ iban: str, beneficiary: str }).nullable().optional(),
    }),
  ),
});
type Feed = z.infer<typeof feed>;
type Props = {
  scope: { companyId: string; propertyId: string };
  token: string;
  ar: boolean;
  disabled?: boolean;
  savedName?: string;
};
function format(n: number, currency: string, ar: boolean) {
  const m = new Intl.NumberFormat(ar ? "ar-SA" : "en", { style: "currency", currency });
  return m.format(n / 10 ** (m.resolvedOptions().maximumFractionDigits ?? 2));
}
export function WebBooking({ scope, token, ar, savedName = "", disabled = false }: Props) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [history, setHistory] = useState<Feed["requests"]>([]);
  const [quote, setQuote] = useState<{ stay: object; feed: Feed }>();
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const labels: Record<string, string> = {
    pending: "قيد المراجعة",
    confirmed: "مؤكد",
    declined: "مرفوض",
    expired: "انتهت المهلة",
    cancelled: "ملغي",
  };
  async function send(action: string, values: object = {}) {
    const r = await fetch("/api/customer/offers", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ ...scope, action, ...values }),
      cache: "no-store",
    });
    if (!r.ok) throw Error();
    return feed.parse(await r.json());
  }
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const result = await send("webHistory");
        if (active) setHistory(result.requests);
      } catch {
        if (active) setNotice(t("تعذر تحديث الطلبات", "Could not refresh requests"));
      }
    }
    void refresh();
    const timer = setInterval(refresh, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token, scope, ar]);
  async function run(action: string, values: object) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setQuote(undefined);
    try {
      const result = await send(action, values);
      setHistory(result.requests);
      if (action === "webSearch") {
        setQuote({ stay: values, feed: result });
        if (!result.offers.length)
          setNotice(t("لا توجد أسعار متاحة لهذه الفترة", "No available rates for this stay"));
      } else
        setNotice(
          t(
            "تم إرسال الطلب. انتظر تأكيد الاستقبال.",
            "Request sent. Await reception confirmation.",
          ),
        );
    } catch {
      setNotice(
        t(
          "تعذر إتمام الطلب. راجع التواريخ والطلبات السابقة ثم أعد البحث.",
          "Unable to proceed. Check dates and prior requests, then search again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy || disabled} className="space-y-3 rounded-xl border p-4">
      <legend className="font-semibold">{t("طلب حجز غرفة", "Request a room")}</legend>
      <p>
        {t(
          "من ليلة إلى ١٤ ليلة. السعر يشمل الضريبة. لا تُحجز الغرفة إلا بعد تأكيد الاستقبال.",
          "1–14 nights, tax included. A room is reserved only after reception confirms.",
        )}
      </p>
      <form
        className="grid gap-3 sm:grid-cols-2"
        onChange={() => {
          setQuote(undefined);
          setNotice("");
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void run("webSearch", {
            arrival: f.get("arrival"),
            departure: f.get("departure"),
            adults: Number(f.get("adults")),
            children: Number(f.get("children")),
          });
        }}
      >
        <label>
          {t("الوصول", "Arrival")}
          <Input name="arrival" type="date" required />
        </label>
        <label>
          {t("المغادرة", "Departure")}
          <Input name="departure" type="date" required />
        </label>
        <label>
          {t("البالغون", "Adults")}
          <Input name="adults" type="number" min={1} max={30} defaultValue={1} required />
        </label>
        <label>
          {t("الأطفال", "Children")}
          <Input name="children" type="number" min={0} max={29} defaultValue={0} required />
        </label>
        <Button>{t("بحث", "Search")}</Button>
      </form>
      {quote?.feed.offers.map((o) => (
        <form
          key={o.id}
          className="grid gap-2 border-t pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run("webSubmit", {
              ...quote.stay,
              guest: new FormData(e.currentTarget).get("guest"),
              planId: o.id,
              promotion: o.promotion,
              tender: new FormData(e.currentTarget).get("tender"),
              total: o.total,
              currency: quote.feed.currency,
            });
          }}
        >
          <strong>
            {o.title && <span className="block text-teal-700">{o.title}</span>}
            {o.name} · {format(o.total, quote.feed.currency, ar)}
          </strong>
          <label>
            {t("اسم النزيل", "Guest name")}
            <Input name="guest" defaultValue={savedName} required maxLength={100} />
          </label>
          <label>
            {t("طريقة الدفع", "Payment method")}
            <select name="tender" className="block w-full rounded-xl border bg-background p-3">
              <option value="desk">{t("عند الاستقبال", "Pay at reception")}</option>
              {quote.feed.transfer && (
                <option value="transfer">
                  {t("تحويل بنكي بعد التأكيد", "Bank transfer after confirmation")}
                </option>
              )}
            </select>
          </label>
          <Button>{t("إرسال الطلب", "Submit request")}</Button>
        </form>
      ))}
      <p role="status">{notice}</p>
      <div aria-live="polite">
        {history.map((x) => (
          <p key={x.id} className="break-words border-t py-2">
            <span dir="ltr">
              {x.arrival} → {x.departure}
            </span>{" "}
            · {format(x.total, x.currency, ar)} ·{" "}
            <strong>{ar ? (labels[x.status] ?? x.status) : x.status}</strong> {x.reservation}
            {x.tender === "transfer" && (
              <span className="block rounded-xl bg-muted p-3">
                {x.destination ? (
                  <>
                    {x.destination.beneficiary} · <bdi>{x.destination.iban}</bdi> ·{" "}
                    {t(
                      "تأكد من المبلغ المتبقي مع الاستقبال قبل التحويل. لا يعتبر التحويل مسدّدًا حتى يُسجل.",
                      "Verify the outstanding amount with reception. Payment requires confirmation.",
                    )}
                  </>
                ) : (
                  t(
                    "لا تحول قبل التأكيد وظهور بيانات الحساب.",
                    "Wait for confirmation and account details before transferring.",
                  )
                )}
              </span>
            )}
          </p>
        ))}
      </div>
    </fieldset>
  );
}
