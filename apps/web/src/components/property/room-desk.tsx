import { hotelDraftKey, clearSavedFloor, renameSavedFloor } from "@/lib/hotel-drafts";
import { UnitTypeWorkspace } from "./unit-type-workspace";
import { SmartHotelWorkspace } from "./smart-hotel-workspace";
import { SmartRoomDistribution } from "./smart-room-distribution";
import { unitPresets } from "@/lib/smart-hotel-builder";
import { useStayCenter, StayCenter, RoomSignal } from "./stay-center";
import { searchKey } from "@/lib/daily-work";
import { MESSAGES } from "@/i18n/config";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  Globe2,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { HotelDeskNavigation, HotelDeskPageHeader } from "./hotel-desk-navigation";
import { SmartDeskSearch } from "./smart-desk-search";
import { smartDeskAllowed, smartDeskRoomMatches, type DeskDestination } from "@/lib/smart-desk";
import { smartDeskCopy } from "@/i18n/smart-desk";
import { ReturningGuest } from "../customer/guest-personal";
import { HotelGuide } from "./hotel-guide";
import { roomCodes, roomRange } from "@/lib/room-batch";
import { GuestServices } from "../customer/guest-services";
import { useEffectEvent, useEffect, useRef, useState, type FormEvent } from "react";
import { roomDesk, WorkspaceError } from "@/services/live-workspace";
import {
  deskCatalog,
  dateQuote,
  deskOffers,
  deskReceipt,
  type DeskCatalog,
  type DeskOffer,
} from "@/lib/room-desk";
import { RoomWorkspace } from "./room-workspace";
import { BookingCashier } from "./booking-cashier";
import { OperationalFinance } from "./operational-finance";
import { FrontOfficeConsole } from "./front-office-console";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const grid =
  "hotel-desk-form grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-2 xl:grid-cols-3 items-end";
