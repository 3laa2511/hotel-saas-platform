import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarCheck, CheckCircle2, CircleAlert, Clock3, DoorOpen, Search, ShieldCheck, UserRound, Wallet } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { sampleRoomTypes, sampleRooms } from "@/fixtures/property-catalog";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { canPrepareCheckIn, getReadySampleRooms, type FrontDeskSampleStay } from "@/fixtures/front-desk-simulation";
import { hasOperationalPreview } from "@/fixtures/properties";
import { evaluateSampleRoomReadiness } from "@/fixtures/room-release-gate";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";

const sampleStays: FrontDeskSampleStay[] = [
  { id: "FD-26001", guest: { ar: "ضيف تجريبي — أحمد", en: "Sample Guest — Ahmed" }, arrival: "2026-11-30", departure: "2026-12-03", roomId: null, reservationConfirmed: true, status: "arrival", identityReviewed: false, folioBalance: 0, balanceIsIllustrative: true },
  { id: "FD-26002", guest: { ar: "ضيف تجريبي — سارة", en: "Sample Guest — Sarah" }, arrival: "2026-11-30", departure: "2026-12-02", roomId: "A001", reservationConfirmed: true, status: "arrival", identityReviewed: false, folioBalance: 1250, balanceIsIllustrative: true },
  { id: "FD-26003", guest: { ar: "ضيف تجريبي — محمد", en: "Sample Guest — Mohamed" }, arrival: "2026-11-27", departure: "2026-11-30", roomId: "0102", reservationConfirmed: true, status: "in_house", identityReviewed: true, folioBalance: 3450, balanceIsIllustrative: true },
  { id: "FD-26004", guest: { ar: "ضيف تجريبي — ليلى", en: "Sample Guest — Laila" }, arrival: "2026-11-28", departure: "2026-12-01", roomId: "A101", reservationConfirmed: true, status: "in_house", identityReviewed: true, folioBalance: 0, balanceIsIllustrative: true },
];

type Queue = "arrivals" | "in_house" | "departures";

