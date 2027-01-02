import { useDemand } from "./demand";
import { validWebStay } from "@/lib/daily-work";
import { useState, useEffect, useRef, useCallback } from "react";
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
  historyOnly?: boolean;
  disabled?: boolean;
  savedName?: string;
};
function format(n: number, currency: string, ar: boolean) {
  const m = new Intl.NumberFormat(ar ? "ar-SA" : "en", { style: "currency", currency });
  return m.format(n / 10 ** (m.resolvedOptions().maximumFractionDigits ?? 2));
}
export function WebBooking({
  scope,
  token,
  ar,
  historyOnly = false,
  savedName = "",
  disabled = false,
}: Props) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [arrival, arrive] = useState("");
  const [departure, depart] = useState("");
  useDemand(!historyOnly && arrival && departure ? "booking" : "", scope.propertyId);
  const nights = (Date.parse(departure) - Date.parse(arrival)) / 86400000;
  const [loaded, ready] = useState(false);
  const [choice, choose] = useState("");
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
  const [failed, fail] = useState(false);
  const [revision, reload] = useState(0);
  const serial = useRef(0),
    submitting = useRef(false);
  const send = useCallback(
    async (action: string, values: object = {}) => {
      const r = await fetch("/api/customer/offers", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: scope.companyId,
          propertyId: scope.propertyId,
          action,
          ...values,
        }),
        cache: "no-store",
      });
      if (!r.ok) throw Error();
      return feed.parse(await r.json());
    },
    [token, scope.companyId, scope.propertyId],
  );
  useEffect(() => {
    let active = true,
      reading = false;
    async function refresh() {
      if (document.hidden || reading || submitting.current) return;
      const seq = ++serial.current;
      reading = true;
      try {
        const result = await send("webHistory");
        if (active && seq === serial.current) {
          setHistory(result.requests);
          ready(true);
          fail(false);
        }
      } catch {
        if (active && seq === serial.current) fail(true);
      } finally {
        reading = false;
      }
    }
    void refresh();
    const timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [send, revision]);
  async function run(action: string, values: object) {
    if (submitting.current) return;
    submitting.current = true;
    serial.current++;
    choose("");
    setBusy(true);
    setNotice("");
    setQuote(undefined);
    try {
      const result = await send(action, values);
      setHistory(result.requests);
      ready(true);
      fail(false);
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
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy || disabled} className="min-w-0 space-y-3 rounded-xl border p-4">
      <legend className="px-2 text-lg font-bold">
        {historyOnly ? t("طلباتك", "Your requests") : t("طلب حجز غرفة", "Request a room")}
      </legend>
      {!historyOnly && (
        <>
          <ol className="grid grid-cols-3 gap-1 text-center text-sm font-semibold">
            {[
              t("١ · الإقامة", "1 · Stay"),
              t("٢ · الغرفة", "2 · Room"),
              t("٣ · المراجعة", "3 · Review"),
            ].map((label, i) => (
              <li
                key={i}
                aria-current={(choice ? 2 : quote ? 1 : 0) === i ? "step" : undefined}
                className="rounded-xl bg-muted px-1 py-3 aria-[current=step]:bg-teal-800 aria-[current=step]:text-white"
              >
                {label}
              </li>
            ))}
          </ol>
          <p>
            {t(
              "من ليلة إلى ١٤ ليلة. السعر يشمل الضريبة. لا تُحجز الغرفة إلا بعد تأكيد الاستقبال.",
              "1–14 nights, tax included. A room is reserved only after reception confirms.",
            )}
          </p>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onChange={() => {
              choose("");
              setQuote(undefined);
              setNotice("");
            }}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                !validWebStay({
                  arrival,
                  departure,
                  adults: Number(f.get("adults")),
                  children: Number(f.get("children")),
                })
              ) {
                setNotice(
                  t(
                    "اختر من ليلة إلى ١٤ ليلة وبحد أقصى ٣٠ نزيلاً.",
                    "Choose 1–14 nights and up to 30 guests.",
                  ),
                );
                return;
              }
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
              <Input
                name="arrival"
                className="min-h-12 min-w-0"
                value={arrival}
                onChange={(e) => {
                  const a = e.target.value;
                  arrive(a);
                  if (a && (!departure || a >= departure))
                    depart(new Date(Date.parse(a) + 86400000).toISOString().slice(0, 10));
                }}
                type="date"
                required
              />
            </label>
            <label>
              {t("المغادرة", "Departure")}
              <Input
                name="departure"
                className="min-h-12 min-w-0"
                value={departure}
                onChange={(e) => depart(e.target.value)}
                type="date"
                required
              />
            </label>
            <label>
              {t("البالغون", "Adults")}
              <Input name="adults" type="number" min={1} max={30} defaultValue={1} required />
            </label>
            <label>
              {t("الأطفال", "Children")}
              <Input name="children" type="number" min={0} max={29} defaultValue={0} required />
            </label>
            {Number.isFinite(Date.parse(arrival)) && (
              <fieldset className="flex flex-wrap gap-2 sm:col-span-2">
                <legend className="mb-2 font-semibold">
                  {t("مدة الإقامة بالليالي", "Stay length in nights")}
                </legend>
                {[1, 2, 3, 7].map((n) => (
                  <Button
                    key={n}
                    type="button"
                    className="min-h-11 min-w-12"
                    variant={nights === n ? "default" : "outline"}
                    aria-pressed={nights === n}
                    onClick={() => {
                      if (nights === n) return;
                      choose("");
                      setQuote(undefined);
                      setNotice("");
                      depart(
                        new Date(Date.parse(arrival) + n * 86400000).toISOString().slice(0, 10),
                      );
                    }}
                  >
                    {n}
                  </Button>
                ))}
              </fieldset>
            )}
            <Button className="min-h-12">{t("بحث", "Search")}</Button>
            {nights > 0 && (
              <p className="self-center font-semibold">
                {t("عدد الليالي", "Nights")} · {nights}
              </p>
            )}
          </form>
          {quote?.feed.offers
            .slice()
            .sort((a, b) => a.total - b.total)
            .filter((o) => !choice || choice === o.id)
            .map((o) => (
              <form
                key={o.id}
                className="grid gap-3 rounded-2xl border bg-card p-4 shadow-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (choice !== o.id) return;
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
                  {o.title && (
                    <span className="block text-teal-800 dark:text-teal-300">{o.title}</span>
                  )}
                  {o.name} · {format(o.total, quote.feed.currency, ar)}
                </strong>
                <p className="text-sm text-muted-foreground">
                  {t("إجمالي الإقامة شامل الضريبة", "Stay total including tax")} · {nights}{" "}
                  {t("ليالٍ", "nights")}
                </p>
                {choice !== o.id ? (
                  <Button type="button" className="min-h-12" onClick={() => choose(o.id)}>
                    {t("اختيار الغرفة", "Choose room")}
                  </Button>
                ) : (
                  <>
                    <div className="rounded-xl bg-teal-50 p-3 leading-7 text-teal-950">
                      <bdi dir="ltr">
                        {arrival} → {departure}
                      </bdi>
                      <p>
                        {t("البالغون", "Adults")} · {String(Reflect.get(quote.stay, "adults"))} —{" "}
                        {t("الأطفال", "Children")} · {String(Reflect.get(quote.stay, "children"))}
                      </p>
                    </div>
                    <label>
                      {t("اسم النزيل", "Guest name")}
                      <Input name="guest" defaultValue={savedName} required maxLength={100} />
                    </label>
                    <label>
                      {t("طريقة الدفع", "Payment method")}
                      <select
                        name="tender"
                        className="block w-full rounded-xl border bg-background p-3"
                      >
                        <option value="desk">{t("عند الاستقبال", "Pay at reception")}</option>
                        {quote.feed.transfer && (
                          <option value="transfer">
                            {t("تحويل بنكي بعد التأكيد", "Bank transfer after confirmation")}
                          </option>
                        )}
                      </select>
                    </label>
                    <div className="rounded-xl bg-muted p-4 text-foreground">
                      <span>{t("إجمالي الإقامة شامل الضريبة", "Stay total including tax")}</span>
                      <strong className="block text-xl">
                        {format(o.total, quote.feed.currency, ar)}
                      </strong>
                      <p className="text-sm">
                        {t(
                          "لن يُخصم أي مبلغ الآن. انتظر تأكيد الاستقبال قبل الدفع.",
                          "No charge now. Wait for confirmation before paying.",
                        )}
                      </p>
                    </div>
                    <Button type="button" variant="outline" onClick={() => choose("")}>
                      {t("تغيير الغرفة", "Change room")}
                    </Button>
                    <Button className="min-h-12" type="submit">
                      {t("إرسال الطلب", "Submit request")}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => choose("")}>
                      {t("تغيير الغرفة", "Change room")}
                    </Button>
                  </>
                )}
              </form>
            ))}
        </>
      )}
      <p role="status" className="font-semibold">
        {notice}
      </p>
      {failed && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-3 text-amber-950"
        >
          {t(
            "تعذر تحديث طلباتك. قد تكون البيانات المعروضة قديمة.",
            "Refresh failed. These requests may be out of date.",
          )}
          <Button type="button" variant="outline" onClick={() => reload((v) => v + 1)}>
            {t("إعادة المحاولة", "Retry")}
          </Button>
        </div>
      )}
      {historyOnly && !failed && !loaded && !notice && (
        <p>{t("جارٍ تحميل الطلبات…", "Loading requests…")}</p>
      )}
      {historyOnly && !failed && loaded && !history.length && (
        <p>{t("لا توجد طلبات لهذا الفندق.", "No requests at this hotel.")}</p>
      )}
      {history.length > 0 && (
        <h3 className="text-lg font-bold">{t("متابعة الطلبات", "Request history")}</h3>
      )}
      <div aria-live="polite">
        {history.map((x) => (
          <p key={x.id} className="mb-3 space-y-2 rounded-xl border p-4 wrap-anywhere">
            <span dir="ltr">
              {x.arrival} → {x.departure}
            </span>{" "}
            · {format(x.total, x.currency, ar)} ·{" "}
            <strong
              className={
                x.status === "confirmed"
                  ? "text-teal-800 dark:text-teal-300"
                  : x.status === "pending"
                    ? "text-amber-800 dark:text-amber-300"
                    : "text-muted-foreground"
              }
            >
              {ar ? (labels[x.status] ?? x.status) : x.status}
            </strong>{" "}
            {x.reservation}
            <span className="block text-sm">
              {t("مرجع الطلب", "Request reference")} · <bdi>{x.id.slice(0, 8).toUpperCase()}</bdi>
            </span>
            {x.tender === "desk" && (
              <span className="block">{t("الدفع عند الاستقبال", "Pay at reception")}</span>
            )}
            {x.tender === "transfer" && ["pending", "confirmed"].includes(x.status) && (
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
