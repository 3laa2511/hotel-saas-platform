import {EventBookingPanel} from "@/components/property/event-booking-panel";
import {GuestTransferPanel} from "@/components/property/guest-transfer-panel";
import {ArrivalDeparturePanel} from "@/components/property/arrival-departure-panel";
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BellRing, CheckCircle2, Clock3, Plus, Search, Send } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { TransferRequestPanel } from "@/components/property/transfer-request-panel";
import { LostFoundPanel } from "@/components/property/lost-found-panel";
import { GuestComplaintsPanel } from "@/components/property/guest-complaints-panel";
import { PermissionDenied } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { moduleHead } from "@/config/head";
import { buildGuestServiceOperationalTask, getSampleGuestStayContext, canCompleteGuestService, canDeclineGuestService, canGuestCancelGuestService, canTransitionGuestService, GUEST_SERVICE_CATALOG, GUEST_SERVICE_TEAM, guestServiceSlaState, canEscalateGuestService, getGuestServiceFolioLinkState, type GuestStayContext, type GuestServiceDepartment, type GuestServiceRequest, type GuestServiceStatus } from "@/services/guest-services";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useFolioPreview } from "@/providers/folio-preview-provider";
import { buildGuestServiceChargeDraft, createFolioEventId } from "@/services/folios";
import { parseMoneyToMinorUnits } from "@/services/money";
import { useGuestOperationsPreview } from "@/providers/guest-operations-preview-provider";
import { type ComplaintSeverity, type GuestComplaint } from "@/services/guest-complaints";
import { getAssignablePropertyStaff, type StaffDepartmentId } from "@/services/staff";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { usePropertyAccommodation } from "@/providers/property-accommodation-preview-provider";
import { useStayOperationsPreview } from "@/providers/stay-operations-preview-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { FoodBeveragePreview } from "@/components/property/food-beverage-preview";
import { GroupExperiencePanel } from "@/components/property/group-experience-panel";
import { canViewGroupExperience, canManageGroupExperience } from "@/services/group-experience-preview";

