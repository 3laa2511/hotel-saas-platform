import { searchKey } from "@/lib/daily-work";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  BadgeCheck,
  Bell,
  ClipboardList,
  DoorOpen,
  Wallet,
  ConciergeBell,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  roomContext,
  roomTasks,
  roomWork,
  roomWorkReceipt,
  jobKind,
  type RoomContext,
  type Job,
} from "@/lib/room-work";
import { BookingCashier } from "./booking-cashier";
import { FrontOfficeConsole } from "./front-office-console";
import { GuestServices } from "../customer/guest-services";
import type { z } from "zod";
type Scope = { companyId: string; propertyId: string };
type Common = { scope: Scope; token: string; ar: boolean };
const t = (ar: boolean, a: string, b: string) => (ar ? a : b);
const kinds = (ar: boolean) => ({
  cleaning: t(ar, "زيارة نظافة", "Cleaning visit"),
  repair: t(ar, "زيارة فني", "Technician visit"),
  delivery: t(ar, "توصيل طلب", "Delivery"),
  other: t(ar, "خدمة أخرى", "Other service"),
});
function JobCard({
  job,
  ar,
  language,
  children,
}: {
  job: Job;
  ar: boolean;
  language?: string;
  children?: React.ReactNode;
}) {
  const words = (a: string, b: string, h: string, bn: string) =>
    language === "hi" ? h : language === "bn" ? bn : t(ar, a, b);
  const kindLabel = {
    cleaning: words("زيارة نظافة", "Cleaning visit", "सफाई", "পরিষ্কার"),
    repair: words("زيارة فني", "Technician visit", "मरम्मत", "মেরামত"),
    delivery: words("توصيل طلب", "Delivery", "सामान पहुँचाना", "সামগ্রী পৌঁছানো"),
    other: words("خدمة أخرى", "Other service", "अन्य सेवा", "অন্যান্য সেবা"),
  }[job.kind];
  const stateLabel = {
    assigned: words("تم الإسناد", "Assigned", "सौंपा गया", "অর্পিত"),
    inProgress: words("جارٍ التنفيذ", "In progress", "कार्य जारी है", "কাজ চলছে"),
    completed: words("اكتملت", "Completed", "पूरा हुआ", "সম্পন্ন"),
    cancelled: words("ملغاة", "Cancelled", "रद्द", "বাতিল"),
  }[job.status];
  return (
    <article className="space-y-2 rounded-xl border bg-card p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          {words("غرفة", "Room", "कमरा", "কক্ষ")} <bdi>{job.room}</bdi> · {kindLabel}
        </strong>
        <span
          className={
            "rounded-full px-3 py-1 text-xs font-semibold " +
            (job.status === "completed"
              ? "bg-emerald-100 text-emerald-800"
              : job.status === "assigned"
                ? "bg-amber-100 text-amber-800"
                : job.status === "inProgress"
                  ? "bg-sky-100 text-sky-800"
                  : "bg-muted text-muted-foreground")
          }
        >
          {stateLabel}
        </span>
      </div>
      {job.supply && (
        <p className="rounded-lg bg-sky-50 p-2 font-medium text-sky-950 dark:bg-sky-950 dark:text-sky-100">
          {job.supply.title} × {job.supply.qty} ·{" "}
          {job.supply.returnable
            ? words("عهدة تُرد", "Returnable", "वापसी योग्य", "ফেরতযোগ্য")
            : words("مستهلكات", "Consumable", "उपभोग्य", "ব্যবহারযোগ্য")}
        </p>
      )}
      <p className="break-words">{job.instruction}</p>
      <p>
        {words("بواسطة", "Assigned by", "सौंपा गया द्वारा", "দায়িত্ব দিয়েছেন")} {job.sender} ·{" "}
        {words("الموظف", "Employee", "कर्मचारी", "কর্মী")} {job.worker}
      </p>
      <p className="text-xs text-muted-foreground">
        {new Date(job.assignedAt).toLocaleString(ar ? "ar" : "en")}
        {job.completedAt &&
          " · " +
            t(ar, "اكتملت", "Completed") +
            " " +
            new Date(job.completedAt).toLocaleString(ar ? "ar" : "en")}
      </p>
      {children}
    </article>
  );
}

