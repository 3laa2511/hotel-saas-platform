import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BadgePercent, CalendarRange, CircleAlert, ClipboardCheck, History, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { RateCalendarPanel } from "@/components/property/rate-calendar-panel";
import { PermissionDenied } from "@/components/states";
import { moduleHead } from "@/config/head";
import { sampleRoomTypes } from "@/fixtures/property-catalog";
import { canPublishRatePlan, canSubmitRatePlan, canEditRatePlan, calculateRatePlanQuote, evaluateRateRestrictions, sampleRatePlan, validateRatePlan, type RatePlanDraft, type RatePlanStatus } from "@/fixtures/revenue-management";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useRatePlanPreview } from "@/providers/rate-plan-preview-provider";
import { PropertyChargePolicyPanel } from "@/components/property/property-charge-policy-panel";
import { formatMinorUnits, formatMinorUnitsAsInput, parseMoneyToMinorUnits } from "@/fixtures/money";

export const Route = createFileRoute("/revenue-management")({ head: () => moduleHead("revenueManagement"), component: RevenueManagementPage });

function RevenueManagementPage() {
  const { locale } = usePreferences();
  const { canAccess, previewRole, property, propertyId } = useWorkspace();
  const ar = locale === "ar";
  const { ratePlans: allRatePlans, setRatePlans: setAllRatePlans } = useRatePlanPreview();
  const plans = useMemo(() => allRatePlans.filter((plan) => plan.propertyId === propertyId), [allRatePlans, propertyId]);
  const setPlans = useCallback((update: React.SetStateAction<RatePlanDraft[]>) => {
    setAllRatePlans((current) => {
      const scoped = current.filter((plan) => plan.propertyId === propertyId);
      const next = typeof update === "function" ? update(scoped) : update;
      return [...current.filter((plan) => plan.propertyId !== propertyId), ...next];
    });
  }, [propertyId, setAllRatePlans]);
  const [selectedId, setSelectedId] = useState(sampleRatePlan.id);
  const [name, setName] = useState(sampleRatePlan.name);
  const [mealPlanId,setMealPlanId] = useState<NonNullable<RatePlanDraft["mealPlanId"]> | "">("");
  const [quoteAdults,setQuoteAdults] = useState("2");
  const [quoteChildren,setQuoteChildren] = useState("0");
  const [roomTypeId, setRoomTypeId] = useState(sampleRatePlan.roomTypeId);
  const [validFrom, setValidFrom] = useState(sampleRatePlan.validFrom);
  const [validTo, setValidTo] = useState(sampleRatePlan.validTo);
  const [rate, setRate] = useState("");
  const [minimumNights, setMinimumNights] = useState("");
  const [maximumNights, setMaximumNights] = useState("");
  const [closedToArrival, setClosedToArrival] = useState(false);
  const [closedToDeparture, setClosedToDeparture] = useState(false);
  const [stopSell, setStopSell] = useState(false);
  const [refundable, setRefundable] = useState("unset");
  const [cancellationHours, setCancellationHours] = useState("");
  const [deposit, setDeposit] = useState("");
  const [arrivalTest, setArrivalTest] = useState("2026-12-10");
  const [departureTest, setDepartureTest] = useState("2026-12-12");
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>(["Pilot rate plan draft created locally"]);
  useEffect(() => {
    const next = plans[0] ?? { ...sampleRatePlan, propertyId, currency: property?.currency ?? "", id: "RATE-" + propertyId + "-001" };
    if (plans.length === 0) setPlans([next]);
    setSelectedId(next.id); setName(next.name); setMealPlanId(next.mealPlanId ?? ""); setRoomTypeId(next.roomTypeId);
    setValidFrom(next.validFrom); setValidTo(next.validTo);
    setRate(next.baseRatePiasters === null ? "" : formatMinorUnitsAsInput(next.baseRatePiasters, next.currency));
    setMinimumNights(next.minimumNights === null ? "" : String(next.minimumNights));
    setMaximumNights(next.maximumNights === null ? "" : String(next.maximumNights));
    setClosedToArrival(next.closedToArrival); setClosedToDeparture(next.closedToDeparture); setStopSell(next.stopSell);
    setRefundable(next.refundable === null ? "unset" : next.refundable ? "yes" : "no");
    setCancellationHours(next.cancellationDeadlineHours === null ? "" : String(next.cancellationDeadlineHours));
    setDeposit(next.depositPiasters === null ? "" : formatMinorUnitsAsInput(next.depositPiasters, next.currency));
    setErrors([]); setHistory(["Rate plan loaded in local preview"]);
  // Reinitialize the editor only when the active property or its first plan changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId, property?.currency, plans[0]?.id]);
  const selected = plans.find((plan) => plan.id === selectedId) ?? plans[0];
  const editable = Boolean(selected && canEditRatePlan(selected, propertyId, property?.currency ?? ""));
  const quoteRoom = sampleRoomTypes.find((room) => room.id === selected?.roomTypeId);
  const quote = selected && quoteRoom && Number(quoteAdults) + Number(quoteChildren) <= quoteRoom.maxOccupancy ? calculateRatePlanQuote(selected, {arrival:arrivalTest,departure:departureTest,adults:Number(quoteAdults),children:Number(quoteChildren),baseOccupancy:quoteRoom.baseOccupancy}) : null;
  const roomTypeName = (id: string) => sampleRoomTypes.find((item) => item.id === id)?.name[locale] ?? id;
  const formatPiasters = (value: number | null, currency = selected?.currency ?? property?.currency ?? "") => value === null ? (ar ? "غير محدد" : "Not configured") : formatMinorUnits(value, currency, locale);
  const restrictionErrors = useMemo(() => selected ? evaluateRateRestrictions({ arrival: arrivalTest, departure: departureTest, stopSell: selected.stopSell, closedToArrival: selected.closedToArrival, closedToDeparture: selected.closedToDeparture, minimumNights: selected.minimumNights, maximumNights: selected.maximumNights }) : [], [selected, arrivalTest, departureTest]);
  if (!canAccess("revenueManagement")) return <div className="panel"><PermissionDenied /></div>;

  const saveDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editable || !selected) { setNotice(ar ? "الخطة غير قابلة للتحرير؛ أنشئ مسودة مستقلة." : "This plan is locked; create a separate draft."); return; }
    const currency = property?.currency ?? "";
    const parsedRate = rate.trim() ? parseMoneyToMinorUnits(rate, currency) : null;
    const parsedDeposit = deposit.trim() ? parseMoneyToMinorUnits(deposit, currency) : null;
    if (selected && selected.currency !== currency) { setNotice(ar ? "عملة خطة الأسعار لا تطابق العملة المحاسبية الحالية للعقار. أنشئ خطة جديدة أو راجع الخطة القديمة دون تحويل تلقائي." : "This rate plan currency differs from the property accounting currency. Create a new plan or review the old plan; no automatic conversion is allowed."); return; }
    const plan: RatePlanDraft = {
      id: selected.id, propertyId, name, roomTypeId, currency, mealPlanId: mealPlanId || null,
      baseRatePiasters: parsedRate, validFrom, validTo,
      minimumNights: minimumNights.trim() ? Number(minimumNights) : null,
      maximumNights: maximumNights.trim() ? Number(maximumNights) : null,
      closedToArrival, closedToDeparture, stopSell,
      refundable: refundable === "unset" ? null : refundable === "yes",
      cancellationDeadlineHours: cancellationHours.trim() ? Number(cancellationHours) : null,
      depositPiasters: parsedDeposit,
      calendarRules: selected?.calendarRules ?? [], occupancyRates: selected?.occupancyRates ?? [], supplements: selected?.supplements ?? { extraPersonPiasters: null, extraBedPiasters: null, childPolicy: "unset", childRatePiasters: null },
      status: "draft", createdBy: previewRole, history: [...(selected?.history ?? []), { action: "draft_saved", actor: previewRole, at: new Date().toISOString() }],
    };
    const nextErrors = [...validateRatePlan(plan), ...(rate.trim() && parsedRate === null ? ["invalid_rate_precision"] : []), ...(deposit.trim() && parsedDeposit === null ? ["invalid_deposit_precision"] : [])];
    setErrors(nextErrors);
    if (nextErrors.length) { setNotice(ar ? "راجع بيانات الخطة قبل الحفظ." : "Review the rate plan fields before saving."); return; }
    setPlans((items) => items.some((item) => item.id === plan.id) ? items.map((item) => item.id === plan.id ? plan : item) : [plan, ...items]);
    setSelectedId(plan.id); setNotice(ar ? "حُفظت مسودة محلية فقط." : "Local draft saved only."); setHistory((items) => ["Draft saved: " + plan.name, ...items]);
  };
  const requestApproval = () => {
    if (!selected || !canSubmitRatePlan(selected)) { setNotice(ar ? "أدخل سعرًا أساسيًا صحيحًا وحدد فترة سريان صالحة أولًا." : "Enter a valid base rate and effective dates first."); return; }
    setPlans((items) => items.map((item) => item.id === selected.id ? { ...item, status: "pendingApproval", history: [...item.history, { action: "approval_requested", actor: previewRole, at: new Date().toISOString() }] } : item));
    setNotice(ar ? "أُرسلت للموافقة في المعاينة المحلية." : "Submitted for approval in local preview."); setHistory((items) => ["Approval requested: " + selected.name, ...items]);
  };
  const approve = () => {
    if (!selected || selected.status !== "pendingApproval" || validateRatePlan(selected).length > 0 || previewRole === selected.createdBy || !["revenueManager", "financeDirector", "companyOwner", "headOfficeAdmin"].includes(previewRole)) { setNotice(ar ? "يلزم مراجع مخوّل مستقل عن منشئ الخطة." : "An authorized reviewer independent from the plan creator is required."); return; }
    setPlans((items) => items.map((item) => item.id === selected.id ? { ...item, status: "approved", approvedBy: previewRole, history: [...item.history, { action: "approved", actor: previewRole, at: new Date().toISOString() }] } : item));
    setNotice(ar ? "اعتمدت الخطة محليًا؛ لم يتم نشر سعر فعلي." : "Plan approved locally; no live rate was published."); setHistory((items) => ["Approved by " + previewRole, ...items]);
  };
  const publish = () => {
    if (!selected || validateRatePlan(selected).length > 0 || !canPublishRatePlan(selected, previewRole)) { setNotice(ar ? "لا يمكن النشر قبل اعتماد مستقل وبصلاحية مناسبة." : "Publishing requires independent approval and an authorized publisher."); return; }
    setPlans((items) => items.map((item) => item.id === selected.id ? { ...item, status: "published", history: [...item.history, { action: "published_preview", actor: previewRole, at: new Date().toISOString() }] } : item));
    setNotice(ar ? "تم تغيير حالة المعاينة فقط؛ لا توجد أسعار منشورة على نظام حي." : "Preview status changed only; no live rates were published.");
  };
  const newDraft = () => {
    const currency = property?.currency ?? ""; if (!propertyId || !currency) return;
    const draft: RatePlanDraft = { ...sampleRatePlan, id: "RATE-" + crypto.randomUUID(), propertyId, currency, name: ar ? "خطة جديدة" : "New rate plan", mealPlanId:null, createdBy:previewRole, history:[{action:"draft_created",actor:previewRole,at:new Date().toISOString()}] };
    setPlans(items => [...items,draft]); setSelectedId(draft.id); setName(draft.name); setMealPlanId(""); setRoomTypeId(draft.roomTypeId); setValidFrom(draft.validFrom); setValidTo(draft.validTo); setRate(""); setMinimumNights(""); setMaximumNights(""); setClosedToArrival(false); setClosedToDeparture(false); setStopSell(false); setRefundable("unset"); setCancellationHours(""); setDeposit(""); setErrors([]); setNotice(ar ? "تم إنشاء مسودة منفصلة." : "Separate draft created.");
  };
  const statusLabel = (status: RatePlanStatus) => ({ draft: ar ? "مسودة" : "Draft", pendingApproval: ar ? "بانتظار الاعتماد" : "Pending approval", approved: ar ? "معتمدة" : "Approved", published: ar ? "منشورة تجريبيًا" : "Published preview", retired: ar ? "متوقفة" : "Retired" })[status];
  return <div className="space-y-5">
    <PageHeader crumb={ar ? "الإيرادات والتسعير" : "Revenue"} title={ar ? "إدارة الأسعار وخطط الإقامة" : "Rate plans & stay restrictions"} subtitle={ar ? "إعداد خطط أسعار مؤرخة، شروط الإقامة، وطلبات الاعتماد والنشر." : "Configure effective-dated rate plans, stay restrictions, and approval/publication workflow."} meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar ? "معاينة محلية" : "Local preview"}</span>} />
    <div className="rounded-xl border border-dashed bg-muted/20 p-4 text-xs leading-5 text-muted-foreground"><p className="font-semibold text-foreground">{ar ? "لا توجد أسعار تجارية معتمدة في هذه المعاينة" : "No approved commercial rates are supplied in this preview"}</p><p className="mt-1">{ar ? "ابدأ بإدخال أسعار وسياسات الفندق المعتمدة. لا توجد قيم افتراضية أو ضرائب أو رسوم أو نسب عربون مفترضة. كل التغييرات محلية ولا تؤثر على الحجوزات." : "Enter the property's approved rates and policies. No default prices, taxes, fees or deposit percentages are assumed. Changes remain local and do not affect reservations."}</p></div>
    <PropertyChargePolicyPanel propertyId={propertyId} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label={ar ? "خطط الأسعار" : "Rate plans"} value={plans.length} /><Metric label={ar ? "مسودات" : "Drafts"} value={plans.filter(p=>p.status==="draft").length} /><Metric label={ar ? "بانتظار الاعتماد" : "Pending approval"} value={plans.filter(p=>p.status==="pendingApproval").length} /><Metric label={ar ? "معتمدة / منشورة" : "Approved / published"} value={plans.filter(p=>["approved","published"].includes(p.status)).length} /></div>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
      <section className="rounded-xl border bg-card p-4"><div className="flex items-center gap-2"><BadgePercent className="size-5"/><h2 className="font-semibold">{ar ? "خطط الأسعار" : "Rate plan register"}</h2></div><button type="button" onClick={newDraft} className={action}>{ar ? "خطة جديدة" : "New rate plan"}</button><div className="mt-3 space-y-2">{plans.map(plan=><button key={plan.id} onClick={()=>{setSelectedId(plan.id);setName(plan.name);setMealPlanId(plan.mealPlanId??"");setRoomTypeId(plan.roomTypeId);setValidFrom(plan.validFrom);setValidTo(plan.validTo);setRate(plan.baseRatePiasters===null?"":formatMinorUnitsAsInput(plan.baseRatePiasters,plan.currency));setMinimumNights(plan.minimumNights===null?"":String(plan.minimumNights));setMaximumNights(plan.maximumNights===null?"":String(plan.maximumNights));setClosedToArrival(plan.closedToArrival);setClosedToDeparture(plan.closedToDeparture);setStopSell(plan.stopSell);setRefundable(plan.refundable===null?"unset":plan.refundable?"yes":"no");setCancellationHours(plan.cancellationDeadlineHours===null?"":String(plan.cancellationDeadlineHours));setDeposit(plan.depositPiasters===null?"":formatMinorUnitsAsInput(plan.depositPiasters,plan.currency));setErrors([]);}} className={"w-full rounded-lg border p-3 text-start "+(selectedId===plan.id?"border-primary bg-primary/5":"hover:bg-muted/40")}><div className="flex flex-wrap justify-between gap-2"><span className="font-medium">{plan.name}</span><span className="text-xs">{statusLabel(plan.status)}</span></div><p className="mt-1 text-xs text-muted-foreground">{roomTypeName(plan.roomTypeId)} · {plan.validFrom} → {plan.validTo} · {formatPiasters(plan.baseRatePiasters)}</p></button>)}</div><p className="mt-3 text-xs text-muted-foreground">{ar ? "العقار النشط" : "Active property"}: {property?.name[locale] ?? (ar?"غير محدد":"Not selected")}</p></section>
      <form onSubmit={saveDraft} className="space-y-3 rounded-xl border bg-card p-4"><h2 className="font-semibold">{ar ? "محرر خطة السعر" : "Rate plan editor"}</h2><fieldset disabled={!editable} className="space-y-3 disabled:opacity-70">
        <Field label={ar?"اسم الخطة":"Plan name"}><input required value={name} onChange={e=>setName(e.target.value)} className={input}/></Field>
        <Field label={ar?"فئة الإقامة":"Accommodation category"}><select aria-label={ar ? "فئة الإقامة" : "Accommodation category"} value={roomTypeId} onChange={e=>setRoomTypeId(e.target.value)} className={input}>{sampleRoomTypes.map(t=><option key={t.id} value={t.id}>{t.name[locale]}</option>)}</select></Field>
        <Field label={ar?"نظام الوجبات":"Meal plan"}><select value={mealPlanId} onChange={e=>setMealPlanId(e.target.value as typeof mealPlanId)} className={input}><option value="">{ar?"غير محدد":"Not configured"}</option><option value="roomOnly">{ar?"إقامة فقط":"Room only"}</option><option value="breakfast">{ar?"إفطار":"Breakfast"}</option><option value="halfBoard">{ar?"نصف إقامة":"Half board"}</option><option value="fullBoard">{ar?"إقامة كاملة":"Full board"}</option></select></Field>
        <div className="grid grid-cols-2 gap-3"><Field label={ar?"سريان من":"Effective from"}><input type="date" value={validFrom} onChange={e=>setValidFrom(e.target.value)} className={input}/></Field><Field label={ar?"سريان إلى":"Effective to"}><input type="date" value={validTo} onChange={e=>setValidTo(e.target.value)} className={input}/></Field></div>
        <Field label={ar ? "السعر الأساسي لكل ليلة (" + (property?.currency ?? "—") + ")" : "Base nightly rate (" + (property?.currency ?? "—") + ")"}><input type="number" min="0.01" step={property?.currency === "JPY" ? "1" : property?.currency === "KWD" || property?.currency === "BHD" ? "0.001" : "0.01"} value={rate} onChange={e=>setRate(e.target.value)} placeholder={ar?"أدخل السعر المعتمد":"Enter approved rate"} className={input}/></Field>
        <div className="grid grid-cols-2 gap-3"><Field label={ar?"أقل مدة إقامة":"Minimum nights"}><input type="number" min="1" value={minimumNights} onChange={e=>setMinimumNights(e.target.value)} className={input}/></Field><Field label={ar?"أقصى مدة إقامة":"Maximum nights"}><input type="number" min="1" value={maximumNights} onChange={e=>setMaximumNights(e.target.value)} className={input}/></Field></div>
        <div className="space-y-2 text-sm"><Check checked={closedToArrival} onChange={setClosedToArrival} label={ar?"إغلاق الوصول في التواريخ المحددة":"Closed to arrival on restricted dates"}/><Check checked={closedToDeparture} onChange={setClosedToDeparture} label={ar?"إغلاق المغادرة في التواريخ المحددة":"Closed to departure on restricted dates"}/><Check checked={stopSell} onChange={setStopSell} label={ar?"إيقاف البيع":"Stop sell"}/></div>
        <Field label={ar?"قابلية الاسترداد":"Refundability"}><select value={refundable} onChange={e=>setRefundable(e.target.value)} className={input}><option value="unset">{ar?"لم تحدد":"Not set"}</option><option value="yes">{ar?"قابلة للاسترداد":"Refundable"}</option><option value="no">{ar?"غير قابلة للاسترداد":"Non-refundable"}</option></select></Field>
        <div className="grid grid-cols-2 gap-3"><Field label={ar?"موعد الإلغاء قبل الوصول (ساعات)":"Cancellation deadline (hours)"}><input type="number" min="0" value={cancellationHours} onChange={e=>setCancellationHours(e.target.value)} className={input}/></Field><Field label={ar ? "العربون (" + (property?.currency ?? "—") + ")" : "Deposit (" + (property?.currency ?? "—") + ")"}><input type="number" min="0" step={property?.currency === "JPY" ? "1" : property?.currency === "KWD" || property?.currency === "BHD" ? "0.001" : "0.01"} value={deposit} onChange={e=>setDeposit(e.target.value)} className={input}/></Field></div>
        {errors.length>0&&<p role="alert" className="rounded-md border border-destructive/40 p-2 text-xs text-destructive">{errors.join(" · ")}</p>}
        <button type="submit" className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">{ar?"حفظ المسودة المحلية":"Save local draft"}</button>
      </fieldset>{!editable && <p className="text-xs text-muted-foreground">{ar?"الخطة مقفلة؛ أنشئ مسودة مستقلة لتسعير جديد.":"Plan locked; create a separate draft for new pricing."}</p>}</form>
    </div>
    {selected && <RateCalendarPanel key={selected.id} plan={selected} ar={ar} formatMoney={formatPiasters} onChange={(patch) => setPlans((items) => items.map((item) => item.id === selected.id && canEditRatePlan(item, propertyId, property?.currency ?? "") ? { ...item, ...patch } : item))} />}
    <section className="rounded-xl border bg-card p-4"><div className="flex items-center gap-2"><CalendarRange className="size-5"/><h2 className="font-semibold">{ar?"اختبار قيود الإقامة":"Stay restriction simulator"}</h2></div><p className="mt-1 text-xs text-muted-foreground">{ar?"اختبر القواعد الحالية على فترة وصول ومغادرة دون إنشاء حجز.":"Test the selected rules against dates without creating a reservation."}</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><Field label={ar?"الوصول":"Arrival"}><input type="date" value={arrivalTest} onChange={e=>setArrivalTest(e.target.value)} className={input}/></Field><Field label={ar?"المغادرة":"Departure"}><input type="date" value={departureTest} onChange={e=>setDepartureTest(e.target.value)} className={input}/></Field></div><p className={"mt-3 rounded-lg p-3 text-sm "+(restrictionErrors.length?"bg-destructive/10 text-destructive":"bg-muted")}>{restrictionErrors.length ? (ar?"الإقامة لا تجتاز القواعد: ":"Stay fails rules: ")+restrictionErrors.join(", ") : (ar?"لا توجد مخالفة للقواعد المحددة؛ هذا ليس تأكيد إتاحة.":"No configured restriction conflict; this is not an availability confirmation.")}</p></section>
    <section data-testid="published-rate-quote" className="rounded-xl border bg-card p-4 space-y-3"><h2 className="font-semibold">{ar?"معاينة تسعير الليالي المنشورة":"Published nightly quote preview"}</h2><p className="text-xs text-muted-foreground">{ar?"تستخدم تواريخ المحاكي أعلاه، ولا تشمل الضرائب والرسوم أو تأكيد الإتاحة.":"Uses simulator dates above; excludes tax, fees and availability confirmation."}</p><div className="grid grid-cols-2 gap-3"><Field label={ar?"البالغون":"Quote adults"}><input type="number" min="1" value={quoteAdults} onChange={e=>setQuoteAdults(e.target.value)} className={input}/></Field><Field label={ar?"الأطفال":"Quote children"}><input type="number" min="0" value={quoteChildren} onChange={e=>setQuoteChildren(e.target.value)} className={input}/></Field></div>{quote?.subtotalPiasters != null ? <><div className="space-y-1">{quote.nightlyRatesPiasters.map((amount,i)=><p className="text-xs" key={i}>{ar?"ليلة":"Night"} {i+1}: {formatPiasters(amount)}</p>)}</div><p data-testid="nightly-quote-total" className="text-lg font-semibold">{formatPiasters(quote.subtotalPiasters)}</p></> : <p className="text-xs text-muted-foreground">{quote?.errors.join(" · ") || (ar?"راجع سعة الغرفة وأعداد النزلاء.":"Review accommodation capacity and guest counts.")}</p>}</section>
    <section className="rounded-xl border bg-card p-4"><div className="flex flex-wrap items-center gap-2"><ClipboardCheck className="size-5"/><h2 className="font-semibold">{ar?"الاعتماد والنشر":"Approval & publication"}</h2></div><p className="mt-1 text-xs text-muted-foreground">{ar?"إنشاء الخطة واعتمادها ونشرها أدوار منفصلة. النشر هنا حالة واجهة فقط.":"Authoring, approval and publication are separate roles. Publication here is UI state only."}</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={requestApproval} disabled={!selected||selected.status!=="draft"} className={action}>{ar?"طلب اعتماد":"Request approval"}</button><button onClick={approve} disabled={!selected||selected.status!=="pendingApproval"} className={action}><ShieldCheck className="me-1 inline size-4"/>{ar?"اعتماد مستقل":"Independent approval"}</button><button onClick={publish} disabled={!selected||selected.status!=="approved"} className={action}>{ar?"نشر تجريبي":"Publish preview"}</button></div><p className="mt-2 text-xs text-muted-foreground">{selected ? statusLabel(selected.status)+" · "+(selected.approvedBy??(ar?"لم يعتمد":"Not approved")) : ""}</p></section>
    <section className="rounded-xl border bg-card p-4"><h2 className="flex items-center gap-2 font-semibold"><History className="size-4"/>{ar?"سجل التغييرات المحلي":"Local change history"}</h2><ol className="mt-3 space-y-2">{history.map((entry,index)=><li key={index} className="text-xs text-muted-foreground">{entry}</li>)}</ol></section>
    {notice&&<p role="status" className="rounded-lg border bg-muted p-3 text-sm">{notice}</p>}
    <p className="flex gap-2 rounded-lg border border-dashed p-3 text-xs leading-5 text-muted-foreground"><CircleAlert className="size-4 shrink-0"/>{ar?"التقويم والإشغال والرسوم معاينات محلية. العقود والعروض والتنبؤ والربط المالي التلقائي تحتاج استكمالًا واعتماد السياسات.":"Calendars, occupancy and charge rules are local previews. Contracts, offers, forecasting and automatic accounting integration require further implementation and policy approval."}</p>
  </div>;
}
const input="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm";
const action="rounded-lg border px-3 py-2 text-sm disabled:opacity-40";
function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="block space-y-1 text-xs font-medium text-muted-foreground">{label}{children}</label>}
function Check({checked,onChange,label}:{checked:boolean;onChange:(v:boolean)=>void;label:string}){return <label className="flex items-center gap-2"><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/>{label}</label>}
function Metric({label,value}:{label:string;value:number}){return <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></div>}
