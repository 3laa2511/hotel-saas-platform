import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, Search, UserRoundPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { PermissionDenied } from "@/components/states";
import { pageHead } from "@/config/head";
import { createGuestProfilePreview, findGuestProfilePotentialMatches, type GuestPreferredLanguage } from "@/services/guest-profiles";
import { useGuestDirectoryPreview } from "@/providers/guest-directory-preview-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkspace } from "@/providers/workspace-provider";
import { useStaffWorkPreview } from "@/providers/staff-work-preview-provider";
import { GuestRelationshipPreview } from "@/components/property/guest-relationship-preview";
export const Route = createFileRoute("/guest-directory")({ head: () => pageHead("دليل النزلاء", "Guest Directory", "Property-scoped guest profile preview"), component: GuestDirectoryPage });
function GuestDirectoryPage() {
  const { locale } = usePreferences(); const { canAccess, propertyId, property } = useWorkspace();
  const { profiles, setProfiles } = useGuestDirectoryPreview(); const { activeEmployeeId } = useStaffWorkPreview(); const ar = locale === "ar";
  const [query,setQuery]=useState(""); const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [phone,setPhone]=useState("");
  const [language,setLanguage]=useState<GuestPreferredLanguage>("ar"); const [allowSeparate,setAllowSeparate]=useState(false); const [notice,setNotice]=useState("");
  const matches=useMemo(()=>findGuestProfilePotentialMatches(profiles,{displayName:name,email,phone}),[profiles,name,email,phone]);
  const filtered=useMemo(()=>{const term=query.trim().toLocaleLowerCase(ar?"ar":"en");return profiles.filter(p=>[p.displayName,p.email,p.phone].some(v=>v.toLocaleLowerCase(ar?"ar":"en").includes(term)));},[profiles,query,ar]);
  const create=()=>{if(!name.trim()){setNotice(ar?"اكتب اسم النزيل أولًا.":"Enter the guest name first.");return;}
    if(matches.length&&!allowSeparate){setNotice(ar?"راجع الاسم أو البريد أو الهاتف المتطابق وأكد أنه شخص مختلف.":"Review the matching name, email or phone and confirm this is a different person.");return;}
    setProfiles(current=>[...current,createGuestProfilePreview({propertyId,displayName:name.trim(),email:email.trim(),phone:phone.trim(),preferredLanguage:language},current.length+1)]);
    setNotice(ar?"أُضيف ملف معاينة محلي، ولن يُحفظ بعد إعادة التحميل.":"Local preview profile added; it will not persist after reload.");
    setName("");setEmail("");setPhone("");setLanguage("ar");setAllowSeparate(false);
  };
  if(!canAccess("guestDirectory")) return <div className="panel"><PermissionDenied/></div>;
  return <div className="min-w-0 space-y-5">
    <PageHeader crumb={ar?"الضيوف":"Guests"} title={ar?"دليل النزلاء":"Guest directory"} subtitle={ar?"ملفات تعريف تشغيلية منفصلة عن الحجوزات وحسابات الدخول وجهات السداد.":"Operational profiles separate from reservations, login accounts and payers."} meta={<span className="rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">{ar?"معاينة محلية فقط":"Local preview only"}</span>}/>
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border bg-card p-4"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4"/>{ar?"ملفات المعاينة":"Preview profiles"}</div><p className="mt-2 text-2xl font-semibold tabular-nums">{profiles.length}</p><p className="mt-1 text-xs text-muted-foreground">{property?.name[locale]??propertyId}</p></div>
      <div className="rounded-xl border bg-card p-4"><p className="text-sm font-medium">{ar?"حدود النطاق":"Scope boundary"}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{ar?"هذه قائمة معاينة خاصة بالفندق الحالي وليست سجل هوية موحدًا على مستوى الشركة.":"This is a current-property preview, not the company's canonical identity store."}</p></div>
    </div>
    <section className="rounded-xl border bg-card p-4 sm:p-5"><div className="flex items-center gap-2"><UserRoundPlus className="size-5 text-primary"/><h2 className="font-semibold">{ar?"إنشاء ملف نزيل":"Create guest profile"}</h2></div>
      <p className="mt-1 text-xs text-muted-foreground">{ar?"لا تدخل جواز سفر أو رقم هوية أو بيانات دفع أو معلومات طبية هنا.":"Do not enter passport, national ID, payment-card or medical data here."}</p>
      <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-muted-foreground sm:col-span-2">{ar?"الاسم المعروض *":"Display name *"}<input value={name} onChange={e=>{setName(e.target.value);setAllowSeparate(false);setNotice("");}} className="mt-1 h-11 w-full rounded-lg border bg-background px-3 text-sm text-foreground"/></label>
        {matches.length>0&&<div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 sm:col-span-2"><div className="flex items-center gap-2 text-sm font-medium"><AlertCircle className="size-4"/>{ar?"بيانات مطابقة محتملة تحتاج مراجعة":"Potential matching identity requires review"}</div><p className="mt-1 text-xs text-muted-foreground">{ar?"تطابق الاسم أو وسيلة التواصل ليس إثبات هوية. لا يوجد دمج تلقائي.":"A name or contact match is not identity proof. No automatic merge occurs."}</p>{matches.map(match=><p key={match.profile.id} className="mt-1 text-xs">{match.profile.displayName} · {match.profile.id} · {match.matchedOn.map((field)=>field==="name"?(ar?"الاسم":"name"):field==="email"?(ar?"البريد":"email"):(ar?"الهاتف":"phone")).join("، ")}</p>)}<label className="mt-3 flex items-start gap-2 text-xs"><input type="checkbox" checked={allowSeparate} onChange={e=>setAllowSeparate(e.target.checked)} className="mt-0.5 size-4"/>{ar?"أؤكد أنه شخص مختلف ويحتاج ملفًا منفصلًا.":"I confirm this is a different person who needs a separate profile."}</label></div>}
        <label className="text-xs font-medium text-muted-foreground">{ar?"البريد (اختياري)":"Email (optional)"}<input type="email" value={email} onChange={e=>{setEmail(e.target.value);setAllowSeparate(false);setNotice("");}} className="mt-1 h-11 w-full rounded-lg border bg-background px-3 text-sm text-foreground"/></label>
        <label className="text-xs font-medium text-muted-foreground">{ar?"الهاتف (اختياري)":"Phone (optional)"}<input type="tel" value={phone} onChange={e=>{setPhone(e.target.value);setAllowSeparate(false);setNotice("");}} className="mt-1 h-11 w-full rounded-lg border bg-background px-3 text-sm text-foreground"/></label>
        <label className="text-xs font-medium text-muted-foreground sm:col-span-2">{ar?"اللغة المفضلة":"Preferred language"}<select value={language} onChange={e=>setLanguage(e.target.value as GuestPreferredLanguage)} className="mt-1 h-11 w-full rounded-lg border bg-background px-3 text-sm text-foreground"><option value="ar">{ar?"العربية":"Arabic"}</option><option value="en">{ar?"الإنجليزية":"English"}</option><option value="fr">{ar?"الفرنسية":"French"}</option></select></label>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center"><button onClick={create} type="button" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"><UserRoundPlus className="size-4"/>{ar?"إضافة ملف للمعاينة":"Add preview profile"}</button><p role="status" className="min-h-5 text-xs text-muted-foreground">{notice}</p></div>
    </section>
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card"><div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">{ar?"قائمة النزلاء":"Guest list"}</h2><p className="mt-1 text-xs text-muted-foreground">{ar?"بحث بالاسم أو البريد أو الهاتف.":"Search by name, email or phone."}</p></div><label className="relative w-full sm:max-w-sm"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={ar?"ابحث عن نزيل...":"Search guests..."} className="h-11 w-full rounded-lg border bg-background ps-9 pe-3 text-sm"/></label></div>
      {filtered.length?<div className="grid gap-2 p-3 sm:p-4 md:grid-cols-2">{filtered.map(p=><article key={p.id} className="min-w-0 rounded-lg border p-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="break-words text-sm font-semibold">{p.displayName}</p><p className="mt-1 break-all text-xs text-muted-foreground">{p.email|| (ar?"لا يوجد بريد":"No email")}</p><p className="mt-1 text-xs text-muted-foreground">{p.phone|| (ar?"لا يوجد هاتف":"No phone")}</p></div><span className="rounded-md bg-muted px-2 py-1 text-[11px]">{p.preferredLanguage.toUpperCase()}</span></div><p className="mt-3 border-t pt-2 text-[11px] text-muted-foreground">{p.id} · {ar?"معاينة":"Preview"}</p></article>)}</div>:<div className="px-4 py-10 text-center"><Users className="mx-auto size-8 text-muted-foreground"/><p className="mt-2 text-sm font-medium">{ar?(query?"لا توجد نتائج مطابقة":"لا توجد ملفات نزلاء بعد"):(query?"No matching guests":"No guest profiles yet")}</p><p className="mt-1 text-xs text-muted-foreground">{ar?"لا توجد سجلات وهمية محمّلة مسبقًا.":"No fictional records are preloaded."}</p></div>}
    </section>
    <GuestRelationshipPreview key={propertyId} locale={locale} propertyId={propertyId} actorId={activeEmployeeId} enabled={canAccess("guestDirectory")} profiles={profiles} setProfiles={setProfiles} />
    <p className="text-xs leading-5 text-muted-foreground">{ar?"البيانات داخل الذاكرة فقط وتُمسح عند إعادة التحميل أو تغيير الفندق. الربط بالحجوزات والهوية الموحدة للشركة لم يُنفذ بعد.":"In-memory only; records reset on reload or property switch. Reservation linking and company-wide canonical identity are not implemented."}</p>
  </div>;
}
