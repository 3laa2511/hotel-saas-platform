import { useState } from "react";
import { CalendarRange, Plus, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseMoneyToMinorUnits, formatMinorUnitsAsInput } from "@/fixtures/money";
import { validateOccupancyRate, validateRateCalendarRule, type RateCalendarRule, type RatePlanDraft } from "@/fixtures/revenue-management";

const days = [{ id: 0, ar: "الأحد", en: "Sun" }, { id: 1, ar: "الاثنين", en: "Mon" }, { id: 2, ar: "الثلاثاء", en: "Tue" }, { id: 3, ar: "الأربعاء", en: "Wed" }, { id: 4, ar: "الخميس", en: "Thu" }, { id: 5, ar: "الجمعة", en: "Fri" }, { id: 6, ar: "السبت", en: "Sat" }];
const input = "h-9 w-full rounded-md border bg-background px-3 text-sm";
export function RateCalendarPanel({ plan, ar, formatMoney, onChange }: { plan: RatePlanDraft; ar: boolean; formatMoney: (value: number | null) => string; onChange: (patch: Partial<RatePlanDraft>) => void }) {
  const [kind, setKind] = useState<RateCalendarRule["kind"]>("season");
  const [label, setLabel] = useState("");
  const [from, setFrom] = useState(plan.validFrom);
  const [to, setTo] = useState(plan.validTo);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [calendarRate, setCalendarRate] = useState("");
  const [occupancy, setOccupancy] = useState("2");
  const [occupancyRate, setOccupancyRate] = useState("");
  const [extraPerson, setExtraPerson] = useState(() => plan.supplements?.extraPersonPiasters == null ? "" : formatMinorUnitsAsInput(plan.supplements.extraPersonPiasters, plan.currency));
  const [extraBed, setExtraBed] = useState(() => plan.supplements?.extraBedPiasters == null ? "" : formatMinorUnitsAsInput(plan.supplements.extraBedPiasters, plan.currency));
  const [childPolicy, setChildPolicy] = useState<"unset" | "sameAsAdult" | "complimentary" | "custom">(plan.supplements?.childPolicy ?? "unset");
  const [childRate, setChildRate] = useState(() => plan.supplements?.childRatePiasters == null ? "" : formatMinorUnitsAsInput(plan.supplements.childRatePiasters, plan.currency));
  const [error, setError] = useState("");
  const locked = plan.status !== "draft";
  const addCalendarRule = () => {
    if (locked) return;
    const amount = parseMoneyToMinorUnits(calendarRate, plan.currency);
    const rule: RateCalendarRule = { id: plan.id + "-CAL-" + crypto.randomUUID(), label, kind, validFrom: from, validTo: to, weekdays: kind === "weekday" ? weekdays : [], nightlyRatePiasters: amount ?? 0 };
    const errors = validateRateCalendarRule(rule);
    if (from < plan.validFrom || to > plan.validTo) errors.push("outside_plan_dates");
    if (amount === null) errors.push("invalid_calendar_rate");
    if (errors.length) { setError(errors.join(" · ")); return; }
    onChange({ calendarRules: [...(plan.calendarRules ?? []), rule], history: [...plan.history, { action: "calendar_rule_added", actor: plan.createdBy, at: new Date().toISOString(), reason: rule.label }] });
    setLabel(""); setCalendarRate(""); setError("");
  };
  const addOccupancy = () => {
    if (locked) return;
    const amount = parseMoneyToMinorUnits(occupancyRate, plan.currency);
    const rule = { occupancy: Number(occupancy), nightlyRatePiasters: amount ?? 0 };
    const errors = validateOccupancyRate(rule);
    if (amount === null) errors.push("invalid_occupancy_rate");
    if (errors.length) { setError(errors.join(" · ")); return; }
    const rows = [...(plan.occupancyRates ?? []).filter((item) => item.occupancy !== rule.occupancy), rule].sort((a, b) => a.occupancy - b.occupancy);
    onChange({ occupancyRates: rows, history: [...plan.history, { action: "occupancy_rate_updated", actor: plan.createdBy, at: new Date().toISOString(), reason: "Occupancy " + rule.occupancy }] });
    setOccupancyRate(""); setError("");
  };
  const saveSupplements = () => {
    if (locked) return;
    const extraPersonPiasters = extraPerson.trim() ? parseMoneyToMinorUnits(extraPerson, plan.currency) : null;
    const extraBedPiasters = extraBed.trim() ? parseMoneyToMinorUnits(extraBed, plan.currency) : null;
    const childRatePiasters = childPolicy === "custom" ? parseMoneyToMinorUnits(childRate, plan.currency) : null;
    if ((extraPerson.trim() && extraPersonPiasters === null) || (extraBed.trim() && extraBedPiasters === null) || (childPolicy === "custom" && (childRatePiasters === null || childRatePiasters <= 0))) { setError(ar ? "راجع مبالغ الإضافات وتسعير الأطفال." : "Review supplement and child pricing amounts."); return; }
    onChange({ supplements: { extraPersonPiasters, extraBedPiasters, childPolicy, childRatePiasters }, history: [...plan.history, { action: "supplements_updated", actor: plan.createdBy, at: new Date().toISOString() }] });
    setError(""); 
  };
  const removeCalendar = (id: string) => !locked && onChange({ calendarRules: (plan.calendarRules ?? []).filter((item) => item.id !== id) });
  const removeOccupancy = (value: number) => !locked && onChange({ occupancyRates: (plan.occupancyRates ?? []).filter((item) => item.occupancy !== value) });
  const toggleDay = (day: number) => setWeekdays((items) => items.includes(day) ? items.filter((item) => item !== day) : [...items, day].sort());
  const supplements = plan.supplements ?? { extraPersonPiasters: null, extraBedPiasters: null, childPolicy: "unset" as const, childRatePiasters: null };
  return <section data-testid="rate-calendar-panel" className="space-y-5 rounded-xl border bg-card p-4">
    <div className="flex items-center gap-2"><CalendarRange className="size-5"/><div><h2 className="font-semibold">{ar ? "تقويم الأسعار والتسعير حسب الإشغال" : "Rate calendar & occupancy pricing"}</h2><p className="text-xs text-muted-foreground">{ar ? "قواعد مؤرخة وموسمية وأيام الأسبوع؛ لا توجد قيم أسعار افتراضية." : "Effective-dated, seasonal and weekday rules; no default prices are supplied."}</p></div><Badge variant="outline">{locked ? (ar ? "للقراءة فقط بعد المسودة" : "Read-only after draft") : (ar ? "تحرير المسودة" : "Draft editing")}</Badge></div>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <label className="text-xs text-muted-foreground">{ar ? "نوع القاعدة" : "Rule type"}<select disabled={locked} className={input} value={kind} onChange={(event) => setKind(event.target.value as RateCalendarRule["kind"])}><option value="season">{ar ? "موسم" : "Season"}</option><option value="specialDate">{ar ? "تاريخ خاص / عطلة" : "Special date / holiday"}</option><option value="weekday">{ar ? "أيام الأسبوع" : "Weekday rule"}</option></select></label>
      <label className="text-xs text-muted-foreground">{ar ? "اسم القاعدة" : "Rule label"}<Input disabled={locked} className="mt-1" value={label} onChange={(event) => setLabel(event.target.value)} placeholder={ar ? "اسم الموسم أو المناسبة" : "Season or event name"}/></label>
      <label className="text-xs text-muted-foreground">{(ar ? "السعر الليلي" : "Nightly rate") + " (" + plan.currency + ")"}<Input disabled={locked} className="mt-1" inputMode="decimal" value={calendarRate} onChange={(event) => setCalendarRate(event.target.value)}/></label>
      <label className="text-xs text-muted-foreground">{ar ? "من تاريخ" : "From"}<Input disabled={locked} className="mt-1" type="date" min={plan.validFrom} max={plan.validTo} value={from} onChange={(event) => setFrom(event.target.value)}/></label>
      <label className="text-xs text-muted-foreground">{ar ? "إلى تاريخ" : "To"}<Input disabled={locked} className="mt-1" type="date" min={from} max={plan.validTo} value={to} onChange={(event) => setTo(event.target.value)}/></label>
      {kind === "weekday" && <div className="md:col-span-2 xl:col-span-3"><p className="mb-2 text-xs text-muted-foreground">{ar ? "الأيام المشمولة" : "Applicable weekdays"}</p><div className="flex flex-wrap gap-2">{days.map((day) => <label key={day.id} className="flex items-center gap-1 rounded-md border px-2 py-1 text-xs"><input type="checkbox" checked={weekdays.includes(day.id)} disabled={locked} onChange={() => toggleDay(day.id)}/>{day[ar ? "ar" : "en"]}</label>)}</div></div>}
    </div>
    <div className="flex flex-wrap gap-2"><Button size="sm" disabled={locked} onClick={addCalendarRule}><Plus className="me-1 size-4"/>{ar ? "إضافة قاعدة" : "Add calendar rule"}</Button><span className="text-xs text-muted-foreground">{ar ? "أي تداخل بين قواعد الأسعار يحتاج مراجعة بشرية؛ لا تُطبق أولوية تلقائية." : "Overlapping rules require human review; no automatic precedence is applied."}</span></div>
    {(plan.calendarRules ?? []).length > 0 && <div className="space-y-2">{plan.calendarRules!.map((rule) => <div key={rule.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><div><p className="font-medium">{rule.label}</p><p className="text-xs text-muted-foreground">{rule.kind} · {rule.validFrom} → {rule.validTo}{rule.weekdays.length ? " · " + rule.weekdays.map((day) => days[day]?.[ar ? "ar" : "en"]).join(", ") : ""}</p></div><div className="flex items-center gap-2"><strong>{formatMoney(rule.nightlyRatePiasters)}</strong><Button size="icon" variant="ghost" disabled={locked} onClick={() => removeCalendar(rule.id)}><Trash2 className="size-4"/></Button></div></div>)}</div>}
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-lg border p-3"><div className="flex items-center gap-2"><Users className="size-4"/><h3 className="text-sm font-semibold">{ar ? "الأسعار حسب عدد النزلاء" : "Occupancy-based rates"}</h3></div><div className="grid grid-cols-2 gap-2"><label className="text-xs text-muted-foreground">{ar ? "عدد النزلاء" : "Occupancy"}<Input disabled={locked} type="number" min="1" className="mt-1" value={occupancy} onChange={(event) => setOccupancy(event.target.value)}/></label><label className="text-xs text-muted-foreground">{(ar ? "السعر الليلي" : "Nightly rate") + " (" + plan.currency + ")"}<Input disabled={locked} className="mt-1" value={occupancyRate} onChange={(event) => setOccupancyRate(event.target.value)}/></label></div><Button size="sm" variant="outline" disabled={locked} onClick={addOccupancy}>{ar ? "حفظ شريحة الإشغال" : "Save occupancy tier"}</Button><div className="space-y-1">{(plan.occupancyRates ?? []).map((item) => <div key={item.occupancy} className="flex justify-between rounded-md bg-muted/40 px-2 py-1 text-xs"><span>{item.occupancy} {ar ? "نزيل" : "guests"}</span><span>{formatMoney(item.nightlyRatePiasters)} <button disabled={locked} onClick={() => removeOccupancy(item.occupancy)} className="ms-2 text-destructive">×</button></span></div>)}</div></div>
      <div className="space-y-3 rounded-lg border p-3"><h3 className="text-sm font-semibold">{ar ? "الإضافات وتسعير الأطفال" : "Supplements & child pricing"}</h3><div className="grid grid-cols-2 gap-2"><label className="text-xs text-muted-foreground">{(ar ? "إضافة شخص" : "Extra person") + " (" + plan.currency + ")"}<Input disabled={locked} className="mt-1" value={extraPerson} onChange={(event) => setExtraPerson(event.target.value)}/></label><label className="text-xs text-muted-foreground">{(ar ? "سرير إضافي" : "Extra bed") + " (" + plan.currency + ")"}<Input disabled={locked} className="mt-1" value={extraBed} onChange={(event) => setExtraBed(event.target.value)}/></label></div><label className="block text-xs text-muted-foreground">{ar ? "سياسة الأطفال" : "Child pricing policy"}<select disabled={locked} className={input + " mt-1"} value={childPolicy} onChange={(event) => setChildPolicy(event.target.value as typeof childPolicy)}><option value="unset">{ar ? "غير محددة" : "Not configured"}</option><option value="sameAsAdult">{ar ? "مثل سعر البالغ" : "Same as adult"}</option><option value="complimentary">{ar ? "مجاني" : "Complimentary"}</option><option value="custom">{ar ? "سعر مخصص" : "Custom rate"}</option></select></label>{childPolicy === "custom" && <Input disabled={locked} value={childRate} onChange={(event) => setChildRate(event.target.value)} placeholder={(ar ? "سعر الطفل" : "Child rate") + " (" + plan.currency + ")"}/>}<Button size="sm" variant="outline" disabled={locked} onClick={saveSupplements}>{ar ? "حفظ سياسات الإضافات" : "Save supplement policy"}</Button><p className="text-xs text-muted-foreground">{ar ? "السياسة المحفوظة حاليًا" : "Currently saved"}: {supplements.childPolicy === "unset" ? (ar ? "غير محددة" : "Not configured") : supplements.childPolicy}</p></div>
    </div>
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
  </section>;
}
