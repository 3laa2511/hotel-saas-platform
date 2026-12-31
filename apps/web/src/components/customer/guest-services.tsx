import { usePreferences } from "@/providers/preferences-provider";
import { useState, useEffect, useRef, useCallback } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
const str = z.string(),
  num = z.number(),
  opt = str.nullable();
const menu = z.object({
  id: str,
  title: str,
  kind: str,
  price: num,
  cap: num,
  orderCap: num.nullish(),
  dayCap: num.nullish(),
  active: z.boolean(),
  description: str.default(""),
  returnable: z.boolean().default(false),
  stockAvailable: num.nullable().default(null),
});
const ticket = z.object({
  id: str,
  item: opt,
  kind: str,
  qty: num,
  state: str,
  note: opt,
  reply: opt,
  method: opt,
  total: num,
  worker: opt,
  created: str,
  currency: str,
  paid: opt,
  returnable: z.boolean().default(false),
  returnedQty: num.default(0),
  receipt: z.object({ id: str, method: str, reference: opt, at: str }).nullable().default(null),
  messages: z.array(z.object({ id: num, staff: z.boolean(), body: str, at: str })).default([]),
});
const folio = z.object({
  room: z
    .object({
      currency: str,
      totalMinor: num,
      recordedNetMinor: num,
      dueMinor: num.nullable(),
      creditMinor: num.nullable(),
      reviewRequired: z.boolean(),
    })
    .nullable(),
  services: z.array(z.object({ currency: str, charged: num, collected: num, due: num })),
  extras: z
    .array(
      z.object({
        id: str,
        title: str,
        quantity: num,
        amountMinor: num,
        currency: str,
        credited: z.boolean(),
      }),
    )
    .default([]),
  outstandingItems: num,
  pendingOrders: num,
  consumptionSources: num,
});
const view = z.object({
  dayStart: str.optional(),
  hotelZone: str.optional(),
  serverTime: str.optional(),
  manager: z.boolean(),
  currency: str,
  menu: z.array(menu),
  stays: z.array(
    z.object({
      id: str,
      room: str,
      guest: str,
      arrived: str,
      departed: opt,
      tickets: z.array(ticket),
      folio: folio.optional(),
    }),
  ),
});
type Props = {
  scope: { companyId: string; propertyId: string };
  staff: boolean;
  ar: boolean;
  token: string;
  cafeDisabled?: boolean;
  embedded?: boolean;
  focusId?: string;
};
const panel = "rounded-xl border bg-card p-4 space-y-3";
const line = "flex flex-wrap items-center gap-2";
const styles = "rounded-md border bg-background px-2 py-2";
export function GuestServices({
  scope,
  token,
  staff,
  ar,
  focusId,
  cafeDisabled = false,
  embedded = false,
}: Props) {
  const t = (a: string, b: string) => (ar ? a : b);
  const {
    t: { supplyChain: stockWords },
  } = usePreferences();
  const [queue, setQueue] = useState("open");
  const [data, setData] = useState<z.infer<typeof view>>(),
    [selected, select] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [claim, setClaim] = useState<{ id: string; code: string } | null>(null),
    [filter, setFilter] = useState(""),
    [section, setSection] = useState("all"),
    [draft, setDraft] = useState<{ op: string; values: object; stay: string | undefined }>();
  const running = useRef(false);
  const seq = useRef(0);
  const { companyId, propertyId } = scope;
  const call = useCallback(
    async (command: object) => {
      const r = await fetch("/api/customer/offers", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          companyId,
          propertyId,
          action: "op" in command && command.op === "batch" ? "stayCenter" : "guestService",
          command: { staff, ...command },
        }),
      });
      if (!r.ok) throw Error();
      return r.json() as Promise<unknown>;
    },
    [companyId, propertyId, staff, token],
  );
  const refresh = useCallback(async () => {
    const id = ++seq.current;
    try {
      const next = view.parse(await call({ op: "view" }));
      if (seq.current === id) setData(next);
    } catch {
      if (seq.current === id) setData(undefined);
    }
  }, [call]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 20000);
    return () => {
      clearInterval(timer);
      seq.current++;
    };
  }, [refresh]);
  const stays = (data?.stays ?? []).filter((x) => !focusId || x.id === focusId);
  const stay = stays.find((x) => x.id === selected) ?? stays.find((x) => !x.departed) ?? stays[0];
  async function act(op: string, values: object = {}, form?: HTMLFormElement) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setNotice("");
    setClaim(null);
    try {
      const response = await call({ op, stay: stay?.id, ...values });
      setDraft(undefined);
      if (op === "claim" && stay)
        setClaim({ id: stay.id, code: z.object({ code: str }).parse(response).code });
      form?.reset();
      setNotice(t("تم الحفظ", "Saved"));
    } catch {
      if (op === "request" || op === "batch") setDraft({ op, values, stay: stay?.id });
      setNotice(
        t(
          "تعذر تأكيد العملية. راجع السجل والصلاحيات قبل إعادة المحاولة.",
          "Could not confirm. Check the log and permissions before retrying.",
        ),
      );
    } finally {
      await refresh();
      setBusy(false);
      running.current = false;
    }
  }
  const labels: Record<string, string> = {
    open: t("عند الاستقبال", "At reception"),
    sent: stockWords.preparing,
    delivered: t("تم التوصيل · في انتظار التحصيل", "Delivered · awaiting payment"),
    exception: t("بانتظار موافقة مدير الفندق", "Manager approval required"),
    done: t("مكتمل", "Completed"),
    returned: t("تم الإرجاع", "Returned"),
    rejected: t("مرفوض", "Declined"),
    complaint: t("شكوى", "Complaint"),
    message: t("رسالة", "Message"),
    cash: t("كاش", "Cash"),
    terminal: t("شبكة عند التوصيل", "Card terminal at delivery"),
  };
  const date = (s: string) => new Date(s).toLocaleString(ar ? "ar-EG" : "en-GB");
  const scale = (currency: string) =>
    10 **
    (new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2);
  function money(n: number, currency: string) {
    return new Intl.NumberFormat(ar ? "ar-SA" : "en", { style: "currency", currency }).format(
      n / scale(currency),
    );
  }
  const pending = (x: (typeof stays)[number]) =>
    x.tickets.filter((v) => ["open", "sent", "exception", "delivered"].includes(v.state)).length;
  const heldCount = (x: (typeof stays)[number]) =>
    x.tickets
      .filter((v) => v.kind === "supply" && v.returnable && v.state === "done")
      .reduce((sum, v) => sum + v.qty - v.returnedQty, 0);
  const caps = (m: z.infer<typeof menu>) => (
    <>
      {m.orderCap != null && (
        <span>
          {" "}
          · {t("للطلب", "Per order")} {m.orderCap}
        </span>
      )}
      {m.dayCap != null && (
        <span>
          {" "}
          · {t("لليوم", "Per day")} {m.dayCap}
        </span>
      )}
    </>
  );
  const dayFormat = new Intl.DateTimeFormat("en-CA", {
    timeZone: data?.hotelZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  function serviceDay(date: Date | number) {
    const parts = Object.fromEntries(dayFormat.formatToParts(date).map((x) => [x.type, x.value]));
    return Date.UTC(
      Number(parts["year"]),
      Number(parts["month"]) - 1,
      Number(parts["day"]) -
        (String(parts["hour"]) + ":" + parts["minute"] < (data?.dayStart ?? "00:00") ? 1 : 0),
    );
  }
  const now = data?.serverTime ? Date.parse(data.serverTime) : Date.now();
  const age = (x: z.infer<typeof ticket>) =>
    Math.max(0, Math.floor((now - Date.parse(x.created)) / 60000));
  const orderRows = staff
    ? stays.flatMap((s) =>
        s.tickets
          .filter((x) => x.kind === "supply" || x.kind === "cafe")
          .map((x) => ({
            s,
            x,
            item: data?.menu.find((m) => m.id === x.item)?.title ?? x.kind,
            open: ["open", "sent", "exception", "delivered"].includes(x.state),
          })),
      )
    : [];
  const shown = orderRows
    .filter(
      ({ s, x, item, open }) =>
        (queue === "open"
          ? open
          : queue === "late"
            ? open && age(x) >= 15
            : queue === "exception"
              ? x.state === "exception"
              : !open) &&
        [s.room, s.guest, item].some((v) => v.toLowerCase().includes(filter.trim().toLowerCase())),
    )
    .sort((a, b) => Date.parse(a.x.created) - Date.parse(b.x.created));
  const openCount = stays.reduce((sum, s) => sum + pending(s), 0);
  const filtered = stays.filter(
    (s) =>
      !staff ||
      [s.room, s.guest].some((v) =>
        v.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()),
      ),
  );
  return (
    <fieldset disabled={busy} className={embedded ? "space-y-3 min-w-0" : panel}>
      <div className={embedded ? "flex justify-end" : line}>
        {!embedded && (
          <h2 className="text-lg font-bold">
            {staff
              ? t("خدمة النزلاء", "Guest services")
              : t("إقامتي وخدمة الغرف", "My stay & room service")}
          </h2>
        )}
        <Button variant="outline" onClick={() => void refresh()}>
          {t("تحديث", "Refresh")}
        </Button>
      </div>
      {notice && (
        <p role="status" className="rounded-lg bg-muted p-3">
          {notice}
        </p>
      )}
      {draft && (
        <div className={line}>
          <Button
            variant="outline"
            onClick={() => void act(draft.op, { ...draft.values, stay: draft.stay })}
          >
            {t("إعادة محاولة نفس الطلب", "Retry same request")}
          </Button>
          <Button variant="ghost" onClick={() => setDraft(undefined)}>
            {t("إغلاق التنبيه", "Dismiss")}
          </Button>
        </div>
      )}
      {staff && (
        <label className="block text-sm">
          {t("رابط بوابة النزيل لهذا الفرع", "Guest portal link for this hotel")}
          <Input
            readOnly
            value={
              typeof window !== "undefined"
                ? window.location.origin +
                  "/book?companyId=" +
                  companyId +
                  "&propertyId=" +
                  propertyId
                : ""
            }
            onFocus={(e) => e.target.select()}
            dir="ltr"
          />
        </label>
      )}
      {staff && data && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <div className={panel}>
            <p className="text-sm">{t("النزلاء المقيمون", "In-house stays")}</p>
            <strong className="text-2xl">{stays.filter((s) => !s.departed).length}</strong>
          </div>
          <div className={panel}>
            <p className="text-sm">{t("الطلبات المفتوحة", "Open requests")}</p>
            <strong className="text-2xl">{openCount}</strong>
          </div>
          <div className={panel}>
            <p className="text-sm">{t("العهد القابلة للإرجاع", "Items outstanding")}</p>
            <strong className="text-2xl">{stays.reduce((a, s) => a + heldCount(s), 0)}</strong>
          </div>
        </div>
      )}
      {!data ? (
        <p>
          {t(
            "لو لم تظهر البيانات، تحقق من الجلسة والصلاحيات.",
            "If data does not load, check session and permissions.",
          )}
        </p>
      ) : (
        <>
          {data.manager && (
            <details className={panel}>
              <summary>{t("إدارة قائمة الكوفي والمستلزمات", "Manage café and supplies")}</summary>
              <p>
                {t(
                  "أضف المفاتيح والمناشف والمناديل والبطانيات كمستلزمات. لتعديل الحد أو السعر استخدم نفس الاسم والنوع.",
                  "Add keys, towels, tissues and blankets as supplies. Reuse the name and type to update limits or prices.",
                )}
              </p>
              <form
                className={line}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget,
                    v = new FormData(f);
                  void act(
                    "menu",
                    {
                      title: v.get("title"),
                      kind: v.get("kind"),
                      price:
                        v.get("kind") === "supply"
                          ? 0
                          : Math.round(Number(v.get("price")) * scale(data.currency)),
                      cap: Number(v.get("cap")),
                      ...Object.fromEntries(
                        ["orderCap", "dayCap"]
                          .filter((k) => v.get(k) !== "")
                          .map((k) => [k, Number(v.get(k))]),
                      ),
                      ...(v.get("clearCaps") ? { orderCap: null, dayCap: null } : {}),
                      description: v.get("description"),
                      returnable: v.get("returnable") === "on",
                    },
                    f,
                  );
                }}
              >
                <select name="kind" className={styles}>
                  <option value="supply">{t("مستلزمات", "Supplies")}</option>
                  <option value="cafe">{t("كوفي", "Café")}</option>
                </select>
                <label>
                  {t("الصنف", "Item")}
                  <Input required name="title" maxLength={80} />
                </label>
                <label>
                  {t("سعر الكوفي", "Café price")} · {data.currency}
                  <Input type="number" min="0" step={1 / scale(data.currency)} name="price" />
                </label>
                <label>
                  {t("الحد لكل إقامة", "Stay limit")}
                  <Input required type="number" min="0" max="999" name="cap" />
                </label>
                <label>
                  {t("الحد لكل طلب", "Per order")}
                  <Input type="number" min="0" max="999" name="orderCap" />
                </label>
                <label>
                  {t("الحد اليومي للإقامة", "Per stay per day")}
                  <Input type="number" min="0" max="999" name="dayCap" />
                </label>
                <label>
                  <input type="checkbox" name="clearCaps" />{" "}
                  {t("إلغاء الحدّين الإضافيين", "Clear both extra limits")}
                </label>
                <p>
                  {t(
                    "اترك الحد الإضافي فارغًا للاحتفاظ بالقيمة الحالية. بداية اليوم بتوقيت الفندق",
                    "Blank keeps the existing limit. Hotel day starts at",
                  )}{" "}
                  {data.dayStart}
                </p>
                <label>
                  {t("وصف الصنف أو مكوناته", "Item description or ingredients")}
                  <Input name="description" maxLength={300} />
                </label>
                <label className="flex gap-2 items-center">
                  <input name="returnable" type="checkbox" />
                  {t(
                    "عهدة قابلة للإرجاع (مثال مفتاح أو منشفة)",
                    "Returnable supply (key or towel)",
                  )}
                </label>
                <Button>{t("حفظ", "Save")}</Button>
              </form>
              {data.menu.map((m) => (
                <div className={line} key={m.id}>
                  {m.title} · {money(m.price, data.currency)} · {t("الحد", "Limit")} {m.cap}
                  {caps(m)} ·{" "}
                  {m.returnable ? t("قابل للإرجاع", "Returnable") : t("استهلاكي", "Consumable")}
                  <Button
                    variant="outline"
                    onClick={() => void act("toggle", { item: m.id, active: !m.active })}
                  >
                    {m.active ? t("إخفاء", "Hide") : t("إتاحة", "Enable")}
                  </Button>
                </div>
              ))}
            </details>
          )}
          {!stay ? (
            <p>
              {staff
                ? t("لا توجد إقامات مفتوحة", "No open stays")
                : t(
                    "اربط حجزك من قسم الحجوزات بالأسفل. تظهر الخدمات بعد تسجيل الوصول.",
                    "Link your booking below. Services appear after check-in.",
                  )}
            </p>
          ) : (
            <>
              {staff && (
                <label className="block text-sm">
                  {t("ابحث عن غرفة أو نزيل أو صنف في الطلبات", "Search room, guest or order item")}
                  <Input
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder={t("رقم الغرفة أو اسم النزيل", "Room or guest name")}
                  />
                </label>
              )}
              {staff && (
                <details className={panel}>
                  <summary className="cursor-pointer font-semibold">
                    {t("متابعة طلبات الغرف", "Room order queue")} ·{" "}
                    {orderRows.filter((r) => r.open).length}
                  </summary>
                  <div className={line}>
                    {[
                      ["open", t("قيد التنفيذ", "Open")],
                      ["exception", t("موافقات", "Approvals")],
                      ["late", t("متأخرة", "Late")],
                      ["closed", t("منتهية", "Closed")],
                    ].map(([id, title]) => (
                      <Button
                        key={id}
                        type="button"
                        variant={queue === id ? "default" : "outline"}
                        aria-pressed={queue === id}
                        onClick={() => setQueue(id!)}
                      >
                        {title}
                      </Button>
                    ))}
                  </div>
                  <p className="text-sm">
                    {t(
                      "طلبات الإقامات المعروضة فقط. اختر الطلب لفتح تفاصيله.",
                      "Orders for listed stays only. Select one to view details.",
                    )}
                  </p>
                  {!shown.length && <p>{t("لا توجد طلبات مطابقة", "No matching orders")}</p>}
                  <div className="max-h-80 overflow-auto space-y-2">
                    {shown.map(({ s, x, item, open }) => (
                      <button
                        type="button"
                        className="block w-full rounded-xl border p-3 text-start"
                        key={x.id}
                        onClick={() => {
                          select(s.id);
                          setClaim(null);
                          setNotice("");
                          setSection("all");
                          requestAnimationFrame(() =>
                            document
                              .getElementById("order-" + x.id)
                              ?.scrollIntoView({ block: "center" }),
                          );
                        }}
                      >
                        <strong>
                          {s.room} · {s.guest}
                        </strong>
                        <p>
                          {item} × {x.qty} · {labels[x.state]}
                        </p>
                        {open ? (
                          <span
                            className={
                              age(x) >= 25 ? "bg-rose-100 text-rose-950 rounded-md px-2" : ""
                            }
                          >
                            {age(x)} {t("دقيقة", "min")}{" "}
                            {age(x) >= 25 ? t("· تأخير حرج", "· Critical delay") : ""}
                          </span>
                        ) : (
                          date(x.created)
                        )}
                      </button>
                    ))}
                  </div>
                </details>
              )}
              <div className={line}>
                {filtered.map((s) => (
                  <Button
                    key={s.id}
                    variant={s.id === stay.id ? "default" : "outline"}
                    onClick={() => {
                      select(s.id);
                      setClaim(null);
                      setNotice("");
                      setSection("all");
                    }}
                  >
                    {staff ? s.guest : s.departed ? t("سابقة", "Previous") : t("حالية", "Current")}{" "}
                    · {s.room} · {date(s.arrived).split(" ")[0]}{" "}
                    {pending(s) > 0 && "(" + pending(s) + ")"}{" "}
                    {heldCount(s) > 0 && " · " + heldCount(s) + " " + t("عهدة", "outstanding")}
                  </Button>
                ))}
              </div>
              <div key={stay.id} className="space-y-4">
                <h3 className="font-semibold">
                  {stay.guest} · {t("غرفة", "Room")} {stay.room}
                </h3>
                <p>
                  {date(stay.arrived)} —{" "}
                  {stay.departed ? date(stay.departed) : t("مقيم الآن", "In house")}
                </p>
                <p className="break-all text-xs">{stay.id}</p>
                {stay.folio && (
                  <section className="rounded-xl bg-muted/30 p-3 space-y-3 border">
                    <h3 className="font-semibold">
                      {t("حساب الإقامة والخدمات", "Stay & service statement")}
                    </h3>
                    {stay.folio.room && (
                      <div className="grid gap-2 sm:grid-cols-3">
                        <div>
                          <p className="text-sm">
                            {t("الغرفة والخدمات الإضافية", "Room and extras total")}
                          </p>
                          <strong>
                            {money(stay.folio.room.totalMinor, stay.folio.room.currency)}
                          </strong>
                        </div>
                        <div>
                          <p className="text-sm">{t("صافي التحصيل", "Room net receipts")}</p>
                          <strong>
                            {money(stay.folio.room.recordedNetMinor, stay.folio.room.currency)}
                          </strong>
                        </div>
                        <div>
                          <p className="text-sm">{t("متبقي الغرفة", "Room balance")}</p>
                          <strong>
                            {stay.folio.room.dueMinor === null
                              ? t("مراجعة مالية", "Review required")
                              : money(stay.folio.room.dueMinor, stay.folio.room.currency)}
                          </strong>
                        </div>
                      </div>
                    )}
                    {stay.folio.room && (
                      <div className="grid gap-1 border-t pt-2 text-sm">
                        <p>
                          {t("إجمالي صافي المدفوع شامل الكوفي", "Total net paid including café")}:{" "}
                          <strong>
                            {money(
                              stay.folio.room.recordedNetMinor +
                                stay.folio.services
                                  .filter((v) => v.currency === stay.folio?.room?.currency)
                                  .reduce((sum, v) => sum + v.collected, 0),
                              stay.folio.room.currency,
                            )}
                          </strong>
                        </p>
                        <p>
                          {t("رصيد قابل للاسترداد بعد المراجعة", "Credit available for review")}:{" "}
                          {stay.folio.room.creditMinor === null
                            ? t("مراجعة مالية", "Review required")
                            : money(stay.folio.room.creditMinor, stay.folio.room.currency)}
                        </p>
                        {stay.folio.extras.map((e) => (
                          <p key={e.id}>
                            {e.title} × {e.quantity} — {money(e.amountMinor, e.currency)}{" "}
                            {e.credited ? t("(ملغاة)", "(credited)") : ""}
                          </p>
                        ))}
                      </div>
                    )}
                    {stay.folio.services.map((v) => (
                      <div key={v.currency} className="border-t pt-2 grid gap-2 sm:grid-cols-3">
                        <div>
                          <p className="text-sm">{t("خدمات تم توصيلها", "Delivered services")}</p>
                          <strong>{money(v.charged, v.currency)}</strong>
                        </div>
                        <div>
                          <p className="text-sm">{t("مدفوعات الخدمات", "Service receipts")}</p>
                          <strong>{money(v.collected, v.currency)}</strong>
                        </div>
                        <div>
                          <p className="text-sm">{t("متبقي الخدمات", "Service balance")}</p>
                          <strong>{money(v.due, v.currency)}</strong>
                        </div>
                      </div>
                    ))}
                    {staff && (
                      <p className="border-t pt-2 text-sm">
                        {t("مراجعة المغادرة: العهد المتبقية", "Checkout review: outstanding items")}{" "}
                        {stay.folio.outstandingItems} ·{" "}
                        {t("طلبات كوفي ومستلزمات مفتوحة", "Open café and supply orders")}{" "}
                        {stay.folio.pendingOrders} ·{" "}
                        {t("مستندات صرف للاعتماد المخزني", "Consumption source documents")}{" "}
                        {stay.folio.consumptionSources}
                      </p>
                    )}
                  </section>
                )}

                {!stay.departed && (
                  <div className="meridian-tabs flex gap-2 overflow-x-auto rounded-xl border bg-muted/30 p-1">
                    {Object.entries({
                      all: t("نظرة عامة", "Overview"),
                      supply: t("المستلزمات", "Amenities"),
                      cafe: t("الكوفي", "Café"),
                      contact: t("تواصل وشكاوى", "Contact & complaints"),
                      history: t("كل الطلبات", "Orders"),
                    }).map(([key, label]) => (
                      <Button
                        key={key}
                        variant={section === key ? "default" : "outline"}
                        aria-pressed={section === key}
                        onClick={() => setSection(key)}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                )}
                {staff && (
                  <p className="text-sm">
                    {t("عهد واجبة الاسترجاع", "Returnable items outstanding")}: {heldCount(stay)} ·{" "}
                    {t("طلبات قائمة", "Open requests")}: {pending(stay)}
                  </p>
                )}
                {!stay.departed && staff && (
                  <details>
                    <summary>{t("ربط حساب النزيل", "Link guest account")}</summary>
                    <form
                      className={line}
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (
                          confirm(
                            t(
                              "تحققت من هوية النزيل والبريد؟",
                              "Guest identity and email verified?",
                            ),
                          )
                        )
                          void act("claim", { note: new FormData(e.currentTarget).get("email") });
                      }}
                    >
                      <Input type="email" name="email" required placeholder="Email" />
                      <Button>{t("إصدار رمز خاص", "Issue private code")}</Button>
                    </form>
                    {claim?.id === stay.id && (
                      <GuestInvitation
                        key={claim.code}
                        ar={ar}
                        scope={scope}
                        id={stay.id}
                        code={claim.code}
                        hide={() => setClaim(null)}
                      />
                    )}
                  </details>
                )}
                {!stay.departed && !staff && ["all", "contact"].includes(section) && (
                  <form
                    className={panel}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = e.currentTarget,
                        v = new FormData(f);
                      void act(
                        "request",
                        {
                          kind: v.get("kind"),
                          note: v.get("note"),
                          requestId: crypto.randomUUID(),
                        },
                        f,
                      );
                    }}
                  >
                    <select className={styles} name="kind">
                      <option value="message">
                        {t("تواصل مع الاستقبال", "Contact reception")}
                      </option>
                      <option value="complaint">{t("تقديم شكوى", "File complaint")}</option>
                    </select>
                    <textarea
                      className={styles + " w-full"}
                      required
                      maxLength={800}
                      name="note"
                      placeholder={t("اكتب رسالتك هنا", "Write your message")}
                    />
                    <Button>{t("إرسال", "Send")}</Button>
                  </form>
                )}
                {!staff && cafeDisabled && !stay.departed && (
                  <p className="text-sm">
                    {t(
                      "طلبات الكوفي الجديدة متوقفة مؤقتًا.",
                      "New café orders are temporarily closed.",
                    )}
                  </p>
                )}
                {!stay.departed && (staff || ["all", "supply", "cafe"].includes(section)) && (
                  <details key={stay.id + "cart"} className={panel}>
                    <summary className="cursor-pointer font-semibold">
                      {t("طلب عدة أصناف معًا", "Order multiple items")}
                    </summary>
                    <form
                      className="space-y-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const f = new FormData(form);
                        const lines = data.menu
                          .filter((m) => m.active && Number(f.get(m.id)) > 0)
                          .map((m) => ({
                            kind: m.kind,
                            item: m.id,
                            qty: Number(f.get(m.id)),
                            price: m.price,
                            requestId: crypto.randomUUID(),
                          }));
                        if (!lines.length || lines.length > 12) {
                          setNotice(t("اختر من صنف إلى ١٢ صنفًا", "Select 1–12 items"));
                          return;
                        }
                        const total = lines.reduce((sum, x) => sum + x.qty * x.price, 0);
                        if (
                          confirm(
                            lines
                              .map(
                                (l) =>
                                  data.menu.find((m) => m.id === l.item)?.title + " × " + l.qty,
                              )
                              .join("\n") +
                              "\n" +
                              money(total, data.currency) +
                              "\n" +
                              t(
                                "تأكيد الطلب؟ التجاوز يحتاج موافقة المدير.",
                                "Confirm? Excess quantities require approval.",
                              ),
                          )
                        )
                          void act(
                            "batch",
                            {
                              lines,
                              currency: data.currency,
                              method: f.get("method") ?? "cash",
                              note: f.get("note"),
                            },
                            form,
                          );
                      }}
                    >
                      <p>
                        {staff
                          ? t(
                              "تسجيل تسليم المستلزمات. الكميات الزائدة تنتظر الاعتماد.",
                              "Record issued supplies. Excess quantities require approval.",
                            )
                          : t(
                              "اختر الكمية لكل صنف، واترك الباقي فارغًا.",
                              "Enter quantities only for items you want.",
                            )}
                      </p>
                      <div className="max-h-72 overflow-y-auto space-y-2">
                        {data.menu
                          .filter(
                            (m) => m.active && (m.kind === "supply" || (!staff && !cafeDisabled)),
                          )
                          .map((m) => (
                            <label
                              key={m.id}
                              className="flex justify-between items-center gap-3 border-b py-2"
                            >
                              <span>
                                {m.title} · {money(m.price, data.currency)}
                                {caps(m)}
                              </span>
                              <Input
                                className="w-24"
                                name={m.id}
                                type="number"
                                min="0"
                                max="999"
                                placeholder="0"
                              />
                            </label>
                          ))}
                      </div>
                      {!staff && !cafeDisabled && (
                        <label>
                          {t("دفع الكوفي عند التسليم", "Café payment on delivery")}{" "}
                          <select className={styles} name="method">
                            <option value="cash">{labels["cash"]}</option>
                            <option value="terminal">{labels["terminal"]}</option>
                          </select>
                        </label>
                      )}
                      <Input
                        name="note"
                        maxLength={800}
                        placeholder={t("تعليمات التسليم", "Delivery notes")}
                      />
                      <Button disabled={!!draft}>
                        {t("مراجعة الأصناف وتأكيدها", "Review and confirm items")}
                      </Button>
                    </form>
                  </details>
                )}
                {!stay.departed &&
                  (staff
                    ? ["supply"].filter((k) => section === "all" || section === k)
                    : ["supply", "cafe"].filter(
                        (k) =>
                          (section === "all" || section === k) && (!cafeDisabled || k !== "cafe"),
                      )
                  ).map((kind) => (
                    <section key={kind} className="space-y-2">
                      <h3 className="font-semibold">
                        {kind === "cafe"
                          ? t("الكوفي · الدفع عند التوصيل", "Café · pay on delivery")
                          : t("المستلزمات والعهد", "Amenities and issued items")}
                      </h3>
                      <p className="text-sm">
                        {t(
                          "تجاوز الحد يحتاج موافقة مدير الفندق. الطلبات المفتوحة محسوبة.",
                          "Open orders count toward the limit. Extras require manager approval.",
                        )}
                      </p>
                      {!data.menu.some((m) => m.kind === kind && m.active) && (
                        <p>{t("لا توجد أصناف متاحة حاليًا", "No items available")}</p>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2">
                        {data.menu
                          .filter((m) => m.kind === kind && m.active)
                          .map((m) => {
                            const records = stay.tickets.filter(
                              (x) => x.item === m.id && !["returned", "rejected"].includes(x.state),
                            );
                            const dailyUsed = records
                              .filter((x) => serviceDay(new Date(x.created)) === serviceDay(now))
                              .reduce((sum, x) => sum + x.qty - x.returnedQty, 0);
                            const used = records.reduce((a, b) => a + b.qty - b.returnedQty, 0),
                              held = records
                                .filter((x) => x.state === "done")
                                .reduce((a, b) => a + b.qty - b.returnedQty, 0);
                            return (
                              <form
                                className={panel}
                                key={m.id}
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const f = e.currentTarget,
                                    v = new FormData(f),
                                    qty = Number(v.get("qty"));
                                  if (
                                    !confirm(
                                      m.title +
                                        " × " +
                                        qty +
                                        " " +
                                        (kind === "cafe"
                                          ? money(m.price * qty, data.currency)
                                          : "") +
                                        " · " +
                                        (qty + used > m.cap ||
                                        (m.orderCap != null && qty > m.orderCap) ||
                                        (m.dayCap != null && qty + dailyUsed > m.dayCap)
                                          ? t("طلب استثناء", "Request exception")
                                          : staff
                                            ? t("تأكيد التسليم", "Confirm issue")
                                            : t("تأكيد الطلب", "Confirm request")),
                                    )
                                  )
                                    return;
                                  void act(
                                    "request",
                                    {
                                      kind,
                                      qty,
                                      item: m.id,
                                      price: m.price,
                                      currency: data.currency,
                                      requestId: crypto.randomUUID(),
                                      ...(kind === "cafe" ? { method: v.get("method") } : {}),
                                    },
                                    f,
                                  );
                                }}
                              >
                                <strong>
                                  {m.title} {m.price > 0 && money(m.price, data.currency)}
                                </strong>
                                {m.description && (
                                  <p className="text-sm text-muted-foreground">{m.description}</p>
                                )}
                                {kind === "supply" && (
                                  <p className="text-xs">
                                    {m.returnable
                                      ? t("عهدة تُرد عند المغادرة", "Return before departure")
                                      : t("مستهلك", "Consumable")}
                                  </p>
                                )}
                                <p>
                                  {t("الحد", "Limit")} {m.cap}
                                  {caps(m)} · {t("تم التسليم", "Issued")} {held} ·{" "}
                                  {t("المتبقي", "Left")} {Math.max(0, m.cap - used)}
                                  {m.dayCap != null && (
                                    <small className="block">
                                      {t(
                                        "المتبقي اليوم قبل طلب موافقة المدير",
                                        "Remaining today before approval",
                                      )}{" "}
                                      {Math.max(0, m.dayCap - dailyUsed)}
                                    </small>
                                  )}
                                </p>
                                {kind === "cafe" && (
                                  <p className="text-sm font-medium">
                                    {(m.stockAvailable ?? 0) > 0
                                      ? stockWords.available + ": " + m.stockAvailable
                                      : stockWords.unavailable}
                                  </p>
                                )}
                                {kind === "cafe" && (
                                  <p className="text-xs text-muted-foreground">
                                    {stockWords.cancelNote}
                                  </p>
                                )}
                                <label>
                                  {t("الكمية", "Quantity")}
                                  <Input
                                    type="number"
                                    name="qty"
                                    min={1}
                                    max={kind === "cafe" ? Math.max(1, m.stockAvailable ?? 0) : 999}
                                    disabled={kind === "cafe" && (m.stockAvailable ?? 0) === 0}
                                    defaultValue={1}
                                    required
                                  />
                                </label>
                                {kind === "cafe" && (
                                  <select className={styles} name="method">
                                    <option value="cash">{labels["cash"]}</option>
                                    <option value="terminal">{labels["terminal"]}</option>
                                  </select>
                                )}
                                <Button disabled={kind === "cafe" && (m.stockAvailable ?? 0) === 0}>
                                  {staff ? t("تسجيل عهدة", "Issue item") : t("طلب", "Order")}
                                </Button>
                              </form>
                            );
                          })}
                      </div>
                    </section>
                  ))}
                <h3 className="font-semibold">{t("الطلبات والرسائل", "Requests and messages")}</h3>
                <div aria-live="polite" className="space-y-3">
                  {stay.tickets
                    .filter(
                      (x) =>
                        staff ||
                        section === "all" ||
                        section === "history" ||
                        section === x.kind ||
                        (section === "contact" && ["message", "complaint"].includes(x.kind)),
                    )
                    .map((x) => {
                      const button = (op: string, title: string, promptText?: string) => (
                        <Button
                          variant="outline"
                          onClick={() => {
                            if (op === "dispatch" && !confirm(stockWords.dispatchNote)) return;
                            const note = promptText ? prompt(promptText)?.trim() : undefined;
                            if (promptText && !note) return;
                            if (!promptText && !confirm(title + "?")) return;
                            void act(op, {
                              ticket: x.id,
                              note,
                              ...(op === "collect" ? { total: x.total, method: x.method } : {}),
                              ...(op === "return" ? { qty: Number(note), note: undefined } : {}),
                            });
                          }}
                        >
                          {title}
                        </Button>
                      );
                      return (
                        <article id={"order-" + x.id} key={x.id} className={panel}>
                          <div className={line}>
                            <strong>
                              {x.item
                                ? data.menu.find((m) => m.id === x.item)?.title + " × " + x.qty
                                : labels[x.kind]}
                            </strong>
                            <span>{labels[x.state]}</span>
                            <small>{date(x.created)}</small>
                          </div>
                          {x.note && <p className="break-words">{x.note}</p>}
                          {x.reply && (
                            <p className="break-words">
                              {t("رد الاستقبال", "Reception")} · {x.reply}
                            </p>
                          )}
                          {x.returnable && x.state === "done" && (
                            <p>
                              {t("الكمية لدى النزيل", "Outstanding")}: {x.qty - x.returnedQty} ·{" "}
                              {t("تم إرجاع", "Returned")}: {x.returnedQty}
                            </p>
                          )}
                          {x.messages.map((m) => (
                            <div
                              key={m.id}
                              className={
                                "rounded-lg p-2 text-sm " + (m.staff ? "bg-muted" : "border")
                              }
                            >
                              <p className="font-medium">
                                {m.staff ? t("الاستقبال", "Reception") : t("النزيل", "Guest")} ·{" "}
                                {date(m.at)}
                              </p>
                              <p className="break-words whitespace-pre-wrap">{m.body}</p>
                            </div>
                          ))}
                          {x.receipt && (
                            <p className="text-sm break-all">
                              {t("رقم الإيصال", "Receipt ID")}: {x.receipt.id}{" "}
                              {x.receipt.reference && " · " + x.receipt.reference}
                            </p>
                          )}
                          {!staff &&
                            !stay.departed &&
                            ["message", "complaint"].includes(x.kind) &&
                            ["open", "done"].includes(x.state) &&
                            button(
                              "followup",
                              t("إضافة رد", "Add reply"),
                              t("رسالتك", "Your message"),
                            )}
                          {!staff &&
                            !stay.departed &&
                            ["cafe", "supply"].includes(x.kind) &&
                            ["open", "exception"].includes(x.state) &&
                            button("cancel", t("إلغاء الطلب", "Cancel request"))}
                          {x.method && (
                            <p>
                              {money(x.total, x.currency)} · {labels[x.method]} ·{" "}
                              {x.paid
                                ? t("تم التحصيل", "Paid")
                                : t("لم يتم التحصيل", "Not collected")}{" "}
                              {staff && x.worker}
                            </p>
                          )}
                          {staff && (
                            <div className={line}>
                              {x.state === "exception" &&
                                data.manager &&
                                !stay.departed &&
                                button(
                                  "approve",
                                  t("اعتماد الاستثناء", "Approve exception"),
                                  t("سبب الموافقة", "Approval reason"),
                                )}
                              {(x.state === "open" || (x.state === "exception" && data.manager)) &&
                                button("reject", t("رفض", "Decline"), t("سبب الرفض", "Reason"))}
                              {x.state === "open" &&
                                !x.item &&
                                button("reply", t("إرسال رد", "Reply"), t("الرد", "Reply"))}
                              {x.state === "open" &&
                                !x.item &&
                                button(
                                  "close",
                                  t("إغلاق المحادثة / الشكوى", "Resolve conversation / complaint"),
                                )}
                              {x.state === "open" &&
                                !stay.departed &&
                                x.kind === "cafe" &&
                                button(
                                  "dispatch",
                                  stockWords.prepareDispatch,
                                  t("اسم العامل", "Worker name"),
                                )}
                              {x.state === "sent" &&
                                button("deliver", t("تم التوصيل", "Mark delivered"))}
                              {x.state === "sent" &&
                                button(
                                  "fail",
                                  t("تعذر التوصيل", "Delivery failed"),
                                  t("سبب تعذر التوصيل", "Reason"),
                                )}
                              {["sent", "delivered"].includes(x.state) && x.kind === "cafe" && (
                                <form
                                  className="grid gap-2 w-full rounded-lg border p-3"
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const f = e.currentTarget,
                                      v = new FormData(f);
                                    if (
                                      confirm(
                                        t(
                                          "هل تم استلام المبلغ بالفعل؟",
                                          "Has the amount actually been collected?",
                                        ) +
                                          " " +
                                          money(x.total, x.currency),
                                      )
                                    )
                                      void act(
                                        "collect",
                                        {
                                          ticket: x.id,
                                          total: x.total,
                                          method: v.get("method"),
                                          note: v.get("reference"),
                                        },
                                        f,
                                      );
                                  }}
                                >
                                  <strong>
                                    {t("تحصيل", "Collect")} {money(x.total, x.currency)}
                                  </strong>
                                  <select
                                    className={styles}
                                    name="method"
                                    defaultValue={x.method ?? "cash"}
                                  >
                                    <option value="cash">{labels["cash"]}</option>
                                    <option value="terminal">{labels["terminal"]}</option>
                                  </select>
                                  <label>
                                    {t(
                                      "مرجع إيصال التحصيل (بدون بيانات البطاقة)",
                                      "Receipt reference (no card details)",
                                    )}
                                    <Input
                                      name="reference"
                                      pattern="[A-Za-z0-9_.:-]{1,120}"
                                      maxLength={120}
                                      required
                                    />
                                  </label>
                                  <Button>{t("تأكيد التحصيل", "Record payment")}</Button>
                                </form>
                              )}
                              {x.kind === "supply" &&
                                !stay.departed &&
                                x.state === "open" &&
                                button("issue", t("تم التسليم", "Issue"))}
                              {x.kind === "supply" &&
                                x.returnable &&
                                x.state === "done" &&
                                x.qty > x.returnedQty && (
                                  <form
                                    className={line}
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      void act(
                                        "return",
                                        {
                                          ticket: x.id,
                                          qty: Number(new FormData(e.currentTarget).get("qty")),
                                        },
                                        e.currentTarget,
                                      );
                                    }}
                                  >
                                    <label>
                                      {t("كمية الإرجاع", "Return quantity")}
                                      <Input
                                        name="qty"
                                        type="number"
                                        defaultValue={x.qty - x.returnedQty}
                                        min={1}
                                        max={x.qty - x.returnedQty}
                                        required
                                      />
                                    </label>
                                    <Button>{t("تسجيل الإرجاع", "Record return")}</Button>
                                  </form>
                                )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </fieldset>
  );
}

export function GuestInvitation({
  ar,
  scope,
  id,
  code,
  hide,
}: {
  ar: boolean;
  scope: Props["scope"];
  id: string;
  code: string;
  hide: () => void;
}) {
  const [feedback, setFeedback] = useState("");
  const url =
    window.location.origin +
    "/guest/login?" +
    new URLSearchParams({ companyId: scope.companyId, propertyId: scope.propertyId }).toString() +
    "#signup";
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(ar ? "تم النسخ" : "Copied");
    } catch {
      setFeedback(
        ar ? "تعذر النسخ. حدد النص وانسخه يدويًا." : "Select the text to copy it manually.",
      );
    }
  }
  return (
    <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
      <p>
        {ar
          ? "أرسل رابط الفندق للنزيل، وسلّمه بيانات الربط على انفراد. الرمز صالح لمدة ٢٤ ساعة."
          : "Share the hotel link. Deliver the credentials privately. The code expires in 24 hours."}
      </p>
      <input
        className="w-full rounded-lg border bg-background p-2"
        aria-label={ar ? "رابط التسجيل" : "Signup link"}
        dir="ltr"
        value={url}
        readOnly
        onFocus={(e) => e.target.select()}
      />
      <Button type="button" variant="outline" onClick={() => void copy(url)}>
        {ar ? "نسخ رابط التسجيل" : "Copy signup link"}
      </Button>
      <p dir="ltr" className="break-all select-all font-mono">
        {id} {code}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void copy(id + " " + code)}>
          {ar ? "نسخ رقم الحجز والرمز" : "Copy ID and code"}
        </Button>
        <Button type="button" variant="outline" onClick={hide}>
          {ar ? "إخفاء الرمز" : "Hide code"}
        </Button>
      </div>
      <p role="status">{feedback}</p>
    </div>
  );
}
