import { useMemo, useState } from "react";
import { AlertTriangle, ClipboardCheck, History, ShieldCheck } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useRoomOperationsPreview } from "@/providers/room-operations-preview-provider";
import { inventoryCatalogue, canSubmitRound, canApproveRound, roomVerificationGate, validateObservation, observationNeedsFollowUp, ownerLabel, type Observation, type InventoryObservation, type ConditionGrade, type FindingSeverity } from "@/services/physical-inventory";

const outcomeOptions: InventoryObservation[] = ["present","absent","damaged","inaccessible","unsafe","not_applicable","unable_to_verify","additional"];
const conditionOptions: ConditionGrade[] = ["good","normal_wear","cosmetic_defect","functional_defect","damaged","hygiene_concern","potential_hazard","unusable","unable_to_assess","not_applicable"];
const severityOptions: FindingSeverity[] = ["critical","high","moderate","low","observation"];
const label = (value: string, ar: boolean) => {
 const map: Record<string,[string,string]> = {
 present:["موجود وتم التحقق","Verified present"], absent:["غير موجود","Absent"], damaged:["تالف","Damaged"], inaccessible:["تعذر الوصول","Inaccessible"], unsafe:["اشتباه خطر سلامة","Potentially unsafe"], not_applicable:["لا ينطبق","Not applicable"], unable_to_verify:["تعذر التحقق","Unable to verify"], additional:["عنصر إضافي يحتاج تصنيفًا","Additional item — classify"],
 good:["جيد وصالح","Good / serviceable"], normal_wear:["استهلاك طبيعي","Normal wear"], cosmetic_defect:["عيب شكلي","Cosmetic defect"], functional_defect:["خلل وظيفي","Functional defect"], hygiene_concern:["ملاحظة نظافة","Hygiene concern"], potential_hazard:["خطر محتمل","Potential hazard"], unusable:["غير قابل للاستخدام","Unusable"], unable_to_assess:["تعذر التقييم","Unable to assess"], critical:["حرج","Critical"], high:["مرتفع","High"], moderate:["متوسط","Moderate"], low:["منخفض","Low"], observation:["للملاحظة","Observation"]
 };
 return map[value]?.[ar?0:1] ?? value;
};

