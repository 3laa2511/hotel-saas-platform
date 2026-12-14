import {useCallback,useEffect,useState,type FormEvent} from "react";
import {z} from "zod";
import {WorkforceConsole} from "@/components/property/workforce-console";
import {usePreferences} from "@/providers/preferences-provider";

const scopeSchema=z.object({companyId:z.string().uuid(),propertyId:z.string().uuid()});
type Scope=z.infer<typeof scopeSchema>;
type Language="ar"|"en"|"hi"|"bn";
const field="min-h-11 w-full rounded-md border bg-background p-2 text-sm";
const button="min-h-11 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-50";
export function LiveWorkforcePage({section}:{section:"attendance"|"scheduling"|"leave"}){
 const {locale}=usePreferences();
 const [language,setLanguage]=useState<Language>(locale==="ar"?"ar":"en");
 const [companyId,setCompanyId]=useState(""),[propertyId,setPropertyId]=useState(""),[manager,setManager]=useState(false);
 const [session,setSession]=useState<{scope:Scope;token:string;manager:boolean}|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const tr=(a:string,e:string,h:string,b:string)=>language==="ar"?a:language==="hi"?h:language==="bn"?b:e;
 useEffect(()=>{const q=new URLSearchParams(window.location.search);const s=scopeSchema.safeParse({companyId:q.get("companyId"),propertyId:q.get("propertyId")});if(s.success){setCompanyId(s.data.companyId);setPropertyId(s.data.propertyId);}},[]);
 const expire=useCallback(()=>{setSession(null);setNotice("expired");},[]);
 async function login(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;
  const scope=scopeSchema.safeParse({companyId:companyId.trim(),propertyId:propertyId.trim()});if(!scope.success){setNotice("scope");return;}
  const f=e.currentTarget,d=new FormData(f),email=String(d.get("email")??""),password=String(d.get("password")??"");f.reset();setBusy(true);setNotice("");let token:string|null=null;
  try{
   const r=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password}),cache:"no-store"});
   if(!r.ok)throw Error("login");
   token=z.object({accessToken:z.string().min(1).max(8192)}).parse(await r.json()).accessToken;
   const check=await fetch("/api/reservation/workforce",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({...scope.data,action:manager?"managerList":"selfList"}),cache:"no-store"});
   if(!check.ok||z.object({managerView:z.boolean()}).parse(await check.json()).managerView!==manager)throw Error("scope");
   setSession({scope:scope.data,token,manager});
  }catch{setNotice("failed");if(token){try{await fetch("/api/auth/logout",{method:"POST",headers:{Authorization:"Bearer "+token},cache:"no-store"});}catch{/* no local session retained */}}}finally{setBusy(false);}
 }
 async function logout(){if(!session||busy)return;const token=session.token;setSession(null);setBusy(true);setNotice("");try{const r=await fetch("/api/auth/logout",{method:"POST",headers:{Authorization:"Bearer "+token},cache:"no-store"});if(!r.ok&&r.status!==401)setNotice("logout");}catch{setNotice("logout");}finally{setBusy(false);}}
 const title=section==="attendance"?tr("الحضور والانصراف","Attendance","उपस्थिति","উপস্থিতি"):section==="scheduling"?tr("جدولة الورديات","Shift scheduling","पाली अनुसूची","শিফট সূচি"):tr("إدارة الإجازات","Leave management","छुट्टी प्रबंधन","ছুটি ব্যবস্থাপনা");
 return <section lang={language} dir={language==="ar"?"rtl":"ltr"} className="mx-auto max-w-4xl space-y-4 p-4"><header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">{title}</h1><p className="text-sm text-muted-foreground">{tr("نظام الموارد البشرية الفعلي","Live workforce system","वास्तविक कार्यबल प्रणाली","লাইভ কর্মী ব্যবস্থা")}</p></div><label className="grid gap-1 text-xs">Language / اللغة<select value={language} className={field} onChange={e=>setLanguage(e.target.value as Language)}><option value="ar">العربية</option><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option></select></label></header>
 {notice&&<p role="status" className="rounded-md border p-3 text-sm">{notice==="expired"?tr("انتهت الجلسة، سجل الدخول مجددًا.","Session expired. Sign in again.","सत्र समाप्त। फिर लॉग इन करें।","সেশনের মেয়াদ শেষ। আবার লগ ইন করুন।"):notice==="scope"?tr("أدخل معرفي الشركة والفندق الصحيحين.","Enter valid company and property IDs.","सही कंपनी और होटल आईडी दें।","সঠিক কোম্পানি ও হোটেল আইডি দিন।"):notice==="logout"?tr("تم الخروج محليًا دون تأكيد الخادم.","Signed out locally; server confirmation unavailable.","स्थानीय लॉग आउट हुआ।","স্থানীয়ভাবে লগ আউট হয়েছে।"):tr("تعذر الدخول أو الصلاحية غير متاحة لهذا الفندق.","Sign-in failed or this hotel scope is not authorized.","लॉग इन या अनुमति विफल।","লগ ইন বা অনুমতি ব্যর্থ।")}</p>}
 {!session?<form className="grid gap-3 rounded-xl border bg-card p-4" onSubmit={login}><p className="text-sm">{tr("استخدم حساب العمل ومعرفات الفندق الفعلية من الإدارة. لا توجد بيانات تجريبية هنا.","Use your work account and real hotel IDs from management. No preview data is used.","कार्य खाता और वास्तविक होटल आईडी इस्तेमाल करें।","কর্মী অ্যাকাউন্ট ও প্রকৃত হোটেল আইডি ব্যবহার করুন।")}</p><label>{tr("معرف الشركة","Company ID","कंपनी आईडी","কোম্পানি আইডি")}<input value={companyId} onChange={e=>setCompanyId(e.target.value)} className={field} required maxLength={36} disabled={busy}/></label><label>{tr("معرف الفندق","Property ID","होटल आईडी","হোটেল আইডি")}<input value={propertyId} onChange={e=>setPropertyId(e.target.value)} className={field} required maxLength={36} disabled={busy}/></label><label>{tr("نوع الدخول","Access mode","प्रवेश प्रकार","প্রবেশ ধরন")}<select className={field} value={manager?"manager":"self"} disabled={busy} onChange={e=>setManager(e.target.value==="manager")}><option value="self">{tr("الموظف","Employee","कर्मचारी","কর্মী")}</option><option value="manager">{tr("الإدارة","Manager","प्रबंधक","ব্যবস্থাপক")}</option></select></label><label>{tr("البريد الإلكتروني","Email","ईमेल","ইমেইল")}<input className={field} type="email" name="email" autoComplete="username" maxLength={254} required disabled={busy}/></label><label>{tr("كلمة المرور","Password","पासवर्ड","পাসওয়ার্ড")}<input className={field} type="password" name="password" autoComplete="current-password" maxLength={1024} required disabled={busy}/></label><button className={button} type="submit" disabled={busy}>{tr("تسجيل الدخول","Sign in","लॉग इन","লগ ইন")}</button></form>:<><div className="flex justify-end"><button className={button} disabled={busy} onClick={()=>void logout()}>{tr("تسجيل الخروج","Sign out","लॉग आउट","লগ আউট")}</button></div><WorkforceConsole key={session.scope.companyId+":"+session.scope.propertyId+":"+session.manager} scope={session.scope} token={session.token} language={language} manager={session.manager} onExpired={expire}/></>}
 </section>;
}
