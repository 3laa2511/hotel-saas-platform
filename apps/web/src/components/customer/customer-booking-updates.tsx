import {pasteInvitation} from "./claim-paste";
import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, Bell } from "lucide-react";
import { z } from "zod";
import { CustomerSettlementSummary } from "./reservation-settlement-panels";

const uuid=z.string().uuid();
const booking=z.object({reservation_id:uuid,allocation_id:uuid,status:z.string(),arrival:z.string(),departure:z.string(),currency:z.string().length(3),total_minor:z.number().int()});
const notice=z.object({event_key:z.string(),reservation_id:uuid,kind:z.string(),event_at:z.string(),arrival:z.string().nullable(),departure:z.string().nullable(),currency:z.string().nullable(),total_minor:z.number().int().nullable(),is_read:z.boolean()});
const quote=z.object({currency:z.string().length(3),previousTotalMinor:z.number().int(),totalMinor:z.number().int(),allocationId:uuid});
type Booking=z.infer<typeof booking>;
type Notice=z.infer<typeof notice>;
type Quote=z.infer<typeof quote>;
const historyRow=z.object({request_id:uuid,reservation_id:uuid,arrival:z.string(),departure:z.string(),currency:z.string().length(3),total_minor:z.number().int(),status:z.enum(['pending','approved','rejected','withdrawn']),created_at:z.string(),decided_at:z.string().nullable()});
const preferencesSchema=z.object({bookingEmail:z.boolean(),offerEmail:z.boolean()});
type HistoryRow=z.infer<typeof historyRow>;
type Preferences=z.infer<typeof preferencesSchema>;
const requestLabels={pending:['قيد المراجعة','Pending'],approved:['مقبول','Approved'],rejected:['مرفوض','Rejected'],withdrawn:['مسحوب','Withdrawn']} as const;
type Scope={companyId:string;propertyId:string};
type DateInput={reservationId:string;allocationId:string;arrival:string;departure:string;dropOffer:boolean};
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
const kinds:Record<string,[string,string]>={
 receipt_recorded:["تم تسجيل تحصيل","Receipt recorded"],refund_recorded:["تم تسجيل استرداد","Refund recorded"],settlement_corrected:["تم تصحيح تسجيل مالي","Settlement record corrected"],
 created:["تم إنشاء الحجز","Booking created"],confirmed:["تم تأكيد الحجز","Booking confirmed"],cancelled:["تم إلغاء الحجز","Booking cancelled"],expired:["انتهت مهلة الحجز","Hold expired"],room_changed:["تم تغيير الغرفة","Room changed"],dates_changed:["تم تعديل تواريخ الإقامة","Stay dates changed"],date_request_submitted:["طلب تعديل الإقامة قيد المراجعة","Date request submitted"],date_request_approved:["تم قبول طلب التعديل","Date request approved"],date_request_rejected:["تم رفض طلب التعديل","Date request rejected"],date_request_withdrawn:["تم سحب طلب التعديل","Date request withdrawn"],
};
function money(value:number,currency:string,ar:boolean){
 const format=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency});
 return format.format(value/10**(format.resolvedOptions().maximumFractionDigits??2));
}
export function CustomerBookingUpdates({scope,token,ar,onExpired,onLinked}:{onLinked?:()=>void;scope:Scope;token:string;ar:boolean;onExpired:()=>void}){
 const [bookings,setBookings]=useState<Booking[]>([]);
 const [events,setEvents]=useState<Notice[]>([]);
 const [history,setHistory]=useState<HistoryRow[]>([]);
 const [preferences,setPreferences]=useState<Preferences|null>(null);
 const [withdrawId,setWithdrawId]=useState<string|null>(null);
 const [unreadOnly,setUnreadOnly]=useState(false);
 const [selected,setSelected]=useState<Booking|null>(null);
 const [arrival,setArrival]=useState("");
 const [departure,setDeparture]=useState("");
 const [dropOffer,setDropOffer]=useState(false);
 const [preview,setPreview]=useState<{input:DateInput;quote:Quote;requestId:string}|null>(null);
 const [busy,setBusy]=useState(false);
 const [revision,setRevision]=useState(0);
 const [message,setMessage]=useState<"idle"|"failed"|"conflict"|"sent"|"linked"|"withdrawn"|"saved">("idle");
 const [loaded,setLoaded]=useState(false);
 async function call(action:Record<string,string|boolean|number>,signal?:AbortSignal){
  const response=await fetch("/api/customer/bookings",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...action}),cache:"no-store",...(signal?{signal}:{})});
  if(response.status===401){if(!signal?.aborted)onExpired();throw new Error("expired");}
  if(response.status===409||response.status===403)throw new Error("conflict");
  if(!response.ok)throw new Error("failed");
  return response.json() as Promise<unknown>;
 }
 useEffect(()=>{
  const controller=new AbortController();
  let active=false;
  const refresh=async()=>{
   if(active||controller.signal.aborted)return;
   active=true;
   try{
    const [b,e,h,p]=await Promise.all([call({action:"bookings"},controller.signal),call({action:"events"},controller.signal),call({action:"requestHistory"},controller.signal),call({action:"emailPreferences"},controller.signal)]);
    if(controller.signal.aborted)return;
    setBookings(z.object({items:z.array(booking)}).parse(b).items);
    setEvents(z.object({items:z.array(notice)}).parse(e).items);
    setHistory(z.object({items:z.array(historyRow)}).parse(h).items);
    setPreferences(z.object({preferences:preferencesSchema}).parse(p).preferences);setLoaded(true);
   }catch{if(!controller.signal.aborted){setBookings([]);setEvents([]);setHistory([]);setPreferences(null);setLoaded(false);setMessage("failed");}}
   finally{active=false;}
  };
  void refresh();
  const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void refresh();},30000);
  const visibility=()=>{if(document.visibilityState==="visible")void refresh();};
  document.addEventListener("visibilitychange",visibility);
  return ()=>{controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",visibility);};
  // Calls use the current scoped bearer; revision restarts the polling loop after writes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[scope.companyId,scope.propertyId,token,revision]);
 async function perform(fn:()=>Promise<void>){
  if(busy)return;
  setBusy(true);setMessage("idle");
  try{await fn();}catch(error){setMessage(error instanceof Error&&error.message==="conflict"?"conflict":"failed");}
  finally{setBusy(false);}
 }
 function selectBooking(b:Booking){
  setSelected(b);setArrival(b.arrival);setDeparture(b.departure);setDropOffer(false);setPreview(null);
 }
 const hasPending=(id:string)=>history.some(r=>r.reservation_id===id&&r.status==="pending");
 const stale=selected!==null&&(hasPending(selected.reservation_id)||!bookings.some(b=>b.reservation_id===selected.reservation_id&&b.allocation_id===selected.allocation_id&&(b.status==="confirmed"||b.status==="hold")));
 async function claim(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=event.currentTarget;
  const data=new FormData(form);
  const reservationId=String(data.get("reservationId")??"").trim(),secret=String(data.get("secret")??"").trim();
  form.reset();
  await perform(async()=>{await call({action:"claim",reservationId,secret});setRevision(v=>v+1);setMessage("linked");onLinked?.();});
 }
 async function getQuote(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!selected||stale)return;
  const input={reservationId:selected.reservation_id,allocationId:selected.allocation_id,arrival,departure,dropOffer};
  setPreview(null);
  await perform(async()=>{
   const result=z.object({quote}).parse(await call({action:"quote",...input}));
   setPreview({input,quote:result.quote,requestId:crypto.randomUUID()});
  });
 }
 async function send(){
  if(!preview||stale)return;
  await perform(async()=>{
   await call({action:"request",...preview.input,expectedTotal:preview.quote.totalMinor,requestId:preview.requestId});
   setPreview(null);setSelected(null);setMessage("sent");setRevision(v=>v+1);
  });
 }
 async function savePreferences(next:Preferences){
  await perform(async()=>{const result=z.object({preferences:preferencesSchema}).parse(await call({action:"saveEmailPreferences",...next}));setPreferences(result.preferences);setMessage("saved");setRevision(v=>v+1);});
 }
 async function withdraw(id:string){
  await perform(async()=>{await call({action:"withdraw",requestId:id});setWithdrawId(null);setMessage("withdrawn");setRevision(v=>v+1);});
 }
 const unread=events.filter(e=>!e.is_read).length;
 return <section className="space-y-4 rounded-xl border bg-card p-4" aria-label={ar?"حجوزاتي وتحديثاتها":"My bookings and updates"}>
  <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-semibold"><Bell className="size-5 text-primary"/>{ar?"تحديثات حجوزاتي":"My booking updates"}</h3><span aria-live="polite" className="text-xs text-primary">{unread} {ar?"غير مقروء":"unread"}</span></div>
  {message!=="idle"&&<p role="status" className="text-sm text-muted-foreground">{message==="saved"?(ar?"تم حفظ تفضيلات الإشعارات.":"Notification preferences saved."):message==="withdrawn"?(ar?"تم سحب طلب التعديل دون تغيير الحجز.":"Request withdrawn; booking unchanged."):message==="sent"?(ar?"تم إرسال الطلب للمراجعة. الحجز لم يتغير بعد.":"Request sent for review. Your booking has not changed yet."):message==="linked"?(ar?"تم ربط الحجز بحسابك.":"Booking linked."):message==="conflict"?(ar?"الطلب غير متاح أو السعر أو حالة الحجز تغيرت. حدّث البيانات وأعد التسعير.":"Unavailable, or the booking or quote changed. Refresh and requote."):(ar?"تعذّر تحميل البيانات أو تنفيذ الطلب.":"Unable to load or complete the request.")}</p>}
  <details><summary className="cursor-pointer text-sm font-medium">{ar?"ربط حجز بحسابي":"Link a reservation"}</summary>
   <form onSubmit={claim} className="mt-3 grid gap-2"><p>{ar?"يمكنك لصق الرقم والرمز معًا في معرّف الحجز.":"Paste both credentials into Reservation ID."}</p>
    <label className="grid gap-1 text-sm">{ar?"معرّف الحجز":"Reservation ID"}<input name="reservationId" onPaste={pasteInvitation} required maxLength={36} className={field}/></label>
    <label className="grid gap-1 text-sm">{ar?"رمز الربط من الفندق":"Claim code from hotel"}<input name="secret" onPaste={pasteInvitation} type="password" autoComplete="off" required minLength={64} maxLength={64} className={field}/></label>
    <button type="submit" disabled={busy} className={button}>{ar?"ربط الحجز":"Link booking"}</button>
   </form>
  </details>
  <button className={button} disabled={busy} onClick={()=>setRevision(v=>v+1)}>{ar?"تحديث الحجوزات والإشعارات":"Refresh bookings and updates"}</button>
  {!loaded?<p className="text-sm text-muted-foreground">{ar?"لم يتم تحميل الحجوزات بعد.":"Bookings not loaded yet."}</p>:bookings.length===0?<p className="text-sm text-muted-foreground">{ar?"لا توجد حجوزات مرتبطة بحسابك.":"No linked bookings."}</p>:bookings.map(b=><article key={b.reservation_id} className="space-y-2 rounded-lg border p-3"><p className="flex items-center gap-2 text-sm font-medium"><CalendarDays className="size-4"/>{b.arrival} — {b.departure}</p><p className="text-sm">{money(b.total_minor,b.currency,ar)} · {kinds[b.status]?.[ar?0:1]??b.status}</p><CustomerSettlementSummary key={b.allocation_id+":"+events.filter(e=>e.reservation_id===b.reservation_id&&(e.kind==="receipt_recorded"||e.kind==="refund_recorded"||e.kind==="settlement_corrected")).map(e=>e.event_key).join(",")} scope={scope} token={token} ar={ar} reservationId={b.reservation_id}/>{(b.status==="confirmed"||b.status==="hold")&&<button className={button} disabled={busy||hasPending(b.reservation_id)} onClick={()=>selectBooking(b)}>{hasPending(b.reservation_id)?(ar?"طلب قائم قيد المراجعة":"Request pending"):(ar?"طلب تعديل الإقامة":"Request date change")}</button>}</article>)}
  {selected&&<form onSubmit={getQuote} className="space-y-3 rounded-lg border p-3">
   <p className="font-medium">{ar?"التواريخ الجديدة":"New stay dates"}</p>
   <div className="grid gap-2 sm:grid-cols-2">
    <label className="grid gap-1 text-sm">{ar?"الوصول":"Arrival"}<input type="date" required disabled={busy} value={arrival} onChange={e=>{setArrival(e.target.value);setPreview(null);}} className={field}/></label>
    <label className="grid gap-1 text-sm">{ar?"المغادرة":"Departure"}<input type="date" required disabled={busy} value={departure} onChange={e=>{setDeparture(e.target.value);setPreview(null);}} className={field}/></label>
   </div>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dropOffer} disabled={busy} onChange={e=>{setDropOffer(e.target.checked);setPreview(null);}}/>{ar?"إعادة التسعير بدون العرض السابق":"Requote without previous promotion"}</label>
   {stale&&<p role="status" className="text-sm">{ar?"تغير الحجز. اختره من جديد.":"Booking changed. Select it again."}</p>}
   <button type="submit" className={button} disabled={busy||stale}>{ar?"تحقق من التوافر والسعر":"Check availability and price"}</button>
   {preview&&<div className="space-y-2 rounded-md bg-muted/50 p-3 text-sm">
    <p>{ar?"السعر الحالي":"Current total"}: {money(preview.quote.previousTotalMinor,preview.quote.currency,ar)}</p>
    <p className="font-semibold">{ar?"السعر الجديد":"New total"}: {money(preview.quote.totalMinor,preview.quote.currency,ar)}</p>
    <p>{ar?"فرق السعر":"Price difference"}: {money(preview.quote.totalMinor-preview.quote.previousTotalMinor,preview.quote.currency,ar)}</p>
    <p className="text-muted-foreground">{ar?"بإرسال الطلب توافق على السعر الموضح. التعديل مشروط بموافقة الفندق ولا يعد دفعًا.":"Submitting accepts the displayed price. Hotel approval is required; no payment is taken."}</p>
    <button type="button" className={button} disabled={busy||stale} onClick={()=>void send()}>{ar?"أوافق وأرسل الطلب":"Accept and submit request"}</button>
   </div>}
  </form>}
  <div className="space-y-2"><h4 className="font-medium">{ar?"سجل طلبات تعديل الإقامة":"Stay change request history"}</h4>
   {loaded&&history.length===0&&<p className="text-sm text-muted-foreground">{ar?"لا توجد طلبات تعديل.":"No amendment requests."}</p>}
   {history.map(r=><article key={r.request_id} className="space-y-2 rounded-lg border p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium">{r.arrival} — {r.departure}</p><span className="text-xs rounded-full bg-muted px-2 py-1">{requestLabels[r.status][ar?0:1]}</span></div>
    <p className="text-sm">{money(r.total_minor,r.currency,ar)}</p>
    <p className="text-xs text-muted-foreground">{ar?"تاريخ الطلب":"Requested"}: {new Date(r.created_at).toLocaleString(ar?"ar":"en")}</p>
    {r.decided_at&&<p className="text-xs text-muted-foreground">{ar?"آخر قرار":"Decision"}: {new Date(r.decided_at).toLocaleString(ar?"ar":"en")}</p>}
    {r.status==="pending"&&(withdrawId===r.request_id?<div className="space-y-2"><p className="text-sm">{ar?"هل تريد سحب طلب التعديل؟ سيظل حجزك كما هو.":"Withdraw this amendment request? Your booking stays unchanged."}</p><div className="flex gap-2"><button className={button} disabled={busy} onClick={()=>void withdraw(r.request_id)}>{ar?"تأكيد السحب":"Confirm withdrawal"}</button><button className={button} disabled={busy} onClick={()=>setWithdrawId(null)}>{ar?"رجوع":"Back"}</button></div></div>:<button className={button} disabled={busy} onClick={()=>setWithdrawId(r.request_id)}>{ar?"سحب الطلب":"Withdraw request"}</button>)}
   </article>)}
  </div>
  {preferences&&<div className="space-y-2 rounded-lg border p-3">
   <h4 className="font-medium">{ar?"تفضيلات إشعارات البريد":"Email notification preferences"}</h4>
   <p className="text-xs text-muted-foreground">{ar?"تسجيل رغبتك في استقبال البريد عند تفعيل خدمة الإرسال. الإشعارات داخل الموقع مستقلة عن هذه الإعدادات.":"Record your preferences for when email delivery is enabled. In-app updates are independent."}</p>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={preferences.bookingEmail} disabled={busy} onChange={e=>void savePreferences({...preferences,bookingEmail:e.target.checked})}/>{ar?"تحديثات حجوزاتي بالبريد":"Booking updates by email"}</label>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={preferences.offerEmail} disabled={busy} onChange={e=>void savePreferences({...preferences,offerEmail:e.target.checked})}/>{ar?"العروض المشترك بها بالبريد":"Subscribed offers by email"}</label>
  </div>}
  <div className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-medium">{ar?"إشعارات الحجز":"Reservation notifications"}</h4><button className={button} aria-pressed={unreadOnly} onClick={()=>setUnreadOnly(v=>!v)}>{unreadOnly?(ar?"عرض الكل":"Show all"):(ar?"غير المقروء فقط":"Unread only")}</button></div>
   {events.filter(e=>!unreadOnly||!e.is_read).map(e=><article key={e.event_key} className="space-y-1 rounded-lg border p-3"><p className="font-medium text-sm">{kinds[e.kind]?.[ar?0:1]??e.kind}</p>
    {e.arrival&&e.departure&&<p className="text-xs">{e.arrival} — {e.departure}</p>}
    {e.total_minor!==null&&e.currency&&<p className="text-sm">{money(e.total_minor,e.currency,ar)}</p>}
    <p className="text-xs text-muted-foreground">{new Date(e.event_at).toLocaleString(ar?"ar":"en")}</p>
    {!e.is_read&&<button className={button} disabled={busy} onClick={()=>void perform(async()=>{await call({action:"readEvent",eventKey:e.event_key});setRevision(v=>v+1);})}>{ar?"تحديد كمقروء":"Mark as read"}</button>}
   </article>)}
   {loaded&&events.filter(e=>!unreadOnly||!e.is_read).length===0&&<p className="text-sm text-muted-foreground">{ar?"لا توجد تحديثات.":"No updates."}</p>}
  </div>
 </section>;
}