export function RoomWorkspace({
  scope,
  token,
  ar,
  roomId,
  onBook,
  bookAllowed,
}: Common & { roomId: string; onBook: () => void; bookAllowed: boolean }) {
  const [data, setData] = useState<RoomContext>(),
    [error, notify] = useState(""),
    [busy, lock] = useState(false),
    [panel, setPanel] = useState<"summary" | "cash" | "arrival" | "service" | "jobs">("summary"),
    [selected, select] = useState("");
  const [kind, setKind] = useState<z.infer<typeof jobKind>>("cleaning");
  const [guestVisible, setGuestVisible] = useState(true);
  const [ticketId, setTicketId] = useState("");
  const pending = useRef(false),
    request = useRef<string | undefined>(undefined);
  const read = useCallback(
    async (signal?: AbortSignal) => {
      const value = roomContext.parse(
        await roomWork(
          token,
          { companyId: scope.companyId, propertyId: scope.propertyId },
          { action: "roomWork", command: { op: "room", roomId } },
          signal,
        ),
      );
      if (value.roomId !== roomId) throw Error();
      if (!signal?.aborted) {
        setData(value);
        select((current) =>
          value.bookings.some((x) => x.id === current) ? current : (value.bookings[0]?.id ?? ""),
        );
      }
    },
    [roomId, scope.companyId, scope.propertyId, token],
  );
  useEffect(() => {
    const controller = new AbortController();
    setData(undefined);
    notify("");
    void read(controller.signal).catch(() => {
      if (!controller.signal.aborted)
        notify(ar ? "تعذر تحميل عمليات الغرفة" : "Unable to load room operations");
    });
    return () => controller.abort();
  }, [read, ar]);
  const booking = data?.bookings.find((x) => x.id === selected);
  async function send(command: object, form?: HTMLFormElement) {
    if (pending.current) return;
    pending.current = true;
    lock(true);
    notify("");
    try {
      roomWorkReceipt.parse(await roomWork(token, scope, { action: "roomWork", command }));
      request.current = undefined;
      setTicketId("");
      form?.reset();
      await read();
      notify(t(ar, "تم تسجيل العملية", "Action recorded"));
    } catch {
      notify(
        t(
          ar,
          "تعذر تأكيد العملية. حدّث البيانات قبل إجراء جديد.",
          "Action not confirmed. Refresh before a new action.",
        ),
      );
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  function assign(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const workerId = String(f.get("worker") ?? ""),
      instruction = String(f.get("instruction") ?? "").trim();
    const supply =
      kind === "delivery" &&
      booking?.inHouse &&
      guestVisible &&
      data?.supplyRequests?.find((x) => x.id === ticketId && x.reservationId === booking.id);
    if (!workerId || !instruction || busy || (ticketId && !supply)) return;
    request.current ??= crypto.randomUUID();
    void send(
      {
        op: "assign",
        roomId,
        reservationId: guestVisible ? (booking?.inHouse ? booking.id : null) : null,
        ...(supply ? { ticketId: supply.id } : {}),
        workerId,
        kind,
        instruction,
        requestId: request.current,
      },
      e.currentTarget,
    );
  }
  if (!data)
    return (
      <div className="space-y-2">
        <p role="status">{error || t(ar, "جارٍ تحميل الغرفة…", "Loading room…")}</p>
        {error && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void read().catch(() => notify(t(ar, "تعذر التحميل", "Unable to load")))}
          >
            {t(ar, "إعادة المحاولة", "Retry")}
          </Button>
        )}
      </div>
    );
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{t(ar, "عمليات الغرفة", "Room operations")}</strong>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() =>
            void read().catch(() => notify(t(ar, "تعذر التحديث", "Unable to refresh")))
          }
        >
          {t(ar, "تحديث الحالة", "Refresh")}
        </Button>
      </div>
      {data.bookings.length > 0 ? (
        <label className="grid gap-1 text-sm">
          {t(ar, "الحجز", "Booking")}
          <select
            className="rounded-lg border bg-background p-2"
            value={selected}
            onChange={(e) => {
              select(e.target.value);
              setTicketId("");
              setPanel("summary");
            }}
          >
            {data.bookings.map((b) => (
              <option value={b.id} key={b.id}>
                {b.guest} ·{" "}
                {b.inHouse ? t(ar, "مقيم الآن", "In house") : b.arrival + " – " + b.departure}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className="rounded-lg bg-muted/50 p-3 text-sm">
          {t(ar, "لا يوجد حجز قائم لهذه الغرفة", "No current booking for this room")}
        </p>
      )}
      {panel !== "summary" && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setPanel("summary");
            void read().catch(() => notify(t(ar, "تعذر التحديث", "Unable to refresh")));
          }}
        >
          <ChevronLeft className="size-4" />
          {t(ar, "عمليات الغرفة", "Back to room actions")}
        </Button>
      )}
      {panel === "summary" && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            className="h-auto min-h-14 whitespace-normal bg-emerald-700 text-white hover:bg-emerald-800"
            disabled={!bookAllowed}
            onClick={onBook}
          >
            <DoorOpen className="size-4" />
            {t(ar, "تسكين / حجز جديد", "New booking")}
          </Button>
          {booking?.status === "confirmed" && !booking.grouped && (
            <>
              <Button
                type="button"
                className="h-auto min-h-14 whitespace-normal bg-blue-700 text-white hover:bg-blue-800"
                onClick={() => setPanel("cash")}
              >
                <Wallet className="size-4" />
                {t(ar, "سند قبض ورابط النزيل", "Receipt & guest link")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-14 whitespace-normal"
                onClick={() => setPanel("arrival")}
              >
                <BadgeCheck className="size-4" />
                {booking.inHouse
                  ? t(ar, "تسجيل المغادرة", "Check out")
                  : t(ar, "تسجيل الوصول", "Check in")}
              </Button>
            </>
          )}
          {booking?.inHouse && (
            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-14 whitespace-normal"
              onClick={() => setPanel("service")}
            >
              <ConciergeBell className="size-4" />
              {t(ar, "طلبات النزيل والعهد", "Guest requests & supplies")}
            </Button>
          )}
          <Button
            type="button"
            className="h-auto min-h-14 whitespace-normal bg-violet-700 text-white hover:bg-violet-800"
            onClick={() => setPanel("jobs")}
          >
            <ClipboardList className="size-4" />
            {t(ar, "إسناد مهمة", "Assign task")}
          </Button>
        </div>
      )}
      {panel === "cash" && booking && (
        <BookingCashier key={booking.id} id={booking.id} scope={scope} token={token} ar={ar} />
      )}
      {panel === "arrival" && booking && (
        <FrontOfficeConsole
          key={booking.id}
          focusId={booking.id}
          scope={scope}
          token={token}
          ar={ar}
        />
      )}
      {panel === "service" && booking?.inHouse && (
        <GuestServices
          key={booking.id}
          focusId={booking.id}
          scope={scope}
          token={token}
          ar={ar}
          staff
        />
      )}
      {panel === "jobs" && (
        <>
          <form onSubmit={assign} className="grid gap-3 rounded-xl border p-3">
            <label>
              {t(ar, "نوع المهمة", "Task type")}
              <select
                className="block w-full rounded-lg border bg-background p-2"
                value={kind}
                onChange={(e) => {
                  setKind(jobKind.parse(e.target.value));
                  setTicketId("");
                  request.current = undefined;
                }}
              >
                {Object.entries(kinds(ar)).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t(ar, "الموظف المسؤول", "Assigned employee")}
              <select
                key={kind}
                name="worker"
                required
                className="block w-full rounded-lg border bg-background p-2"
                onChange={() => {
                  request.current = undefined;
                }}
              >
                <option value="">{t(ar, "اختر الموظف", "Select employee")}</option>
                {data.workers
                  .filter((x) => x.kinds.includes(kind))
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </select>
            </label>
            {kind === "delivery" &&
              booking?.inHouse &&
              guestVisible &&
              !!data.supplyRequests?.some((x) => x.reservationId === booking.id) && (
                <label className="grid gap-1 rounded-xl bg-sky-50 p-3 text-sm text-sky-950 dark:bg-sky-950 dark:text-sky-100">
                  {t(ar, "ربط بطلب عهدة أو مستهلكات", "Link an accountable supply request")}
                  <select
                    className="rounded-lg border bg-background p-2 text-foreground"
                    value={ticketId}
                    onChange={(e) => {
                      const value = e.target.value;
                      setTicketId(value);
                      request.current = undefined;
                      const item = data.supplyRequests?.find((x) => x.id === value);
                      const input = e.currentTarget.form?.elements.namedItem("instruction");
                      if (item && input instanceof HTMLInputElement)
                        input.value = item.title + " × " + item.qty;
                    }}
                  >
                    <option value="">
                      {t(ar, "زيارة بدون طلب مخزني", "Visit without stock source")}
                    </option>
                    {data.supplyRequests
                      ?.filter((x) => x.reservationId === booking.id)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.title} × {x.qty} ·{" "}
                          {x.returnable
                            ? t(ar, "عهدة", "Returnable")
                            : t(ar, "مستهلك", "Consumable")}
                        </option>
                      ))}
                  </select>
                  <span className="text-xs">
                    {t(
                      ar,
                      "عند تأكيد العامل التسليم، يتحدث طلب النزيل ويسجل مصدر الاستهلاك للمخزن تلقائيًا للمستهلكات.",
                      "Worker completion updates the guest ticket and records consumable stock source for reconciliation.",
                    )}
                  </span>
                </label>
              )}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  [
                    "cleaning",
                    "تنظيف الغرفة",
                    "Clean room",
                    "تنظيف الغرفة / Clean room / कमरा साफ करें / কক্ষ পরিষ্কার করুন",
                  ],
                  [
                    "delivery",
                    "بطانية",
                    "Blanket",
                    "توصيل بطانية / Deliver blanket / कंबल पहुँचाएँ / কম্বল পৌঁছে দিন",
                  ],
                  [
                    "delivery",
                    "منشفة",
                    "Towel",
                    "توصيل منشفة / Deliver towel / तौलिया पहुँचाएँ / তোয়ালে পৌঁছে দিন",
                  ],
                  [
                    "repair",
                    "فحص الكهرباء",
                    "Check electricity",
                    "فحص الكهرباء / Check electricity / बिजली जाँचें / বিদ্যুৎ পরীক্ষা করুন",
                  ],
                  [
                    "repair",
                    "فحص التكييف",
                    "Check AC",
                    "فحص التكييف / Check AC / एसी जाँचें / এসি পরীক্ষা করুন",
                  ],
                ] as const
              )
                .filter((x) => x[0] === kind)
                .map((x) => (
                  <Button
                    key={x[1]}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      const input = e.currentTarget.form?.elements.namedItem("instruction");
                      if (input instanceof HTMLInputElement) {
                        input.value = x[3];
                        request.current = undefined;
                      }
                    }}
                  >
                    {t(ar, x[1], x[2])}
                  </Button>
                ))}
            </div>
            <label>
              {t(ar, "المطلوب بالتحديد", "Instructions")}
              <Input
                name="instruction"
                required
                maxLength={500}
                onChange={() => {
                  request.current = undefined;
                }}
                placeholder={t(
                  ar,
                  "مثلاً توصيل بطانية أو فحص التكييف",
                  "For example deliver blanket or inspect AC",
                )}
              />
            </label>
            {booking?.inHouse && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={guestVisible}
                  onChange={(e) => {
                    setGuestVisible(e.target.checked);
                    setTicketId("");
                    request.current = undefined;
                  }}
                />
                {t(
                  ar,
                  "عرض المهمة وتفاصيلها في حساب النزيل",
                  "Show task and instructions in guest account",
                )}
              </label>
            )}
            <p className="text-xs text-muted-foreground">
              {t(
                ar,
                "المهام المرتبطة بطلب مستهلكات تُنشئ مصدر صرف للمخزن بعد التسليم؛ الصرف الفعلي يحتاج المراجعة. الزيارة العادية لا تغير المخزون.",
                "Linked consumable deliveries create a stock source for review, not an automatic debit. Ordinary visits do not alter stock.",
              )}
            </p>
            <Button disabled={busy || !data.workers.some((x) => x.kinds.includes(kind))}>
              {t(ar, "إرسال المهمة للموظف", "Send task to employee")}
            </Button>
          </form>
          <h4 className="font-semibold">{t(ar, "سجل المهام", "Task history")}</h4>
          {!data.tasks.length && <p>{t(ar, "لا توجد مهام", "No tasks")}</p>}
          {data.tasks.map((job) => (
            <JobCard key={job.id} job={job} ar={ar}>
              {["assigned", "inProgress"].includes(job.status) && (
                <Button
                  variant="outline"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(t(ar, "إلغاء المهمة؟", "Cancel task?")))
                      void send({ op: "cancel", id: job.id, version: job.version });
                  }}
                >
                  {t(ar, "إلغاء المهمة", "Cancel task")}
                </Button>
              )}
            </JobCard>
          ))}
        </>
      )}
      {error && (
        <p role="status" className="text-sm">
          {error}
        </p>
      )}
    </section>
  );
}

