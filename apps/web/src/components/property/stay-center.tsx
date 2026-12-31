import { useState, useCallback, useEffect } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";

type Scope = { companyId: string; propertyId: string };
const text = z.string(),
  number = z.number();
const pulseSchema = z.object({
  zone: text,
  day: text,
  today: text,
  start: text,
  now: text,
  manager: z.boolean(),
  rooms: z.array(
    z.object({
      id: text,
      stay: text,
      guest: text,
      room: text,
      departure: text,
      expected: text,
      oldest: text.nullable(),
      open: number,
      approval: number,
    }),
  ),
});
type Pulse = z.infer<typeof pulseSchema>;
type Room = Pulse["rooms"][number];
const detail = z.object({
  name: text,
  phone: text,
  room: text,
  arrival: text,
  out: text.nullable(),
  due: text,
  manager: z.boolean(),
  events: z.array(
    z.object({ event: text, staff: text.nullable(), at_time: text, info: text.nullable() }),
  ),
});
type FileData = z.infer<typeof detail>;
const pageSchema = z.object({
  rows: z.array(z.record(text, z.union([text, number, z.boolean(), z.null()]))).max(101),
});
type Rows = z.infer<typeof pageSchema>["rows"];
export function useStayCenter(token: string, scope: Scope, enabled: boolean) {
  const { companyId, propertyId } = scope;
  const call = useCallback(
    async (command: object) => {
      const response = await fetch("/api/customer/offers", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ companyId, propertyId, action: "stayCenter", command }),
      });
      if (!response.ok) throw Error("stay_center");
      return response.json() as Promise<unknown>;
    },
    [companyId, propertyId, token],
  );
  const [pulse, set] = useState<Pulse>();
  const [failed, fail] = useState(false);
  const [revision, bump] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true,
      pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const next = pulseSchema.parse(await call({ op: "pulse" }));
        if (live) {
          set(next);
          fail(false);
        }
      } catch {
        if (live) {
          set(undefined);
          fail(true);
        }
      } finally {
        pending = false;
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 30000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [call, enabled, revision]);
  return { pulse, failed, call, reload: () => bump((n) => n + 1) };
}

