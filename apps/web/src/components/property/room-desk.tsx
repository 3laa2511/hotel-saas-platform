import { roomCodes } from "@/lib/room-batch";
import { GuestServices } from "../customer/guest-services";
import { useState, type FormEvent } from "react";
import { roomDesk, WorkspaceError } from "@/services/live-workspace";
import {
  deskCatalog,
  dateQuote,
  deskOffers,
  deskReceipt,
  type DeskCatalog,
  type DeskOffer,
} from "@/lib/room-desk";
import { StaffSettlementConsole } from "../customer/reservation-settlement-panels";
import { FrontOfficeConsole } from "./front-office-console";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const grid = "grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 items-end";
const row = "flex flex-wrap items-center gap-3 border-b py-3";
const select = "h-10 w-full rounded-md border bg-background px-2";
type Query = { arrival: string; departure: string; adults: number; children: number };
type Props = {
  token: string;
  scope: { companyId: string; propertyId: string };
  ar: boolean;
  expire: () => void;
};
export function RoomDesk({ token, scope, ar, expire }: Props) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, setData] = useState<DeskCatalog>();
  const [tab, setTab] = useState("book");
  const [filter, setFilter] = useState("");
  const [codes, setCodes] = useState("");
  const [condition, setCondition] = useState("");
  const visible = (data?.rooms ?? []).filter(
    (x) =>
      (!condition || x.state === condition) &&
      [x.code, x.type, x.floor, x.building, x.wing, x.amenities]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState<{ query: Query; offers: DeskOffer[] }>();
  const [pick, setPick] = useState<{ offer: DeskOffer; requestId: string }>();
  const [building, setBuilding] = useState("");
  const [retry, setRetry] = useState<object>();
  const call = (command: object) => roomDesk(token, scope, command);
  const money = new Intl.NumberFormat(ar ? "ar-SA" : "en", {
    style: "currency",
    currency: data?.currency ?? "SAR",
  });
  const digits = money.resolvedOptions().maximumFractionDigits ?? 2;
  const price = (n: number) => money.format(n / 10 ** digits);
  function resetSearch() {
    setPick(undefined);
    setSearch(undefined);
  }
  async function run(cmd: { op: string; [key: string]: unknown }, form?: HTMLFormElement) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    let saved = "";
    try {
      if (cmd.op === "search") {
        resetSearch();
        const { arrival, departure, adults, children } = cmd as Query & { op: string };
        const { offers } = deskOffers.parse(await call(cmd));
        setSearch({ query: { arrival, departure, adults, children }, offers });
        return;
      }
      if (cmd.op !== "catalog") {
        const receipt = deskReceipt.parse(await call(cmd));
        saved =
          (receipt.status === "pendingApproval"
            ? t("تم إرسال طلب الإلغاء إلى مدير الفندق", "Cancellation sent for manager approval")
            : t("تم الحفظ", "Saved")) +
          (cmd.op === "book" || cmd.op === "acceptWeb" ? " · " + receipt.id : "");
        if (cmd.op === "roomsBatch") {
          if (
            receipt.id !== cmd["requestId"] ||
            receipt.created !== (cmd["codes"] as string[]).length
          )
            throw Error("receipt");
          saved = t("تمت إضافة الوحدات • ", "Units created • ") + receipt.created;
          setCodes("");
          setFilter("");
          setCondition("");
          setTab("rooms");
        }
        setRetry(undefined);
        resetSearch();
        form?.reset();
      }
      const next = deskCatalog.parse(await call({ op: "catalog" }));
      setData(next);
      if (!data) setTab(next.manage && !next.rooms.length ? "setup" : "rooms");
      setMessage(saved);
    } catch (e) {
      if (e instanceof WorkspaceError && e.code === "expired") {
        expire();
        return;
      }
      if (e instanceof WorkspaceError && e.code === "denied") {
        setData(undefined);
        resetSearch();
        setRetry(undefined);
        setMessage(t("صلاحية غير متاحة لهذا الفرع", "No access to this hotel"));
        return;
      }
      if (saved) {
        setData(undefined);
        setMessage(saved + t(" · أعد تحميل السجل", " · Reload the register"));
        return;
      }
      if (
        (cmd.op === "book" || cmd.op === "roomsBatch") &&
        (!(e instanceof WorkspaceError) || e.code === "failed")
      ) {
        setRetry(cmd);
        setMessage(
          t(
            "لم يصل التأكيد. أعد إرسال نفس الطلب للتحقق.",
            "Confirmation unavailable. Retry the same request.",
          ),
        );
        return;
      }
      setRetry(undefined);
      setMessage(
        t(
          "تعذر تنفيذ الطلب. راجع البيانات والتوافر والصلاحيات.",
          "Check the details, availability and permissions.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const v = Object.fromEntries(new FormData(f).entries()) as Record<string, string>;
    const op = f.dataset["op"]!;
    const val = (k: string) => v[k]?.trim() ?? "";
    if (op === "roomsBatch") {
      const list = roomCodes(codes);
      if (!list || list.some((code) => data?.rooms.some((r) => r.code.toUpperCase() === code))) {
        setMessage(
          t(
            "أدخل من ١ إلى ١٠٠ رقم مختلف غير موجود بالفندق.",
            "Enter 1–100 unique, unused room codes.",
          ),
        );
        return;
      }
      return void run(
        {
          op,
          ...v,
          codes: list,
          beds: Number(val("beds")),
          capacity: Number(val("capacity")),
          requestId: crypto.randomUUID(),
        },
        f,
      );
    }
    if (op === "search")
      return void run({ op, ...v, adults: Number(v["adults"]), children: Number(v["children"]) });
    if (op === "book" && pick && search) {
      const { roomId, planId, quote } = pick.offer;
      void run(
        {
          op,
          ...search.query,
          ...v,
          roomId,
          planId,
          total: quote.totalMinor,
          requestId: pick.requestId,
        },
        f,
      );
      return;
    }
    if (op === "building")
      return void run(
        {
          op,
          name: val("name"),
          floors: val("floors")
            .split(/[,،]/)
            .map((x) => x.trim())
            .filter(Boolean),
        },
        f,
      );
    if (op === "rate") {
      const amount = Number(val("amount")) * 10 ** digits,
        tax = Number(val("tax")) * 100;
      if (
        Math.abs(amount - Math.round(amount)) > 0.00001 ||
        Math.abs(tax - Math.round(tax)) > 0.00001
      ) {
        setMessage(t("راجع دقة المبلغ والضريبة", "Check money and tax precision"));
        return;
      }
      return void run({ op, ...v, amount: Math.round(amount), tax: Math.round(tax) }, f);
    }
    void run({ op, ...v, capacity: Number(val("capacity")) }, f);
  }
  const typeField = (
    <label>
      {t("نوع الغرفة", "Room type")}
      <select className={select} required name="typeId" defaultValue="">
        <option value="">—</option>
        {data?.types.map((x) => (
          <option value={x.id} key={x.id}>
            {x.name} · {x.code} ({x.capacity})
          </option>
        ))}
      </select>
    </label>
  );
  const capacity = (
    <label>
      {t("السعة", "Capacity")}
      <Input name="capacity" type="number" min={1} max={30} required />
    </label>
  );
  const code = (
    <label>
      {t("الكود", "Code")}
      <Input name="code" maxLength={32} required />
    </label>
  );
  const name = (
    <label>
      {t("الاسم", "Name")}
      <Input name="name" maxLength={100} required />
    </label>
  );
  const states: Record<string, string> = {
    unknown: "بانتظار الفحص",
    dirty: "تحتاج تنظيف",
    cleaned: "تم التنظيف",
    ready: "جاهزة",
    occupied: "مشغولة",
    outOfService: "خارج الخدمة",
    outOfOrder: "معطلة",
  };
  return (
    <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {t("الغرف والحجوزات والاستقبال", "Rooms, bookings and reception")}
        </h2>
        <Button
          disabled={busy || !!retry}
          onClick={() => {
            resetSearch();
            void run({ op: "catalog" });
          }}
        >
          {data
            ? t("تحديث", "Refresh")
            : t("إضافة الغرف وإدارة الإتاحة", "Set up rooms and availability")}
        </Button>
      </div>
      {message && (
        <p role="status" className="break-words rounded-lg bg-muted p-3">
          {message}
        </p>
      )}
      {retry && (
        <Button disabled={busy} onClick={() => void run(retry as { op: string })}>
          {t("إعادة المحاولة بنفس المرجع", "Retry with same reference")}
        </Button>
      )}
      {data && (
        <fieldset disabled={busy || !!retry} className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {(
              [
                ["setup", t("المباني والأدوار", "Buildings & floors"), data.buildings.length],
                ["setup", t("أنواع الغرف", "Room types"), data.types.length],
                ["rooms", t("الوحدات", "Units"), data.rooms.length],
                ["rates", t("خطط الأسعار المعتمدة", "Approved rate plans"), data.plans.length],
              ] as const
            ).map(([key, title, count]) => (
              <button
                type="button"
                key={title}
                disabled={(key === "setup" && !data.manage) || (key === "rates" && !data.pricing)}
                onClick={() => {
                  setTab(key);
                  resetSearch();
                }}
                className="rounded-xl border bg-muted/40 p-4 text-start enabled:hover:border-primary"
              >
                <span className="block text-xs text-muted-foreground">{title}</span>
                <strong className="mt-2 block text-2xl tabular-nums">{count}</strong>
              </button>
            ))}
          </div>
          {data.manage && (
            <p className="rounded-lg border-s-4 border-primary bg-muted/40 p-3">
              {!data.buildings.length
                ? t("ابدأ بإضافة مبنى وأدواره.", "Start by adding a building and its floors.")
                : !data.types.length
                  ? t("أضف نوع غرفة وحدد أقصى سعة.", "Add a room type and set maximum occupancy.")
                  : !data.rooms.length
                    ? t(
                        "حدد المبنى والدور ثم أضف غرفة أو مجموعة غرف.",
                        "Choose a building and floor to add one or more rooms.",
                      )
                    : !data.plans.length
                      ? t(
                          "افتح الأسعار لتقديم سعر. يلزم اعتماده من مسؤول آخر قبل الحجز.",
                          "Submit a rate under Rates. Another authorized reviewer must approve it before booking.",
                        )
                      : t(
                          "راجع تقويم الإشغال ثم استخدم حجز جديد للتحقق من الإتاحة والسعر للتواريخ المطلوبة.",
                          "Check the calendar, then use New booking to confirm availability and price for your dates.",
                        )}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {Object.entries({
              book: t("حجز جديد", "New booking"),
              online: t("طلبات الموقع", "Web requests") + " (" + data.requests.length + ")",
              service: t("خدمة النزلاء والعهد", "Guest services"),
              payments: t("تسجيل التحصيل", "Record payment"),
              list: t("الحجوزات", "Reservations"),
              desk: t("الاستقبال", "Reception"),
              rooms: t("الغرف والإتاحة", "Rooms & availability"),
              ...(data.pricing ? { rates: t("الأسعار", "Rates") } : {}),
              ...(data.manage ? { setup: t("إعداد الفندق", "Hotel setup") } : {}),
            }).map(([k, label]) => (
              <Button
                type="button"
                key={k}
                variant={tab === k ? "default" : "outline"}
                aria-pressed={tab === k}
                onClick={() => {
                  setTab(k);
                  resetSearch();
                  setMessage("");
                }}
              >
                {label}
              </Button>
            ))}
          </div>
          {tab === "setup" && data.manage && (
            <>
              <form className={grid} data-op="building" onSubmit={submit}>
                {name}
                <label>
                  {t("الأدوار مفصولة بفاصلة", "Floors, comma separated")}
                  <Input name="floors" required placeholder="G, 1, 2" />
                </label>
                <Button>{t("إضافة مبنى", "Add building")}</Button>
              </form>
              <form className={grid} data-op="type" onSubmit={submit}>
                {name}
                {code}
                {capacity}
                <Button>{t("إضافة نوع غرفة", "Add room type")}</Button>
              </form>
              <form className={grid} data-op="roomsBatch" onSubmit={submit}>
                <label>
                  {t("المبنى", "Building")}
                  <select
                    required
                    name="buildingId"
                    className={select}
                    value={building}
                    onChange={(e) => setBuilding(e.target.value)}
                  >
                    <option value="">—</option>
                    {data.buildings.map((x) => (
                      <option value={x.id} key={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("الدور", "Floor")}
                  <select key={building} name="floor" className={select} required>
                    <option value="">—</option>
                    {data.buildings
                      .find((x) => x.id === building)
                      ?.floors.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                  </select>
                </label>
                {typeField}
                <label>
                  {t("أرقام الغرف مفصولة بفواصل", "Room numbers, comma separated")}
                  <Input
                    dir="ltr"
                    required
                    value={codes}
                    onChange={(e) => setCodes(e.target.value)}
                    placeholder="101, 102, 103"
                  />
                </label>
                {capacity}
                <label>
                  {t("عدد الأسرّة لكل وحدة", "Beds per unit")}
                  <Input type="number" min={1} max={30} name="beds" required />
                </label>
                <label>
                  {t("فئة الوحدة", "Unit category")}
                  <select name="kind" className={select}>
                    <option value="room">{t("غرفة", "Room")}</option>
                    <option value="suite">{t("جناح", "Suite")}</option>
                    <option value="apartment">{t("شقة", "Apartment")}</option>
                    <option value="chalet">{t("شاليه", "Chalet")}</option>
                  </select>
                </label>
                <label>
                  {t("الجناح بالمبنى", "Building wing")}
                  <Input name="wing" maxLength={64} />
                </label>
                <label>
                  {t("المرافق", "Amenities")}
                  <Input name="amenities" maxLength={500} />
                </label>
                <Button
                  disabled={!roomCodes(codes) || !data.buildings.length || !data.types.length}
                >
                  {t("إضافة الوحدات", "Add units")} ({roomCodes(codes)?.length ?? 0})
                </Button>
              </form>
              {data.policy && (
                <form
                  className={grid}
                  key={JSON.stringify(data.policy)}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void run({
                      op: "policy",
                      checkIn: f.get("checkIn"),
                      checkOut: f.get("checkOut"),
                      min: Number(f.get("min")),
                      max: Number(f.get("max")),
                      text: f.get("text"),
                    });
                  }}
                >
                  <h3 className="sm:col-span-2 font-semibold">
                    {t("سياسة الإقامة والحجز", "Stay and booking policy")}
                  </h3>
                  <label>
                    {t("وقت الوصول", "Check-in time")}
                    <Input type="time" name="checkIn" required defaultValue={data.policy.checkIn} />
                  </label>
                  <label>
                    {t("وقت المغادرة", "Check-out time")}
                    <Input
                      type="time"
                      name="checkOut"
                      required
                      defaultValue={data.policy.checkOut}
                    />
                  </label>
                  <label>
                    {t("أقل عدد ليالٍ", "Minimum nights")}
                    <Input
                      type="number"
                      min={1}
                      max={14}
                      name="min"
                      required
                      defaultValue={data.policy.min}
                    />
                  </label>
                  <label>
                    {t("أقصى عدد ليالٍ", "Maximum nights")}
                    <Input
                      type="number"
                      min={1}
                      max={14}
                      name="max"
                      required
                      defaultValue={data.policy.max}
                    />
                  </label>
                  <label className="sm:col-span-2">
                    {t(
                      "سياسة الفندق المعروضة للنزيل (بدون رسوم تلقائية)",
                      "Guest-facing policy (no automatic fees)",
                    )}
                    <textarea
                      className="border bg-background rounded-md p-2 w-full"
                      name="text"
                      maxLength={1000}
                      defaultValue={data.policy.text}
                    />
                  </label>
                  <Button>{t("حفظ السياسة", "Save policy")}</Button>
                </form>
              )}
            </>
          )}
          {tab === "rates" && data.pricing && (
            <>
              <form className={grid} data-op="rate" onSubmit={submit}>
                {typeField}
                {name}
                <label>
                  {t("سعر الليلة قبل الضريبة", "Nightly before tax")} ({data.currency})
                  <Input
                    type="number"
                    name="amount"
                    required
                    min={10 ** -digits}
                    step={10 ** -digits}
                    max={1e9 / 10 ** digits}
                  />
                </label>
                <label>
                  {t("الضريبة", "Tax")} %
                  <Input type="number" name="tax" required min={0} max={100} step="0.01" />
                </label>
                <label>
                  {t("أول ليلة", "First night")}
                  <Input type="date" name="start" required />
                </label>
                <label>
                  {t("آخر ليلة", "Last night")}
                  <Input type="date" name="end" required />
                </label>
                <Button>{t("تقديم سعر للمراجعة", "Submit rate for review")}</Button>
              </form>
              {data.rates.map((x) => (
                <div key={x.id} className={row}>
                  <b>
                    {data.types.find((y) => y.id === x.typeId)?.name} · {x.name}
                  </b>
                  <span>
                    {price(x.amount)} + {x.tax / 100}%
                  </span>
                  <bdi>
                    {x.start} — {x.end}
                  </bdi>
                  {x.canApprove ? (
                    <Button onClick={() => void run({ op: "approve", id: x.id })}>
                      {t("اعتماد السعر", "Approve rate")}
                    </Button>
                  ) : x.approved ? (
                    t("معتمد", "Approved")
                  ) : (
                    t("بانتظار مسؤول آخر", "Awaiting another reviewer")
                  )}
                </div>
              ))}
            </>
          )}
          {tab === "service" && <GuestServices scope={scope} token={token} ar={ar} staff />}
          {tab === "payments" && (
            <StaffSettlementConsole receiptsOnly scope={scope} token={token} ar={ar} />
          )}
          {tab === "online" && (
            <>
              <label className="grid gap-2">
                {t("رابط حجز الفرع للعميل", "Customer booking link")}
                <Input
                  readOnly
                  dir="ltr"
                  onFocus={(e) => e.target.select()}
                  value={
                    window.location.origin +
                    "/book?companyId=" +
                    scope.companyId +
                    "&propertyId=" +
                    scope.propertyId
                  }
                />
              </label>
              {!data.requests.length && <p>{t("لا توجد طلبات معلقة", "No pending requests")}</p>}
              {data.requests.map((q) => (
                <article className={row} key={q.id}>
                  <strong>
                    {q.guest} · {q.category} · {q.plan}
                  </strong>
                  <span dir="ltr">
                    {q.arrival} → {q.departure}
                  </span>
                  <span>
                    {q.adults} {t("بالغ", "adults")} · {q.children} {t("طفل", "children")} ·{" "}
                    {price(q.total)}
                  </span>
                  {(["acceptWeb", "declineWeb"] as const).map((op) => {
                    const label =
                      op === "acceptWeb"
                        ? t("تأكيد وتخصيص غرفة", "Confirm and assign room")
                        : t("رفض", "Decline");
                    return (
                      <Button
                        key={op}
                        onClick={() => {
                          if (window.confirm(label + " · " + q.guest + "?"))
                            void run({ op, id: q.id });
                        }}
                      >
                        {label}
                      </Button>
                    );
                  })}
                </article>
              ))}
            </>
          )}
          {tab === "rooms" && (
            <>
              <div className="flex flex-wrap gap-2">
                <Input
                  className="max-w-sm"
                  type="search"
                  aria-label={t("بحث الغرف", "Search rooms")}
                  placeholder={t(
                    "رقم الغرفة أو النوع أو الدور أو المرفق",
                    "Room number, type, floor or amenity",
                  )}
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
                <select
                  className="rounded-lg border bg-background px-3"
                  aria-label={t("حالة الغرفة", "Room status")}
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                >
                  <option value="">{t("كل الحالات", "All states")}</option>
                  {[...new Set(data.rooms.map((r) => r.state))].map((k) => (
                    <option key={k} value={k}>
                      {ar ? (states[k] ?? k) : k}
                    </option>
                  ))}
                </select>
              </div>
              {!visible.length && <p>{t("لا توجد غرف مطابقة.", "No matching rooms.")}</p>}
              <details open className="rounded-xl border p-3">
                <summary className="font-semibold">
                  {t("تقويم إشغال الغرف · ١٤ يومًا", "Room allocation calendar · 14 days")}
                </summary>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "محجوز = ليلة مخصصة لحجز. حالة الصيانة تظهر في سجل الغرف.",
                    "Reserved = allocated night. Maintenance status is in the room register.",
                  )}
                </p>
                <div className="overflow-x-auto">
                  <table className="text-xs border-collapse min-w-full">
                    <thead>
                      <tr>
                        <th className="p-2">{t("الغرفة", "Room")}</th>
                        {Array.from({ length: 14 }, (_, i) => {
                          const d = new Date(data.today + "T00:00:00Z");
                          d.setUTCDate(d.getUTCDate() + i);
                          return d.toISOString().slice(0, 10);
                        }).map((d) => (
                          <th key={d} className="p-1 whitespace-nowrap">
                            {d.slice(5)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((x) => (
                        <tr key={x.id ?? x.code}>
                          <th className="p-2">{x.code}</th>
                          {Array.from({ length: 14 }, (_, i) => {
                            const d = new Date(data.today + "T00:00:00Z");
                            d.setUTCDate(d.getUTCDate() + i);
                            return d.toISOString().slice(0, 10);
                          }).map((d) => (
                            <td
                              key={d}
                              className={
                                "border p-1 text-center " +
                                (x.nights.includes(d) ? "bg-primary/20" : "bg-muted/20")
                              }
                            >
                              {x.nights.includes(d)
                                ? t("محجوز", "Reserved")
                                : x.paused
                                  ? t("موقوف", "Off")
                                  : "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>

              {visible.map((x) => (
                <div key={x.code} className={row}>
                  <strong>
                    {x.code} · {x.type}
                  </strong>
                  <span>
                    {x.building} {x.floor}
                  </span>
                  <span>
                    {t("السعة", "Capacity")} {x.capacity}
                  </span>
                  {x.beds && (
                    <span>
                      {t("الأسرّة", "Beds")} {x.beds} · {x.wing} {x.amenities}
                    </span>
                  )}
                  <span>{ar ? (states[x.state] ?? x.state) : x.state}</span>
                  {data.manage && x.id && (
                    <>
                      {!x.paused && (
                        <details key={x.revision}>
                          <summary className="cursor-pointer">{t("تعديل", "Edit")}</summary>
                          <form
                            className={row}
                            onSubmit={(e) => {
                              e.preventDefault();
                              const f = new FormData(e.currentTarget);
                              void run({
                                op: "editRoom",
                                id: x.id,
                                revision: x.revision,
                                code: f.get("code"),
                                capacity: Number(f.get("capacity")),
                              });
                            }}
                          >
                            <label>
                              {t("الرقم", "Code")}
                              <Input required name="code" maxLength={32} defaultValue={x.code} />
                            </label>
                            <label>
                              {t("السعة", "Capacity")}
                              <Input
                                required
                                name="capacity"
                                type="number"
                                min={1}
                                max={30}
                                defaultValue={x.capacity}
                              />
                            </label>
                            <Button>{t("حفظ", "Save")}</Button>
                          </form>
                        </details>
                      )}
                      {!x.paused && x.typeId && (
                        <details className="basis-full">
                          <summary>
                            {t("تعديل نوع أو موقع الغرفة", "Change room category or location")}
                          </summary>
                          <form
                            className={row}
                            onSubmit={(e) => {
                              e.preventDefault();
                              const f = new FormData(e.currentTarget);
                              const location = JSON.parse(String(f.get("location"))) as {
                                buildingId: string;
                                floor: string;
                              };
                              void run({
                                op: "editLocation",
                                id: x.id,
                                revision: x.revision,
                                typeId: f.get("typeId"),
                                ...location,
                              });
                            }}
                          >
                            <label>
                              {t("النوع", "Category")}
                              <select
                                className={select}
                                name="typeId"
                                required
                                defaultValue={x.typeId}
                              >
                                {data.types
                                  .filter((y) => y.capacity >= x.capacity)
                                  .map((y) => (
                                    <option key={y.id} value={y.id}>
                                      {y.name}
                                    </option>
                                  ))}
                              </select>
                            </label>
                            <label>
                              {t("المبنى والدور", "Building and floor")}
                              <select
                                className={select}
                                required
                                name="location"
                                defaultValue={
                                  x.buildingId && x.floor
                                    ? JSON.stringify({ buildingId: x.buildingId, floor: x.floor })
                                    : ""
                                }
                              >
                                <option value="">{t("اختر", "Select")}</option>
                                {data.buildings.flatMap((h) =>
                                  h.floors.map((f) => (
                                    <option
                                      key={h.id + f}
                                      value={JSON.stringify({ buildingId: h.id, floor: f })}
                                    >
                                      {h.name} · {f}
                                    </option>
                                  )),
                                )}
                              </select>
                            </label>
                            <Button>{t("حفظ", "Save")}</Button>
                          </form>
                        </details>
                      )}
                      <Button
                        variant="outline"
                        onClick={() => {
                          if (
                            window.confirm(
                              t("تغيير حالة الغرفة", "Change room status") + " " + x.code + "?",
                            )
                          )
                            void run({
                              op: x.paused ? "resumeRoom" : "pauseRoom",
                              id: x.id,
                              revision: x.revision,
                            });
                        }}
                      >
                        {x.paused ? t("إعادة تشغيل", "Resume") : t("إيقاف", "Suspend")}
                      </Button>
                    </>
                  )}
                </div>
              ))}
            </>
          )}
          {tab === "desk" && <FrontOfficeConsole token={token} scope={scope} ar={ar} />}
          {tab === "list" && (
            <>
              {data.cancellations.length > 0 && (
                <section className="rounded-xl border p-4 space-y-3">
                  <h3 className="font-semibold">
                    {t(
                      "إلغاء حجوزات محصلة · بانتظار الاعتماد",
                      "Paid cancellations awaiting approval",
                    )}
                  </h3>
                  {data.cancellations.map((q) => (
                    <article className="rounded-lg border p-3 space-y-2" key={q.id}>
                      <strong>{q.guest}</strong>
                      <p>{q.reason}</p>
                      <p>
                        {t("صافي المدفوع", "Net paid")} {price(q.net)} ·{" "}
                        {t(
                          "اعتماد إلغاء كامل دون رسوم. المالية تسجل الاسترداد الفعلي بعد الموافقة.",
                          "Full cancellation without fees; finance records the actual refund after approval.",
                        )}
                      </p>
                      {q.canDecide && (
                        <div className={row}>
                          {(["approveCancel", "rejectCancel"] as const).map((op) => (
                            <Button
                              key={op}
                              variant={op === "rejectCancel" ? "outline" : "default"}
                              onClick={() => {
                                const reason = prompt(t("سبب القرار", "Decision reason"));
                                if (
                                  reason?.trim() &&
                                  confirm(
                                    op === "approveCancel"
                                      ? t(
                                          "تأكيد الإلغاء الكامل وإتاحة المبلغ للاسترداد؟",
                                          "Approve full cancellation and release credit for refund?",
                                        )
                                      : t("رفض الطلب؟", "Reject request?"),
                                  )
                                )
                                  void run({ op, id: q.id, reason });
                              }}
                            >
                              {op === "approveCancel"
                                ? t("اعتماد الإلغاء الكامل", "Approve full cancellation")
                                : t("رفض", "Reject")}
                            </Button>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </section>
              )}

              <p>
                {t("أقرب ١٠٠ حجز فردي قبل الوصول", "Next 100 individual bookings before check-in")}
              </p>
              {data.reservations.map((x) => (
                <div key={x.id} className={row}>
                  <b>
                    {x.code} · {x.guest}
                  </b>
                  <bdi>
                    {x.arrival} — {x.departure}
                  </bdi>
                  {x.roomId && x.typeId && (
                    <ReservationEditor
                      key={x.allocation}
                      data={data}
                      item={x}
                      ar={ar}
                      call={call}
                      save={(cmd) => void run(cmd)}
                    />
                  )}
                  {x.status === "hold" ? (
                    <Button
                      onClick={() =>
                        void run({ op: "confirm", id: x.id, allocation: x.allocation })
                      }
                    >
                      {t("تأكيد الحجز المؤقت", "Confirm hold")}
                    </Button>
                  ) : (
                    t("مؤكد", "Confirmed")
                  )}
                  <Button
                    variant="outline"
                    onClick={() => {
                      const reason = window.prompt(t("سبب إلغاء الحجز", "Reason for cancellation"));
                      if (reason?.trim())
                        void run({ op: "cancel", id: x.id, allocation: x.allocation, reason });
                    }}
                  >
                    {t("إلغاء الحجز", "Cancel booking")}
                  </Button>
                </div>
              ))}
            </>
          )}
          {tab === "book" && (
            <>
              <form data-op="search" onSubmit={submit} onChange={resetSearch} className={grid}>
                {typeField}
                <label>
                  {t("الوصول", "Arrival")}
                  <Input
                    required
                    type="date"
                    min={data.today}
                    name="arrival"
                    defaultValue={data.today}
                  />
                </label>
                <label>
                  {t("المغادرة", "Departure")}
                  <Input required type="date" min={data.today} name="departure" />
                </label>
                <label>
                  {t("البالغون", "Adults")}
                  <Input required type="number" min={1} max={30} name="adults" defaultValue={1} />
                </label>
                <label>
                  {t("الأطفال", "Children")}
                  <Input required type="number" min={0} max={29} name="children" defaultValue={0} />
                </label>
                <Button>{t("بحث عن غرفة · حتى ١٤ ليلة", "Find room · up to 14 nights")}</Button>
              </form>
              {search && !search.offers.length && (
                <p>
                  {t(
                    "لا توجد غرفة بسعر معتمد لهذه الفترة.",
                    "No rooms with an approved rate for these dates.",
                  )}
                </p>
              )}
              {search?.offers.map((o) => (
                <div key={o.roomId + o.planId} className={row}>
                  <b>
                    {o.code} · {o.plan}
                  </b>
                  <span>
                    {price(o.quote.totalMinor)} · {t("شامل ضريبة", "includes tax of")}{" "}
                    {price(o.quote.taxMinor)}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setPick({ offer: o, requestId: crypto.randomUUID() })}
                  >
                    {t("اختيار", "Choose")}
                  </Button>
                </div>
              ))}
              {pick && search && (
                <form className={grid} onSubmit={submit} data-op="book">
                  <strong>
                    {pick.offer.code} · {pick.offer.plan} · {price(pick.offer.quote.totalMinor)}
                  </strong>
                  <label>
                    {t("اسم النزيل", "Guest name")}
                    <Input required name="guest" maxLength={100} />
                  </label>
                  <label>
                    {t("الهاتف", "Phone")}
                    <Input required name="phone" type="tel" minLength={3} maxLength={64} />
                  </label>
                  <label>
                    {t("المصدر", "Source")}
                    <select name="source" className={select}>
                      <option value="direct">{t("مباشر", "Direct")}</option>
                      <option value="phone">{t("هاتف", "Phone")}</option>
                      {search.query.arrival === data.today && (
                        <option value="walkIn">{t("حضور دون حجز", "Walk-in")}</option>
                      )}
                    </select>
                  </label>
                  <label>
                    {t("الحالة", "Status")}
                    <select name="initial" className={select}>
                      <option value="confirmed">{t("مؤكد", "Confirmed")}</option>
                      <option value="hold">{t("مؤقت لمدة ٣٠ دقيقة", "Hold for 30 minutes")}</option>
                    </select>
                  </label>
                  <Button>{t("حفظ الحجز", "Save booking")}</Button>
                </form>
              )}
            </>
          )}
        </fieldset>
      )}
    </section>
  );
}

function ReservationEditor({
  data,
  item,
  ar,
  call,
  save,
}: {
  data: DeskCatalog;
  item: DeskCatalog["reservations"][number];
  ar: boolean;
  call: (command: object) => Promise<unknown>;
  save: (command: { op: string; [key: string]: unknown }) => void;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [quote, setQuote] = useState<{
      arrival: string;
      departure: string;
      planId: string;
      total: number;
      currency: string;
    }>(),
    [working, setWorking] = useState(false),
    [notice, setNotice] = useState("");
  async function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = {
      arrival: String(f.get("arrival")),
      departure: String(f.get("departure")),
      planId: String(f.get("planId")),
    };
    setWorking(true);
    setQuote(undefined);
    setNotice("");
    try {
      const result = dateQuote.parse(
        await call({ op: "quoteDates", id: item.id, allocation: item.allocation, ...v }),
      );
      setQuote({ ...v, total: result.quote.totalMinor, currency: result.quote.currency });
    } catch {
      setNotice(
        t("تعذر احتساب السعر أو الغرفة غير متاحة.", "Quote unavailable or room not available."),
      );
    } finally {
      setWorking(false);
    }
  }
  const eligible = data.rooms.filter(
    (r) =>
      r.typeId === item.typeId &&
      r.id !== item.roomId &&
      !r.paused &&
      r.capacity >= (item.adults ?? 1) + (item.children ?? 0),
  );
  const plans = data.plans.filter((r) => r.typeId === item.typeId);
  return (
    <details className="basis-full rounded-lg border p-3 space-y-2">
      <summary className="font-medium">
        {t("تعديل الحجز قبل الوصول", "Edit before arrival")}
      </summary>
      <form
        className={row}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (confirm(t("تأكيد تغيير الغرفة", "Confirm room change")))
            save({
              op: "changeRoom",
              id: item.id,
              allocation: item.allocation,
              roomId: f.get("roomId"),
              reason: f.get("reason"),
              requestId: crypto.randomUUID(),
            });
        }}
      >
        <label>
          {t("غرفة من نفس النوع", "Room in same category")}
          <select className={select} name="roomId" required>
            <option value="">{t("اختر", "Select")}</option>
            {eligible.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("السبب", "Reason")}
          <Input name="reason" required maxLength={500} />
        </label>
        <Button disabled={!eligible.length}>{t("تغيير الغرفة", "Change room")}</Button>
      </form>
      <form className={row} onChange={() => setQuote(undefined)} onSubmit={preview}>
        <label>
          {t("الوصول الجديد", "New arrival")}
          <Input name="arrival" type="date" min={data.today} defaultValue={item.arrival} required />
        </label>
        <label>
          {t("المغادرة الجديدة", "New departure")}
          <Input name="departure" type="date" defaultValue={item.departure} required />
        </label>
        <label>
          {t("خطة السعر", "Rate plan")}
          <select className={select} name="planId" required defaultValue={item.planId ?? ""}>
            <option value="">{t("اختر", "Select")}</option>
            {plans.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.start}–{r.end})
              </option>
            ))}
          </select>
        </label>
        <Button disabled={working || !plans.length}>
          {t("احتساب السعر الجديد", "Calculate new price")}
        </Button>
      </form>
      {notice && <p role="status">{notice}</p>}
      {quote && (
        <form
          className={row}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (confirm(t("اعتماد السعر والتواريخ الجديدة؟", "Confirm new price and dates?")))
              save({
                op: "changeDates",
                id: item.id,
                allocation: item.allocation,
                arrival: quote.arrival,
                departure: quote.departure,
                planId: quote.planId,
                total: quote.total,
                reason: f.get("reason"),
                requestId: crypto.randomUUID(),
              });
          }}
        >
          <strong>
            {new Intl.NumberFormat(ar ? "ar" : "en", {
              style: "currency",
              currency: quote.currency,
            }).format(
              quote.total /
                10 **
                  (new Intl.NumberFormat("en", {
                    style: "currency",
                    currency: quote.currency,
                  }).resolvedOptions().maximumFractionDigits ?? 2),
            )}
          </strong>
          <label>
            {t("السبب", "Reason")}
            <Input name="reason" required maxLength={500} />
          </label>
          <Button>{t("حفظ التعديل", "Save amendment")}</Button>
        </form>
      )}
    </details>
  );
}
