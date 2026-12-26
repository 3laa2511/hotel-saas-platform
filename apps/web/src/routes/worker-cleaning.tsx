import {useCallback,useState,type FormEvent} from "react";
import {createFileRoute} from "@tanstack/react-router";
import {z} from "zod";
import {WorkforcePushSettings,disableWorkforceDevicePush} from "@/components/property/workforce-push-settings";
import {DevelopmentConsole} from "@/components/property/development-console";
import {HrDocumentsConsole} from "@/components/property/hr-documents-console";
import {WorkforceConsole} from "@/components/property/workforce-console";
import {CleaningTasksConsole} from "@/components/property/cleaning-tasks-console";

const scopeSchema=z.object({companyId:z.string().uuid(),propertyId:z.string().uuid()});
const languages=z.enum(["ar","en","hi","bn"]);
type Lang=z.infer<typeof languages>;
type Scope=z.infer<typeof scopeSchema>;
const copy={
 ar:{title:"مهامي اليوم",subtitle:"تنظيف الغرف",email:"البريد الإلكتروني",password:"كلمة المرور",signIn:"دخول",signOut:"خروج",loading:"جارٍ التحميل",error:"تعذر تسجيل الدخول. تحقق من البيانات.",expired:"انتهت الجلسة. سجّل الدخول مرة أخرى.",logout:"تم إغلاق الجلسة محليًا؛ لم يتأكد إلغاؤها على الخادم.",scope:"افتح رابط الفندق الذي أرسله المشرف.",welcome:"استخدم حساب العمل الخاص بك. لا تشارك كلمة المرور."},
 en:{title:"My room tasks",subtitle:"Housekeeping",email:"Email",password:"Password",signIn:"Sign in",signOut:"Sign out",loading:"Loading",error:"Sign-in failed. Check your details.",expired:"Session expired. Sign in again.",logout:"Signed out locally; server revocation not confirmed.",scope:"Open the hotel link provided by your supervisor.",welcome:"Use your own work account. Do not share your password."},
 hi:{title:"मेरे कमरे के काम",subtitle:"सफाई",email:"ईमेल",password:"पासवर्ड",signIn:"लॉग इन",signOut:"लॉग आउट",loading:"लोड हो रहा है",error:"लॉग इन नहीं हुआ। जानकारी जाँचें।",expired:"सत्र समाप्त। फिर लॉग इन करें।",logout:"स्थानीय लॉग आउट हुआ; सर्वर पर पुष्टि नहीं हुई।",scope:"पर्यवेक्षक द्वारा दिया गया होटल लिंक खोलें।",welcome:"अपना कार्य खाता इस्तेमाल करें। पासवर्ड साझा न करें।"},
 bn:{title:"আমার কক্ষের কাজ",subtitle:"হাউসকিপিং",email:"ইমেইল",password:"পাসওয়ার্ড",signIn:"লগ ইন",signOut:"লগ আউট",loading:"লোড হচ্ছে",error:"লগ ইন হয়নি। তথ্য যাচাই করুন।",expired:"সেশনের মেয়াদ শেষ। আবার লগ ইন করুন।",logout:"স্থানীয়ভাবে লগ আউট হয়েছে; সার্ভারে নিশ্চিত হয়নি।",scope:"সুপারভাইজারের দেওয়া হোটেলের লিংক খুলুন।",welcome:"নিজের কাজের অ্যাকাউন্ট ব্যবহার করুন। পাসওয়ার্ড শেয়ার করবেন না।"}
};
export const Route=createFileRoute("/worker-cleaning")({
 validateSearch:(search)=>{const s=scopeSchema.safeParse(search);return s.success?s.data:{companyId:"",propertyId:""};},
 head:()=>({meta:[{title:"Housekeeping · My room tasks"},{name:"robots",content:"noindex, nofollow"}]}),
 component:WorkerCleaningPage,
});
function WorkerCleaningPage(){const s=scopeSchema.safeParse(Route.useSearch());return s.success?<WorkerPortal key={s.data.companyId+":"+s.data.propertyId} scope={s.data}/>:<WorkerPortal scope={null}/>;}
function WorkerPortal({scope}:{scope:Scope|null}){
 const [language,setLanguage]=useState<Lang>("en"),[token,setToken]=useState<string|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState<"error"|"expired"|"logout"|null>(null);
 const t=copy[language];
 const expire=useCallback(()=>{setToken(null);setMessage("expired");},[]);
 async function login(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy||!scope)return;const f=e.currentTarget,d=new FormData(f),email=String(d.get("email")??""),password=String(d.get("password")??"");f.reset();setBusy(true);setMessage(null);try{
  const r=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password,branch:String(d.get("branch")??"").trim()}),cache:"no-store"});
  if(!r.ok)throw Error("login");
  setToken(z.object({accessToken:z.string().min(1).max(8192)}).parse(await r.json()).accessToken);
 }catch{setMessage("error");}finally{setBusy(false);}}
 async function logout(){if(!token||busy)return;const current=token;setToken(null);setBusy(true);setMessage(null);try{if(scope)await disableWorkforceDevicePush(scope,current).catch(()=>false);const r=await fetch("/api/auth/logout",{method:"POST",headers:{Authorization:"Bearer "+current},cache:"no-store"});if(!r.ok&&r.status!==401)setMessage("logout");}catch{setMessage("logout");}finally{setBusy(false);}}
 const field="min-h-12 w-full rounded-lg border border-input bg-background p-3 text-base",button="min-h-12 rounded-lg bg-primary px-4 py-3 text-base font-semibold text-primary-foreground disabled:opacity-50";
 return <main lang={language} dir={language==="ar"?"rtl":"ltr"} className="min-h-dvh bg-background text-foreground px-4 pb-10 pt-5"><div className="mx-auto max-w-xl space-y-4">
 <header className="meridian-surface flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="text-sm text-muted-foreground">{t.subtitle}</p><h1 className="text-2xl font-semibold">{t.title}</h1></div>
 <label className="grid gap-1 text-xs">Language / اللغة<select aria-label="Language" value={language} className="min-h-11 rounded-lg border bg-background p-2 text-base" onChange={e=>{const v=languages.safeParse(e.target.value);if(v.success)setLanguage(v.data);}}><option value="en">English</option><option value="ar">العربية</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option></select></label></header>
 {message&&<p role="status" className="rounded-lg border p-3 text-sm">{t[message]}</p>}
 {!scope?<p className="rounded-lg border p-4">{t.scope}</p>:!token?<form className="meridian-surface grid gap-4 p-5" onSubmit={login}><p className="text-sm text-muted-foreground">{t.welcome}</p><label className="grid gap-1 text-sm">{{ar:"كود المنشأة",en:"Hotel code",hi:"होटल कोड",bn:"হোটেল কোড"}[language]}<input className={field} name="branch" required maxLength={96} disabled={busy}/></label><label className="grid gap-1 text-sm">{{ar:"اسم المستخدم أو البريد",en:"Username or email",hi:"उपयोगकर्ता नाम या ईमेल",bn:"ব্যবহারকারীর নাম বা ইমেল"}[language]}<input className={field} type="text" name="email" autoComplete="username" maxLength={254} required disabled={busy}/></label><label className="grid gap-1 text-sm">{t.password}<input className={field} type="password" name="password" autoComplete="current-password" maxLength={1024} required disabled={busy}/></label><button className={button} type="submit" disabled={busy}>{busy?t.loading:t.signIn}</button></form>:<>
 <div className="flex justify-end"><button className="min-h-11 rounded-lg border px-4 font-medium" disabled={busy} onClick={()=>void logout()}>{t.signOut}</button></div>
 <WorkforcePushSettings scope={scope} token={token} ar={language==="ar"}/>
 <WorkforceConsole scope={scope} token={token} language={language} onExpired={expire}/>
 <CleaningTasksConsole scope={scope} token={token} ar={language==="ar"} workerLanguage={language} onExpired={expire}/>
 <DevelopmentConsole scope={scope} token={token} manager={false} ar={language==="ar"} onExpired={expire}/>
 <HrDocumentsConsole scope={scope} token={token} manager={false} ar={language==="ar"} onExpired={expire}/>
 </>}</div></main>;
}