export function PhysicalInventoryWorkflow() {
 const { locale } = usePreferences();
 const { canAccess } = useWorkspace();
 const ar = locale === "ar";
 const { verificationRound: round, setVerificationRound: setRound } = useRoomOperationsPreview();
 const [roomId,setRoomId] = useState(round.rooms[0] ?? "");
 const [itemId,setItemId] = useState(inventoryCatalogue[0]!.id);
 const [outcome,setOutcome] = useState<InventoryObservation>("present");
 const [condition,setCondition] = useState<ConditionGrade>("good");
 const [quantity,setQuantity] = useState("1");
 const [severity,setSeverity] = useState<FindingSeverity>("observation");
 const [note,setNote] = useState("");
 const [evidence,setEvidence] = useState("");
 const [notice,setNotice] = useState("");
 const item = inventoryCatalogue.find(i=>i.id===itemId)!;
 const roomObservations = round.observations.filter(o=>o.roomId===roomId);
 const gates = useMemo(()=>round.rooms.map(id=>({id,...roomVerificationGate(round,id)})),[round]);
 const requiredDone = gates.filter(g=>!g.missingRequired).length;
 const record = () => {
  const observedQuantity = quantity.trim()==="" ? null : Number(quantity);
  const draft = {outcome,condition,observedQuantity,note,severity};
  const errors = validateObservation(draft,item);
  if(errors.length){setNotice(ar?"لا يمكن حفظ الملاحظة: راجع الكمية والوصف ودرجة الخطورة المطلوبة.":"Cannot save: check quantity, required notes and severity.");return;}
  const observation: Observation = {id:"OBS-"+(round.observations.length+1),itemId,roomId,outcome,condition,observedQuantity,severity,note,evidenceReference:evidence,verifier:"room.inspector",createdAt:new Date().toISOString(),status:observationNeedsFollowUp({...draft,itemId},item)?"open":"closed",route:item.owner,history:[{action:"observed",actor:"room.inspector",at:new Date().toISOString(),note}]};
  setRound(current=>({...current,observations:[...current.observations,observation],history:[...current.history,{action:"observation_added",actor:"room.inspector",at:new Date().toISOString(),note:observation.id}]}));
  setNotice(ar?"تمت إضافة الملاحظة إلى سجل المعاينة المحلي.":"Observation added to the local round history.");
  setNote("");setEvidence("");
 };
 const submit = () => { if(!canSubmitRound(round)){setNotice(ar?"لا يمكن الإرسال: أكمل العناصر الإلزامية وصحح الملاحظات غير المكتملة.":"Cannot submit: complete required items and fix invalid observations.");return;} setRound(c=>({...c,status:"final_review",history:[...c.history,{action:"submitted_for_review",actor:"room.inspector",at:new Date().toISOString(),note:""}]}));setNotice(ar?"أُرسلت الجولة للمراجعة التجريبية.":"Round submitted for sample review."); };
 const approve = () => { if(!canApproveRound(round,"property.approver")){setNotice(ar?"لا يمكن الاعتماد: يلزم إغلاق الملاحظات الحرجة والمفتوحة ومراجع مستقل.":"Cannot approve: open/critical findings remain or independent approval is required.");return;} setRound(c=>({...c,status:"approved",history:[...c.history,{action:"approved",actor:"property.approver",at:new Date().toISOString(),note:""}]}));setNotice(ar?"اعتمدت الجولة في المعاينة المحلية فقط.":"Round approved in local preview only."); };
 const observationLabel = (o: Observation) => inventoryCatalogue.find(i=>i.id===o.itemId)?.name[locale] ?? o.itemId;
 const updateFinding = (id:string, status:Observation["status"], action:string) => {
  setRound(current=>({...current,observations:current.observations.map(o=>o.id===id?{...o,status,history:[...o.history,{action,actor:"property.reviewer",at:new Date().toISOString(),note:"Local preview action"}]}:o),history:[...current.history,{action,actor:"property.reviewer",at:new Date().toISOString(),note:id}]}));
 };
 if(!canAccess("rooms")) return null;
 return <section className="min-w-0 w-full space-y-4 overflow-hidden rounded-xl border bg-card p-3 sm:p-5">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><ClipboardCheck className="size-5 text-primary"/><h2 className="text-lg font-semibold">{ar?"التحقق الفعلي من محتويات الغرف وحالتها":"Physical room inventory & condition"}</h2></div><p className="mt-1 text-sm text-muted-foreground">{ar?"مطابقة الموجود فعليًا مع قائمة معتمدة، وتسجيل الحالة والاختلافات ومسار المراجعة.":"Compare observed room contents against a versioned checklist; record condition, discrepancies and review."}</p></div><span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar?"بيانات تجريبية":"Sample preview"}</span></div>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
   <Metric label={ar?"الغرف في الجولة":"Rooms in round"} value={round.rooms.length}/><Metric label={ar?"العناصر الإلزامية المكتملة":"Rooms with required checks"} value={requiredDone+"/"+gates.length}/><Metric label={ar?"الملاحظات المفتوحة":"Open findings"} value={round.observations.filter(o=>o.status==="open"||o.status==="triaged").length}/><Metric label={ar?"إصدار القائمة":"Checklist version"} value={round.templateVersion}/>
  </div>
  <div className="rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{round.title}</p><p className="text-xs text-muted-foreground">{round.id} · {round.propertyId} · {round.status}</p></div><span className="text-xs text-muted-foreground">{ar?"المنسق: مدير العقار · الفاحص: مفتش الغرف":"Coordinator: Property manager · Verifier: Room inspector"}</span></div><div className="mt-3 flex flex-wrap gap-2">{round.rooms.map(id=><button key={id} type="button" onClick={()=>setRoomId(id)} aria-pressed={roomId===id} className={"rounded-md border px-3 py-2 text-sm "+(roomId===id?"bg-primary text-primary-foreground":"bg-background")}>{ar?"غرفة ":"Room "}{id}</button>)}</div></div>
  <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
   <div className="min-w-0 space-y-3"><h3 className="font-semibold">{ar?"قائمة التحقق للغرفة":"Room checklist"} · {roomId}</h3>
    <div className="min-w-0 space-y-2 lg:hidden">{inventoryCatalogue.map(i=>{const o=roomObservations.filter(x=>x.itemId===i.id).at(-1);return <article key={i.id} className="min-w-0 rounded-lg border p-3"><div className="flex min-w-0 items-start justify-between gap-3"><div className="min-w-0"><p className="break-words text-sm font-semibold">{i.name[locale]}</p><p className="mt-1 break-words text-[11px] text-muted-foreground">{i.id} · {i.zone}</p></div><span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs">{i.expectedQuantity===null?(ar?"حسب الخاصية":"Capability"):i.expectedQuantity}</span></div><div className="mt-2 grid grid-cols-2 gap-2 text-xs"><div className="min-w-0"><p className="text-muted-foreground">{ar?"التصنيف والمالك":"Class / owner"}</p><p className="mt-0.5 break-words">{i.classification} · {ownerLabel(i.owner,ar)}</p></div><div className="min-w-0"><p className="text-muted-foreground">{ar?"المشاهدة":"Observation"}</p><p className="mt-0.5 break-words">{o?label(o.outcome,ar):(ar?"لم يتم التحقق":"Not checked")}</p>{o&&<p className="mt-0.5 break-words text-muted-foreground">{label(o.condition,ar)} · {o.status}</p>}</div></div></article>})}</div><div className="hidden min-w-0 overflow-x-auto rounded-lg border lg:block"><table className="w-full min-w-[640px] text-sm"><thead className="bg-muted/50"><tr><th className="p-2 text-start">{ar?"العنصر":"Item"}</th><th className="p-2 text-start">{ar?"التصنيف والمالك":"Class / owner"}</th><th className="p-2 text-start">{ar?"المتوقع":"Expected"}</th><th className="p-2 text-start">{ar?"المشاهدة":"Observation"}</th></tr></thead><tbody>{inventoryCatalogue.map(i=>{const o=roomObservations.filter(x=>x.itemId===i.id).at(-1);return <tr key={i.id} className="border-t"><td className="p-2"><div className="font-medium">{i.name[locale]}</div><div className="text-xs text-muted-foreground">{i.id} · {i.zone}</div></td><td className="p-2 text-xs">{i.classification}<br/>{ownerLabel(i.owner,ar)}</td><td className="p-2 text-xs">{i.expectedQuantity===null?(ar?"حسب الخاصية":"Capability"):i.expectedQuantity}</td><td className="p-2 text-xs">{o?label(o.outcome,ar):<span className="text-muted-foreground">{ar?"لم يتم التحقق":"Not checked"}</span>}{o&&<div className="text-muted-foreground">{label(o.condition,ar)} · {o.status}</div>}</td></tr>})}</tbody></table></div>
   </div>
   <div className="min-w-0 space-y-3 rounded-lg border p-3"><h3 className="font-semibold">{ar?"تسجيل ملاحظة معاينة":"Record an observation"}</h3>
    <Field label={ar?"الغرفة":"Room"}><select value={roomId} onChange={e=>setRoomId(e.target.value)} className="field h-10 w-full rounded-md border bg-background px-3">{round.rooms.map(id=><option key={id}>{id}</option>)}</select></Field>
    <Field label={ar?"العنصر":"Checklist item"}><select value={itemId} onChange={e=>setItemId(e.target.value)} className="field h-10 w-full rounded-md border bg-background px-3">{inventoryCatalogue.map(i=><option key={i.id} value={i.id}>{i.name[locale]}</option>)}</select></Field>
    <Field label={ar?"نتيجة التحقق":"Observed outcome"}><select value={outcome} onChange={e=>setOutcome(e.target.value as InventoryObservation)} className="h-10 w-full rounded-md border bg-background px-3">{outcomeOptions.map(v=><option key={v} value={v}>{label(v,ar)}</option>)}</select></Field>
    <Field label={ar?"تقييم الحالة":"Condition grade"}><select value={condition} onChange={e=>setCondition(e.target.value as ConditionGrade)} className="h-10 w-full rounded-md border bg-background px-3">{conditionOptions.map(v=><option key={v} value={v}>{label(v,ar)}</option>)}</select></Field>
    <Field label={ar?"الكمية الفعلية (اتركها فارغة إذا لا تنطبق)":"Observed quantity (blank if not applicable)"}><input type="number" min="0" step="1" value={quantity} onChange={e=>setQuantity(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3"/></Field>
    <Field label={ar?"درجة الخطورة":"Severity"}><select value={severity} onChange={e=>setSeverity(e.target.value as FindingSeverity)} className="h-10 w-full rounded-md border bg-background px-3">{severityOptions.map(v=><option key={v} value={v}>{label(v,ar)}</option>)}</select></Field>
    <Field label={ar?"وصف واقعي للملاحظة (مطلوب عند وجود اختلاف)":"Factual note (required for discrepancies)"}><textarea value={note} onChange={e=>setNote(e.target.value)} rows={3} className="w-full rounded-md border bg-background p-2" placeholder={ar?"صف ما شاهدته فقط، دون تشخيص غير مؤهل...":"Describe what was observed; do not guess a technical diagnosis..."}/></Field>
    <Field label={ar?"مرجع دليل خاص (اختياري، لا يتم رفع صورة هنا)":"Private evidence reference (optional; no upload here)"}><input value={evidence} onChange={e=>setEvidence(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3" placeholder={ar?"مرجع داخلي/معرّف مرفق":"Private attachment reference"}/></Field>
    <button type="button" onClick={record} className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">{ar?"إضافة الملاحظة للسجل":"Add observation to history"}</button>
   </div>
  </div>
  <div className="grid gap-3 lg:grid-cols-2">{gates.map(g=><div key={g.id} className="rounded-lg border p-3"><div className="flex items-center justify-between gap-2"><p className="font-medium">{ar?"الغرفة ":"Room "}{g.id}</p><span className="text-xs">{g.availability==="verification_only_passed"?(ar?"اكتمل التحقق فقط":"Verification passed only"):g.critical?(ar?"خطر يتطلب مراجعة حظر معتمدة":"Critical — authorized hold review"):ar?"لم تحصل على clearance":"Not cleared"}</span></div><p className="mt-1 text-xs text-muted-foreground">{g.missingRequired?(ar?"عناصر إلزامية لم يتم التحقق منها":"Required items remain unchecked"):ar?"العناصر الإلزامية مكتملة":"Required items checked"} · {g.unresolved?(ar?"توجد اختلافات مفتوحة":"Open discrepancies"):ar?"لا توجد اختلافات مفتوحة":"No open discrepancies"}</p></div>)}</div>
  <div className="space-y-2 border-t pt-3"><h3 className="font-semibold">{ar?"إحالات الملاحظات وإعادة التحقق":"Finding referral & re-verification"}</h3>
   {round.observations.filter(o=>observationNeedsFollowUp(o,inventoryCatalogue.find(i=>i.id===o.itemId)!)).map(o=><div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3"><div className="min-w-0"><p className="text-sm font-medium">{observationLabel(o)} · {o.roomId}</p><p className="text-xs text-muted-foreground">{o.id} · {ownerLabel(o.route,ar)} · {o.status} · {o.note}</p></div><div className="flex flex-wrap gap-1">
    {o.status==="open"&&<button type="button" onClick={()=>updateFinding(o.id,"referred","referred_to_owner")} className="rounded border px-2 py-1 text-xs">{ar?"إحالة للجهة المالكة":"Refer to owner"}</button>}
    {o.status==="referred"&&<button type="button" onClick={()=>updateFinding(o.id,"awaiting_reinspection","correction_reported")} className="rounded border px-2 py-1 text-xs">{ar?"طلب إعادة تحقق":"Request reinspection"}</button>}
    {o.status==="awaiting_reinspection"&&<button type="button" onClick={()=>updateFinding(o.id,"closed","reinspection_passed")} className="rounded border px-2 py-1 text-xs">{ar?"اجتاز إعادة التحقق":"Pass reinspection"}</button>}
   </div></div>)}
   {round.observations.every(o=>!observationNeedsFollowUp(o,inventoryCatalogue.find(i=>i.id===o.itemId)!)||["closed","accepted_exception"].includes(o.status))&&<p className="text-xs text-muted-foreground">{ar?"لا توجد ملاحظات مفتوحة تتطلب إحالة أو إعادة تحقق.":"No open findings require referral or reinspection."}</p>}
  </div>
  <div className="flex flex-wrap items-center gap-2 border-t pt-3"><button type="button" onClick={submit} disabled={round.status==="approved"} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">{ar?"إرسال للمراجعة النهائية":"Submit for final review"}</button><button type="button" onClick={approve} disabled={round.status!=="final_review"} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50"><ShieldCheck className="me-1 inline size-4"/>{ar?"اعتماد مستقل":"Independent approval"}</button><span className="text-xs text-muted-foreground">{ar?"لا يتم تغيير الإشغال أو الحجز أو حالة الغرفة الفعلية من هذه المعاينة.":"This preview does not mutate occupancy, reservations or actual room availability."}</span></div>
  {notice&&<p role="status" className="rounded-md bg-muted p-3 text-sm">{notice}</p>}
  <div className="border-t pt-3"><h3 className="mb-2 flex items-center gap-2 font-semibold"><History className="size-4"/>{ar?"السجل التاريخي":"History"}</h3><ol className="space-y-2">{round.history.map((h,i)=><li key={i} className="text-xs text-muted-foreground">{h.action} · {h.actor} · {h.note||"—"}</li>)}{round.observations.map(o=><li key={o.id} className="text-xs text-muted-foreground">{o.id} · {observationLabel(o)} · {o.roomId} · {o.outcome} · {o.verifier}</li>)}</ol></div>
  <p className="flex items-start gap-2 rounded-md border border-dashed p-3 text-xs leading-5 text-muted-foreground"><AlertTriangle className="mt-0.5 size-4 shrink-0"/>{ar?"الاعتماد هنا تجريبي محلي. البلاغات تُحال كمرجع فقط ولا تنشئ أمر صيانة أو تعديل مخزون أو سجل مفروشات. لا تُعد نتيجة التحقق شهادة سلامة أو جاهزية للبيع؛ أي حظر أو رفع حظر يحتاج مسارًا معتمدًا وصلاحية خادمية. الصور لا تُرفع ولا تُخزن في هذه النسخة.":"Approval is local preview only. Findings reference their owning domains but do not create work orders, stock movements or linen ledger entries. Verification is not a safety certificate or sellable-room release; holds/releases require an approved workflow and server authorization. Images are not uploaded or stored here."}</p>
 </section>;
}
function Metric({label,value}:{label:string;value:string|number}){return <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-xl font-semibold tabular-nums">{value}</p></div>}
function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="block space-y-1.5 text-xs font-medium">{label}{children}</label>}
