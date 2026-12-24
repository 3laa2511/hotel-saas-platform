import {StaffReception} from "./staff-reception";
import {startTab,portalHeaders,forgetTab} from "@/services/portal-session";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import {z} from "zod";
import {Link} from "@tanstack/react-router";
import {WorkforcePushSettings,disableWorkforceDevicePush} from "@/components/property/workforce-push-settings";
import {HrDocumentsConsole} from "@/components/property/hr-documents-console";
import {DevelopmentConsole} from "@/components/property/development-console";
import {RecruitmentConsole} from "@/components/property/recruitment-console";
import {JobProfileConsole} from "@/components/property/job-profile-console";
import {SupervisorAccessConsole} from "@/components/property/supervisor-access-console";
import {PropertyTransferConsole} from "@/components/property/property-transfer-console";
import {StaffAccessConsole} from "@/components/property/staff-access-console";
import {WorkforceConsole} from "@/components/property/workforce-console";
import {usePreferences} from "@/providers/preferences-provider";
import {useWorkforceSession,workforceChoicesSchema,type WorkforceLanguage} from "@/providers/workforce-session-provider";
const scopeSchema=z.object({companyId:z.string().uuid(),propertyId:z.string().uuid()});
type Scope=z.infer<typeof scopeSchema>;
const field="min-h-11 w-full rounded-md border bg-background p-2 text-sm";
const button="min-h-11 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-50";
export function LiveWorkforcePage({section}:{section:"attendance"|"scheduling"|"leave"|"people"}){
 const {locale}=usePreferences();
 const {setAudience,languageOverride,setLanguageOverride,token,setToken,choices,setChoices,selected,setSelected,manager,setManager,session,setSession,busy,setBusy,notice,setNotice}=useWorkforceSession();
 // Derive the default from hydrated preferences; preserve explicit HR language across routes.
 const language=languageOverride??locale;
 const [preferred,setPreferred]=useState<Scope|null>(null);
 const tr=(a:string,e:string,h:string,b:string)=>language==="ar"?a:language==="hi"?h:language==="bn"?b:e;
 useEffect(()=>{const q=new URLSearchParams(window.location.search);const s=scopeSchema.safeParse({companyId:q.get("companyId"),propertyId:q.get("propertyId")});if(s.success)setPreferred(s.data);},[]);
 const expire=useCallback(()=>{setToken(null);setChoices(null);setSelected("");setSession(null);setNotice("expired");},[setToken,setChoices,setSelected,setSession,setNotice]);
 const choice=choices?.items.find(x=>x.property_id===selected);
 async function login(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;const f=e.currentTarget,d=new FormData(f),email=String(d.get("email")??""),password=String(d.get("password")??"");f.reset();setBusy(true);setNotice("");let fresh:string|null=null;
  try{
   const r=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json",...startTab()},body:JSON.stringify({email,password,portal:"staff",branch:String(d.get("branch")??"").trim()}),cache:"no-store"});
   if(!r.ok)throw Error("login");
   fresh=z.object({accessToken:z.string().min(1).max(8192)}).parse(await r.json()).accessToken;
   const q=await fetch("/api/reservation/workforce",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+fresh},body:JSON.stringify({action:"scopes"}),cache:"no-store"});
   if(!q.ok)throw Error("scope");const list=workforceChoicesSchema.parse(await q.json());
   const initial=list.items.find(x=>x.property_id===preferred?.propertyId&&x.company_id===preferred?.companyId)??(list.items.length===1&&!preferred?list.items[0]:undefined);
   setChoices(list);setSelected(initial?.property_id??"");setManager(!!initial?.can_manage&&!initial.can_self);setAudience("staff");setToken(fresh);
  }catch{const headers=portalHeaders();forgetTab();setNotice("failed");if(fresh){try{await fetch("/api/auth/logout",{method:"POST",headers:{...headers,Authorization:"Bearer "+fresh},cache:"no-store"});}catch{/* no local session retained */}}}finally{setBusy(false);}
 }
 async function acceptInvite(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!token||busy)return;
  const f=e.currentTarget,d=new FormData(f),invitationId=String(d.get("invitationId")??"").trim(),code=String(d.get("code")??"").trim();
  f.reset();setBusy(true);setNotice("");
  try{
   const r=await fetch("/api/reservation/workforce",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({action:"inviteAccept",invitationId,code}),cache:"no-store"});
   if(r.status===401){expire();return;}
   if(!r.ok||!z.object({ok:z.literal(true)}).parse(await r.json()).ok)throw Error("invite");
   const q=await fetch("/api/reservation/workforce",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({action:"scopes"}),cache:"no-store"});
   if(!q.ok)throw Error("scope");
   const list=workforceChoicesSchema.parse(await q.json()),first=list.items[0];
   setChoices(list);setSelected(first?.property_id??"");setManager(!!first?.can_manage&&!first.can_self);
  }catch{setNotice("failed");}finally{setBusy(false);}
 }
 async function open(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!token||!choice||busy)return;const scope={companyId:choice.company_id,propertyId:choice.property_id};if(manager?!choice.can_manage:!choice.can_self)return;setBusy(true);setNotice("");try{const r=await fetch("/api/reservation/workforce",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope,action:manager?"managerList":"selfList"}),cache:"no-store"});if(r.status===401){expire();return;}if(!r.ok||z.object({managerView:z.boolean()}).parse(await r.json()).managerView!==manager)throw Error("scope");setSession({scope,manager});}catch{setNotice("failed");}finally{setBusy(false);}}
 async function logout(){if(!token||busy)return;const headers=portalHeaders();forgetTab();const current=token;const priorScope=session?.scope;setToken(null);setChoices(null);setSession(null);setSelected("");setBusy(true);setNotice("");try{if(priorScope)await disableWorkforceDevicePush(priorScope,current).catch(()=>false);const r=await fetch("/api/auth/logout",{method:"POST",headers:{...headers,Authorization:"Bearer "+current},cache:"no-store"});if(!r.ok&&r.status!==401)setNotice("logout");}catch{setNotice("logout");}finally{setBusy(false);}}
 const title=section==="attendance"?tr("الحضور والانصراف","Attendance","उपस्थिति","উপস্থিতি"):section==="scheduling"?tr("جدولة الورديات","Shift scheduling","पाली अनुसूची","শিফট সূচি"):section==="people"?tr("سجل الموظفين الفعلي","Live staff directory","कर्मचारी सूची","কর্মী তালিকা"):tr("إدارة الإجازات","Leave management","छुट्टी प्रबंधन","ছুটি ব্যবস্থাপনা");
 return <section data-testid="live-workforce-page" lang={language} dir={language==="ar"?"rtl":"ltr"} className="mx-auto max-w-4xl space-y-4 p-4"><header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">{title}</h1><p className="text-sm text-muted-foreground">{tr("نظام الموارد البشرية الفعلي","Live workforce system","वास्तविक कार्यबल प्रणाली","লাইভ কর্মী ব্যবস্থা")}</p></div><label className="grid gap-1 text-xs">Language / اللغة<select value={language} className={field} onChange={e=>setLanguageOverride(e.target.value as WorkforceLanguage)}><option value="ar">العربية</option><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option></select></label></header>
 {notice&&<p role="status" className="rounded-md border p-3 text-sm">{notice==="expired"?tr("انتهت الجلسة، سجل الدخول مجددًا.","Session expired. Sign in again.","सत्र समाप्त। फिर लॉग इन करें।","সেশনের মেয়াদ শেষ। আবার লগ ইন করুন।"):notice==="logout"?tr("تم الخروج محليًا دون تأكيد الخادم.","Signed out locally; server confirmation unavailable.","स्थानीय लॉग आउट हुआ।","স্থানীয়ভাবে লগ আউট হয়েছে।"):tr("تعذر الدخول أو الصلاحية غير متاحة لهذا الفندق.","Sign-in failed or this hotel scope is not authorized.","लॉग इन या अनुमति विफल।","লগ ইন বা অনুমতি ব্যর্থ।")}</p>}
 <nav aria-label={tr("أقسام الموارد البشرية","Workforce sections","कार्यबल अनुभाग","কর্মী বিভাগ")} className="flex flex-wrap gap-2 text-sm"><Link className="rounded-md border px-3 py-2" to="/attendance">{tr("الحضور","Attendance","उपस्थिति","উপস্থিতি")}</Link><Link className="rounded-md border px-3 py-2" to="/shift-scheduling">{tr("الورديات","Shifts","पाली","শিফট")}</Link><Link className="rounded-md border px-3 py-2" to="/leave-management">{tr("الإجازات","Leave","छुट्टी","ছুটি")}</Link><Link className="rounded-md border px-3 py-2" to="/people-access" search={{}}>{tr("الملف الوظيفي","Staff profile","कर्मचारी प्रोफ़ाइल","কর্মীর প্রোফাইল")}</Link></nav>
 {token&&choice&&section==="attendance"&&<StaffReception key={choice.company_id+choice.property_id+token.length} companyId={choice.company_id} propertyId={choice.property_id} token={token} ar={language==="ar"} expire={expire}/>}
 {!token ? (
  <form className="grid gap-3 rounded-xl border bg-card p-4" onSubmit={login}>
    <p className="text-sm">{tr("استخدم اسم المستخدم وكلمة المرور وكود الفندق الذي سلّمه لك المدير.","Use the username, password and hotel code provided by your manager.","अधिकृत होटल कोड और कार्य खाते का उपयोग करें।","ম্যানেজারের দেওয়া ইউজারনেম, পাসওয়ার্ড ও হোটেল কোড ব্যবহার করুন।")}</p>
    <label>{tr("كود الفندق","Hotel code","होटल कोड","হোটেল কোড")}<input className={field} name="branch" required maxLength={96} disabled={busy} autoComplete="off"/></label>
    <label className="grid gap-1 text-sm">{tr("اسم المستخدم","Username","उपयोगकर्ता नाम","ব্যবহারকারীর নাম")}<input className={field} type="text" name="email" autoComplete="username" maxLength={32} required disabled={busy}/></label>
    <label>{tr("كلمة المرور","Password","पासवर्ड","পাসওয়ার্ড")}<input className={field} type="password" name="password" autoComplete="current-password" maxLength={1024} required disabled={busy}/></label>
    <button className={button} type="submit" disabled={busy}>{tr("تسجيل الدخول","Sign in","लॉग इन","লগ ইন")}</button>
  </form>
) : (<><div className="flex flex-wrap justify-end gap-2">{session&&<span className="self-center text-sm">{choice?.property_name}</span>}{session&&<button className={button} disabled={busy} onClick={()=>{if(!session||!token)return;const previous=session.scope;setBusy(true);void disableWorkforceDevicePush(previous,token).catch(()=>false).finally(()=>{setSession(null);setBusy(false);});}}>{tr("تغيير الفندق أو وضع العمل","Change hotel or mode","होटल या मोड बदलें","হোটেল বা মোড বদলান")}</button>}<button className={button} disabled={busy} onClick={()=>void logout()}>{tr("تسجيل الخروج","Sign out","लॉग आउट","লগ আউট")}</button></div>{!session?<><form className="grid gap-3 rounded-xl border bg-card p-4" onSubmit={acceptInvite}><h3 className="font-semibold">{language==="ar"?"قبول دعوة لمستخدم لديه حساب بالفعل":"Accept an invitation for an existing account"}</h3><label>{language==="ar"?"معرف الدعوة":"Invitation ID"}<input className={field} name="invitationId" required maxLength={36}/></label><label>{language==="ar"?"رمز الدعوة":"Invitation code"}<input className={field} name="code" type="password" autoComplete="off" required maxLength={64}/></label><button type="submit" className={button} disabled={busy}>{language==="ar"?"قبول الدعوة":"Accept invitation"}</button></form><form className="grid gap-3 rounded-xl border bg-card p-4" onSubmit={open}><p>{tr("الفنادق المصرح بها","Authorized hotels","अधिकृत होटल","অনুমোদিত হোটেল")} · {choices?.items.length??0}/{choices?.count??0}</p><label>{tr("الفندق","Hotel","होटल","হোটেল")}<select data-testid="workforce-hotel-select" aria-label={tr("الفندق","Hotel","होटल","হোটেল")} className={field} value={selected} onChange={e=>{const x=choices?.items.find(y=>y.property_id===e.target.value);setSelected(e.target.value);setManager(!!x?.can_manage&&!x.can_self);}} disabled={busy||!choices?.items.length}>{!choice&&<option disabled value="">—</option>}{choices?.items.map(x=><option key={x.property_id} value={x.property_id}>{x.company_name} · {x.property_name} ({x.property_code})</option>)}</select></label><label>{tr("وضع العمل","Access mode","प्रवेश प्रकार","প্রবেশ ধরন")}<select className={field} value={manager?"manager":"self"} disabled={!choice||busy} onChange={e=>setManager(e.target.value==="manager")}>{choice?.can_self&&<option value="self">{tr("الموظف","Employee","कर्मचारी","কর্মী")}</option>}{choice?.can_manage&&<option value="manager">{tr("الإدارة","Manager","प्रबंधक","ব্যবস্থাপক")}</option>}</select></label><button type="submit" className={button} disabled={busy||!choice}>{tr("فتح النظام","Open workspace","कार्यस्थान खोलें","কর্মক্ষেত্র খুলুন")}</button></form></>:<>{section==="people"&&<JobProfileConsole key={session.scope.companyId+":"+session.scope.propertyId+":job:"+session.manager} scope={session.scope} token={token} manager={session.manager} ar={language==="ar"} onExpired={expire}/>} {section==="people"&&<HrDocumentsConsole key={session.scope.propertyId+":documents:"+session.manager} scope={session.scope} token={token} manager={session.manager} ar={language==="ar"} onExpired={expire}/>} {section==="people"&&<DevelopmentConsole key={session.scope.propertyId+":development:"+session.manager} scope={session.scope} token={token} manager={session.manager} ar={language==="ar"} onExpired={expire}/>} {session.manager&&section==="people"&&<RecruitmentConsole key={session.scope.propertyId+":recruitment"} scope={session.scope} token={token} ar={language==="ar"} onExpired={expire}/>} {session.manager&&section==="people"&&<SupervisorAccessConsole key={session.scope.companyId+":"+session.scope.propertyId+":supervisor"} scope={session.scope} token={token} ar={language==="ar"} onExpired={expire}/>} {session.manager&&section==="people"&&<PropertyTransferConsole key={session.scope.companyId+":"+session.scope.propertyId+":transfer"} scope={session.scope} token={token} ar={language==="ar"} onExpired={expire}/>} {session.manager&&section==="people"&&<StaffAccessConsole key={session.scope.propertyId} scope={session.scope} token={token} ar={language==="ar"} onExpired={expire}/>} {!session.manager&&<WorkforcePushSettings scope={session.scope} token={token} ar={language==="ar"}/>}<WorkforceConsole key={session.scope.companyId+":"+session.scope.propertyId+":"+session.manager} scope={session.scope} token={token} language={language} manager={session.manager} onExpired={expire}/></>}</>)}
 </section>;
}
