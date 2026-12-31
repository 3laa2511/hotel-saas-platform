import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { MESSAGES } from "@/i18n/config";
import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { StayChangePanel } from "./stay-change-panel";
import { InHouseMovePanel } from "./in-house-move-panel";
type Scope = { companyId: string; propertyId: string };
const uuid = z.string().uuid();
const row = z.object({
  phone: z.string().nullable().optional(),
  expected_at: z.string().datetime({ offset: true }).optional(),
  oldest_order: z.string().datetime({ offset: true }).nullable().optional(),
  open_orders: z.number().int().nonnegative().optional(),
  approvals: z.number().int().nonnegative().optional(),
  reservation_id: uuid,
  allocation_id: uuid,
  room_id: uuid,
  room_code: z.string(),
  guest_name: z.string(),
  arrival: z.string(),
  departure: z.string(),
  status: z.enum(["arrivalDue", "inHouse", "checkedOut", "noShowReview"]),
  checked_in_at: z.string().nullable(),
  checked_out_at: z.string().nullable(),
  priority: z.number().int(),
  pending_date_request: z.boolean(),
  release_kind: z.enum(["earlyRelease", "noShow"]).nullable().optional(),
});
const worklist = z.object({
  cutoff: z.string().optional(),
  dueToday: z.number().int().nonnegative().optional(),
  serverTime: z.string().datetime({ offset: true }).optional(),
  businessDate: z.string(),
  items: z.array(row).max(100),
});
type Worklist = z.infer<typeof worklist>;
type Item = z.infer<typeof row>;
type Draft = { item: Item; operation: "checkIn" | "checkOut"; requestId: string };
const reviewSchema = z.object({
  room: z
    .object({
      currency: z.string(),
      dueMinor: z.number().nullable(),
      creditMinor: z.number().nullable(),
      reviewRequired: z.boolean(),
    })
    .nullable(),
  services: z.array(z.object({ currency: z.string(), due: z.number() })),
  outstandingItems: z.number(),
  pendingOrders: z.number(),
});
function amount(n: number, currency: string, ar: boolean) {
  const f = new Intl.NumberFormat(ar ? "ar" : "en", { style: "currency", currency });
  return f.format(n / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2));
}
const button = "rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
export function FrontOfficeConsole({
  focusId,
  scope,
  token,
  ar,
  embedded = false,
}: {
  embedded?: boolean;
  focusId?: string | undefined;
  scope: Scope;
  token: string;
  ar: boolean;
}) {
  const messages = MESSAGES[ar ? "ar" : "en"].meridian;
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Worklist | null>(null),
    [draft, setDraft] = useState<Draft | null>(null),
    [confirmed, setConfirmed] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [review, setReview] = useState<z.infer<typeof reviewSchema>>();
  const [clock, setClock] = useState(0);
  useEffect(() => {
    if (!data?.serverTime) return;
    const base = Date.parse(data.serverTime),
      start = Date.now();
    const timer = setInterval(() => setClock(base + Date.now() - start), 15000);
    setClock(base);
    return () => clearInterval(timer);
  }, [data]);
  const [filter, setFilter] = useState<
    "due" | "late" | "orders" | "all" | "arrivalDue" | "inHouse" | "checkedOut" | "noShowReview"
  >("all");
  const call = useCallback(
    async (body: object) => {
      const r = await fetch("/api/reservation/front-office", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ companyId: scope.companyId, propertyId: scope.propertyId, ...body }),
        cache: "no-store",
      });
      if (!r.ok) throw Error(r.status === 403 ? "denied" : "failed");
      return r.json() as Promise<unknown>;
    },
    [token, scope.companyId, scope.propertyId],
  );
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(
        e instanceof Error && e.message === "denied"
          ? ar
            ? "صلاحية الاستقبال مطلوبة."
            : "Front-office permission required."
          : ar
            ? "تعذر تأكيد العملية. راجع حالة الحجز أو أعد نفس الطلب."
            : "Outcome unconfirmed. Check the reservation or retry the same request.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function load() {
    setData(null);
    setData(worklist.parse(await call({ action: "list" })));
  }
  useEffect(() => {
    let live = true;
    setBusy(true);
    void call({ action: "list" })
      .then((raw) => {
        if (live) setData(worklist.parse(raw));
      })
      .catch(() => {
        if (live)
          setMessage(
            ar ? "تعذر تحميل قائمة الاستقبال." : "Could not load the front-office worklist.",
          );
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [call, ar]);
  useEffect(() => {
    if (busy || draft || !data) return;
    let live = true,
      pending = false;
    const timer = setInterval(async () => {
      if (
        document.hidden ||
        pending ||
        document.querySelector("details[open] form,form:focus-within,[role=dialog]")
      )
        return;
      pending = true;
      try {
        const next = worklist.parse(await call({ action: "list" }));
        if (live) setData(next);
      } catch {
        if (live) {
          setData(null);
          setMessage(
            ar
              ? "تعذر تحديث الإقامات. أعد تحميل القائمة."
              : "Stay refresh failed. Reload the list.",
          );
        }
      } finally {
        pending = false;
      }
    }, 30000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [call, data, busy, draft, ar]);
  async function prepare(item: Item, operation: Draft["operation"]) {
    setDraft({ item, operation, requestId: crypto.randomUUID() });
    setConfirmed(false);
    setMessage("");
    setReview(undefined);
    if (operation === "checkOut")
      await run(async () => {
        setReview(
          reviewSchema.parse(
            await call({ action: "checkoutReview", reservationId: item.reservation_id }),
          ),
        );
      });
  }
  async function record() {
    if (!draft || !confirmed || blocked) return;
    await run(async () => {
      const result = z
        .object({
          stay: z.object({
            reservationId: uuid,
            status: z.enum(["inHouse", "checkedOut"]),
            checkedInAt: z.string(),
            checkedOutAt: z.string().nullable(),
          }),
        })
        .parse(
          await call({
            action: "record",
            reservationId: draft.item.reservation_id,
            allocationId: draft.item.allocation_id,
            requestId: draft.requestId,
            operation: draft.operation,
            confirmed: true,
          }),
        );
      if (result.stay.reservationId !== draft.item.reservation_id) throw Error("mismatch");
      setDraft(null);
      setConfirmed(false);
      setMessage(ar ? "تم تسجيل حركة الإقامة." : "Stay action recorded.");
      try {
        await load();
      } catch {
        setMessage(ar ? "تم التسجيل؛ أعد تحميل القائمة." : "Recorded; reload the worklist.");
      }
    });
  }
  const labels = {
    arrivalDue: ar ? "وصول مستحق" : "Arrival due",
    inHouse: ar ? "مقيم" : "In house",
    checkedOut: ar ? "غادر" : "Checked out",
    noShowReview: ar ? "عدم حضور للمراجعة" : "No-show review",
  };
  const blocked = draft?.operation === "checkOut" && (!review || review.pendingOrders > 0);
  const active =
    data?.items.filter(
      (x) => x.status === "inHouse" && (!focusId || x.reservation_id === focusId),
    ) ?? [];
  const due = active.filter((x) => x.departure === data?.businessDate);
  const late = (x: Item) =>
    x.status === "inHouse" && !!x.expected_at && Date.parse(x.expected_at) <= clock;
  const short = (x: Item) =>
    x.status === "inHouse" && !!x.expected_at && Date.parse(x.expected_at) - clock <= 900000;
  const printDue = () => {
    if (!data || focusId || !due.length || due.length !== data.dueToday) return;
    const win = window.open("", "_blank");
    if (!win) {
      setMessage(ar ? "اسمح بفتح نافذة الطباعة" : "Allow the print window");
      return;
    }
    win.opener = null;
    const doc = win.document;
    doc.dir = ar ? "rtl" : "ltr";
    doc.title = ar ? "كشف خروج اليوم" : "Daily departures";
    const style = doc.createElement("style");
    style.textContent =
      "body{font:16px Arial;color:#101828}table{width:100%;border-collapse:collapse}th,td{border:1px solid #888;padding:10px}tr{break-inside:avoid}td{unicode-bidi:isolate}td:nth-child(3){direction:ltr}";
    doc.head.append(style);
    const title = doc.createElement("h2");
    title.textContent = doc.title + " · " + data.businessDate + " · " + data.cutoff;
    doc.body.append(title);
    const table = doc.createElement("table");
    doc.body.append(table);
    const header = table.createTHead().insertRow();
    for (const label of ar
      ? ["الغرفة", "النزيل", "الجوال", "طلبات مفتوحة", "خروج", "تمديد"]
      : ["Room", "Guest", "Phone", "Open orders", "Out", "Extend"]) {
      const th = doc.createElement("th");
      th.textContent = label;
      header.append(th);
    }
    const body = table.createTBody();
    for (const x of due) {
      const tr = body.insertRow();
      for (const value of [
        x.room_code,
        x.guest_name,
        x.phone || "—",
        String(x.open_orders ?? 0),
        "□",
        "□",
      ])
        tr.insertCell().textContent = value;
    }
    win.focus();
    win.print();
  };
  const items =
    data?.items.filter(
      (x) =>
        (!focusId || x.reservation_id === focusId) &&
        (filter === "all" ||
          x.status === filter ||
          (filter === "due" && due.includes(x)) ||
          (filter === "late" && late(x)) ||
          (filter === "orders" && x.status === "inHouse" && !!x.open_orders)) &&
        [x.guest_name, x.room_code, x.reservation_id, x.phone ?? ""].some((value) =>
          value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
        ),
    ) ?? [];
  return (
    <section className={embedded ? "space-y-3 min-w-0" : "space-y-3 rounded-xl border bg-card p-4"}>
      {!embedded && (
        <h3 className="font-semibold">
          {ar ? "الاستقبال — حركة الإقامة الفعلية" : "Front office — actual stays"}
        </h3>
      )}
      <p className="text-xs text-muted-foreground">
        {ar
          ? "تسجيل الوصول والمغادرة الفعليين دون تغيير سعر الحجز أو تحرير الليالي المحجوزة مبكرًا."
          : "Record physical arrival and departure without changing booking charges or releasing booked nights early."}
      </p>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <button
        className="hotel-desk-primary-action"
        disabled={busy || !!draft}
        onClick={() => void run(load)}
      >
        {ar ? "تحميل قائمة الاستقبال" : "Load front-office worklist"}
      </button>
      {data && (
        <>
          <p className="text-sm">
            {ar ? "تاريخ الفندق" : "Hotel business date"}: {data.businessDate}
          </p>
          {data.cutoff && (
            <div className="rounded-2xl border bg-muted/40 p-3 space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h3 className="font-bold">
                  {ar ? "متابعة المغادرة" : "Departure watch"} · {data.cutoff}
                </h3>
                {!focusId && due.length > 0 && (
                  <button
                    className={button}
                    disabled={busy || !!draft || due.length !== data.dueToday}
                    onClick={printDue}
                  >
                    {ar ? "طباعة كشف خروج اليوم" : "Print today's departures"}
                  </button>
                )}
              </div>
              {!focusId && due.length !== data.dueToday && (
                <p>
                  {ar
                    ? "الكشف غير مكتمل. الطباعة متوقفة لتجنب إسقاط أسماء."
                    : "Incomplete worklist. Printing disabled to avoid missing names."}
                </p>
              )}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    [
                      "due",
                      ar ? "خروج اليوم" : "Due today",
                      due.length,
                      "bg-teal-50 text-teal-950",
                    ],
                    [
                      "late",
                      ar ? "تأخر الخروج" : "Overdue",
                      active.filter(late).length,
                      "bg-rose-50 text-rose-950",
                    ],
                    [
                      "orders",
                      ar ? "غرف لها طلبات" : "With orders",
                      active.filter((x) => x.open_orders).length,
                      "bg-amber-50 text-amber-950",
                    ],
                  ] as const
                ).map(([key, title, count, color]) => (
                  <button
                    key={key}
                    className={
                      "rounded-xl text-start p-3 text-sm " +
                      color +
                      (filter === key ? " ring-2 ring-primary" : "")
                    }
                    disabled={busy || !!draft}
                    aria-pressed={filter === key}
                    onClick={() => {
                      setQuery("");
                      setFilter(filter === key ? "all" : key);
                    }}
                  >
                    {title}
                    <strong className="block text-xl">{count}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div
            role="group"
            aria-label={messages.frontOfficeWorklist}
            className="grid grid-cols-2 gap-2 md:grid-cols-4"
          >
            {(Object.keys(labels) as (keyof typeof labels)[]).map((status) => (
              <button
                key={status}
                type="button"
                disabled={busy || !!draft}
                aria-pressed={filter === status}
                onClick={() => setFilter(filter === status ? "all" : status)}
                className={
                  "rounded-xl border bg-card p-3 text-start hover:bg-muted/40 " +
                  (filter === status ? "border-primary ring-1 ring-primary" : "")
                }
              >
                <span className="block text-xs text-muted-foreground">{labels[status]}</span>
                <strong className="mt-1 block text-2xl tabular-nums">
                  {
                    data.items.filter(
                      (x) => (!focusId || x.reservation_id === focusId) && x.status === status,
                    ).length
                  }
                </strong>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Input
              className="max-w-sm"
              type="search"
              aria-label={messages.searchGuestRoom}
              placeholder={messages.searchGuestRoom}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={busy || !!draft}
            />
            <button
              type="button"
              className={button}
              aria-pressed={filter === "all"}
              disabled={busy || !!draft}
              onClick={() => setFilter("all")}
            >
              {ar ? "الكل" : "All"}
            </button>
          </div>
          {items.length === 0 && (
            <p className="text-sm">
              {ar ? "لا توجد سجلات في القائمة الحالية." : "No records in this worklist."}
            </p>
          )}
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((x) => (
              <article
                key={x.reservation_id}
                className="space-y-2 rounded-xl border bg-card p-4 text-sm"
              >
                <p className="font-medium">
                  {x.guest_name} · {ar ? "غرفة" : "Room"} {x.room_code}
                </p>
                <p>
                  {x.arrival} — {x.departure}
                </p>
                {x.status === "inHouse" && (
                  <div className="space-y-2">
                    {x.phone && <bdi dir="ltr">{x.phone}</bdi>}
                    {short(x) && (
                      <p role="status" className="rounded-lg bg-rose-50 text-rose-950 p-2">
                        {late(x)
                          ? ar
                            ? "تجاوز موعد المغادرة"
                            : "Checkout overdue"
                          : ar
                            ? "اقترب موعد المغادرة"
                            : "Checkout soon"}{" "}
                        · {Math.ceil(Math.abs(Date.parse(x.expected_at!) - clock) / 60000)}{" "}
                        {ar ? "دقيقة" : "min"}
                      </p>
                    )}
                    {!!x.open_orders && (
                      <p className="rounded-lg bg-amber-50 text-amber-950 p-2">
                        {ar ? "طلبات مفتوحة" : "Open orders"} {x.open_orders} ·{" "}
                        {ar ? "بانتظار الموافقة" : "Pending approval"} {x.approvals}{" "}
                        {x.oldest_order && clock - Date.parse(x.oldest_order) >= 900000 && (
                          <strong>
                            {clock - Date.parse(x.oldest_order) >= 1500000
                              ? ar
                                ? " · تأخير حرج"
                                : " · Critical delay"
                              : ar
                                ? " · طلب متأخر"
                                : " · Late order"}
                          </strong>
                        )}
                      </p>
                    )}
                  </div>
                )}
                <p
                  className={
                    "inline-flex rounded-md px-2 py-1 text-xs font-medium " +
                    (x.status === "inHouse"
                      ? "bg-success-soft text-success"
                      : x.status === "noShowReview"
                        ? "bg-warning-soft text-warning"
                        : "bg-muted text-foreground")
                  }
                >
                  {labels[x.status]}
                  {x.status === "inHouse" && x.departure <= data.businessDate
                    ? " · " + (ar ? "مغادرة مستحقة" : "Departure due")
                    : ""}
                </p>
                {x.checked_in_at && (
                  <p>
                    {ar ? "الوصول الفعلي" : "Actual arrival"}:{" "}
                    {new Date(x.checked_in_at).toLocaleString(ar ? "ar" : "en")}
                  </p>
                )}
                {x.checked_out_at && (
                  <p>
                    {ar ? "المغادرة الفعلية" : "Actual departure"}:{" "}
                    {new Date(x.checked_out_at).toLocaleString(ar ? "ar" : "en")}
                  </p>
                )}
                {x.pending_date_request && (
                  <p>
                    {ar
                      ? "طلب تعديل قائم؛ يجب حسمه قبل الوصول."
                      : "Pending date request must be resolved before arrival."}
                  </p>
                )}
                {x.status === "arrivalDue" && !x.pending_date_request && (
                  <button
                    className={button}
                    disabled={busy || !!draft}
                    onClick={() => void prepare(x, "checkIn")}
                  >
                    {ar ? "مراجعة تسجيل الوصول" : "Review check-in"}
                  </button>
                )}
                {x.status === "inHouse" && (
                  <button
                    className={button}
                    disabled={busy || !!draft}
                    onClick={() => void prepare(x, "checkOut")}
                  >
                    {ar ? "مراجعة تسجيل المغادرة" : "Review check-out"}
                  </button>
                )}
                {x.status === "inHouse" && x.departure > data.businessDate && (
                  <InHouseMovePanel
                    key={x.allocation_id}
                    scope={scope}
                    token={token}
                    ar={ar}
                    reservationId={x.reservation_id}
                    allocationId={x.allocation_id}
                    disabled={busy || !!draft}
                    onMoved={() => {
                      void run(load);
                    }}
                  />
                )}
                {((x.status === "inHouse" && x.departure >= data.businessDate) ||
                  (x.status === "checkedOut" &&
                    x.departure > data.businessDate &&
                    !x.release_kind) ||
                  ((x.status === "arrivalDue" || x.status === "noShowReview") &&
                    x.arrival < data.businessDate &&
                    !x.pending_date_request)) && (
                  <details className="rounded-lg border p-3">
                    <summary className="cursor-pointer font-semibold">
                      {x.status === "inHouse"
                        ? ar
                          ? "تمديد الإقامة"
                          : "Extend stay"
                        : ar
                          ? "خيارات الحجز"
                          : "Booking options"}
                    </summary>
                    <StayChangePanel
                      key={x.allocation_id + ":" + x.status}
                      scope={scope}
                      token={token}
                      ar={ar}
                      reservationId={x.reservation_id}
                      allocationId={x.allocation_id}
                      departure={x.departure}
                      businessDate={data.businessDate}
                      mode={
                        x.status === "inHouse"
                          ? "extend"
                          : x.status === "checkedOut"
                            ? "earlyRelease"
                            : "noShow"
                      }
                      disabled={busy || !!draft}
                      onChanged={() => {
                        void run(load);
                      }}
                    />
                  </details>
                )}
                {x.release_kind === "earlyRelease" && (
                  <p>{ar ? "تم تحرير الليالي المتبقية" : "Remaining nights released"}</p>
                )}
              </article>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {ar
              ? "القائمة تعرض حتى 100 سجل حسب الأولوية، وتشمل المغادرات الفعلية خلال آخر سبعة أيام."
              : "Up to 100 prioritized records, including departures recorded in the last seven days."}
          </p>
        </>
      )}
      {draft && (
        <Sheet
          open
          onOpenChange={(open) => {
            if (!open && !busy) {
              setDraft(null);
              setConfirmed(false);
            }
          }}
        >
          <SheetContent
            side={ar ? "left" : "right"}
            className="w-full max-w-full overflow-y-auto sm:max-w-lg space-y-4 text-sm"
          >
            <SheetTitle>
              {draft.operation === "checkIn"
                ? ar
                  ? "تأكيد الوصول"
                  : "Confirm check-in"
                : ar
                  ? "تأكيد المغادرة"
                  : "Confirm check-out"}
            </SheetTitle>
            <SheetDescription>
              {draft.item.guest_name} · {draft.item.room_code}
            </SheetDescription>
            {message && (
              <p role="status" className="rounded-md border p-3">
                {message}
              </p>
            )}
            {draft.operation === "checkOut" && (
              <section className="rounded-lg bg-muted p-3 space-y-2">
                <h4 className="font-semibold">
                  {ar ? "مراجعة الحساب والعهد قبل المغادرة" : "Checkout balance and item review"}
                </h4>
                {review ? (
                  <>
                    {review.room && (
                      <p>
                        {ar ? "رصيد الغرفة" : "Room balance"}:{" "}
                        {review.room.dueMinor === null
                          ? ar
                            ? "يتطلب المراجعة"
                            : "Review required"
                          : amount(review.room.dueMinor, review.room.currency, ar)}
                        {(review.room.creditMinor ?? 0) > 0 &&
                          " · " +
                            (ar ? "رصيد دائن" : "Credit") +
                            " " +
                            amount(review.room.creditMinor ?? 0, review.room.currency, ar)}
                      </p>
                    )}
                    {review.services.map((v) => (
                      <p key={v.currency}>
                        {ar ? "متبقي الخدمات" : "Service balance"}: {amount(v.due, v.currency, ar)}
                      </p>
                    ))}
                    <p>
                      {ar ? "عهد لم تُرد" : "Outstanding items"}: {review.outstandingItems} ·{" "}
                      {ar ? "طلبات مفتوحة" : "Open orders"}: {review.pendingOrders}
                    </p>
                    {(review.outstandingItems > 0 ||
                      review.pendingOrders > 0 ||
                      (review.room?.dueMinor ?? 0) > 0 ||
                      review.services.some((v) => v.due > 0)) && (
                      <p className="font-medium">
                        {ar
                          ? "راجع المستحقات والعهد. تسجيل المغادرة الفعلية لا يمحو المستحقات القائمة."
                          : "Review outstanding items and charges. Physical checkout does not erase outstanding balances."}
                      </p>
                    )}
                  </>
                ) : (
                  <p>
                    {busy
                      ? ar
                        ? "جارٍ تحميل الحساب"
                        : "Loading statement"
                      : ar
                        ? "تعذر تحميل الحساب؛ راجع المالية والعهد قبل التأكيد."
                        : "Statement unavailable; review finance and outstanding items before confirming."}
                  </p>
                )}
              </section>
            )}
            {draft.operation === "checkOut" &&
              ((!review && !!draft.item.open_orders) || !!review?.pendingOrders) && (
                <p role="alert">
                  {ar
                    ? "أغلق طلبات الكوفي والمستلزمات من خدمات النزلاء ثم حدّث القائمة قبل تسجيل المغادرة."
                    : "Resolve café and supply orders in guest services and refresh before checkout."}
                </p>
              )}
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={confirmed}
                disabled={busy || blocked}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              {draft.operation === "checkIn"
                ? ar
                  ? "تحققت من وصول النزيل وهويته وجاهزية الغرفة."
                  : "I verified the guest's arrival, identity and room readiness."
                : ar
                  ? "تحققت من مغادرة النزيل فعليًا. لا يتم تعديل السعر أو تحرير الليالي تلقائيًا."
                  : "I verified the guest physically departed. Charges and booked nights are not automatically changed."}
            </label>
            <button
              className={button}
              disabled={busy || !confirmed || blocked}
              onClick={() => void record()}
            >
              {ar ? "تأكيد التسجيل" : "Confirm recording"}
            </button>
            <button
              className={button}
              disabled={busy}
              onClick={() => {
                setDraft(null);
                setConfirmed(false);
                void run(load);
              }}
            >
              {ar ? "إغلاق ومراجعة القائمة" : "Close and review worklist"}
            </button>
          </SheetContent>
        </Sheet>
      )}
    </section>
  );
}