const row = "flex flex-wrap items-center gap-3 border-b py-3";
const select = "h-10 w-full rounded-md border bg-background px-2";
type Query = { arrival: string; departure: string; adults: number; children: number };
type Props = {
  token: string;
  scope: { companyId: string; propertyId: string };
  ar: boolean;
  expire: () => void;
  navigate: (page: "operations" | "team" | "directory") => void;
  owner: boolean;
  staff?: boolean;
  intent?: DeskDestination | undefined;
};
export function RoomDesk({
  token,
  scope,
  ar,
  expire,
  navigate,
  owner,
  staff = false,
  intent,
}: Props) {
  const messages = MESSAGES[ar ? "ar" : "en"].meridian;
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, setData] = useState<DeskCatalog>();
  const [tab, setTab] = useState("book");
  const center = useStayCenter(token, scope, !!data && (tab === "rooms" || tab === "center"));
  const liveRooms = new Map(center.pulse?.rooms.map((r) => [r.id, r]));
  const [focus, setFocus] = useState<DeskCatalog["reservations"][number]>();
  const [onlineQuery, queryOnline] = useState("");
  const [tenderFilter, selectTender] = useState("all");
  const queue = (data?.requests ?? [])
    .filter(
      (q) =>
        (tenderFilter === "all" || (q.tender ?? "desk") === tenderFilter) &&
        searchKey([q.guest, q.category, q.plan, q.id, q.arrival].join(" ")).includes(
          searchKey(onlineQuery),
        ),
    )
    .sort((a, b) => a.arrival.localeCompare(b.arrival));
  const [guestSearch, setGuestSearch] = useState("");
  const [bookingState, setBookingState] = useState<"all" | "hold" | "confirmed">("all");
  const [arrivalsOnly, showArrivals] = useState(false);
  const matches =
    data?.reservations.filter(
      (x) =>
        (!arrivalsOnly || x.arrival === data.today) &&
        (bookingState === "all" || x.status === bookingState) &&
        [x.guest, x.code, x.id].some((value) => searchKey(value).includes(searchKey(guestSearch))),
    ) ?? [];
  const [stage, setStage] = useState(0);
  function guide(step: number) {
    setFocus(undefined);
    setRoomTarget(undefined);
    if (step === 4) return navigate("operations");
    if (step === 3 && !data?.pricing) return navigate("team");
    resetSearch();
    setMessage("");
    setStage(Math.max(0, step));
    setTab(step < 0 ? "book" : step === 3 ? "rates" : "setup");
  }
  const [filter, setFilter] = useState("");
  const [startCode, fromCode] = useState(""),
    [endCode, toCode] = useState("");
  const range = roomRange(startCode, endCode);
  const [week, setWeek] = useState<0 | 1 | 2>(0);
  const days = Array.from({ length: week === 0 ? 14 : 7 }, (_, i) => {
    const date = new Date((data?.today ?? "2000-01-01") + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + i + (week === 2 ? 7 : 0));
    return date.toISOString().slice(0, 10);
  });
  const [codes, setCodes] = useState("");
  const [condition, setCondition] = useState("");
  const [roomView, setRoomView] = useState<"grid" | "list" | "calendar">("grid");
  const [roomTarget, setRoomTarget] = useState<{ id: string; typeId: string; code: string }>();
  const [floorFilter, setFloorFilter] = useState("");
  const [smartRoomFilter, setSmartRoomFilter] = useState<"" | "allocated" | "paused">("");
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [group, selectGroup] = useState("");
  function classify(x: DeskCatalog["rooms"][number]) {
    return x.paused || ["outOfService", "outOfOrder"].includes(x.state)
      ? "off"
      : x.state === "occupied" || x.nights.includes(data?.today ?? "")
        ? "occupied"
        : x.state === "ready"
          ? "ready"
          : "prep";
  }
  const matching = (data?.rooms ?? []).filter(
    (x) =>
      smartDeskRoomMatches(x, smartRoomFilter, data?.today ?? "") &&
      (!floorFilter || x.building + " · " + x.floor === floorFilter) &&
      searchKey(
        [
          x.code,
          x.type,
          x.floor,
          x.building,
          x.wing,
          x.amenities,
          liveRooms.get(x.id ?? "")?.guest,
        ].join(" "),
      ).includes(searchKey(filter)),
  );
  const visible = matching.filter(
    (x) => (!condition || x.state === condition) && (!group || classify(x) === group),
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState<{ query: Query; offers: DeskOffer[] }>();
  const [pick, setPick] = useState<{ offer: DeskOffer; requestId: string }>();
  const [building, setBuilding] = useState("");
  const [retry, setRetry] = useState<object>();
  const call = (command: object) => roomDesk(token, scope, command);
  const draftKey = hotelDraftKey(scope);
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
  const appliedIntent = useRef<DeskDestination | undefined>(undefined);
  function openSmartDestination(target: DeskDestination) {
    if (!data || busy || retry) return;
    if (target.kind === "section" && !smartDeskAllowed(data, target.section)) return;
    if (
      target.kind === "section" &&
      target.section === tab &&
      target.setupStage === undefined &&
      target.section !== "online"
    )
      return;
    setFocus(undefined);
    setRoomTarget(undefined);
    setSelectedRoom(null);
    resetSearch();
    setMessage("");
    if (target.kind === "section") {
      if (target.setupStage !== undefined) setStage(target.setupStage);
      if (target.section === "online") {
        queryOnline("");
        selectTender("all");
      }
      setTab(target.section);
    } else if (target.kind === "room" || target.kind === "rooms") {
      setFilter("");
      setCondition("");
      selectGroup("");
      setFloorFilter("");
      setSmartRoomFilter(target.kind === "rooms" && target.filter !== "all" ? target.filter : "");
      setRoomView("grid");
      setTab("rooms");
      if (target.kind === "room" && data.rooms.some((r) => (r.id ?? r.code) === target.key))
        setSelectedRoom(target.key);
    } else if (target.kind === "reservation" || target.kind === "reservations") {
      const record =
        target.kind === "reservation"
          ? data.reservations.find((r) => r.id === target.key)
          : undefined;
      setGuestSearch(record?.code ?? "");
      setBookingState(target.kind === "reservations" && target.filter === "hold" ? "hold" : "all");
      showArrivals(target.kind === "reservations" && target.filter === "arrivals");
      setTab("list");
    } else if (target.kind === "request") {
      const record = data.requests.find((r) => r.id === target.key);
      queryOnline(record?.id.slice(0, 8).toUpperCase() ?? "");
      selectTender("all");
      setTab("online");
    }
  }
  const applyIntent = useEffectEvent(openSmartDestination);
  const readyForIntent = !!data && !busy && !retry;
  useEffect(() => {
    if (intent && readyForIntent && appliedIntent.current !== intent) {
      appliedIntent.current = intent;
      applyIntent(intent);
    }
    // Effect Events read current state without re-running the intent on every filter change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent, readyForIntent]);
  // Parent navigation changes must not reset the desk or discard an active form.
  const expireSession = useEffectEvent(expire);
  const catalogError = useEffectEvent((error: unknown) =>
    error instanceof WorkspaceError && error.code === "denied"
      ? t("صلاحية غير متاحة لهذا الفندق.", "You do not have access to this hotel.")
      : t(
          "تعذر تحميل بيانات الفندق. تحقق من الاتصال والصلاحيات ثم أعد المحاولة.",
          "Could not load hotel data. Check connectivity and permissions, then retry.",
        ),
  );
  useEffect(() => {
    let live = true;
    setSelectedRoom(null);
    setBusy(true);
    setMessage("");
    void roomDesk(
      token,
      { companyId: scope.companyId, propertyId: scope.propertyId },
      { op: "catalog" },
    )
      .then((raw) => {
        const next = deskCatalog.parse(raw);
        if (staff) {
          next.manage = false;
          next.pricing = false;
          next.cancellations = [];
        }
        if (!live) return;
        setData(next);
        setTab(next.manage && !next.rooms.length ? "setup" : "rooms");
        setRoomTarget(undefined);
        setStage(!next.buildings.length ? 0 : !next.types.length ? 1 : 2);
      })
      .catch((error) => {
        if (!live) return;
        if (error instanceof WorkspaceError && error.code === "expired") {
          expireSession();
          return;
        }
        setMessage(catalogError(error));
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [token, scope.companyId, scope.propertyId, staff]);
  useEffect(() => {
    if (tab !== "rooms") setSelectedRoom(null);
  }, [tab]);
  async function run(cmd: { op: string; [key: string]: unknown }, form?: HTMLFormElement) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    let saved = "";
    let booked: string | undefined;
    try {
      if (cmd.op === "search") {
        resetSearch();
        const { arrival, departure, adults, children } = cmd as Query & { op: string };
        const result = deskOffers.parse(await call(cmd));
        const offers = roomTarget
          ? result.offers.filter((x) => x.roomId === roomTarget.id)
          : result.offers;
        if (roomTarget && offers.length === 1)
          setPick({ offer: offers[0]!, requestId: crypto.randomUUID() });
        setSearch({ query: { arrival, departure, adults, children }, offers });
        return;
      }
      if (cmd.op !== "catalog") {
        const receipt = deskReceipt.parse(await call(cmd));
        if (cmd.op === "book" || cmd.op === "acceptWeb") booked = receipt.id;
        if (cmd.op === "confirm") booked = String(cmd["id"]);
        saved =
          (receipt.status === "pendingApproval"
            ? t("تم إرسال طلب الإلغاء إلى مدير الفندق", "Cancellation sent for manager approval")
            : t("تم الحفظ", "Saved")) +
          (cmd.op === "book" || cmd.op === "acceptWeb" ? " · " + receipt.id : "");
        if (
          cmd.op === "roomsBatch" ||
          cmd.op === "distributeRooms" ||
          cmd.op === "distributeHotel"
        ) {
          const count =
            cmd.op === "roomsBatch"
              ? (cmd["codes"] as string[]).length
              : cmd.op === "distributeHotel"
                ? (cmd["items"] as unknown[]).length
                : (cmd["groups"] as { codes: string[] }[]).reduce(
                    (sum, g) => sum + g.codes.length,
                    0,
                  );
          if (receipt.id !== cmd["requestId"] || receipt.created !== count) throw Error("receipt");
          saved = t("تمت إضافة الوحدات • ", "Units created • ") + receipt.created;
          if (cmd.op === "distributeRooms")
            clearSavedFloor(draftKey, String(cmd["buildingId"]), String(cmd["floor"]));
          setCodes("");
          fromCode("");
          toCode("");
          setFilter("");
          setCondition("");
          selectGroup("");
          setTab("rooms");
        }
        if (cmd.op === "bulkRooms" || cmd.op === "editBuilding" || cmd.op === "renameFloor") {
          const count = cmd.op === "bulkRooms" ? (cmd["items"] as unknown[]).length : 1;
          if (receipt.id !== cmd["requestId"] || receipt.created !== count) throw Error("receipt");
          saved = t("تم تحديث السجلات • ", "Records updated • ") + count;
          if (cmd.op === "renameFloor")
            renameSavedFloor(
              draftKey,
              String(cmd["buildingId"]),
              String(cmd["floor"]),
              String(cmd["newFloor"]),
            );
        }
        setRetry(undefined);
        resetSearch();
        form?.reset();
      }
      const next = deskCatalog.parse(await call({ op: "catalog" }));
      if (staff) {
        next.manage = false;
        next.pricing = false;
        next.cancellations = [];
      }
      setData(next);
      if (!data) setTab(next.manage && !next.rooms.length ? "setup" : "rooms");
      if (!data || cmd.op === "type" || cmd.op === "createTypeProfile" || cmd.op === "building")
        setStage(!next.buildings.length ? 0 : !next.types.length ? 1 : 2);
      if (cmd.op === "building")
        setBuilding(next.buildings.find((b) => b.name === cmd["name"])?.id ?? "");
      if (cmd.op === "publishRate")
        saved = t(
          "تم نشر السعر واعتماده. يمكنك البحث عن غرفة بالتواريخ المحددة.",
          "Rate published. Search for rooms using the covered dates.",
        );
      if (cmd.op === "rate")
        saved = t(
          "تم تقديم السعر. يلزم اعتماده بحساب مسؤول آخر.",
          "Submitted. A separate reviewer must approve the rate.",
        );
      if (booked) {
        setGuestSearch("");
        const created = next.reservations.find((x) => x.id === booked);
        setFocus(created);
        setTab(created?.status === "confirmed" ? "payments" : "list");
      }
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
        [
          "book",
          "roomsBatch",
          "distributeRooms",
          "distributeHotel",
          "bulkRooms",
          "editBuilding",
          "renameFloor",
          "createTypeProfile",
          "editTypeProfile",
        ].includes(cmd.op) &&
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
    if (op === "type")
      return void run(
        {
          op,
          name: val("name"),
          code: "RT-" + crypto.randomUUID().replaceAll("-", "").slice(0, 24).toUpperCase(),
          capacity: Number(val("capacity")),
        },
        f,
      );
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
        tax = 0;
      if (
        Math.abs(amount - Math.round(amount)) > 0.00001 ||
        Math.abs(tax - Math.round(tax)) > 0.00001
      ) {
        setMessage(t("راجع دقة المبلغ والضريبة", "Check money and tax precision"));
        return;
      }
      if (val("end") < val("start")) {
        setMessage(
          t(
            "آخر ليلة يجب أن تكون في نفس تاريخ أول ليلة أو بعده.",
            "The last night must be on or after the first night.",
          ),
        );
        return;
      }
      return void run(
        {
          ...v,
          op: data?.directPricing ? "publishRate" : op,
          amount: Math.round(amount),
          tax: Math.round(tax),
        },
        f,
      );
    }
    void run({ op, ...v, capacity: Number(val("capacity")) }, f);
  }
  const typeField = (
    <label>
      {t("نوع الغرفة", "Room type")}
      <select
        className={select}
        required
        name="typeId"
        defaultValue={
          tab === "book"
            ? (roomTarget?.typeId ?? "")
            : tab === "setup" && data?.types.length === 1
              ? data.types[0]?.id
              : ""
        }
      >
        <option value="">—</option>
        {data?.types
          .filter((x) => tab !== "book" || !roomTarget || x.id === roomTarget.typeId)
          .map((x) => (
            <option value={x.id} key={x.id}>
              {x.name} ({x.capacity})
            </option>
          ))}
      </select>
    </label>
  );
  const capacity = (
    <label>
      {t("الحد الأقصى للنزلاء", "Maximum guests")}
      <Input
        name="capacity"
        type="number"
        defaultValue={
          tab === "setup" && stage === 2 && data?.types.length === 1
            ? data.types[0]?.capacity
            : undefined
        }
        min={1}
        max={30}
        required
      />
    </label>
  );
  const name = (
    <label>
      {t("الاسم", "Name")}
      <Input name="name" maxLength={100} required />
    </label>
  );
  const states: Record<string, string> = {
    unknown: t("بانتظار الفحص", "Awaiting inspection"),
    dirty: t("تحتاج إلى تنظيف", "Needs cleaning"),
    cleaned: t("تم التنظيف", "Cleaned"),
    ready: t("جاهزة", "Ready"),
    occupied: t("مشغولة", "Occupied"),
    outOfService: t("خارج الخدمة", "Out of service"),
    outOfOrder: t("معطلة", "Out of order"),
  };
  const Arrow = ar ? ArrowLeft : ArrowRight;
  return (
    <section className="hotel-desk min-w-0 space-y-4 text-sm" dir={ar ? "rtl" : "ltr"}>
      <div className="hotel-desk-heading flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg sm:text-xl font-bold">
          {t("الغرف والحجوزات والاستقبال", "Rooms, bookings and reception")}
        </h2>
        {data && (
          <SmartDeskSearch
            data={data}
            ar={ar}
            busy={busy || !!retry}
            onNavigate={openSmartDestination}
          />
        )}
        <Button
          disabled={busy || !!retry}
          onClick={() => {
            resetSearch();
            void run({ op: "catalog" });
          }}
        >
          {data
            ? t("تحديث", "Refresh")
            : busy
              ? t("جارٍ التحميل…", "Loading…")
              : message
                ? t("إعادة تحميل بيانات الفندق", "Reload hotel data")
                : staff
                  ? t("فتح الاستقبال والحجوزات", "Open reception and bookings")
                  : t("إضافة الغرف وإدارة الإتاحة", "Set up rooms and availability")}
        </Button>
      </div>
      {!data && !message && (
        <p role="status" className="text-muted-foreground">
          {busy
            ? t("جارٍ تحميل بيانات الفندق…", "Loading hotel data…")
            : t(
                "افتح مساحة الغرف لاستكمال الإعداد أو مراجعة الإتاحة والحجوزات.",
                "Open the room desk to continue setup or manage availability and bookings.",
              )}
        </p>
      )}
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
          <div className="hotel-desk-shell">
            <HotelDeskNavigation
              data={data}
              ar={ar}
              label={messages.receptionWorkspaces}
              selected={tab}
              disabled={busy || !!retry}
              onSelect={(k) => {
                if (k === tab) return;
                setFocus(undefined);
                setRoomTarget(undefined);
                setTab(k);
                resetSearch();
                setMessage("");
              }}
            />
            <div className="hotel-desk-content min-w-0 space-y-4">
              <HotelDeskPageHeader selected={tab} ar={ar} data={data} />
              {data.manage && (tab === "setup" || tab === "rooms") && (
                <HotelGuide data={data} ar={ar} go={guide} compact={tab !== "setup"} />
              )}
              {focus && (tab === "payments" || tab === "desk") && (
                <aside
                  className="hotel-desk-focused-booking rounded-xl border bg-muted/40 p-4 space-y-2"
                  data-reservation-reference={focus.id}
                >
                  <h3 className="font-semibold">{focus.guest}</h3>
                  <p className="text-sm text-muted-foreground">
                    {t("مرجع الحجز", "Booking reference")}: <bdi>{focus.code}</bdi>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setTab(tab === "desk" ? "payments" : "desk")}
                    >
                      {tab === "desk"
                        ? t("تحصيل هذا الحجز", "Reservation payment")
                        : t("استقبال هذا النزيل", "Guest reception")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setFocus(undefined);
                        setTab("list");
                      }}
                    >
                      {t("رجوع للحجوزات", "Back to reservations")}
                    </Button>
                  </div>
                </aside>
              )}
              {tab === "setup" && data.manage && (
                <>
                  <nav
                    className="hotel-desk-steps"
                    aria-label={t("خطوات إعداد الفندق", "Hotel setup steps")}
                  >
                    {[
                      t("المبنى والأدوار", "Building & floors"),
                      t("نوع الغرفة", "Room type"),
                      t("الغرف والأسرّة", "Rooms & beds"),
                      ...(data.policy ? [t("سياسة الإقامة", "Stay policy")] : []),
                    ].map((label, i) => (
                      <button
                        key={i}
                        type="button"
                        aria-pressed={stage === i}
                        className={
                          "hotel-desk-step rounded-lg border p-3 text-start " +
                          (stage === i
                            ? "border-primary bg-primary/10 font-semibold text-primary"
                            : "border-transparent hover:bg-muted")
                        }
                        onClick={() => {
                          setStage(i);
                          setMessage("");
                        }}
                      >
                        {i + 1} · {label}
                      </button>
                    ))}
                  </nav>
                  {stage === 0 && (
                    <>
                      <p className="text-muted-foreground">
                        {data.buildings
                          .map((b) => b.name + " (" + b.floors.join(", ") + ")")
                          .join(" · ")}
                      </p>
                      <form className={grid} data-op="building" onSubmit={submit}>
                        <label>
                          {t("اسم المبنى", "Building name")}
                          <Input
                            name="name"
                            maxLength={100}
                            required
                            placeholder={t("المبنى الرئيسي", "Main building")}
                          />
                        </label>
                        <label>
                          {t("الأدوار (افصل بينها بفاصلة)", "Floors (comma separated)")}
                          <Input name="floors" required placeholder="G, 1, 2" />
                        </label>
                        <Button>{t("إضافة مبنى", "Add building")}</Button>
                      </form>
                    </>
                  )}
                  {stage === 1 && data.typeProfiles && (
                    <UnitTypeWorkspace
                      key={data.types.map((x) => x.id + ":" + x.profileRevision).join(",")}
                      data={data}
                      ar={ar}
                      busy={busy}
                      onSave={(command) => void run(command)}
                    />
                  )}
                  {stage === 1 && !data.typeProfiles && (
                    <>
                      <p className="text-muted-foreground">
                        {data.types.map((r) => r.name).join(" · ")}
                      </p>
                      <form className={grid} data-op="type" onSubmit={submit}>
                        <label className="sm:col-span-full">
                          {t(
                            "اختر نوعًا جاهزًا أو اكتب اسمًا مخصصًا",
                            "Choose a preset or enter a custom name",
                          )}
                          <select
                            className={select}
                            defaultValue=""
                            onChange={(e) => {
                              const preset = unitPresets[Number(e.target.value)];
                              const form = e.currentTarget.form;
                              if (!e.target.value || !preset || !form) return;
                              const field = form.elements.namedItem("name");
                              const cap = form.elements.namedItem("capacity");
                              if (field instanceof HTMLInputElement)
                                field.value = preset[ar ? 0 : 1];
                              if (cap instanceof HTMLInputElement) cap.value = String(preset[2]);
                            }}
                          >
                            <option value="">{t("نوع مخصص", "Custom type")}</option>
                            {unitPresets.map((preset, index) => (
                              <option value={index} key={preset[1]}>
                                {preset[ar ? 0 : 1]}
                              </option>
                            ))}
                          </select>
                        </label>
                        {name}
                        {capacity}
                        <Button>{t("إضافة نوع غرفة", "Add room type")}</Button>
                      </form>
                    </>
                  )}
                  {stage === 2 && (!data.buildings.length || !data.types.length) ? (
                    <Button type="button" onClick={() => setStage(!data.buildings.length ? 0 : 1)}>
                      {t(
                        "استكمل المبنى ونوع الغرفة أولًا",
                        "Complete building and room type first",
                      )}
                    </Button>
                  ) : (
                    stage === 2 &&
                    (data.smartDistribution ? (
                      <div className="space-y-4">
                        <SmartRoomDistribution
                          key={
                            (draftKey ?? scope.propertyId) +
                            JSON.stringify(data.buildings.map((b) => [b.id, b.floors]))
                          }
                          draftKey={draftKey}
                          onDraft={call}
                          busy={busy}
                          onManageTypes={() => setStage(1)}
                          data={data}
                          ar={ar}
                          onSave={(command) => void run(command)}
                          onOpenRoom={(id) => {
                            setTab("rooms");
                            setSelectedRoom(id);
                          }}
                        />
                        {data.smartWorkspace && (
                          <details className="rounded-xl border bg-card p-3">
                            <summary className="cursor-pointer font-semibold">
                              {t(
                                "إدارة الفندق بالكامل · استيراد وتعديل جماعي",
                                "Hotel-wide tools · import and bulk edit",
                              )}
                            </summary>
                            <div className="mt-3">
                              <SmartHotelWorkspace
                                key={JSON.stringify(
                                  data.buildings.map((b) => [b.id, b.name, b.floors]),
                                )}
                                data={data}
                                ar={ar}
                                onSave={(command) => void run(command)}
                              />
                            </div>
                          </details>
                        )}
                      </div>
                    ) : (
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
                        <div className="sm:col-span-full rounded-xl border bg-muted/30 p-3">
                          <strong>
                            {t("ترقيم متتابع حتى ١٠٠ غرفة", "Number up to 100 rooms in sequence")}
                          </strong>
                          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                            <label>
                              {t("أول رقم", "First number")}
                              <Input
                                inputMode="numeric"
                                dir="ltr"
                                value={startCode}
                                maxLength={8}
                                onChange={(e) => fromCode(e.target.value)}
                              />
                            </label>
                            <label>
                              {t("آخر رقم", "Last number")}
                              <Input
                                inputMode="numeric"
                                dir="ltr"
                                value={endCode}
                                maxLength={8}
                                onChange={(e) => toCode(e.target.value)}
                              />
                            </label>
                            <Button
                              className="col-span-2 self-end sm:col-span-1"
                              variant="outline"
                              type="button"
                              disabled={!range}
                              onClick={() => {
                                if (range) setCodes(range.join(", "));
                              }}
                            >
                              {t("تعبئة الأرقام", "Fill numbers")}
                            </Button>
                          </div>
                          {startCode && endCode && !range && (
                            <p role="alert">
                              {t(
                                "راجع الترتيب والحد الأقصى ١٠٠ غرفة.",
                                "Check the order and the 100-room limit.",
                              )}
                            </p>
                          )}
                        </div>
                        {codes.trim() && (
                          <div className="sm:col-span-full rounded-lg bg-muted p-3" role="status">
                            {!roomCodes(codes) ? (
                              t("أدخل من ١ إلى ١٠٠ رقم مختلف.", "Enter 1–100 distinct numbers.")
                            ) : roomCodes(codes)?.some((code) =>
                                data.rooms.some((r) => r.code.toUpperCase() === code),
                              ) ? (
                              t(
                                "يوجد رقم مسجّل بالفعل. راجع الأرقام.",
                                "A room number is already registered. Check the list.",
                              )
                            ) : (
                              <bdi dir="ltr" className="break-words">
                                {roomCodes(codes)?.join(" · ")}
                              </bdi>
                            )}
                          </div>
                        )}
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
                          disabled={
                            !roomCodes(codes) ||
                            roomCodes(codes)?.some((code) =>
                              data.rooms.some((x) => x.code.toUpperCase() === code),
                            ) ||
                            !data.buildings.length ||
                            !data.types.length
                          }
                        >
                          {t("إضافة الوحدات", "Add units")} ({roomCodes(codes)?.length ?? 0})
                        </Button>
                      </form>
                    ))
                  )}
                  {stage === 3 && data.policy && (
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
                        <Input
                          type="time"
                          name="checkIn"
                          required
                          defaultValue={data.policy.checkIn}
                        />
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
                  <div className="space-y-2 rounded-xl border bg-muted/40 p-4">
                    <p>
                      {data.directPricing
                        ? t(
                            "يمكنك نشر الأسعار مباشرة أو اعتماد الأسعار المعلّقة.",
                            "Publish rates directly or approve pending rates.",
                          )
                        : t(
                            "أرسل السعر للمراجعة؛ يُنشر بعد اعتماد مدير آخر مخوّل.",
                            "Submit rates for review; another authorized manager must approve them.",
                          )}
                    </p>
                    {data.manage && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => navigate(owner ? "directory" : "team")}
                      >
                        {owner
                          ? t("إدارة مديري الفندق", "Manage hotel managers")
                          : t("دعوة مسؤول", "Invite a reviewer")}
                      </Button>
                    )}
                  </div>
                  <form className={grid} data-op="rate" onSubmit={submit}>
                    <h4 className="hotel-desk-form-title">{t("إضافة سعر جديد", "Add a rate")}</h4>
                    {typeField}
                    <label>
                      {t("اسم السعر", "Rate name")}
                      <Input
                        name="name"
                        maxLength={100}
                        required
                        placeholder={t(
                          "السعر الأساسي، عرض نهاية الأسبوع",
                          "Standard rate, weekend offer",
                        )}
                      />
                    </label>
                    <label>
                      {t("سعر الليلة شامل الضرائب", "Tax-inclusive nightly rate")} ({data.currency})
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
                      {t("أول ليلة يسري عليها السعر", "First valid night")}
                      <Input type="date" name="start" required />
                    </label>
                    <label>
                      {t("آخر ليلة يسري عليها السعر", "Last valid night")}
                      <Input type="date" name="end" required />
                    </label>
                    <Button>
                      {data.directPricing
                        ? t("حفظ ونشر السعر", "Save and publish rate")
                        : t("تقديم سعر للمراجعة", "Submit rate for review")}
                    </Button>
                  </form>
                  <div className="hotel-desk-record-list">
                    <h4 className="font-semibold">{t("الأسعار المسجلة", "Registered rates")}</h4>
                    {!data.rates.length && (
                      <p className="hotel-desk-empty">
                        {t(
                          "لا توجد أسعار مسجلة بعد. أضف سعرًا من النموذج أعلاه.",
                          "No rates registered yet. Add a rate using the form above.",
                        )}
                      </p>
                    )}
                    {data.rates.map((x) => (
                      <article key={x.id} className="hotel-desk-record">
                        <b>
                          {data.types.find((y) => y.id === x.typeId)?.name} · {x.name}
                        </b>
                        <strong className="text-lg tabular-nums text-primary">
                          {price(x.amount + Math.round((x.amount * x.tax) / 10000))}
                        </strong>
                        <bdi>
                          {x.start} — {x.end}
                        </bdi>
                        {x.canApprove ? (
                          <Button onClick={() => void run({ op: "approve", id: x.id })}>
                            {t("اعتماد السعر", "Approve rate")}
                          </Button>
                        ) : x.approved ? (
                          <span className="hotel-desk-status bg-success-soft text-success">
                            {t("معتمد", "Approved")}
                          </span>
                        ) : (
                          <span className="hotel-desk-status bg-warning-soft text-warning">
                            {t("بانتظار الاعتماد", "Pending approval")}
                          </span>
                        )}
                      </article>
                    ))}
                  </div>
                </>
              )}
              {tab === "center" && (
                <StayCenter
                  embedded
                  ar={ar}
                  center={center}
                  openRoom={(id) => {
                    setSelectedRoom(id);
                    setTab("rooms");
                    setFilter("");
                    setCondition("");
                    selectGroup("");
                    setFloorFilter("");
                    setSmartRoomFilter("");
                  }}
                />
              )}
              {tab === "service" && (
                <GuestServices scope={scope} token={token} ar={ar} staff embedded />
              )}
              {tab === "payments" &&
                (focus ? (
                  <BookingCashier
                    key={focus.id}
                    token={token}
                    scope={scope}
                    ar={ar}
                    id={focus.id}
                  />
                ) : (
                  <OperationalFinance ar={ar} token={token} scope={scope} view="folios" embedded />
                ))}
              {tab === "online" && (
                <>
                  <div className="hotel-desk-share">
                    <label className="grid min-w-0 flex-1 gap-2 font-medium">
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
                    <Button
                      type="button"
                      variant="outline"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            window.location.origin +
                              "/book?" +
                              new URLSearchParams({
                                companyId: scope.companyId,
                                propertyId: scope.propertyId,
                              }).toString(),
                          );
                          setMessage(t("تم نسخ رابط الحجز", "Booking link copied"));
                        } catch {
                          setMessage(
                            t("حدد الرابط أعلاه وانسخه يدويًا", "Select and copy the link above"),
                          );
                        }
                      }}
                    >
                      {t("نسخ رابط الحجز", "Copy booking link")}
                    </Button>
                  </div>
                  {!data.requests.length && (
                    <div className="hotel-desk-empty">
                      <Globe2 className="mx-auto mb-2 size-7 text-muted-foreground" />
                      <strong>{t("لا توجد طلبات معلقة", "No pending requests")}</strong>
                      <p className="mt-1">
                        {t(
                          "ستظهر هنا الحجوزات الجديدة الواردة من رابط الفندق.",
                          "New booking requests from your hotel link will appear here.",
                        )}
                      </p>
                    </div>
                  )}
                  {data.requests.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-muted p-4">
                      <Input
                        className="min-h-12 min-w-0 flex-1 basis-60"
                        type="search"
                        aria-label={t("بحث طلبات الموقع", "Search web requests")}
                        placeholder={t(
                          "الاسم أو مرجع الطلب أو تاريخ الوصول",
                          "Name, reference or arrival date",
                        )}
                        value={onlineQuery}
                        onChange={(e) => queryOnline(e.target.value)}
                      />
                      <select
                        className="min-h-12 rounded-xl border bg-background px-3"
                        aria-label={t("تصفية الدفع", "Filter payment")}
                        value={tenderFilter}
                        onChange={(e) => selectTender(e.target.value)}
                      >
                        <option value="all">{t("كل طرق الدفع", "All payments")}</option>
                        <option value="desk">{t("عند الاستقبال", "At reception")}</option>
                        <option value="transfer">{t("تحويل بنكي", "Bank transfer")}</option>
                      </select>
                      <p role="status">
                        {queue.length} / {data.requests.length} ·{" "}
                        {t("الأقرب وصولاً أولاً", "Earliest arrival first")}
                      </p>
                    </div>
                  )}
                  {(onlineQuery || tenderFilter !== "all") && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        queryOnline("");
                        selectTender("all");
                      }}
                    >
                      {t("عرض كل الطلبات", "Show all requests")}
                    </Button>
                  )}
                  {queue.map((q) => (
                    <article
                      className="my-3 grid gap-3 rounded-2xl border p-4 shadow-sm md:grid-cols-2"
                      key={q.id}
                    >
                      <span className="font-semibold text-teal-800 dark:text-teal-300 md:col-span-2">
                        {t("مرجع الطلب", "Request reference")} ·{" "}
                        <bdi>{q.id.slice(0, 8).toUpperCase()}</bdi>
                      </span>
                      <strong>
                        {q.guest} · {q.category} · {q.plan} ·{" "}
                        {q.tender === "transfer"
                          ? t("تحويل بنكي", "Bank transfer")
                          : t("الدفع في الاستقبال", "Pay at reception")}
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
                            variant={op === "acceptWeb" ? "default" : "outline"}
                            className="min-h-12"
                            onClick={() => {
                              if (
                                window.confirm(
                                  label +
                                    " · " +
                                    q.guest +
                                    " · " +
                                    q.arrival +
                                    " → " +
                                    q.departure +
                                    " · " +
                                    price(q.total) +
                                    "?",
                                )
                              )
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
                  {center.failed && (
                    <p role="status">
                      {t("تعذر تحديث إشعارات الإقامات", "Stay alerts unavailable")}{" "}
                      <Button variant="outline" onClick={center.reload}>
                        {t("إعادة المحاولة", "Retry")}
                      </Button>
                    </p>
                  )}
                  <section
                    className="room-board-summary"
                    aria-label={t("ملخص حالة الغرف", "Room status summary")}
                  >
                    <div className="room-board-summary-head">
                      <div>
                        <h4>{t("حالة غرف الفندق", "Room overview")}</h4>
                        <p>
                          {t("إجمالي الغرف المسجلة", "Total registered rooms")}{" "}
                          <bdi>{data.rooms.length}</bdi>
                        </p>
                      </div>
                      {data.manage && (
                        <Button
                          type="button"
                          onClick={() => {
                            setStage(2);
                            setTab("setup");
                          }}
                        >
                          <Plus size={17} aria-hidden="true" />
                          {t("إضافة غرف", "Add rooms")}
                        </Button>
                      )}
                    </div>
                    <div className="room-board-metrics">
                      {(
                        [
                          ["ready", t("جاهزة", "Ready"), CheckCircle2],
                          ["occupied", t("مشغولة أو محجوزة", "Occupied or reserved"), BedDouble],
                          ["prep", t("تحتاج إلى تجهيز", "Needs preparation"), Sparkles],
                          ["off", t("خارج الخدمة", "Out of service"), Wrench],
                        ] as const
                      ).map(([id, label, Icon]) => (
                        <button
                          key={id}
                          type="button"
                          data-condition={id}
                          aria-pressed={group === id}
                          onClick={() => {
                            setCondition("");
                            setSmartRoomFilter("");
                            selectGroup(group === id ? "" : id);
                          }}
                          className="room-board-metric"
                        >
                          <span className="room-board-metric-icon">
                            <Icon size={18} aria-hidden="true" />
                          </span>
                          <strong>{matching.filter((x) => classify(x) === id).length}</strong>
                          <span className="room-board-metric-label">{label}</span>
                        </button>
                      ))}
                    </div>
                    {center.pulse &&
                      (center.pulse.rooms.length > 0 ||
                        center.pulse.rooms.some((x) => x.open > 0)) && (
                        <button
                          type="button"
                          className="room-board-alerts"
                          onClick={() => setTab("center")}
                        >
                          <CalendarDays size={18} aria-hidden="true" />
                          <span>
                            {t("الإقامات", "Stays")}: <bdi>{center.pulse.rooms.length}</bdi>
                          </span>
                          <span>
                            {t("مغادرة اليوم", "Due today")}:{" "}
                            <bdi>
                              {
                                center.pulse.rooms.filter(
                                  (x) => x.departure === center.pulse?.today,
                                ).length
                              }
                            </bdi>
                          </span>
                          <span>
                            {t("طلبات مفتوحة", "Open orders")}:{" "}
                            <bdi>{center.pulse.rooms.reduce((n, x) => n + x.open, 0)}</bdi>
                          </span>
                          <strong>{t("عرض التنبيهات", "View alerts")}</strong>
                          <Arrow size={16} aria-hidden="true" />
                        </button>
                      )}
                  </section>
                  <section
                    className="room-board-controls"
                    aria-label={t("البحث وعرض الغرف", "Search and room display")}
                  >
                    <div className="room-board-filters">
                      <label className="room-board-search">
                        <span>{t("البحث عن غرفة", "Find a room")}</span>
                        <div className="room-board-search-input">
                          <Search size={18} aria-hidden="true" />
                          <Input
                            type="search"
                            aria-label={t("بحث الغرف", "Search rooms")}
                            placeholder={t(
                              "رقم الغرفة، النوع، النزيل…",
                              "Room number, type, guest…",
                            )}
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                          />
                        </div>
                      </label>
                      <label>
                        <span>{t("الحالة", "Status")}</span>
                        <select
                          aria-label={t("حالة الغرفة", "Room status")}
                          value={condition}
                          onChange={(e) => {
                            selectGroup("");
                            setSmartRoomFilter("");
                            setCondition(e.target.value);
                          }}
                        >
                          <option value="">{t("كل الحالات", "All states")}</option>
                          {[...new Set(data.rooms.map((r) => r.state))].map((k) => (
                            <option key={k} value={k}>
                              {states[k] ?? k}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>{t("المبنى والدور", "Building & floor")}</span>
                        <select
                          aria-label={t("المبنى والدور", "Building and floor")}
                          value={floorFilter}
                          onChange={(e) => setFloorFilter(e.target.value)}
                        >
                          <option value="">{t("كل الأدوار", "All floors")}</option>
                          {[...new Set(data.rooms.map((r) => r.building + " · " + r.floor))].map(
                            (f) => (
                              <option key={f}>{f}</option>
                            ),
                          )}
                        </select>
                      </label>
                    </div>
                    <div className="room-board-toolbar">
                      <div className="room-board-results">
                        <span role="status">
                          {t("الغرف المعروضة", "Rooms shown")}{" "}
                          <strong>
                            <bdi>
                              {visible.length} / {data.rooms.length}
                            </bdi>
                          </strong>
                        </span>
                        {smartRoomFilter && (
                          <span className="rounded-full border bg-card px-2 py-1 text-xs">
                            {smartDeskCopy[ar ? "ar" : "en"][smartRoomFilter]}
                          </span>
                        )}
                        {(condition || group || filter || floorFilter || smartRoomFilter) && (
                          <button
                            className="room-board-reset"
                            type="button"
                            onClick={() => {
                              setCondition("");
                              selectGroup("");
                              setFilter("");
                              setFloorFilter("");
                              setSmartRoomFilter("");
                            }}
                          >
                            {t("مسح عوامل التصفية", "Clear filters")}
                          </button>
                        )}
                      </div>
                      <div
                        role="group"
                        aria-label={messages.roomBoardView}
                        className="room-board-view-switch"
                      >
                        {(
                          [
                            ["grid", LayoutGrid, messages.gridView],
                            ["list", List, messages.listView],
                            [
                              "calendar",
                              CalendarDays,
                              t("تقويم إشغال الغرف", "Room allocation calendar"),
                            ],
                          ] as const
                        ).map(([mode, Icon, label]) => (
                          <button
                            key={mode}
                            type="button"
                            aria-pressed={roomView === mode}
                            aria-label={label}
                            onClick={() => setRoomView(mode)}
                          >
                            <Icon size={16} aria-hidden="true" />
                            <span>{mode === "calendar" ? t("التقويم", "Calendar") : label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                  {!visible.length && (
                    <div className="hotel-desk-empty">
                      <BedDouble className="mx-auto mb-2" size={24} aria-hidden="true" />
                      <p>
                        {data.rooms.length
                          ? messages.noMatchingRooms
                          : t(
                              "لم تُضف أي غرف بعد. ابدأ بإضافة غرف الفندق.",
                              "No rooms have been added yet. Add hotel rooms to get started.",
                            )}
                      </p>
                    </div>
                  )}
                  {roomView === "calendar" && (
                    <section className="rounded-xl border bg-card p-3">
                      <h3 className="font-semibold">
                        {t("تقويم إشغال الغرف · ١٤ يومًا", "Room allocation calendar · 14 days")}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {t(
                          "محجوز = ليلة مخصصة لحجز. حالة الصيانة تظهر في سجل الغرف.",
                          "Reserved = allocated night. Maintenance status is in the room register.",
                        )}
                      </p>
                      <div className="my-3 flex flex-wrap gap-2">
                        {([0, 1, 2] as const).map((i) => (
                          <Button
                            key={i}
                            type="button"
                            aria-pressed={week === i}
                            variant={week === i ? "default" : "outline"}
                            onClick={() => setWeek(i)}
                          >
                            {
                              [
                                t("١٤ يومًا", "14 days"),
                                t("الأسبوع الأول", "First week"),
                                t("الأسبوع الثاني", "Second week"),
                              ][i]
                            }
                          </Button>
                        ))}
                      </div>
                      <p className="mb-2 text-sm">
                        {t(
                          "نسبة الليالي المحجوزة للغرف المعروضة. الشرطة تعني عدم وجود حجز مسجل ولا تضمن الجاهزية.",
                          "Booked nights among displayed rooms. A dash means no allocation, not guaranteed readiness.",
                        )}
                      </p>
                      <div className="overflow-x-auto">
                        <table className="w-full border-separate border-spacing-1 text-xs">
                          <thead>
                            <tr>
                              <th className="sticky start-0 z-10 bg-card p-2">
                                {t("الغرفة", "Room")}
                              </th>
                              {days.map((d) => {
                                const n = visible.filter((x) => x.nights.includes(d)).length;
                                const pct = visible.length
                                  ? Math.round((100 * n) / visible.length)
                                  : null;
                                return (
                                  <th key={d} className="min-w-20 rounded-lg bg-muted p-2">
                                    <span className="block">
                                      {new Date(d + "T00:00:00Z").toLocaleDateString(
                                        ar ? "ar-EG" : "en",
                                        { weekday: "short", timeZone: "UTC" },
                                      )}
                                    </span>
                                    <bdi>{d.slice(5)}</bdi>
                                    <div className="my-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                                      <div
                                        className="h-full bg-teal-600"
                                        style={{ width: (pct ?? 0) + "%" }}
                                      />
                                    </div>
                                    <bdi>
                                      {pct === null
                                        ? "—"
                                        : n + "/" + visible.length + " · " + pct + "%"}
                                    </bdi>
                                  </th>
                                );
                              })}
                            </tr>
                          </thead>
                          <tbody>
                            {visible.map((x) => (
                              <tr key={x.id ?? x.code}>
                                <th className="sticky start-0 z-10 rounded-lg bg-card p-2">
                                  <button
                                    className="min-h-11 px-2 font-bold text-primary underline"
                                    type="button"
                                    onClick={() => setSelectedRoom(x.id ?? x.code)}
                                  >
                                    {x.code}
                                  </button>
                                </th>
                                {days.map((d) => {
                                  const reserved = x.nights.includes(d),
                                    off =
                                      x.paused || ["outOfOrder", "outOfService"].includes(x.state);
                                  const label = reserved
                                    ? t("محجوز", "Reserved")
                                    : off
                                      ? t("موقوف", "Off")
                                      : "—";
                                  return (
                                    <td key={d}>
                                      <button
                                        type="button"
                                        aria-label={x.code + " " + d + " " + label}
                                        onClick={() => setSelectedRoom(x.id ?? x.code)}
                                        className={
                                          "min-h-11 w-full rounded-lg border p-1 focus-visible:ring-2 " +
                                          (reserved
                                            ? "bg-blue-100 text-blue-950"
                                            : off
                                              ? "bg-rose-50 text-rose-950"
                                              : "bg-muted/30")
                                        }
                                      >
                                        {label}
                                      </button>
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}
                  {roomView !== "calendar" && (
                    <div
                      className={
                        "room-board-tiles " + (roomView === "list" ? "room-board-list" : "")
                      }
                    >
                      {visible.map((x) => {
                        const status = x.paused
                          ? t("متوقفة", "Paused")
                          : classify(x) === "occupied" && x.state !== "occupied"
                            ? t("محجوزة", "Reserved")
                            : (states[x.state] ?? x.state);
                        return (
                          <button
                            key={x.id ?? x.code}
                            type="button"
                            data-condition={classify(x)}
                            className="room-board-card"
                            aria-label={
                              x.code +
                              " · " +
                              x.type +
                              " · " +
                              status +
                              " · " +
                              messages.roomDetails
                            }
                            onClick={() => {
                              setMessage("");
                              setSelectedRoom(x.id ?? x.code);
                            }}
                          >
                            <div className="room-board-card-heading">
                              <span className="room-board-card-number">
                                <span>{t("غرفة", "Room")}</span>
                                <strong>
                                  <bdi>{x.code}</bdi>
                                </strong>
                              </span>
                              <span className="room-board-card-icon">
                                <BedDouble size={22} aria-hidden="true" />
                              </span>
                            </div>
                            <div className="room-board-card-info">
                              <span className="room-board-card-type">{x.type}</span>
                              <span className="room-board-card-meta">
                                <Building2 size={14} aria-hidden="true" />
                                <span>{x.building}</span>
                              </span>
                              <span className="room-board-card-meta">
                                <MapPin size={14} aria-hidden="true" />
                                <span>
                                  {t("الدور", "Floor")} <bdi>{x.floor}</bdi>
                                </span>
                              </span>
                              <span className="room-board-card-meta">
                                <Users size={14} aria-hidden="true" />
                                <span>
                                  {t("الحد الأقصى للنزلاء:", "Maximum guests:")}{" "}
                                  <bdi>{x.capacity}</bdi>
                                </span>
                              </span>
                            </div>
                            <div className="room-board-card-status">
                              <span className="room-board-status">
                                <i aria-hidden="true" />
                                {status}
                              </span>
                            </div>
                            {center.pulse && x.id && liveRooms.has(x.id) && (
                              <div className="room-board-card-signal">
                                <RoomSignal
                                  ar={ar}
                                  pulse={center.pulse}
                                  room={liveRooms.get(x.id)!}
                                />
                              </div>
                            )}
                            <span className="room-board-card-action">
                              {messages.roomDetails}
                              <Arrow size={16} aria-hidden="true" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {data.rooms
                    .filter((x) => (x.id ?? x.code) === selectedRoom)
                    .map((x) => (
                      <Sheet
                        key={x.id ?? x.code}
                        open
                        onOpenChange={(open) => {
                          if (!open && !busy) setSelectedRoom(null);
                        }}
                      >
                        <SheetContent
                          side={ar ? "left" : "right"}
                          className="w-full max-w-full overflow-y-auto sm:max-w-lg"
                        >
                          <SheetTitle>
                            {messages.roomDetails} · <bdi>{x.code}</bdi>
                          </SheetTitle>
                          <SheetDescription>{x.type}</SheetDescription>
                          {message && (
                            <p role="status" className="mt-3 rounded-lg border p-3 text-sm">
                              {message}
                            </p>
                          )}
                          {x.id && (
                            <RoomWorkspace
                              scope={scope}
                              token={token}
                              ar={ar}
                              roomId={x.id}
                              bookAllowed={
                                !!x.typeId &&
                                !x.paused &&
                                !["outOfOrder", "outOfService"].includes(x.state)
                              }
                              onBook={() => {
                                if (x.id && x.typeId) {
                                  setRoomTarget({ id: x.id, typeId: x.typeId, code: x.code });
                                  resetSearch();
                                  setSelectedRoom(null);
                                  setTab("book");
                                }
                              }}
                            />
                          )}
                          <fieldset
                            disabled={busy || !!retry}
                            className="mt-5 min-w-0 grid gap-3 text-sm"
                          >
                            <strong>
                              {x.code} · {x.type}
                            </strong>
                            <span>
                              {x.building} {x.floor}
                            </span>
                            <span>
                              {t("الحد الأقصى للنزلاء", "Maximum guests")} {x.capacity}
                            </span>
                            {x.beds && (
                              <span>
                                {t("الأسرّة", "Beds")} {x.beds} · {x.wing} {x.amenities}
                              </span>
                            )}
                            <span>{states[x.state] ?? x.state}</span>
                            {data.manage && x.id && (
                              <>
                                {!x.paused && (
                                  <details key={x.revision}>
                                    <summary className="cursor-pointer">
                                      {t("تعديل", "Edit")}
                                    </summary>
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
                                        <Input
                                          required
                                          name="code"
                                          maxLength={32}
                                          defaultValue={x.code}
                                        />
                                      </label>
                                      <label>
                                        {t("الحد الأقصى للنزلاء", "Maximum guests")}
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
                                      {t(
                                        "تعديل نوع أو موقع الغرفة",
                                        "Change room category or location",
                                      )}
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
                                              ? JSON.stringify({
                                                  buildingId: x.buildingId,
                                                  floor: x.floor,
                                                })
                                              : ""
                                          }
                                        >
                                          <option value="">{t("اختر", "Select")}</option>
                                          {data.buildings.flatMap((h) =>
                                            h.floors.map((f) => (
                                              <option
                                                key={h.id + f}
                                                value={JSON.stringify({
                                                  buildingId: h.id,
                                                  floor: f,
                                                })}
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
                                        t("تغيير حالة الغرفة", "Change room status") +
                                          " " +
                                          x.code +
                                          "?",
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
                          </fieldset>
                        </SheetContent>
                      </Sheet>
                    ))}
                </>
              )}
              {tab === "desk" && (
                <FrontOfficeConsole
                  embedded
                  key={focus?.id ?? "all"}
                  focusId={focus?.id}
                  token={token}
                  scope={scope}
                  ar={ar}
                />
              )}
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

                  <div className="hotel-desk-filterpanel">
                    <p className="text-xs text-muted-foreground">
                      {t(
                        "أقرب ١٠٠ حجز فردي قبل الوصول",
                        "Next 100 individual bookings before check-in",
                      )}
                    </p>
                    <label className="grid gap-2">
                      {t(
                        "ابحث باسم النزيل أو مرجع الحجز",
                        "Search by guest name or booking reference",
                      )}
                      <Input
                        type="search"
                        value={guestSearch}
                        onChange={(e) => setGuestSearch(e.target.value)}
                      />
                    </label>
                    <div
                      role="group"
                      aria-label={messages.bookingStatus}
                      className="flex flex-wrap gap-2"
                    >
                      {(["all", "confirmed", "hold"] as const).map((status) => (
                        <Button
                          key={status}
                          type="button"
                          variant={bookingState === status ? "default" : "outline"}
                          aria-pressed={bookingState === status}
                          onClick={() => setBookingState(status)}
                        >
                          {status === "all"
                            ? t("الكل", "All")
                            : status === "confirmed"
                              ? t("مؤكد", "Confirmed")
                              : t("مؤقت", "On hold")}{" "}
                          ·{" "}
                          {
                            data.reservations.filter((x) => status === "all" || x.status === status)
                              .length
                          }
                        </Button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      <Button
                        type="button"
                        variant={arrivalsOnly ? "default" : "outline"}
                        aria-pressed={arrivalsOnly}
                        onClick={() => showArrivals(!arrivalsOnly)}
                      >
                        {t("وصول اليوم", "Arriving today")} · <bdi>{data.today}</bdi>
                      </Button>
                      <span role="status">
                        {t("الحجوزات المطابقة", "Matching bookings")} · {matches.length}
                      </span>
                      {(guestSearch || arrivalsOnly || bookingState !== "all") && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setGuestSearch("");
                            showArrivals(false);
                            setBookingState("all");
                          }}
                        >
                          {t("مسح التصفية", "Reset filters")}
                        </Button>
                      )}
                    </div>
                  </div>
                  {!matches.length && (
                    <p className="hotel-desk-empty">
                      {t("لا توجد حجوزات مطابقة في القائمة.", "No matching bookings in this list.")}
                    </p>
                  )}
                  <div className="grid min-w-0 gap-3 xl:grid-cols-2">
                    {matches.map((x) => (
                      <article
                        key={x.id}
                        className="min-w-0 space-y-3 rounded-xl border bg-card p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="min-w-0 break-words">
                            {x.code} · {x.guest}
                          </strong>
                          <span
                            className={
                              "rounded-md px-2 py-1 text-xs font-medium " +
                              (x.status === "confirmed"
                                ? "bg-success-soft text-success"
                                : "bg-warning-soft text-warning")
                            }
                          >
                            {x.status === "confirmed"
                              ? t("مؤكد", "Confirmed")
                              : t("مؤقت", "On hold")}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          <bdi>
                            {x.arrival} — {x.departure}
                          </bdi>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {x.status === "confirmed" && (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setFocus(x);
                                  setTab("desk");
                                }}
                              >
                                {t("استقبال النزيل", "Open reception")}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setFocus(x);
                                  setTab("payments");
                                }}
                              >
                                {t("التحصيل ورابط العميل", "Collect & invite")}
                              </Button>
                            </>
                          )}
                        </div>
                        {!staff && x.roomId && x.typeId && (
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
                        ) : null}
                        {!staff && (
                          <Button
                            variant="outline"
                            onClick={() => {
                              const reason = window.prompt(
                                t("سبب إلغاء الحجز", "Reason for cancellation"),
                              );
                              if (reason?.trim())
                                void run({
                                  op: "cancel",
                                  id: x.id,
                                  allocation: x.allocation,
                                  reason,
                                });
                            }}
                          >
                            {t("إلغاء الحجز", "Cancel booking")}
                          </Button>
                        )}
                      </article>
                    ))}
                  </div>
                </>
              )}
              {tab === "book" && (
                <>
                  {roomTarget && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/40 bg-brand-soft p-3">
                      <strong>
                        {t("حجز الغرفة", "Booking room")} {roomTarget.code}
                      </strong>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setRoomTarget(undefined);
                          resetSearch();
                          setTab("rooms");
                        }}
                      >
                        {t("لوحة الغرف", "Room board")}
                      </Button>
                    </div>
                  )}
                  <form
                    key={roomTarget?.id ?? "all"}
                    data-op="search"
                    onSubmit={submit}
                    onChange={resetSearch}
                    className={grid}
                  >
                    <h4 className="hotel-desk-form-title">{t("بيانات الإقامة", "Stay details")}</h4>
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
                      <Input
                        required
                        type="date"
                        min={data.today}
                        name="departure"
                        defaultValue={new Date(Date.parse(data.today + "T00:00:00Z") + 86400000)
                          .toISOString()
                          .slice(0, 10)}
                      />
                    </label>
                    <label>
                      {t("البالغون", "Adults")}
                      <Input
                        required
                        type="number"
                        min={1}
                        max={30}
                        name="adults"
                        defaultValue={1}
                      />
                    </label>
                    <label>
                      {t("الأطفال", "Children")}
                      <Input
                        required
                        type="number"
                        min={0}
                        max={29}
                        name="children"
                        defaultValue={0}
                      />
                    </label>
                    <Button>{t("البحث عن الغرف المتاحة", "Find available rooms")}</Button>
                    <p className="sm:col-span-full text-sm text-muted-foreground">
                      {t(
                        "يمكن البحث عن إقامة تصل إلى 14 ليلة.",
                        "Search stays of up to 14 nights.",
                      )}
                    </p>
                  </form>
                  {search && !search.offers.length && (
                    <p className="hotel-desk-empty">
                      {t(
                        "لا توجد غرفة بسعر معتمد لهذه الفترة.",
                        "No rooms with an approved rate for these dates.",
                      )}
                    </p>
                  )}
                  {search && search.offers.length > 0 && (
                    <h4 className="font-semibold">
                      {t("الغرف والأسعار المتاحة", "Available rooms and rates")}
                    </h4>
                  )}
                  {search?.offers.map((o) => (
                    <div key={o.roomId + o.planId} className="hotel-desk-record">
                      <b>
                        {o.code} · {o.plan}
                      </b>
                      <span>
                        {price(o.quote.totalMinor)} ·{" "}
                        {t("الإجمالي شامل كل شيء", "All-inclusive total")}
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
                      <h4 className="hotel-desk-form-title">
                        {t("بيانات النزيل وتأكيد الحجز", "Guest details and booking confirmation")}
                      </h4>
                      <strong className="sm:col-span-full text-primary">
                        {pick.offer.code} · {pick.offer.plan} · {price(pick.offer.quote.totalMinor)}
                      </strong>
                      <ReturningGuest key={pick.requestId} token={token} scope={scope} ar={ar} />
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
                          <option value="hold">
                            {t("مؤقت لمدة ٣٠ دقيقة", "Hold for 30 minutes")}
                          </option>
                        </select>
                      </label>
                      <Button>{t("حفظ الحجز", "Save booking")}</Button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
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
