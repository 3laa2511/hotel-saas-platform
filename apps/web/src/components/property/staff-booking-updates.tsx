import { useEffect,useState,type FormEvent } from "react";
import { z } from "zod";
import { SettlementCorrectionConsole } from "./settlement-correction-console";
import { OperationalFinance } from "./operational-finance";
import { StaffSettlementConsole } from "@/components/customer/reservation-settlement-panels";
import { GroupBillingConsole } from "./group-billing-console";
import { CorporateAgingConsole } from "./corporate-aging-console";
import { CorporateAccountConsole } from "./corporate-account-console";
import { OperationalTeamsConsole } from "./operational-teams-console";
import { MaintenanceAssignments } from "./maintenance-assignments";
import { MaintenanceConsole } from "./maintenance-console";
import { CleaningDispatch } from "./cleaning-dispatch";
import { HousekeepingPerformance } from "./housekeeping-performance";
import { WorkforceConsole } from "./workforce-console";
import { CleaningTasksConsole } from "./cleaning-tasks-console";
import { HousekeepingReadinessConsole } from "./housekeeping-readiness-console";
import { GroupStayConsole } from "./group-stay-console";
import { PreventiveMaintenance } from "./preventive-maintenance";
import { MaintenanceAnalytics } from "./maintenance-analytics";
import { RoomHistoryReport } from "./room-history-report";
import { DailyRoomBoard } from "./daily-room-board";
import { FrontOfficeConsole } from "./front-office-console";
import { StaffGroupConsole } from "./staff-group-console";
import { StaffOfferConsole } from "./staff-offer-console";
import { CalendarClock, KeyRound } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";
const uuid=z.string().uuid();
const scopeSchema=z.object({companyId:uuid,propertyId:uuid});
type Scope=z.infer<typeof scopeSchema>;
const row=z.object({request_id:uuid,reservation_id:uuid,arrival:z.string(),departure:z.string(),currency:z.string().length(3),total_minor:z.number().int(),status:z.literal("pending")});
type Pending=z.infer<typeof row>;
const button="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const field="min-w-0 rounded-md border bg-background p-2 text-sm";
export function StaffBookingUpdates(){
 const {locale}=usePreferences();
 const [scope,setScope]=useState<Scope|null>(null);
 useEffect(()=>{
  const q=new URLSearchParams(window.location.search);
  if(q.getAll("companyId").length!==1||q.getAll("propertyId").length!==1)return;
  const parsed=scopeSchema.safeParse({companyId:q.get("companyId"),propertyId:q.get("propertyId")});
  if(parsed.success)setScope(parsed.data);
 },[]);
 return scope?<Panel key={scope.companyId+":"+scope.propertyId} scope={scope} ar={locale==="ar"}/>:null;
}
function Panel({scope,ar}:{scope:Scope;ar:boolean}){
 const [token,setToken]=useState<string|null>(null);
 const [items,setItems]=useState<Pending[]>([]);
 const [loaded,setLoaded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [claim,setClaim]=useState<{id:string;code:string}|null>(null);
 const [selected,setSelected]=useState<string|null>(null);
 const [reason,setReason]=useState("");
 const [message,setMessage]=useState<"none"|"error"|"conflict"|"expired"|"saved"|"logoutFailed">("none");
 const [revision,setRevision]=useState(0);
 async function call(action:Record<string,string|boolean>,signal?:AbortSignal){
  const response=await fetch("/api/staff/booking-updates",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,...action}),cache:"no-store",...(signal?{signal}:{})});
  if(response.status===401){if(!signal?.aborted){setToken(null);setClaim(null);setItems([]);setLoaded(false);setSelected(null);setMessage("expired");}throw new Error("expired");}
  if(response.status===409||response.status===403)throw new Error("conflict");
  if(!response.ok)throw new Error("error");
  return response.json() as Promise<unknown>;
 }
 useEffect(()=>{
  if(!token)return;
  const controller=new AbortController();
  let running=false;
  const refresh=async()=>{
   if(running||controller.signal.aborted)return;
   running=true;
   try{
    const parsed=z.object({items:z.array(row)}).parse(await call({action:"pendingRequests"},controller.signal));
    if(!controller.signal.aborted){setItems(parsed.items);setLoaded(true);}
   }catch(error){if(!controller.signal.aborted&&!(error instanceof Error&&error.message==="expired")){setItems([]);setLoaded(false);setMessage(error instanceof Error&&error.message==="conflict"?"conflict":"error");}}
   finally{running=false;}
  };
  void refresh();
  const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void refresh();},30000);
  return ()=>{controller.abort();window.clearInterval(timer);};
  // The current scoped token and revision define the active polling session.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[scope.companyId,scope.propertyId,token,revision]);
 async function perform(fn:()=>Promise<void>){
  if(busy)return;
  setBusy(true);setMessage("none");
  try{await fn();}catch(error){if(!(error instanceof Error&&error.message==="expired"))setMessage(error instanceof Error&&error.message==="conflict"?"conflict":"error");}finally{setBusy(false);}
 }
 async function login(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form);
  const email=String(data.get("email")??""),password=String(data.get("password")??"");
  form.reset();
  await perform(async()=>{
   const response=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password,branch:String(data.get("branch")??"").trim()}),cache:"no-store"});
   if(!response.ok)throw new Error("error");
   setToken(z.object({accessToken:z.string().min(1).max(8192)}).parse(await response.json()).accessToken);
  });
 }
 async function issue(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form);
  const id=String(data.get("reservationId")??"").trim();
  form.reset();setClaim(null);
  await perform(async()=>{
   const result=z.object({claimCode:z.string().regex(/^[0-9a-f]{64}$/)}).parse(await call({action:"issueClaim",reservationId:id}));
   setClaim({id,code:result.claimCode});
  });
 }
 async function decide(approve:boolean){
  if(!selected||!reason.trim()||!items.some(x=>x.request_id===selected))return;
  await perform(async()=>{
   await call({action:"decide",requestId:selected,approve,reason});
   setSelected(null);setReason("");setMessage("saved");setRevision(v=>v+1);
  });
 }
 async function logout(){
  if(!token||busy)return;
  setClaim(null);setItems([]);setLoaded(false);setSelected(null);setReason("");setToken(null);
  setBusy(true);setMessage("none");
  try{
   const response=await fetch("/api/auth/logout",{method:"POST",headers:{Authorization:"Bearer "+token},cache:"no-store"});
   if(!response.ok&&response.status!==401)setMessage("logoutFailed");
  }catch{setMessage("logoutFailed");}finally{setBusy(false);}
 }
 const messages={none:"",error:ar?"تعذّر تنفيذ الطلب أو تحميل القائمة.":"Unable to complete request or load queue.",conflict:ar?"لا توجد صلاحية أو تغيّر السعر/التوافر. الحجز الأصلي محفوظ.":"Access denied or quote/availability changed. Original booking preserved.",expired:ar?"انتهت الجلسة، سجّل الدخول مجددًا.":"Session expired; sign in again.",saved:ar?"تم حفظ القرار وإتاحته للعميل في الإشعارات.":"Decision saved and available in customer notifications.",logoutFailed:ar?"أُغلقت الجلسة محليًا، لكن لم يتأكد إلغاؤها على الخادم.":"Local session cleared; server logout not confirmed."};
 return <section className="mb-4 space-y-4 rounded-xl border bg-card p-4" aria-label={ar?"طلبات تعديل الإقامة الحقيقية":"Live stay amendment requests"}>
  <a className={button+" inline-flex"} href={"/worker-cleaning?"+new URLSearchParams(scope).toString()}>{ar?"فتح رابط بوابة عامل النظافة":"Open cleaning worker portal"}</a>
  <h2 className="flex items-center gap-2 font-semibold"><CalendarClock className="size-5 text-primary"/>{ar?"طلبات تعديل الإقامة وربط العملاء":"Stay amendments and customer linking"}</h2>
  {message!=="none"&&<p role="status" className="text-sm text-muted-foreground">{messages[message]}</p>}
  {!token?<form onSubmit={login} className="grid gap-2 sm:grid-cols-2">
    <p className="text-sm text-muted-foreground sm:col-span-2">{ar?"هذه الوظائف تستخدم حسابًا حقيقيًا وصلاحيات الفندق، ولا تعتمد على الدور التجريبي.":"These functions require a real staff account and hotel permissions, not the preview role."}</p>
    <label className="grid gap-1 text-sm">{ar?"كود المنشأة":"Hotel code"}<input name="branch" required maxLength={96} className={field}/></label>
    <label className="grid gap-1 text-sm">{ar?"اسم المستخدم أو البريد":"Username or email"}<input name="email" type="text" required autoComplete="username" maxLength={254} className={field}/></label>
    <label className="grid gap-1 text-sm">{ar?"كلمة المرور":"Password"}<input name="password" type="password" required autoComplete="current-password" maxLength={1024} className={field}/></label>
    <button type="submit" disabled={busy} className={button+" sm:col-span-2"}>{ar?"دخول الموظف":"Staff sign in"}</button>
   </form>:<>
    <div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={()=>setRevision(v=>v+1)}>{ar?"تحديث الطلبات":"Refresh requests"}</button><button className={button} disabled={busy} onClick={()=>void logout()}>{ar?"خروج":"Sign out"}</button></div>
    <DailyRoomBoard scope={scope} token={token} ar={ar}/>
    <RoomHistoryReport scope={scope} token={token} ar={ar}/>
    <MaintenanceAnalytics scope={scope} token={token} ar={ar}/>
    <PreventiveMaintenance scope={scope} token={token} ar={ar}/>
    <FrontOfficeConsole scope={scope} token={token} ar={ar}/>
    <GroupStayConsole scope={scope} token={token} ar={ar}/>
    <HousekeepingReadinessConsole scope={scope} token={token} ar={ar}/>
    <WorkforceConsole scope={scope} token={token} language={ar?"ar":"en"} manager/>
    <CleaningTasksConsole scope={scope} token={token} ar={ar}/>
    <HousekeepingPerformance scope={scope} token={token} ar={ar}/>
    <CleaningDispatch scope={scope} token={token} ar={ar}/>
    <MaintenanceConsole scope={scope} token={token} ar={ar}/>
    <MaintenanceAssignments scope={scope} token={token} ar={ar}/>
    <OperationalTeamsConsole scope={scope} token={token} ar={ar}/>
    <StaffGroupConsole scope={scope} token={token} ar={ar}/>
    <CorporateAccountConsole scope={scope} token={token} ar={ar}/>
    <CorporateAgingConsole scope={scope} token={token} ar={ar}/>
    <GroupBillingConsole scope={scope} token={token} ar={ar}/>
    <StaffOfferConsole scope={scope} token={token} ar={ar}/>
    <OperationalFinance scope={scope} token={token} ar={ar}/>
    <StaffSettlementConsole scope={scope} token={token} ar={ar}/>
    <SettlementCorrectionConsole scope={scope} token={token} ar={ar}/>
    <details><summary className="flex cursor-pointer items-center gap-2 text-sm font-medium"><KeyRound className="size-4"/>{ar?"إصدار رمز ربط حجز":"Issue booking claim code"}</summary>
     <form onSubmit={issue} className="mt-3 grid gap-2">
      <label className="grid gap-1 text-sm">{ar?"معرّف الحجز":"Reservation ID"}<input name="reservationId" required maxLength={36} className={field}/></label>
      <button type="submit" disabled={busy} className={button}>{ar?"إصدار رمز لمدة 24 ساعة":"Issue 24-hour claim code"}</button>
     </form>
     {claim&&<div className="mt-3 space-y-2 rounded-lg border p-3 text-sm"><p>{ar?"شارك الرمز فقط مع صاحب البريد المؤكد عبر قناة آمنة.":"Share only with the verified recipient through a secure channel."}</p><p className="break-all" dir="ltr">{claim.id}</p><code className="block break-all" dir="ltr">{claim.code}</code><button className={button} onClick={()=>setClaim(null)}>{ar?"إخفاء الرمز":"Hide code"}</button></div>}
    </details>
    {!loaded?<p className="text-sm text-muted-foreground">{ar?"لم يتم تحميل قائمة الطلبات.":"Request queue not loaded."}</p>:items.length===0?<p className="text-sm text-muted-foreground">{ar?"لا توجد طلبات معلقة.":"No pending requests."}</p>:items.map(item=>{
     const fmt=new Intl.NumberFormat(ar?"ar":"en",{style:"currency",currency:item.currency});
     const total=fmt.format(item.total_minor/10**(fmt.resolvedOptions().maximumFractionDigits??2));
     return <article key={item.request_id} className="space-y-2 rounded-lg border p-3"><p className="text-xs break-all">{ar?"الحجز":"Reservation"}: {item.reservation_id}</p><p className="font-medium">{item.arrival} — {item.departure}</p><p className="text-sm">{ar?"الإجمالي الذي وافق عليه العميل":"Customer-accepted total"}: {total}</p><button className={button} disabled={busy} onClick={()=>{setSelected(item.request_id);setReason("");}}>{ar?"مراجعة القرار":"Review decision"}</button>
      {selected===item.request_id&&<div className="space-y-2"><label className="grid gap-1 text-sm">{ar?"سبب القرار":"Decision reason"}<textarea value={reason} disabled={busy} onChange={e=>setReason(e.target.value)} maxLength={500} className={field}/></label><p className="text-xs text-muted-foreground">{ar?"الاعتماد يعيد التحقق من السعر والتوافر. لا يتم تحصيل مبالغ هنا.":"Approval rechecks quote and availability. No payment is collected here."}</p><div className="flex gap-2"><button className={button} disabled={busy||!reason.trim()} onClick={()=>void decide(true)}>{ar?"اعتماد التعديل":"Approve"}</button><button className={button} disabled={busy||!reason.trim()} onClick={()=>void decide(false)}>{ar?"رفض الطلب":"Reject"}</button></div></div>}
     </article>;
    })}
   </>}
 </section>;
}