/** An authenticated in-app inbox. Poll only while visible, never expose other workers' assignments. */
export function RoomTaskInbox({
  scope,
  token,
  ar,
  guest = false,
  language,
}: Common & { guest?: boolean; language?: string }) {
  const [tasks, setTasks] = useState<Job[]>(),
    [error, notify] = useState(""),
    [busy, lock] = useState(false),
    [expanded, open] = useState(true),
    [showHistory, setShowHistory] = useState(false);
  const [query, search] = useState("");
  const [state, select] = useState("");
  const sequence = useRef(0);
  const pending = useRef(false);
  const tr = (a: string, b: string, h: string, ben: string) =>
    language === "hi" ? h : language === "bn" ? ben : ar ? a : b;
  const read = useCallback(
    async (signal?: AbortSignal) => {
      const current = ++sequence.current;
      const d = roomTasks.parse(
        await roomWork(
          token,
          { companyId: scope.companyId, propertyId: scope.propertyId },
          guest ? { action: "guestRoomActivity" } : { action: "roomWork", command: { op: "mine" } },
          signal,
        ),
      );
      if (!signal?.aborted && current === sequence.current) {
        setTasks(d.tasks);
        notify("");
      }
    },
    [token, scope.companyId, scope.propertyId, guest],
  );
  useEffect(() => {
    const c = new AbortController();
    setTasks(undefined);
    search("");
    select("");
    setShowHistory(false);
    let loading = false;
    const pull = () => {
      if (loading || pending.current || document.visibilityState !== "visible") return;
      loading = true;
      const current = sequence.current + 1;
      void read(c.signal)
        .catch(() => {
          if (!c.signal.aborted && sequence.current === current) {
            setTasks(undefined);
            notify(
              ar
                ? "تعذر تحديث المهام"
                : language === "hi"
                  ? "अपडेट विफल"
                  : language === "bn"
                    ? "আপডেট ব্যর্থ"
                    : "Could not refresh tasks",
            );
          }
        })
        .finally(() => {
          loading = false;
        });
    };
    pull();
    document.addEventListener("visibilitychange", pull);
    const timer = setInterval(pull, 5000);
    return () => {
      sequence.current++;
      c.abort();
      document.removeEventListener("visibilitychange", pull);
      clearInterval(timer);
    };
  }, [read, ar, language]);
  async function change(job: Job) {
    if (!pending.current) sequence.current++;
    if (pending.current) return;
    pending.current = true;
    lock(true);
    try {
      roomWorkReceipt.parse(
        await roomWork(token, scope, {
          action: "roomWork",
          command: {
            op: job.status === "assigned" ? "start" : "complete",
            id: job.id,
            version: job.version,
          },
        }),
      );
      await read();
    } catch {
      notify(
        tr(
          "تعذر تنفيذ المهمة، حدّث القائمة",
          "Task update failed",
          "कार्य अपडेट विफल",
          "কাজ আপডেট ব্যর্থ",
        ),
      );
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  const count = tasks?.filter((x) => x.status === "assigned" || x.status === "inProgress").length;
  const source =
    guest || showHistory
      ? tasks
      : tasks?.filter((x) => x.status === "assigned" || x.status === "inProgress");
  const visible = source?.filter(
    (job) =>
      (!state || job.status === state) &&
      searchKey([job.room, job.instruction, job.sender, job.supply?.title].join(" ")).includes(
        searchKey(query),
      ),
  );
  return (
    <section className="rounded-2xl border bg-card p-3 space-y-3">
      <button
        className="flex w-full items-center gap-2 text-start font-semibold"
        type="button"
        aria-expanded={expanded}
        onClick={() => open(!expanded)}
      >
        <Bell className="size-5 text-violet-600" />
        <span className="flex-1">
          {guest
            ? tr("الخدمات المرسلة إليك", "Services sent to you", "आपकी सेवाएँ", "আপনার সেবা")
            : tr(
                "مهامي وإشعاراتي",
                "My tasks & notifications",
                "मेरे कार्य और सूचनाएं",
                "আমার কাজ ও বিজ্ঞপ্তি",
              )}
        </span>
        {count !== undefined && (
          <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-800" role="status">
            {count}
          </span>
        )}
      </button>
      {error && <p role="alert">{error}</p>}
      {expanded && !guest && tasks && (
        <div className="flex rounded-xl bg-muted/60 p-1 gap-1">
          <button
            type="button"
            aria-pressed={!showHistory}
            className={
              "flex-1 rounded-lg p-2 text-sm " +
              (!showHistory ? "bg-card font-semibold shadow-sm" : "text-muted-foreground")
            }
            onClick={() => {
              setShowHistory(false);
              select("");
            }}
          >
            {tr("المهام الحالية", "Current tasks", "वर्तमान कार्य", "বর্তমান কাজ")} ({count})
          </button>
          <button
            type="button"
            aria-pressed={showHistory}
            className={
              "flex-1 rounded-lg p-2 text-sm " +
              (showHistory ? "bg-card font-semibold shadow-sm" : "text-muted-foreground")
            }
            onClick={() => {
              setShowHistory(true);
              select("");
            }}
          >
            {tr("السجل الكامل", "All history", "सभी कार्य", "সম্পূর্ণ ইতিহাস")}
          </button>
        </div>
      )}
      {expanded && tasks && (tasks.length > 0 || state || query) && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            className="min-h-11 min-w-0 flex-1 basis-44"
            value={query}
            onChange={(e) => search(e.target.value)}
            aria-label={tr("بحث في المهام", "Search tasks", "कार्य खोजें", "কাজ খুঁজুন")}
            placeholder={tr(
              "رقم الغرفة أو تفاصيل الطلب",
              "Room or task details",
              "कमरा या विवरण",
              "রুম বা কাজের বিবরণ",
            )}
          />
          <select
            className="min-h-11 max-w-full rounded-xl border bg-background px-3"
            value={state}
            aria-label={tr("حالة المهمة", "Task status", "कार्य स्थिति", "কাজের অবস্থা")}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">{tr("كل الحالات", "All states", "सभी", "সব")}</option>
            <option value="assigned">{tr("تم الإسناد", "Assigned", "सौंपा गया", "অর্পিত")}</option>
            <option value="inProgress">
              {tr("جارٍ التنفيذ", "In progress", "कार्य जारी है", "কাজ চলছে")}
            </option>
            {(guest || showHistory) && (
              <>
                <option value="completed">
                  {tr("اكتملت", "Completed", "पूरा हुआ", "সম্পন্ন")}
                </option>
                <option value="cancelled">{tr("ملغاة", "Cancelled", "रद्द", "বাতিল")}</option>
              </>
            )}
          </select>
          {(query || state) && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                search("");
                select("");
              }}
            >
              {tr("مسح التصفية", "Reset filters", "हटाएँ", "মুছুন")}
            </Button>
          )}
        </div>
      )}
      {expanded &&
        !error &&
        (!visible ? (
          <p>{tr("جارٍ تحديث القائمة…", "Refreshing…", "अपडेट हो रहा है…", "আপডেট হচ্ছে…")}</p>
        ) : !visible.length ? (
          <p className="text-sm text-muted-foreground">
            {query || state
              ? tr("لا توجد نتائج مطابقة", "No matching tasks", "कोई नतीजा नहीं", "কোনো ফলাফল নেই")
              : tr("لا توجد مهام مرسلة", "No assigned tasks", "कोई कार्य नहीं", "কোনো কাজ নেই")}
          </p>
        ) : (
          visible.map((job) => (
            <JobCard key={job.id} job={job} ar={ar} language={language ?? (ar ? "ar" : "en")}>
              {!guest && ["assigned", "inProgress"].includes(job.status) && (
                <Button type="button" disabled={busy} onClick={() => void change(job)}>
                  {job.status === "assigned"
                    ? tr(
                        "وصلت / بدء المهمة",
                        "Arrived / start",
                        "पहुँचा / शुरू करें",
                        "পৌঁছেছি / শুরু",
                      )
                    : tr("تم التنفيذ", "Complete", "पूरा हुआ", "সম্পন্ন")}
                </Button>
              )}
            </JobCard>
          ))
        ))}
    </section>
  );
}