export const Route = createFileRoute("/guest-services")({ head: () => moduleHead("guestServices"), component: GuestServicesPage });
type View = "inbox" | "guest" | "complaints" | "fnb" | "groupExperience" | "lostFound" | "transfers" | "arrivalDeparture" | "events";
const labels = {
  submitted: { ar: "جديد", en: "Submitted" }, acknowledged: { ar: "تم الاستلام", en: "Acknowledged" },
  inProgress: { ar: "قيد التنفيذ", en: "In progress" }, waitingForGuest: { ar: "بانتظار النزيل", en: "Waiting for guest" },
  completed: { ar: "مكتمل", en: "Completed" }, declined: { ar: "مرفوض", en: "Declined" }, cancelled: { ar: "ملغي", en: "Cancelled" },
};
const deptLabel = (dept: GuestServiceDepartment, ar: boolean) => GUEST_SERVICE_TEAM.find((x) => x.id === dept)?.label[ar ? "ar" : "en"] ?? dept;
const guestDepartmentStaffId: Record<GuestServiceDepartment, StaffDepartmentId> = {
  frontOffice: "PILOT-FRONT", housekeeping: "PILOT-HK", maintenance: "PILOT-ENG",
  foodBeverage: "PILOT-FNB", guestRelations: "PILOT-GUEST",
};
export function GuestServicesPage() {
  const { locale } = usePreferences();
  const { workspace, previewRole, canAccess, propertyId, property } = useWorkspace();
  const { folios, setFolios } = useFolioPreview();
  const { requests, setRequests, complaints, setComplaints } = useGuestOperationsPreview();
  const { housekeepingTasks, setHousekeepingTasks, maintenanceOrders, setMaintenanceOrders } = useRoomOperationsPreview();
  const { getStructure } = usePropertyAccommodation();
  const { reservations } = useStayOperationsPreview();
  const { activeEmployeeId,staff } = useStaffWorkPreview();
  const activeActor=staff.find(row=>row.employeeId===activeEmployeeId&&row.propertyId===propertyId&&row.employmentStatus==="active"&&row.accountStatus==="active");
  const accommodation = getStructure(propertyId);
  const eligibleFnbStays = reservations.filter((item) => item.status === "checkedIn" && item.roomIds.length > 0).map((item) => ({
    id: item.id, propertyId, guestName: item.guestName,
    roomLabel: accommodation?.units.find((unit) => unit.id === item.roomIds[0])?.code ?? item.roomIds[0] ?? "", status: "checkedIn" as const,
  }));
  const canManageFnb = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "propertyManager", "foodBeverageManager"].includes(previewRole);
  const ar = locale === "ar";

  const [guestPortalVerified, setGuestPortalVerified] = useState(false);
  const guestStay=getSampleGuestStayContext(propertyId);
  const [view, setView] = useState<View>(workspace === "guest" ? "guest" : "inbox");
  const [selectedId, setSelectedId] = useState("GS-26045");
  const [filter, setFilter] = useState<"all" | GuestServiceStatus>("all");
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [serviceId, setServiceId] = useState<string>(GUEST_SERVICE_CATALOG[0].id);
  const [guestNote, setGuestNote] = useState("");
  const [serviceChargeAmount, setServiceChargeAmount] = useState("");
  const [serviceChargeReason, setServiceChargeReason] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { setSelectedId("GS-26045"); setGuestPortalVerified(false); setFilter("all"); setSearch(""); setReason(""); setEvidence(""); setInternalNote(""); setGuestNote(""); setServiceChargeAmount(""); setServiceChargeReason(""); setNotice(""); }, [propertyId,previewRole]);
  const canManage = ["platformSuperAdmin", "companyOwner", "headOfficeAdmin", "propertyManager", "frontDeskManager", "housekeepingManager", "maintenanceManager", "foodBeverageManager", "guestRelations"].includes(previewRole);
  const canViewLostFound=["propertyManager","companyOwner","headOfficeAdmin","frontDeskManager","housekeepingManager","guestRelations"].includes(previewRole);
  const allowed = canAccess("guestServices") && ["company", "property", "guest"].includes(workspace);
  const propertyRequests = useMemo(() => requests.filter((item) => item.propertyId === propertyId), [requests, propertyId]);
  const propertyComplaints = useMemo(() => complaints.filter((item) => item.propertyId === propertyId), [complaints, propertyId]);
  const selected = propertyRequests.find((item) => item.id === selectedId);
  const assignableStaff = selected ? getAssignablePropertyStaff(propertyId, guestDepartmentStaffId[selected.department]) : [];
  const selectedFolioLinkState = selected ? getGuestServiceFolioLinkState(selected, folios) : null;
  const visible = useMemo(() => propertyRequests.filter((item) =>
    (filter === "all" || item.status === filter) &&
    (!search.trim() || [item.id, item.guestName, item.roomLabel, item.service, item.reservationRef].some((v) => v.toLowerCase().includes(search.toLowerCase())))
  ), [filter, search, propertyRequests]);
  useEffect(() => {
    if (!visible.some((item) => item.id === selectedId)) setSelectedId(visible[0]?.id ?? "");
  }, [visible, selectedId]);
  const openCount = propertyRequests.filter((item) => !["completed", "declined", "cancelled"].includes(item.status)).length;
  const slaUnconfiguredCount = propertyRequests.filter((item) => item.slaMinutes === undefined && !["completed", "declined", "cancelled"].includes(item.status)).length;
  const updateRequest = (id: string, patch: Partial<GuestServiceRequest>, action: string, visibility: "internal" | "guest" = "internal") => {
    setRequests((items) => items.map((item) => item.id === id && item.propertyId === propertyId ? {
      ...item, ...patch,
      events: [...item.events, { id: item.id + "-E" + (item.events.length + 1), at: new Date().toLocaleTimeString(ar ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" }), actor: "Preview user", action, visibility }],
    } : item));
  };
  const createLinkedOperationalTask = () => {
    if (!selected || !["housekeeping", "maintenance"].includes(selected.department)) return;
    if (selected.operationalTaskId) {
      setNotice(ar ? "تم ربط الطلب بمهمة تشغيلية بالفعل." : "This request is already linked to an operational task.");
      return;
    }
    const unit = accommodation?.units.find((item) =>
      item.id.toLowerCase() === selected.roomLabel.trim().toLowerCase() ||
      item.code.toLowerCase() === selected.roomLabel.trim().toLowerCase()
    );
    if (!unit) {
      setNotice(ar
        ? "لم يتم العثور على رقم الغرفة في سجل وحدات هذا الفندق. راجع ربط الغرفة قبل إنشاء المهمة."
        : "The room could not be matched to this property's unit register. Resolve the room mapping before creating a task.");
      return;
    }
    const existingHousekeeping = housekeepingTasks.find((task) => task.originGuestServiceRequestId === selected.id);
    const existingMaintenance = maintenanceOrders.find((order) => order.originGuestServiceRequestId === selected.id);
    if (existingHousekeeping || existingMaintenance) {
      const task = existingHousekeeping ?? existingMaintenance!;
      updateRequest(selected.id, { operationalTaskId: task.id, operationalTaskType: existingHousekeeping ? "housekeeping" : "maintenance" }, ar ? "تم استعادة ربط المهمة التشغيلية" : "Operational task link restored");
      setNotice(ar ? "المهمة التشغيلية موجودة بالفعل وتم استعادة الربط." : "The operational task already exists; its link was restored.");
      return;
    }
    const built = buildGuestServiceOperationalTask({
      request: selected, roomId: unit.id, roomCode: unit.code, createdAt: new Date().toISOString(),
    });
    if (!built) return;
    if (built.type === "housekeeping") setHousekeepingTasks((items) => [built.task, ...items]);
    else setMaintenanceOrders((items) => [built.task, ...items]);
    updateRequest(selected.id, { operationalTaskId: built.task.id, operationalTaskType: built.type }, ar ? "إنشاء مهمة تشغيلية مرتبطة" : "Linked operational task created");
    setNotice(ar
      ? "تم إنشاء مهمة مرتبطة بالطلب والغرفة في قائمة القسم. تحديث الحالة يظل من شاشة القسم المختص."
      : "A room-linked task was created in the owning department queue. Its lifecycle remains managed by that department.");
  };
  const changeStatus = (to: GuestServiceStatus) => {
    if (!selected || !canTransitionGuestService(selected.status, to)) return;
    if (to === "completed" && !canCompleteGuestService(selected, evidence)) { setNotice(ar ? "سجّل دليل إتمام أو وصف الإجراء (8 أحرف على الأقل)." : "Record completion evidence or work performed (at least 8 characters)."); return; }
    if (to === "declined" && !canDeclineGuestService(selected, reason)) { setNotice(ar ? "سبب الرفض مطلوب (8 أحرف على الأقل)." : "A decline reason is required (at least 8 characters)."); return; }
    if (to === "waitingForGuest" && reason.trim().length < 8) { setNotice(ar ? "اكتب ما يحتاجه الفريق من النزيل." : "Explain what is needed from the guest."); return; }
    updateRequest(selected.id, { status: to, ...(to === "completed" ? { completionEvidence: evidence.trim() } : {}) }, labels[to][ar ? "ar" : "en"], "guest");
    setReason(""); setEvidence(""); setNotice(ar ? "تم تحديث الطلب في المعاينة المحلية." : "Request updated in local preview.");
  };
  const approveAndPostServiceCharge = () => {
    if (!selected || !canManage || !activeEmployeeId || selected.status !== "completed" || selected.priceType === "complimentary") return;
    const folio = folios.find((item) => item.propertyId === propertyId && item.reservationId === selected.reservationRef);
    if (!folio) {
      setNotice(ar ? "لا يوجد ملف مالي مطابق للحجز والفندق؛ لم يتم إنشاء أي بند." : "No folio matches this reservation and property; no charge was created.");
      return;
    }
    const amountPiasters = parseMoneyToMinorUnits(serviceChargeAmount, folio.currency);
    if (amountPiasters === null || amountPiasters <= 0 || serviceChargeReason.trim().length < 8) {
      setNotice(ar ? "أدخل سعرًا صالحًا وسبب اعتماد لا يقل عن 8 أحرف." : "Enter a valid price and an approval reason of at least 8 characters.");
      return;
    }
    const result = buildGuestServiceChargeDraft({ folio, request: selected, priceApproved: true, approvedPricePiasters: amountPiasters });
    if (!result.ok) {
      const messages = {
        folio_mismatch: ar ? "الحجز والعقار لا يطابقان الملف المالي." : "Reservation and property do not match the folio.",
        service_not_fulfilled: ar ? "يجب إتمام الخدمة أولًا." : "The service must be completed first.",
        service_not_chargeable: ar ? "الخدمة مجانية ولا يجوز ترحيل مبلغ لها." : "Complimentary services cannot be charged.",
        price_not_approved: ar ? "اعتماد السعر مطلوب." : "Explicit price approval is required.",
        invalid_price: ar ? "السعر غير صالح." : "Approved price is invalid.",
        duplicate_source: ar ? "تم ترحيل بند هذه الخدمة بالفعل." : "This service has already been charged to the folio.",
        stay_not_eligible: ar ? "الإقامة غير مؤهلة لهذا الترحيل." : "Stay is not eligible for this posting.",
        unit_not_assigned: ar ? "لا توجد وحدة إقامة صالحة مرتبطة بالحجز." : "No valid accommodation unit is linked to the reservation.",
        invalid_night_date: ar ? "تاريخ الخدمة غير صالح." : "Service date is invalid.",
        rate_not_published: ar ? "خطة السعر غير منشورة." : "Rate plan is not published.",
        invalid_rate: ar ? "قيمة السعر غير صالحة." : "Rate amount is invalid.",
      };
      setNotice(messages[result.reason]);
      return;
    }
    const charge = { ...result.charge, source: result.charge.source + " — " + serviceChargeReason.trim() };
    setFolios((items) => items.map((item) => item.id === folio.id ? { ...item, charges: [...item.charges, charge], events: [...item.events, { id: createFolioEventId(item), at: new Date().toISOString(), action: "Guest service price approved and charged in preview", reason: serviceChargeReason.trim() }] } : item));
    setServiceChargeAmount(""); setServiceChargeReason("");
    setNotice(ar ? "تم إنشاء بند الخدمة في الفاتورة التجريبية بعد إدخال السعر وسبب الاعتماد. لا يوجد ترحيل محاسبي دائم." : "The service charge was added to the preview folio after explicit price and reason approval. No durable accounting posting occurred.");
  };
  const createGuestRequest = () => {
    if (!guestPortalVerified || !guestStay) return;
    const service = GUEST_SERVICE_CATALOG.find((item) => item.id === serviceId);
    if (!service) return;
    const next: GuestServiceRequest = {
      id: (() => { const scope = propertyId.trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "property"; let sequence = propertyRequests.length + 46; let candidate = "GS-" + scope + "-" + String(sequence).padStart(3, "0"); while (requests.some((item) => item.id === candidate)) candidate = "GS-" + scope + "-" + String(++sequence).padStart(3, "0"); return candidate; })(),
      propertyId, reservationRef: guestStay.reservationRef, guestName: guestStay.guestName, roomLabel: guestStay.roomLabel,
      service: service.label[ar ? "ar" : "en"], priceType: service.priceType, department: service.department, priority: "normal", status: "submitted",
      channel: "guestPortal", minutesOpen: 0, guestNote: guestNote.trim(),
      events: [{ id: "E1", at: new Date().toLocaleTimeString(), actor: "Guest portal", action: ar ? "تم إرسال الطلب" : "Request submitted", visibility: "guest" }],
    };
    setRequests((items) => [next, ...items]); setSelectedId(next.id); setGuestNote("");
    setNotice(ar ? "تم إرسال الطلب في المعاينة فقط؛ لم يصل إلى الفندق فعليًا." : "Request submitted in preview only; it was not sent to the hotel.");
  };
  const submitGuestComplaint = (input: { summary: string; description: string; severity: ComplaintSeverity }) => {
    if (!guestPortalVerified || !guestStay || input.summary.trim().length<3 || input.description.trim().length<8) return;
    const scope = propertyId.trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "property";
    let sequence = propertyComplaints.length + 15;
    let id = "GC-" + scope + "-" + String(sequence).padStart(3, "0");
    while (complaints.some((item) => item.id === id)) id = "GC-" + scope + "-" + String(++sequence).padStart(3, "0");
    const item: GuestComplaint = { id, propertyId, reservationRef: guestStay.reservationRef, guestName: guestStay.guestName, category: "Guest-reported concern", summary: input.summary.trim(), description: input.description.trim(), severity: input.severity, status: "received", department: "Guest Relations", owner: "", createdBy: "guest", escalated: false, guestAcknowledged: false, minutesOpen: 0, events: [{ id: id + "-E1", at: new Date().toLocaleTimeString(), actor: "Guest portal", action: ar ? "تم استلام الشكوى" : "Complaint received", visibility: "guest" }] };
    setComplaints((items) => [item, ...items]); setNotice(ar ? "تم تسجيل الشكوى في المعاينة المحلية." : "Complaint recorded in local preview.");
  };
  const acknowledgeGuestComplaint = (id: string) => { if(!guestPortalVerified||!guestStay)return;setComplaints((items) => items.map((item) => item.id === id && item.propertyId === propertyId && item.reservationRef===guestStay.reservationRef && item.status==="resolved" && !item.guestAcknowledged ? { ...item, guestAcknowledged: true, events: [...item.events, { id: id + "-E" + (item.events.length + 1), at: new Date().toLocaleTimeString(), actor: "Guest", action: ar ? "أقر النزيل باستلام الحل" : "Guest acknowledged the resolution", visibility: "guest" }] } : item)); };
  const cancelGuestRequest=(id:string)=>{if(!guestPortalVerified||!guestStay)return;setRequests(items=>items.map(item=>item.id===id&&item.propertyId===propertyId&&item.reservationRef===guestStay.reservationRef&&canGuestCancelGuestService(item.status)?{...item,status:"cancelled",events:[...item.events,{id:crypto.randomUUID(),at:new Date().toISOString(),actor:"Guest portal",action:ar?"ألغى النزيل الطلب":"Guest cancelled request",visibility:"guest"}]}:item));};
  if (!allowed) return <div className="panel p-6"><PermissionDenied /></div>;
  if (workspace === "guest") return <div className="space-y-4"><GuestPortal ar={ar} stay={guestStay} requests={propertyRequests.filter((item) => item.reservationRef === guestStay?.reservationRef)} serviceId={serviceId} setServiceId={setServiceId} guestNote={guestNote} setGuestNote={setGuestNote} createRequest={createGuestRequest} cancelRequest={cancelGuestRequest} notice={notice} complaints={propertyComplaints.filter((item) => item.reservationRef === guestStay?.reservationRef)} verified={guestPortalVerified} onVerify={() => setGuestPortalVerified(true)} onCreateComplaint={submitGuestComplaint} onAcknowledgeComplaint={acknowledgeGuestComplaint} /><GuestTransferPanel key={propertyId} verified={guestPortalVerified}/></div>;
  return <div className="space-y-5">
    <PageHeader crumb={ar ? "تشغيل العقار" : "Property operations"} title={ar ? "خدمات وطلبات النزلاء" : "Guest services & requests"} subtitle={ar ? "صندوق موحد للطلبات، الإسناد، متابعة زمن الاستجابة والتواصل مع النزيل." : "Unified request inbox, assignment, response targets and guest-safe updates."} meta={<Badge variant="outline">{ar ? "معاينة محلية" : "Local preview"}</Badge>} />
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">{ar ? "بيانات تجريبية محلية. لا توجد رسائل فعلية أو إشعارات أو مزامنة مع الحجوزات والأقسام أو حفظ دائم. الصلاحيات المعروضة ليست تفويضًا من الخادم." : "Local sample data only. No live messages, notifications, reservation/department sync or persistence. Preview roles are not server authorization."}</div>
    <div className="grid gap-3 sm:grid-cols-3">
      <Metric icon={BellRing} label={ar ? "طلبات مفتوحة" : "Open requests"} value={String(openCount)} />
      <Metric icon={Clock3} label={ar ? "طلبات بلا هدف استجابة معتمد" : "Requests without an approved SLA"} value={String(slaUnconfiguredCount)} warning={slaUnconfiguredCount > 0} />
      <Metric icon={CheckCircle2} label={ar ? "مكتملة" : "Completed"} value={String(propertyRequests.filter((item) => item.status === "completed").length)} />
    </div>
    <Tabs value={view} onValueChange={(value) => setView(value as View)}>
      <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1"><TabsTrigger value="inbox">{ar ? "صندوق الفريق" : "Team inbox"}</TabsTrigger><TabsTrigger value="guest">{ar ? "معاينة بوابة النزيل" : "Guest portal preview"}</TabsTrigger><TabsTrigger value="complaints">{ar ? "الشكاوى واستعادة الخدمة" : "Complaints & recovery"}</TabsTrigger>{canViewLostFound&&previewRole!=="housekeepingManager"&&<TabsTrigger value="transfers">{ar?"طلبات النقل":"Transfer requests"}</TabsTrigger>}{canViewLostFound&&previewRole!=="housekeepingManager"&&<TabsTrigger value="arrivalDeparture">{ar?"الوصول والمغادرة":"Arrival & departure"}</TabsTrigger>}{canViewLostFound&&<TabsTrigger value="lostFound">{ar?"المفقودات":"Lost & found"}</TabsTrigger>}{canManageFnb && <TabsTrigger value="fnb">{ar ? "الأغذية والمشروبات" : "Food & Beverage"}</TabsTrigger>}{canManageGroupExperience(previewRole)&&<TabsTrigger value="events">{ar?"الفعاليات والمؤتمرات":"Events & conferences"}</TabsTrigger>}{canViewGroupExperience(previewRole) && <TabsTrigger value="groupExperience">{ar ? "تجربة المجموعات" : "Group experience"}</TabsTrigger>}</TabsList>
      {canManageGroupExperience(previewRole)&&<TabsContent value="events"><EventBookingPanel key={propertyId}/></TabsContent>}
      <TabsContent value="inbox" className="space-y-4">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,.9fr)]">
          <section className="rounded-xl border bg-card p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{ar ? "قائمة الطلبات" : "Request queue"}</h2><p className="text-xs text-muted-foreground">{ar ? "طلبات حسب الفندق والقسم والحالة." : "Requests scoped to the selected property and department."} · {property?.name[locale] ?? propertyId}</p></div><div className="relative w-full sm:w-56"><Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={ar ? "بحث بالطلب أو النزيل..." : "Search requests or guests..."} className="ps-9"/></div></div>
            <div className="mt-4 flex flex-wrap gap-2">{(["all", "submitted", "acknowledged", "inProgress", "waitingForGuest", "completed"] as const).map((value) => <Button key={value} size="sm" variant={filter === value ? "default" : "outline"} onClick={() => setFilter(value)}>{value === "all" ? (ar ? "الكل" : "All") : labels[value][ar ? "ar" : "en"]}</Button>)}</div>
            <div className="mt-4 space-y-2">{visible.map((item) => { const sla = guestServiceSlaState(item); return <button key={item.id} onClick={() => setSelectedId(item.id)} className={`w-full rounded-lg border p-3 text-start transition hover:bg-muted/50 ${selectedId === item.id ? "border-primary bg-primary/5" : ""}`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{item.service}</span><Badge variant={sla === "overdue" ? "destructive" : sla === "dueSoon" ? "secondary" : "outline"}>{sla === "unconfigured" ? (ar ? "الهدف غير معتمد" : "SLA not configured") : sla === "overdue" ? (ar ? "متأخر" : "Overdue") : sla === "dueSoon" ? (ar ? "قريب الاستحقاق" : "Due soon") : (ar ? "ضمن الهدف" : "On track")}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{item.id} · {item.guestName} · {ar ? "غرفة" : "Room"} {item.roomLabel} · {deptLabel(item.department, ar)}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="text-xs">{labels[item.status][ar ? "ar" : "en"]}</span><span className="text-xs text-muted-foreground">{item.assignee ?? (ar ? "غير مسند" : "Unassigned")}</span></div></button>; })}{visible.length === 0 && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد طلبات مطابقة." : "No matching requests."}</p>}</div>
          </section>
          <section className="rounded-xl border bg-card p-4 md:p-5">
            {!selected ? <p className="text-sm text-muted-foreground">{ar ? "اختر طلبًا لعرض التفاصيل." : "Select a request to view details."}</p> : <div className="space-y-4">
              <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{selected.id} · {selected.reservationRef}</p><h2 className="mt-1 text-lg font-semibold">{selected.service}</h2><p className="text-sm text-muted-foreground">{selected.guestName} · {ar ? "غرفة" : "Room"} {selected.roomLabel}</p></div><Badge variant="outline">{labels[selected.status][ar ? "ar" : "en"]}</Badge></div>
              <div className="grid grid-cols-2 gap-2 text-sm"><div className="rounded-lg bg-muted/50 p-3"><p className="text-xs text-muted-foreground">{ar ? "القسم المسؤول" : "Responsible team"}</p><p className="mt-1 font-medium">{deptLabel(selected.department, ar)}</p></div><div className="rounded-lg bg-muted/50 p-3"><p className="text-xs text-muted-foreground">{ar ? "قناة الاستقبال" : "Intake channel"}</p><p className="mt-1 font-medium">{selected.channel === "guestPortal" ? (ar ? "بوابة النزيل" : "Guest portal") : selected.channel === "frontDesk" ? (ar ? "الاستقبال" : "Front desk") : (ar ? "الهاتف" : "Phone")}</p></div><div className="col-span-2 rounded-lg border p-3"><p className="text-xs text-muted-foreground">{ar ? "المعالجة المالية" : "Billing classification"}</p><p className="mt-1 font-medium">{selected.priceType === "complimentary" ? (ar ? "مجانية" : "Complimentary") : selected.priceType === "requestOnly" ? (ar ? "طلب يحتاج تسعيرًا واعتمادًا" : "Request-only · requires explicit pricing approval") : (ar ? "السعر يحتاج تأكيدًا قبل الترحيل" : "Price confirmation required before posting")}</p></div><div className="col-span-2 rounded-lg border p-3"><p className="text-xs text-muted-foreground">{ar ? "حالة الربط بملف النزيل" : "Guest folio linkage"}</p><p className="mt-1 font-medium">{selectedFolioLinkState === "no_folio" ? (ar ? "لا يوجد ملف مالي مطابق للحجز والعقار" : "No folio matches this property and reservation") : selectedFolioLinkState === "not_completed" ? (ar ? "بانتظار إتمام الخدمة" : "Awaiting service completion") : selectedFolioLinkState === "no_charge" ? (ar ? "خدمة مجانية — لا تُنشئ بندًا ماليًا" : "Complimentary — no charge is created") : selectedFolioLinkState === "posted" ? (ar ? "تم ترحيل بند الخدمة في المعاينة" : "Service charge posted in preview") : (ar ? "تحتاج اعتماد سعر صريح قبل الترحيل" : "Explicit price approval required before posting")}</p></div></div>
              {selected.guestNote && <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{ar ? "رسالة النزيل" : "Guest message"}</p><p className="mt-1 text-sm">{selected.guestNote}</p></div>}
              {selected.status === "completed" && selected.priceType !== "complimentary" && selectedFolioLinkState === "price_approval_required" && canManage && <div className="rounded-lg border border-amber-500/40 p-3 space-y-2"><p className="text-sm font-medium">{ar ? "اعتماد سعر خدمة النزيل" : "Approve guest-service price"}</p><p className="text-xs text-muted-foreground">{ar ? "لا يتم إضافة أي مبلغ تلقائيًا. أدخل السعر المعتمد وسبب القرار؛ سيتم إنشاء بند واحد مرتبط بمرجع الطلب." : "No amount is added automatically. Enter the approved price and decision reason; one charge linked to this request will be created."}</p><div className="grid gap-2 sm:grid-cols-2"><div><label className="mb-1 block text-xs">{ar ? "السعر" : "Price"}</label><Input inputMode="decimal" value={serviceChargeAmount} onChange={(event) => setServiceChargeAmount(event.target.value)} /></div><div><label className="mb-1 block text-xs">{ar ? "سبب اعتماد السعر" : "Price approval reason"}</label><Input value={serviceChargeReason} onChange={(event) => setServiceChargeReason(event.target.value)} /></div></div><Button size="sm" onClick={approveAndPostServiceCharge} disabled={!activeEmployeeId || !serviceChargeAmount.trim() || serviceChargeReason.trim().length < 8}>{ar ? "اعتماد وإضافة للفاتورة التجريبية" : "Approve & add to preview folio"}</Button></div>}
              <div className="space-y-2"><label className="text-sm font-medium">{ar ? "المسؤول" : "Assignee"}</label><select value={selected.assigneeEmployeeId ?? ""} disabled={!canManage || ["completed", "declined", "cancelled"].includes(selected.status)} onChange={(event) => { const employee = assignableStaff.find((item) => item.employeeId === event.target.value); updateRequest(selected.id, { assigneeEmployeeId: employee?.employeeId, assignee: employee?.name[ar ? "ar" : "en"] }, ar ? "تم إسناد الطلب لموظف نشط" : "Request assigned to active employee"); }} className="h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">{ar ? "غير مسند" : "Unassigned"}</option>{assignableStaff.map((employee) => <option key={employee.employeeId} value={employee.employeeId}>{employee.name[ar ? "ar" : "en"]}</option>)}</select>{selected.assignee && !selected.assigneeEmployeeId && <p className="text-xs text-amber-600">{ar ? "الإسناد القديم نصّي وغير مربوط بحساب موظف؛ راجعه وأعد إسناده." : "Legacy text assignment is not linked to an employee account; review and reassign it."}</p> }</div>
              <div className="space-y-2"><label className="text-sm font-medium">{ar ? "سبب الإجراء / المطلوب من النزيل" : "Action reason / information needed"}</label><Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder={ar ? "اكتب سبب التأجيل أو الرفض أو ما يحتاجه الفريق..." : "Explain delay, decline or what the team needs..."} rows={2}/></div>
              <div className="space-y-2"><label className="text-sm font-medium">{ar ? "دليل الإتمام / الإجراء المنفذ" : "Completion evidence / work performed"}</label><Textarea value={evidence} onChange={(event) => setEvidence(event.target.value)} placeholder={ar ? "وصف ما تم تنفيذه (مطلوب قبل الإغلاق)..." : "Describe the work completed (required before closing)..."} rows={2}/></div>
              <div className="flex flex-wrap items-center gap-2">{["housekeeping", "maintenance"].includes(selected.department) && <Button size="sm" variant="outline" disabled={!canManage || Boolean(selected.operationalTaskId)} onClick={createLinkedOperationalTask}>{selected.operationalTaskId ? (ar ? "تم ربط المهمة" : "Operational task linked") : (ar ? "إنشاء مهمة للقسم المختص" : "Create department task")}</Button>}{selected.operationalTaskId && <Badge variant="outline">{selected.operationalTaskType === "housekeeping" ? (ar ? "مهمة تدبير" : "Housekeeping task") : (ar ? "أمر صيانة" : "Maintenance work order")} · {selected.operationalTaskId}</Badge>}</div>
              <div className="flex flex-wrap gap-2">{canEscalateGuestService(selected) && <Button size="sm" variant="destructive" onClick={() => { updateRequest(selected.id, { escalatedAt: new Date().toISOString() }, ar ? "تم التصعيد للمشرف" : "Escalated to supervisor"); setNotice(ar ? "تم تصعيد الطلب في المعاينة." : "Request escalated in preview."); }}><Clock3 className="me-1 h-4 w-4"/>{ar ? "تصعيد للمشرف" : "Escalate to supervisor"}</Button>}{canTransitionGuestService(selected.status, "acknowledged") && <Button size="sm" onClick={() => changeStatus("acknowledged")}>{ar ? "تأكيد الاستلام" : "Acknowledge"}</Button>}{canTransitionGuestService(selected.status, "inProgress") && <Button size="sm" onClick={() => changeStatus("inProgress")}>{ar ? "بدء التنفيذ" : "Start work"}</Button>}{canTransitionGuestService(selected.status, "waitingForGuest") && <Button size="sm" variant="outline" onClick={() => changeStatus("waitingForGuest")}>{ar ? "انتظار رد النزيل" : "Wait for guest"}</Button>}{canTransitionGuestService(selected.status, "completed") && <Button size="sm" onClick={() => changeStatus("completed")}><CheckCircle2 className="me-1 h-4 w-4"/>{ar ? "إتمام الطلب" : "Complete"}</Button>}{canTransitionGuestService(selected.status, "declined") && <Button size="sm" variant="destructive" onClick={() => changeStatus("declined")}>{ar ? "رفض مع السبب" : "Decline with reason"}</Button>}</div>
              <div className="space-y-2"><label className="text-sm font-medium">{ar ? "ملاحظة داخلية (لا تظهر للنزيل)" : "Internal note (not visible to guest)"}</label><div className="flex gap-2"><Input value={internalNote} onChange={(event) => setInternalNote(event.target.value)} placeholder={ar ? "ملاحظة للفريق..." : "Team-only note..."}/><Button size="icon" variant="outline" disabled={!internalNote.trim()} onClick={() => { updateRequest(selected.id, { internalNote: internalNote.trim() }, ar ? "إضافة ملاحظة داخلية" : "Internal note added"); setInternalNote(""); }}><Send className="h-4 w-4"/></Button></div></div>
              <div><h3 className="mb-2 text-sm font-semibold">{ar ? "سجل النشاط" : "Activity history"}</h3><div className="space-y-2">{selected.events.slice().reverse().map((event) => <div key={event.id} className="flex gap-2 text-xs"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary"/><div><p>{event.action}</p><p className="text-muted-foreground">{event.at} · {event.actor} · {event.visibility === "guest" ? (ar ? "مرئي للنزيل" : "Guest-visible") : (ar ? "داخلي" : "Internal")}</p></div></div>)}</div></div>
            </div>}
          </section>
        </div>
      </TabsContent>
      <TabsContent value="guest"><GuestPortal ar={ar} stay={guestStay} requests={propertyRequests.filter((item) => item.reservationRef === guestStay?.reservationRef)} serviceId={serviceId} setServiceId={setServiceId} guestNote={guestNote} setGuestNote={setGuestNote} createRequest={createGuestRequest} cancelRequest={cancelGuestRequest} notice={notice} complaints={propertyComplaints.filter((item) => item.reservationRef === guestStay?.reservationRef)} verified={guestPortalVerified} onVerify={() => setGuestPortalVerified(true)} onCreateComplaint={submitGuestComplaint} onAcknowledgeComplaint={acknowledgeGuestComplaint}/></TabsContent>
      {canViewLostFound&&previewRole!=="housekeepingManager"&&<TabsContent value="transfers"><TransferRequestPanel key={propertyId}/></TabsContent>}{canViewLostFound&&previewRole!=="housekeepingManager"&&<TabsContent value="arrivalDeparture"><ArrivalDeparturePanel key={propertyId}/></TabsContent>}{canViewLostFound&&<TabsContent value="lostFound"><LostFoundPanel key={propertyId}/></TabsContent>}
      <TabsContent value="complaints"><GuestComplaintsPanel ar={ar} previewRole={previewRole} propertyId={propertyId} cases={complaints} setCases={setComplaints}/></TabsContent>
      {canViewGroupExperience(previewRole) && <TabsContent value="groupExperience"><GroupExperiencePanel key={propertyId} ar={ar} /></TabsContent>}
      {canManageFnb && <TabsContent value="fnb"><FoodBeveragePreview key={propertyId} locale={locale} propertyId={propertyId} currency={property?.currency ?? ""} actorId={activeActor?.employeeId??""} enabled={canManageFnb && Boolean(property?.currency)} stays={eligibleFnbStays} folios={folios} setFolios={setFolios} /></TabsContent>}
    </Tabs>
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-sm">{notice}</p>}
  </div>;
}
function GuestPortal({ ar, stay, requests, serviceId, setServiceId, guestNote, setGuestNote, createRequest, cancelRequest, notice, complaints, verified, onVerify, onCreateComplaint, onAcknowledgeComplaint }: {
  ar: boolean; stay:GuestStayContext|null; requests: GuestServiceRequest[]; serviceId: string; setServiceId: (value: string) => void;
  guestNote: string; setGuestNote: (value: string) => void; createRequest: () => void; cancelRequest: (id: string) => void;
  notice: string; complaints: GuestComplaint[]; verified: boolean; onVerify: () => void;
  onCreateComplaint: (input: { summary: string; description: string; severity: ComplaintSeverity }) => void;
  onAcknowledgeComplaint: (id: string) => void;
}) {
  const [complaintSummary, setComplaintSummary] = useState("");
  const [complaintDescription, setComplaintDescription] = useState("");
  const [complaintSeverity, setComplaintSeverity] = useState<ComplaintSeverity>("moderate");
  const submitComplaint = () => {
    if (complaintSummary.trim().length < 3 || complaintDescription.trim().length < 8) return;
    onCreateComplaint({ summary: complaintSummary, description: complaintDescription, severity: complaintSeverity });
    setComplaintSummary(""); setComplaintDescription("");
  };
  if(!stay)return <div className="panel p-6 text-sm text-muted-foreground">{ar?"لا توجد إقامة تجريبية لهذا الفندق.":"No sample stay is available at this property."}</div>;
  if (!verified) return <div className="mx-auto max-w-xl rounded-2xl border bg-card p-6 md:p-8"><p className="text-xs uppercase tracking-wider text-muted-foreground">{ar ? "بوابة النزيل" : "Guest portal"}</p><h2 className="mt-2 text-2xl font-semibold">{ar ? "تحقق من الإقامة" : "Verify your stay"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "في النسخة الفعلية سيتم التحقق من الحجز ورمز لمرة واحدة قبل إظهار أي بيانات. هنا نفتح إقامة تجريبية فقط لعرض رحلة الاستخدام." : "The real product will verify the reservation and a one-time code before showing stay data. This preview opens a sample stay only."}</p><div className="mt-5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">{ar ? "لا توجد مصادقة أو تحقق فعلي في هذه المعاينة. لا تستخدم بيانات حجز حقيقية." : "No real authentication or verification occurs in this preview. Do not enter real booking details."}</div><Button className="mt-5 w-full" onClick={onVerify}>{ar ? "فتح إقامة تجريبية" : "Open sample stay preview"}</Button></div>;
  const complaintStatus = (status: GuestComplaint["status"]) => ({
    received: ar ? "مستلمة" : "Received", triaged: ar ? "قيد الفرز" : "Triaged", assigned: ar ? "مسندة" : "Assigned",
    investigating: ar ? "قيد المراجعة" : "Investigating", awaitingInformation: ar ? "بانتظار معلومات" : "Awaiting information",
    actionInProgress: ar ? "جارٍ تنفيذ الإجراء" : "Action in progress", pendingGuestResponse: ar ? "بانتظار ردك" : "Waiting for your response",
    resolved: ar ? "تم الحل — بانتظار إقرارك" : "Resolved — awaiting your acknowledgement", closed: ar ? "مغلقة" : "Closed", reopened: ar ? "أعيد فتحها" : "Reopened",
  })[status];
  return <div className="space-y-4">
    <div className="rounded-2xl border bg-card p-5 md:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-wider text-muted-foreground">{ar ? "مساحة النزيل" : "Guest space"}</p><h2 className="mt-2 text-2xl font-semibold">{ar ? "أهلًا بك في إقامتك" : "Welcome to your stay"}</h2><p className="mt-2 text-sm text-muted-foreground">{ar ? "بوابة تجريبية تعرض الخدمات والطلبات والشكاوى المرتبطة بإقامة واحدة." : "Preview portal for services, requests and complaints linked to one stay."}</p></div><Badge variant="outline">{ar ? "إقامة تجريبية — تحقق محاكى" : "Sample stay — simulated verification"}</Badge></div><div className="mt-5 grid gap-3 sm:grid-cols-3"><Info label={ar ? "النزيل" : "Guest"} value={stay.guestName}/><Info label={ar ? "رقم الحجز" : "Booking reference"} value={stay.reservationRef}/><Info label={ar ? "الغرفة" : "Room"} value={stay.roomLabel}/></div></div>
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border bg-card p-4 md:p-5"><h3 className="font-semibold">{ar ? "الخدمات المتاحة" : "Available services"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "الخدمة المجانية أو الطلبية أو الخاضعة للتأكيد موضحة قبل الإرسال." : "Complimentary, request-only and subject-to-confirmation services are identified."}</p><div className="mt-4 space-y-2">{GUEST_SERVICE_CATALOG.map((item) => <button key={item.id} onClick={() => setServiceId(item.id)} className={`w-full rounded-lg border p-3 text-start ${serviceId === item.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}><div className="flex items-center justify-between gap-2"><span className="font-medium text-sm">{item.label[ar ? "ar" : "en"]}</span><Badge variant="outline">{item.priceType === "complimentary" ? (ar ? "مجانية" : "Complimentary") : item.priceType === "requestOnly" ? (ar ? "طلب فقط" : "Request only") : (ar ? "تأكيد مطلوب" : "Subject to confirmation")}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{deptLabel(item.department, ar)}</p></button>)}</div><div className="mt-4 space-y-2"><label className="text-sm font-medium">{ar ? "تفاصيل إضافية" : "Additional details"}</label><Textarea value={guestNote} onChange={(event) => setGuestNote(event.target.value)} rows={3} placeholder={ar ? "اكتب طلبك أو أي تفاصيل تساعد الفريق..." : "Add details to help the team..."}/><Button className="w-full" onClick={createRequest}><Plus className="me-1 h-4 w-4"/>{ar ? "إرسال الطلب" : "Submit request"}</Button></div></section>
      <section className="rounded-xl border bg-card p-4 md:p-5"><h3 className="font-semibold">{ar ? "طلباتي" : "My requests"}</h3><p className="mt-1 text-xs text-muted-foreground">{ar ? "الحالة والتحديثات الظاهرة للنزيل فقط." : "Only guest-visible status and updates are shown."}</p><div className="mt-4 space-y-3">{requests.length ? requests.map((item) => <article key={item.id} className="rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><span className="font-medium text-sm">{item.service}</span><Badge variant={item.status === "completed" ? "default" : "outline"}>{labels[item.status][ar ? "ar" : "en"]}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{item.id} · {item.events.filter((event) => event.visibility === "guest").at(-1)?.at}</p><div className="mt-3 space-y-2">{item.events.filter((event) => event.visibility === "guest").map((event) => <p key={event.id} className="text-xs">{event.action} <span className="text-muted-foreground">· {event.at}</span></p>)}{canGuestCancelGuestService(item.status) && <Button size="sm" variant="outline" className="mt-2" onClick={() => cancelRequest(item.id)}>{ar ? "إلغاء الطلب" : "Cancel request"}</Button>}</div></article>) : <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لم ترسل أي طلبات بعد." : "You have not submitted any requests yet."}</p>}</div></section>
    </div>
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-xl border bg-card p-4"><h3 className="font-semibold">{ar ? "تقديم شكوى أو ملاحظة" : "Report a concern"}</h3><Input value={complaintSummary} onChange={(event) => setComplaintSummary(event.target.value)} placeholder={ar ? "ملخص الشكوى" : "Complaint summary"}/><Textarea value={complaintDescription} onChange={(event) => setComplaintDescription(event.target.value)} rows={3} placeholder={ar ? "اشرح ما حدث وما الذي تتوقعه..." : "Describe what happened and what outcome you expect..."}/><select className="h-9 rounded-md border bg-background px-3 text-sm" value={complaintSeverity} onChange={(event) => setComplaintSeverity(event.target.value as ComplaintSeverity)}><option value="low">{ar ? "منخفض" : "Low"}</option><option value="moderate">{ar ? "متوسط" : "Moderate"}</option><option value="high">{ar ? "مرتفع" : "High"}</option><option value="critical">{ar ? "حرج" : "Critical"}</option></select><Button onClick={submitComplaint} disabled={complaintSummary.trim().length < 3 || complaintDescription.trim().length < 8}>{ar ? "إرسال الشكوى" : "Submit complaint"}</Button></div>
      <div className="space-y-3 rounded-xl border bg-card p-4"><h3 className="font-semibold">{ar ? "شكاواي" : "My complaints"}</h3>{complaints.length ? complaints.map((item) => <article key={item.id} className="rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-medium">{item.summary}</span><Badge variant="outline">{complaintStatus(item.status)}</Badge></div><p className="mt-1 text-xs text-muted-foreground">{item.id} · {item.category}</p><div className="mt-2 space-y-1">{item.events.filter((event) => event.visibility === "guest").map((event) => <p key={event.id} className="text-xs">{event.action} · {event.at}</p>)}</div>{item.status === "resolved" && !item.guestAcknowledged && <Button size="sm" variant="outline" className="mt-2" onClick={() => onAcknowledgeComplaint(item.id)}>{ar ? "تأكيد استلام الحل" : "Acknowledge resolution"}</Button>}{item.guestAcknowledged && <p className="mt-2 text-xs text-muted-foreground">{ar ? "تم تسجيل إقرارك" : "Your acknowledgement is recorded"}</p>}</article>) : <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{ar ? "لا توجد شكاوى بعد." : "No complaints yet."}</p>}</div>
    </section>
    {notice && <p role="status" className="rounded-lg border bg-muted/50 p-3 text-sm">{notice}</p>}
    <p className="text-xs text-muted-foreground">{ar ? "تنبيه: هذه معاينة محلية وليست بوابة حقيقية. لا تدخل بيانات حجز أو معلومات شخصية فعلية." : "Preview only, not a live portal. Do not enter real booking or personal information."}</p>
  </div>;
}

function Metric({ icon: Icon, label, value, warning = false }: { icon: typeof BellRing; label: string; value: string; warning?: boolean }) { return <div className="rounded-xl border bg-card p-4"><div className="flex justify-between text-xs text-muted-foreground"><span>{label}</span><Icon className={`h-4 w-4 ${warning ? "text-destructive" : ""}`}/></div><div className="mt-3 text-2xl font-semibold">{value}</div></div>; }
function Info({ label, value }: { label: string; value: string }) { return <div className="rounded-lg bg-muted/50 p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-medium">{value}</p></div>; }