function warnings(r: Room, now: string, ar: boolean) {
  const minutes = Math.ceil((Date.parse(r.expected) - Date.parse(now)) / 60000);
  const age = r.oldest ? Math.floor((Date.parse(now) - Date.parse(r.oldest)) / 60000) : 0;
  return [
    minutes <= 0
      ? ar
        ? "تأخر الخروج"
        : "Overdue"
      : minutes <= 15
        ? (ar ? "مغادرة خلال " : "Leaving in ") + minutes + (ar ? " د" : " min")
        : "",
    r.approval ? (ar ? "موافقة مطلوبة" : "Approval needed") : "",
    age >= 25
      ? ar
        ? "تأخير حرج"
        : "Critical delay"
      : age >= 15
        ? ar
          ? "طلب متأخر"
          : "Late request"
        : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
export function RoomSignal({ room, pulse, ar }: { room: Room; pulse: Pulse; ar: boolean }) {
  const warning = warnings(room, pulse.now, ar);
  return (
    <div className="mt-3 grid gap-1 break-words text-sm">
      <strong>{room.guest}</strong>
      <span>
        {ar ? "المغادرة" : "Departure"} · <bdi>{room.departure}</bdi>
      </span>
      {room.open > 0 && (
        <span className="rounded-md bg-amber-100 text-amber-950 p-1.5">
          {ar ? "طلبات مفتوحة" : "Open requests"} · {room.open}
        </span>
      )}
      {warning && <span className="rounded-md bg-rose-100 text-rose-950 p-1.5">{warning}</span>}
    </div>
  );
}
function exportPage(
  headers: string[],
  rows: string[][],
  print: boolean,
  ar: boolean,
  title: string,
) {
  if (print) {
    const w = window.open("", "_blank");
    if (!w) throw Error();
    w.opener = null;
    const d = w.document;
    d.dir = ar ? "rtl" : "ltr";
    d.title = title;
    const h = d.createElement("h2");
    h.textContent = title;
    d.body.append(h);
    const table = d.createElement("table");
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    d.body.append(table);
    const head = table.createTHead(),
      body = table.createTBody();
    for (const row of [headers, ...rows]) {
      const tr = (row === headers ? head : body).insertRow();
      for (const cell of row) {
        const el = tr.insertCell();
        el.style.cssText = "border:1px solid #999;padding:6px";
        el.textContent = cell;
      }
    }
    w.focus();
    w.print();
    return;
  }
  const csv = [headers, ...rows]
    .map((row) =>
      row
        .map((v) => '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"')
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  a.download = "hotel-register.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function StayCenter({
  center,
  ar,
  openRoom,
  embedded = false,
}: {
  embedded?: boolean;
  center: ReturnType<typeof useStayCenter>;
  ar: boolean;
  openRoom: (id: string) => void;
}) {
  const { call, pulse, failed, reload } = center;
  const t = (a: string, b: string) => (ar ? a : b);
  const [mode, tab] = useState("alerts"),
    [from, start] = useState(""),
    [to, end] = useState(""),
    [group, groupBy] = useState("day"),
    [rows, setRows] = useState<Rows>(),
    [offset, page] = useState(0),
    [file, show] = useState<FileData>(),
    [stay, select] = useState(""),
    [busy, lock] = useState(false),
    [notice, tell] = useState(""),
    [query, search] = useState("");
  if (!pulse)
    return (
      <p role="status">
        {failed
          ? t("تعذر تحميل الإقامات", "Could not load stays")
          : t("جارٍ التحديث…", "Updating…")}
        {failed && <Button onClick={reload}>{t("إعادة المحاولة", "Retry")}</Button>}
      </p>
    );
  const date = (s: string) =>
    new Date(s).toLocaleString(ar ? "ar-EG" : "en-GB", { timeZone: pulse.zone });
  const names: Record<string, string> = ar
    ? {
        assigned: "إسناد مهمة",
        started: "بدء التنفيذ",
        completed: "اكتملت المهمة",
        cancelled: "إلغاء المهمة",
        move: "نقل الغرفة",
        reply: "رد",
        followup: "متابعة",
        close: "إغلاق",
        fail: "تعذر التسليم",
        arrival: "وصول",
        departure: "خروج",
        correction: "تصحيح",
        extension: "تمديد",
        dates: "تغيير الحجز",
        request: "طلب",
        approve: "موافقة",
        reject: "رفض",
        cancel: "إلغاء",
        issue: "تسليم",
        return: "إرجاع",
        dispatch: "إرسال",
        collect: "تحصيل",
        deliver: "توصيل",
        done: "مكتمل",
        exception: "بانتظار الموافقة",
        sent: "مرسل",
        delivered: "تم التوصيل",
        returned: "مرتجع",
        rejected: "مرفوض أو ملغي",
        open: "مفتوح",
      }
    : {};
  const views: Record<string, string> = {
    alerts: t("التنبيهات", "Alerts"),
    history: t("سجل المغادرة", "Departures"),
    orders: t("سجل الطلبات", "Orders"),
    ...(pulse.manager
      ? { consumption: t("الاستهلاك", "Consumption"), settings: t("يوم التشغيل", "Service day") }
      : {}),
  };
  const a = from || pulse.day,
    b = to || a;
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    lock(true);
    tell("");
    try {
      await fn();
    } catch {
      tell(
        t(
          "تعذّر التأكيد. راجع الصلاحيات والبيانات وحدّث السجل.",
          "Unable to confirm. Check access and refresh.",
        ),
      );
    } finally {
      lock(false);
    }
  }
  function list(n: number) {
    setRows(undefined);
    void run(async () => {
      const x = pageSchema.parse(await call({ op: mode, from: a, to: b, group, offset: n }));
      setRows(x.rows);
      page(n);
    });
  }
  function inspect(id: string) {
    void run(async () => {
      const x = detail.parse(await call({ op: "file", stay: id }));
      select(id);
      show(x);
    });
  }
  const columns: Record<string, string> =
    mode === "consumption"
      ? {
          period: t("الفترة", "Period"),
          title: t("الصنف", "Item"),
          qty: t("الكمية", "Quantity"),
          orders: t("الطلبات", "Orders"),
          rooms: t("الغرف", "Rooms"),
        }
      : mode === "orders"
        ? {
            room: t("غرفة", "Room"),
            guest: t("النزيل", "Guest"),
            created: t("التوقيت", "Time"),
            title: t("الصنف", "Item"),
            qty: t("الكمية", "Qty"),
            state: t("الحالة", "State"),
          }
        : {
            room: t("غرفة", "Room"),
            guest: t("النزيل", "Guest"),
            arrival: t("الوصول", "Arrival"),
            due: t("المغادرة المقررة", "Scheduled"),
            actual: t("المغادرة الفعلية", "Actual"),
            extended: t("تمديد", "Extended"),
          };
  const records = (rows ?? [])
    .slice(0, 100)
    .map((r) => ({
      id: String(r["stay"] ?? r["id"]),
      cells: Object.keys(columns).map((k) => {
        const v = r[k];
        return v == null
          ? "—"
          : typeof v === "boolean"
            ? v
              ? t("نعم", "Yes")
              : t("لا", "No")
            : ["arrival", "actual", "created"].includes(k)
              ? date(String(v))
              : k === "state"
                ? (names[String(v)] ?? String(v))
                : String(v);
      }),
    }))
    .filter((r) => r.cells.join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const alerts = pulse.rooms
    .filter((r) => warnings(r, pulse.now, ar) || r.open || r.departure === pulse.today)
    .sort((x, y) => Date.parse(x.expected) - Date.parse(y.expected));
  return (
    <section className="space-y-4 min-w-0">
      <header
        className={
          embedded
            ? "rounded-xl border bg-card px-4 py-3"
            : "rounded-2xl bg-gradient-to-l from-slate-950 to-teal-800 p-5 text-white"
        }
      >
        {!embedded && <h3 className="text-xl font-bold">{t("مركز الإقامات", "Stay center")}</h3>}
        <p className="text-sm mt-1">
          <bdi>
            {pulse.day} · {pulse.zone}
          </bdi>{" "}
          · {t("بداية اليوم", "Day starts")} {pulse.start}
        </p>
      </header>
      <div className="flex flex-wrap gap-2">
        {Object.entries(views).map(([k, v]) => (
          <Button
            disabled={busy}
            variant={mode === k ? "default" : "outline"}
            key={k}
            aria-pressed={mode === k}
            onClick={() => {
              tab(k);
              setRows(undefined);
              search("");
              tell("");
            }}
          >
            {v}
          </Button>
        ))}
      </div>
      {notice && !file && <p role="status">{notice}</p>}
      {mode === "alerts" ? (
        <>
          <div className="flex justify-between items-center">
            <strong>
              {t("غرف تحتاج متابعة", "Rooms to review")} · {alerts.length}
            </strong>
            <Button onClick={reload} variant="outline">
              {t("تحديث الآن", "Refresh now")}
            </Button>
          </div>
          {!alerts.length && (
            <p>{t("لا توجد تنبيهات للإقامات الحالية.", "No alerts for active stays.")}</p>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {alerts.map((r) => (
              <article key={r.id} className="rounded-2xl bg-card border p-4">
                <strong>
                  {t("غرفة", "Room")} {r.room}
                </strong>
                <RoomSignal room={r} pulse={pulse} ar={ar} />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button onClick={() => openRoom(r.id)}>{t("فتح الغرفة", "Open room")}</Button>
                  <Button variant="outline" onClick={() => inspect(r.stay)}>
                    {t("ملف الإقامة", "Stay file")}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : mode === "settings" ? (
        <form
          className="grid gap-3 max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (
              confirm(
                t("تغيير بداية يوم الخدمات والتقارير؟", "Change the service and reporting day?"),
              )
            )
              void run(async () => {
                await call({ op: "setDay", start: f.get("start"), reason: f.get("reason") });
                reload();
                tell(t("تم حفظ بداية اليوم", "Service day saved"));
              });
          }}
        >
          <label>
            {t(
              "بداية يوم الخدمات والتقارير بتوقيت الفندق",
              "Service and reporting day start, hotel time",
            )}
            <Input type="time" name="start" defaultValue={pulse.start} required />
          </label>
          <p>
            {t(
              "تتغير طريقة تجميع التقارير وحدود الطلبات اليومية. تبقى مواعيد الحجز والحسابات كما هي.",
              "Changes report grouping and daily limits. Booking dates and accounting stay unchanged.",
            )}
          </p>
          <Input
            name="reason"
            required
            minLength={3}
            maxLength={500}
            placeholder={t("سبب التغيير", "Reason")}
          />
          <Button disabled={busy}>{t("حفظ الوقت", "Save time")}</Button>
        </form>
      ) : (
        <>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              list(0);
            }}
          >
            <fieldset disabled={busy} className="flex flex-wrap gap-2 items-end min-w-0">
              <label>
                {t("من", "From")}
                <Input
                  type="date"
                  required
                  value={a}
                  onChange={(e) => {
                    start(e.target.value);
                    setRows(undefined);
                  }}
                />
              </label>
              <label>
                {t("إلى", "To")}
                <Input
                  type="date"
                  required
                  min={a}
                  value={b}
                  onChange={(e) => {
                    end(e.target.value);
                    setRows(undefined);
                  }}
                />
              </label>
              {mode === "consumption" && (
                <select
                  className="rounded-lg border p-2 bg-background"
                  value={group}
                  onChange={(e) => {
                    groupBy(e.target.value);
                    setRows(undefined);
                  }}
                >
                  <option value="hour">{t("بالساعة", "Hour")}</option>
                  <option value="day">{t("باليوم", "Day")}</option>
                  <option value="month">{t("بالشهر", "Month")}</option>
                </select>
              )}
              <Button type="submit">{t("عرض السجل", "Show records")}</Button>
            </fieldset>
          </form>
          <p className="text-sm text-muted-foreground">
            {t(
              "حتى ٣٦٦ يومًا. التصدير يشمل نتائج الصفحة المعروضة فقط.",
              "Up to 366 days. Export includes only visible page results.",
            )}
          </p>
          {rows && (
            <>
              <div className="flex flex-wrap gap-2">
                <Input
                  className="max-w-xs"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  placeholder={t("بحث في الصفحة", "Search page")}
                />
                {[false, true].map((print) => (
                  <Button
                    key={String(print)}
                    variant="outline"
                    disabled={!records.length}
                    onClick={() => {
                      try {
                        exportPage(
                          Object.values(columns),
                          records.map((x) => x.cells),
                          print,
                          ar,
                          views[mode] + " · " + a + " — " + b,
                        );
                      } catch {
                        tell(t("اسمح بنافذة الطباعة", "Allow print window"));
                      }
                    }}
                  >
                    {print ? t("طباعة / PDF", "Print / PDF") : "CSV"}
                  </Button>
                ))}
              </div>
              {!records.length ? (
                <p>{t("لا توجد نتائج مطابقة", "No matching records")}</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border">
                  <table className="stay-register w-full text-start text-sm whitespace-nowrap">
                    <thead className="bg-muted">
                      <tr>
                        {Object.values(columns).map((v) => (
                          <th key={v} className="p-3 text-start">
                            {v}
                          </th>
                        ))}
                        {mode !== "consumption" && <th>{t("الملف", "File")}</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {records.map(({ id, cells }, i) => (
                        <tr key={i} className="border-t">
                          {cells.map((v, j) => (
                            <td key={j} data-label={Object.values(columns)[j]} className="p-3">
                              {v}
                            </td>
                          ))}
                          {mode !== "consumption" && (
                            <td>
                              <Button variant="outline" onClick={() => inspect(id)}>
                                {t("ملف الإقامة", "Stay file")}
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="flex gap-2 items-center">
                <Button disabled={!offset || busy} onClick={() => list(offset - 100)}>
                  {t("السابق", "Previous")}
                </Button>
                {offset / 100 + 1}
                <Button disabled={rows.length <= 100 || busy} onClick={() => list(offset + 100)}>
                  {t("التالي", "Next")}
                </Button>
              </div>
            </>
          )}
        </>
      )}
      {file && (
        <Sheet
          open
          onOpenChange={(v) => {
            if (!v && !busy) show(undefined);
          }}
        >
          <SheetContent side={ar ? "left" : "right"} className="p-5 overflow-y-auto space-y-3">
            <SheetTitle>
              {file.name} · {file.room}
            </SheetTitle>
            <SheetDescription>
              {file.phone || "—"} · {t("المغادرة", "Departure")} {file.due}
            </SheetDescription>
            {notice && <p role="status">{notice}</p>}
            {file.manager && (
              <details className="border rounded-xl p-3">
                <summary>{t("تصحيح بيانات الإقامة", "Correct stay details")}</summary>
                <form
                  className="grid gap-3 mt-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    if (confirm(t("تأكيد التصحيح وتسجيل السبب؟", "Record this correction?")))
                      void run(async () => {
                        await call({
                          op: "correct",
                          stay,
                          before: { name: file.name, phone: file.phone },
                          ...Object.fromEntries(f),
                        });
                        setRows(undefined);
                        reload();
                        show(detail.parse(await call({ op: "file", stay })));
                        tell(t("تم التصحيح", "Updated"));
                      });
                  }}
                >
                  <label>
                    {t("الاسم", "Name")}
                    <Input name="name" required defaultValue={file.name} maxLength={160} />
                  </label>
                  <label>
                    {t("الجوال", "Phone")}
                    <Input name="phone" dir="ltr" defaultValue={file.phone} maxLength={16} />
                  </label>
                  <Input
                    required
                    minLength={3}
                    maxLength={500}
                    name="reason"
                    placeholder={t("سبب التصحيح", "Reason")}
                  />
                  <Button disabled={busy}>{t("تسجيل التصحيح", "Save correction")}</Button>
                </form>
              </details>
            )}
            {file.events.map((x, i) => (
              <div key={i} className="border-s-2 border-teal-600 ps-3 text-sm">
                <strong>{names[x.event] ?? x.event}</strong>
                <p>{date(x.at_time)}</p>
                <p className="break-words">{x.info}</p>
                <small className="break-words">
                  {t("حساب المنفذ", "Actor")} · <bdi>{x.staff}</bdi>
                </small>
              </div>
            ))}
          </SheetContent>
        </Sheet>
      )}
    </section>
  );
}