export function FrontDeskWorkflowPage() {
  const { locale } = usePreferences();
  const { canAccess, property, propertyId } = useWorkspace();
  const { verificationRound, housekeepingTasks, maintenanceOrders } = useRoomOperationsPreview();
  const ar = locale === "ar";
  const [queue, setQueue] = useState<Queue>("arrivals");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("FD-26001");
  const [roomChoices, setRoomChoices] = useState<Record<string, string>>({ "FD-26002": "A001" });
  const [identityReviewed, setIdentityReviewed] = useState<Record<string, boolean>>({});
  const [prepared, setPrepared] = useState<Record<string, "check_in_preview" | "checkout_review">>({});

  const stays = sampleStays.filter((stay) => queue === "arrivals" ? stay.status === "arrival" : queue === "in_house" ? stay.status === "in_house" : stay.status === "in_house" && stay.departure === "2026-11-30");
  const filtered = useMemo(() => stays.filter((stay) => (stay.id + stay.guest[locale] + (stay.roomId ?? "")).toLowerCase().includes(query.toLowerCase())), [stays, query, locale]);
  const selected = sampleStays.find((stay) => stay.id === selectedId);
  const selectedRoomId = selected ? roomChoices[selected.id] ?? selected.roomId ?? "" : "";
  const selectedRoom = sampleRooms.find((room) => room.id === selectedRoomId);
  const roomReadiness = selectedRoom ? evaluateSampleRoomReadiness({ room: selectedRoom, verificationRound, housekeepingTasks, maintenanceOrders }) : undefined;
  const roomReady = roomReadiness?.releasable ?? false;
  const roomType = selectedRoom ? sampleRoomTypes.find((item) => item.id === selectedRoom.roomTypeId) : undefined;
  const readyRooms = getReadySampleRooms(sampleRooms).filter((room) => evaluateSampleRoomReadiness({ room, verificationRound, housekeepingTasks, maintenanceOrders }).releasable && !sampleStays.some((stay) => stay.id !== selected?.id && stay.status === "arrival" && (roomChoices[stay.id] ?? stay.roomId) === room.id));
  const money = (amount: number) => new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(amount);
  const date = (value: string) => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value + "T12:00:00"));
  const label = (value: string) => ({
    arrival: ar ? "وصول متوقع" : "Expected arrival",
    in_house: ar ? "مقيم حاليًا" : "In house",
  })[value as "arrival" | "in_house"] ?? value;

  if (!canAccess("frontDesk")) return <div className="panel"><PermissionDenied /></div>;
  if (!hasOperationalPreview(propertyId)) return <div className="panel p-6"><h2 className="font-semibold">{ar ? "لا توجد بيانات استقبال تجريبية لهذا العقار" : "No front-desk sample data for this property"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "سجل الوصول والإقامة والمغادرة مستقل لكل عقار. أضف بياناته عند إعداده بدل عرض سجلات فندق آخر." : "Arrival, in-house and departure records are property-specific. Configure this property records instead of showing another hotel sample data."}</p></div>;

  return <div className="space-y-5">
    <PageHeader crumb={ar ? "الاستقبال" : "Front Desk"} title={ar ? "إدارة حركة النزلاء" : "Guest movement & front desk"} subtitle={ar ? "قوائم الوصول والإقامة والمغادرة، مع مراجعة جاهزية الغرفة والحساب." : "Arrival, in-house and departure queues with room-readiness and folio review."} meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "بيانات تجريبية" : "Sample data"}</span>} />

    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><p className="text-sm text-muted-foreground">{ar ? "لإدارة التعديلات والحجوزات المؤقتة ونقل الغرف والتمديد والمغادرة من مكان واحد." : "Use the lifecycle workspace for holds, amendments, room moves, extensions and checkout."}</p><Link to="/stay-operations" className="text-sm font-medium text-primary hover:underline">{ar ? "فتح دورة الحجز والإقامة" : "Open stay lifecycle"} ↗</Link></div>
    <div className="rounded-xl border border-dashed bg-muted/20 p-4">
      <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" /><div className="space-y-1 text-xs leading-5 text-muted-foreground">
        <p className="font-semibold text-foreground">{ar ? "معاينة تشغيلية فقط — لا يتم تسجيل وصول أو مغادرة فعليًا" : "Operational preview only — no real check-in or checkout is recorded"}</p>
        <p>{ar ? "كل النزلاء والأرصدة وحالات الحجز بيانات توضيحية. لا يتم حفظ مستندات الهوية أو تغيير إشغال الغرفة أو تسجيل دفعة. قبل أي تنفيذ فعلي يجب ربط الحجز والغرفة والتدبير والصيانة والحساب بمعاملة خادمية وسجل تدقيق." : "Guests, balances and reservation states are illustrative. No identity documents are stored, room occupancy is not changed and no payment is recorded. Real actions require a server transaction across reservation, room, housekeeping, maintenance and folio records with an audit trail."}</p>
      </div></div>
    </div>

    <div className="grid gap-3 sm:grid-cols-3">
      {[{ key: "arrivals", title: ar ? "الوصول المتوقع" : "Expected arrivals", count: sampleStays.filter((x) => x.status === "arrival").length, icon: CalendarCheck }, { key: "in_house", title: ar ? "النزلاء المقيمون" : "In-house guests", count: sampleStays.filter((x) => x.status === "in_house").length, icon: UserRound }, { key: "departures", title: ar ? "مغادرات اليوم" : "Today's departures", count: sampleStays.filter((x) => x.status === "in_house" && x.departure === "2026-11-30").length, icon: DoorOpen }].map((item) => <button key={item.key} type="button" onClick={() => { setQueue(item.key as Queue); setSelectedId(""); }} className={"rounded-xl border bg-card p-4 text-start transition-colors hover:bg-muted/30 " + (queue === item.key ? "border-primary ring-1 ring-primary" : "")}><div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{item.title}</span><item.icon className="size-4 text-muted-foreground" /></div><p className="mt-2 text-2xl font-semibold tabular-nums">{item.count}</p></button>)}
    </div>

    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div><h2 className="text-sm font-semibold">{queue === "arrivals" ? (ar ? "قائمة الوصول" : "Arrival queue") : queue === "in_house" ? (ar ? "النزلاء المقيمون" : "In-house guests") : (ar ? "قائمة المغادرة" : "Departure queue")}</h2><p className="mt-1 text-xs text-muted-foreground">{ar ? "اختر سجلًا لمراجعة التفاصيل" : "Select a record to review its details"}</p></div><div className="relative w-full sm:w-56"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={ar ? "بحث بالاسم أو الرقم" : "Search guest or reference"} className="h-9 w-full rounded-lg border bg-background ps-9 pe-3 text-xs" /></div></div>
        <div className="divide-y">{filtered.map((stay) => <button key={stay.id} type="button" onClick={() => setSelectedId(stay.id)} className={"w-full p-4 text-start transition-colors hover:bg-muted/30 " + (selectedId === stay.id ? "bg-primary/5" : "")}><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">{stay.guest[locale]}</span><span className="rounded-full bg-muted px-2.5 py-1 text-[11px]">{label(stay.status)}</span></div><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{stay.id}</span><span>{ar ? "الغرفة" : "Room"}: {stay.roomId ?? (ar ? "لم تخصص" : "Unassigned")}</span><span>{date(stay.arrival)} → {date(stay.departure)}</span></div></button>)}
        {filtered.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">{ar ? "لا توجد سجلات مطابقة" : "No matching records"}</p>}</div>
      </section>

      <section className="rounded-xl border bg-card p-4">
        {!selected ? <div className="py-12 text-center text-sm text-muted-foreground">{ar ? "اختر نزيلًا من القائمة لعرض التفاصيل" : "Select a guest to view details"}</div> : <div className="space-y-4">
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{selected.id}</p><h2 className="mt-1 text-base font-semibold">{selected.guest[locale]}</h2><p className="mt-1 text-xs text-muted-foreground">{date(selected.arrival)} → {date(selected.departure)}</p></div><span className="rounded-full border px-2.5 py-1 text-[11px]">{label(selected.status)}</span></div>
          {selected.status === "arrival" ? <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center gap-2 text-sm font-semibold"><DoorOpen className="size-4" />{ar ? "تخصيص الغرفة ومراجعة الوصول" : "Room assignment & arrival review"}</div>
            <label className="block text-xs text-muted-foreground">{ar ? "الغرفة المتاحة في العينة" : "Sample room assignment"}<select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={selectedRoomId} onChange={(e) => { setRoomChoices((v) => ({ ...v, [selected.id]: e.target.value })); setPrepared((v) => { const n = { ...v }; delete n[selected.id]; return n; }); }}><option value="">{ar ? "اختر غرفة" : "Select a room"}</option>{readyRooms.map((room) => <option key={room.id} value={room.id}>{room.id} · {sampleRoomTypes.find((x) => x.id === room.roomTypeId)?.name[locale]}</option>)}</select></label>
            <div className="rounded-lg bg-muted/40 p-3 text-xs"><div className="flex items-center justify-between"><span>{ar ? "تأكيد الحجز" : "Reservation confirmation"}</span><strong>{selected.reservationConfirmed ? (ar ? "مؤكد بالعينة" : "Confirmed in sample") : (ar ? "غير مؤكد" : "Not confirmed")}</strong></div><div className="mt-2 flex items-center justify-between"><span>{ar ? "جاهزية الغرفة" : "Room readiness"}</span><strong>{roomReady ? (ar ? "جاهزة بالعينة" : "Ready in sample") : (ar ? "غير جاهزة / غير محددة" : "Not ready / not selected")}</strong></div>{selectedRoom && <p className="mt-1 text-muted-foreground">{roomType?.name[locale]} · {ar ? "إشغال" : "Occupancy"}: {selectedRoom.occupancy} · HK: {selectedRoom.housekeeping} · Maintenance: {selectedRoom.maintenance}</p>}</div>
            <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={identityReviewed[selected.id] ?? false} onChange={(e) => { setIdentityReviewed((v) => ({ ...v, [selected.id]: e.target.checked })); setPrepared((v) => { const n = { ...v }; delete n[selected.id]; return n; }); }} className="mt-0.5" /><span>{ar ? "تمت مراجعة الهوية في هذه المعاينة (دون حفظ مستند)" : "Identity reviewed in this preview (no document stored)"}</span></label>
            <button type="button" disabled={!canPrepareCheckIn({ reservationConfirmed: selected.reservationConfirmed, roomReady, identityReviewed: identityReviewed[selected.id] ?? false })} onClick={() => setPrepared((v) => ({ ...v, [selected.id]: "check_in_preview" }))} className="h-10 w-full rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">{ar ? "إعداد معاينة تسجيل الوصول" : "Prepare check-in preview"}</button>
            {prepared[selected.id] === "check_in_preview" && <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="size-4" />{ar ? "اكتملت مراجعة شروط المعاينة فقط؛ لم يتم تسجيل الوصول أو تغيير إشغال الغرفة." : "Preview checks passed only; no check-in was recorded and room occupancy did not change."}</p>}
          </div> : <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center gap-2 text-sm font-semibold"><Wallet className="size-4" />{ar ? "مراجعة حساب النزيل قبل المغادرة" : "Guest folio review before departure"}</div>
            <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{ar ? "الرصيد التوضيحي" : "Illustrative folio balance"}</span><strong>{money(selected.folioBalance)}</strong></div>
            <p className="text-xs leading-5 text-muted-foreground">{ar ? "الرصيد لا يمثل كشفًا ماليًا حقيقيًا. راجع تفاصيل الحساب والدفعات المسجلة فعليًا في شاشة الحساب. لا تفترض أن الرصيد صفر يعني تسوية أو أن الرصيد المستحق يمنع المغادرة؛ سياسة الفندق ما زالت بحاجة لاعتماد." : "This is not a live financial statement. Review actual folio charges and recorded payments in the folio workspace. Do not infer that zero balance means settlement or that an outstanding balance blocks departure; property policy remains to be approved."}</p>
            <button type="button" onClick={() => setPrepared((v) => ({ ...v, [selected.id]: "checkout_review" }))} className="h-10 w-full rounded-lg border bg-background px-4 text-sm font-medium">{ar ? "إعداد مراجعة المغادرة" : "Prepare checkout review"}</button>
            {prepared[selected.id] === "checkout_review" && <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="size-4" />{ar ? "تم فتح مراجعة محلية فقط؛ لم تتم المغادرة أو تسوية الحساب." : "Local review prepared only; checkout and folio settlement were not performed."}</p>}
          </div>}
          <div className="flex items-start gap-2 text-[11px] leading-5 text-muted-foreground"><CircleAlert className="mt-0.5 size-3.5 shrink-0" />{ar ? "سياسات إثبات الهوية والتأمينات والوصول المبكر والمغادرة المتأخرة قابلة للإعداد ولم تُحسم بعد." : "Identity policy, deposits, early arrival and late checkout rules are configurable and not yet decided."}</div>
          <a href="/folios" className="inline-flex items-center gap-2 text-xs font-medium text-primary underline-offset-4 hover:underline"><Wallet className="size-3.5" />{ar ? "فتح الحسابات والتحصيل" : "Open folios & cashiering"}</a>
        </div>}
      </section>
    </div>
    <p className="flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-3.5" />{ar ? "الوقت والتواريخ المعروضة بيانات توضيحية وليست جدول تشغيل مباشرًا." : "Displayed dates and times are illustrative, not a live operating schedule."}</p>
  </div>;
}
