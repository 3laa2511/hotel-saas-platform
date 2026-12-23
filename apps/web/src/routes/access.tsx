import {PasswordRecovery} from "@/components/customer/password-recovery";
import { PortalHome } from "@/components/property/portal-home";
import { CustomerOfferInbox } from "@/components/customer/customer-offer-inbox";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Building2, CalendarDays, ShieldCheck } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";

export const Route = createFileRoute("/access")({
  head: () => ({ meta: [{ title: "Sign in & accounts · Hotel Platform" }, { name: "description", content: "Guest, staff and company account access." }] }),
  validateSearch: (q:Record<string,unknown>):{preview?:"demo"; companyId?:string; propertyId?:string}=>({
    ...(q["preview"]==="demo"?{preview:"demo" as const}:{}),
    ...(typeof q["companyId"]==="string"&&typeof q["propertyId"]==="string"?{companyId:q["companyId"],propertyId:q["propertyId"]}:{}),
  }),
  component: AccessPage,
});

type Audience = "guest" | "staff" | "company";
type GuestMode = "signin" | "signup" | "booking";

function AccessPage() {
 const {t,locale}=usePreferences();
 const query=Route.useSearch();
 if(query.preview==="demo")return <><aside className="mx-auto max-w-6xl rounded-lg border bg-muted p-3 text-sm">{t.workspacePortal.previewNote} <Link to="/access" search={{}} className="underline">{t.workspacePortal.portal}</Link></aside><AccessPreview/></>;
 if(query.companyId&&query.propertyId)return <div className="mx-auto max-w-xl space-y-4"><Link className="underline" to="/access" search={{}}>{t.workspacePortal.portal}</Link><p>{t.workspacePortal.guestHelp}</p><CustomerOfferInbox ar={locale==="ar"}/></div>;
 return <><div className="mx-auto max-w-xl"><PasswordRecovery ar={locale==="ar"} allowCompletion/></div><PortalHome entry="management" shared/></>;
}
function AccessPreview() {
  const { locale } = usePreferences();
  const ar = locale === "ar";
  const [audience, setAudience] = useState<Audience>("guest");
  const [guestMode, setGuestMode] = useState<GuestMode>("signin");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [bookingRef, setBookingRef] = useState("");
  const [notice, setNotice] = useState("");
  const [staffMode, setStaffMode] = useState<"signin" | "invitation">("signin");
  const [companyMode, setCompanyMode] = useState<"signin" | "request">("signin");
  const [inviteToken, setInviteToken] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyOwner, setCompanyOwner] = useState("");
  const [companyContact, setCompanyContact] = useState("");
  const [firstProperty, setFirstProperty] = useState("");
  const [propertyCount, setPropertyCount] = useState("1");
  const copy = {
    title: ar ? "أهلاً بك في عالم ضيافتنا" : "Welcome to your stay",
    subtitle: ar ? "ادخل إلى حسابك أو تابع حجزك، أو انتقل إلى بوابة فريق العمل." : "Sign in, manage a booking, or continue to the team workspace.",
    guest: ar ? "النزلاء" : "Guests", staff: ar ? "الموظفون" : "Staff", company: ar ? "إدارة الشركة" : "Company",
    guestTitle: ar ? "حساب النزيل" : "Guest account", staffTitle: ar ? "دخول الموظفين" : "Staff sign in",
    companyTitle: ar ? "دخول إدارة الشركة" : "Company management sign in",
    email: ar ? "البريد الإلكتروني أو رقم الهاتف" : "Email address or phone",
    password: ar ? "كلمة المرور" : "Password", name: ar ? "الاسم الكامل" : "Full name",
    signIn: ar ? "تسجيل الدخول" : "Sign in", signUp: ar ? "إنشاء حساب" : "Create account",
    lookup: ar ? "متابعة حجز برقم الحجز" : "Find a booking", bookingRef: ar ? "رقم الحجز" : "Booking reference",
    forgot: ar ? "نسيت كلمة المرور؟" : "Forgot password?", continue: ar ? "متابعة" : "Continue",
    invitation: ar ? "حسابات الموظفين تُنشأ بدعوة معتمدة من الإدارة، ولا يوجد تسجيل موظفين عام." : "Staff accounts are provisioned by an authorized invitation. Public staff registration is disabled.",
    companyNote: ar ? "حسابات الشركات تُفعّل بعد اعتماد الشركة ومسؤولها الأول." : "Company access is enabled only after the company and its initial administrator are approved.",
    guestNote: ar ? "يمكنك إتمام الحجز كضيف، ثم إنشاء حساب وربطه بالحجز بعد التحقق." : "You can book as a guest, then create an account and securely link your booking.",
  };
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (audience === "staff" && staffMode === "invitation") {
      if (!inviteToken.trim() || !fullName.trim() || !identifier.trim() || password.length < 10) { setNotice(ar ? "أكمل رمز الدعوة والاسم والبريد وكلمة مرور لا تقل عن 10 أحرف." : "Enter the invitation token, name, email and a password of at least 10 characters."); return; }
      setNotice(ar ? "معاينة قبول دعوة فقط: لم يتم التحقق من الرمز أو إنشاء حساب. في النظام الفعلي ستُفحص صلاحية الدعوة ونطاقها وانتهاؤها واستخدامها السابق." : "Invitation acceptance preview only: the token was not validated and no account was created. The live flow must validate expiry, scope, revocation and single use."); return;
    }
    if (audience === "company" && companyMode === "request") {
      if (!companyName.trim() || !companyOwner.trim() || !companyContact.trim() || !firstProperty.trim()) { setNotice(ar ? "أكمل بيانات الشركة والمسؤول ووسيلة التواصل وأول منشأة." : "Complete company, owner, contact and first-property details."); return; }
      setNotice(ar ? "تم تجهيز طلب اعتماد توضيحي بحالة قيد المراجعة. لم تُنشأ شركة أو صلاحية مسؤول." : "Demo onboarding request prepared as pending review. No company or administrator privileges were created."); return;
    }
    if (audience === "guest" && guestMode === "booking") {
      setNotice(ar ? "هذه معاينة فقط. في النسخة المتصلة سيتم التحقق من رقم الحجز وعامل تحقق إضافي دون كشف بيانات الحجز." : "Preview only. In the connected product, the booking reference and an additional verification factor will be checked without exposing booking details.");
      return;
    }
    if (guestMode === "signup" && audience === "guest" && (!fullName.trim() || !identifier.trim())) {
      setNotice(ar ? "أدخل الاسم ووسيلة التواصل." : "Enter your name and contact method.");
      return;
    }
    if (!identifier.trim() || (!password.trim() && guestMode !== "signup")) {
      setNotice(ar ? "أكمل البيانات المطلوبة." : "Complete the required fields.");
      return;
    }
    setNotice(ar ? "واجهة تجريبية فقط: لم يتم إنشاء حساب أو تسجيل دخول فعلي." : "UI preview only: no account was created and no sign-in occurred.");
  };
  const activeTitle = audience === "guest" ? copy.guestTitle : audience === "staff" ? copy.staffTitle : copy.companyTitle;

  return (
    <div className="mx-auto grid min-h-[calc(100dvh-7rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1fr_0.9fr]">
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-4" />{ar ? "دخول آمن حسب نوع الحساب" : "Secure access by account type"}</div>
        <div>
          <p className="text-sm font-medium text-primary">{ar ? "منصة إدارة الضيافة" : "Hospitality management platform"}</p>
          <h1 className="mt-3 max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">{copy.title}</h1>
          <p className="mt-4 max-w-xl text-base leading-8 text-muted-foreground">{copy.subtitle}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to="/book" className="flex items-center gap-3 rounded-xl border bg-card p-4 transition hover:border-primary/50 hover:bg-accent/40">
            <span className="rounded-lg bg-primary/10 p-2 text-primary"><CalendarDays className="size-5" /></span>
            <span><strong className="block text-sm">{ar ? "احجز إقامتك" : "Book your stay"}</strong><span className="text-xs text-muted-foreground">{ar ? "لا تحتاج إلى حساب للبدء" : "No account needed to start"}</span></span>
          </Link>
          <Link to="/reservations" className="flex items-center gap-3 rounded-xl border bg-card p-4 transition hover:border-primary/50 hover:bg-accent/40">
            <span className="rounded-lg bg-primary/10 p-2 text-primary"><Building2 className="size-5" /></span>
            <span><strong className="block text-sm">{ar ? "بوابة الفندق الداخلية" : "Hotel workspace"}</strong><span className="text-xs text-muted-foreground">{ar ? "معاينة الواجهة التشغيلية" : "Operations UI preview"}</span></span>
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <h2 className="text-xl font-semibold">{ar ? "اختر بوابة الدخول" : "Choose your access"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{ar ? "كل نوع حساب له صلاحيات ومساحة عمل منفصلة." : "Each account type has a separate workspace and permissions."}</p>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label={ar ? "نوع الحساب" : "Account type"}>
          {(["guest", "staff", "company"] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={audience === item} onClick={() => { setAudience(item); setNotice(""); }} className={`rounded-md px-2 py-2 text-sm font-medium transition ${audience === item ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{item === "guest" ? copy.guest : item === "staff" ? copy.staff : copy.company}</button>)}
        </div>
        <h3 className="mt-6 text-lg font-semibold">{activeTitle}</h3>
        {audience === "guest" ? (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              {(["signin", "signup", "booking"] as const).map((mode) => <button key={mode} type="button" onClick={() => { setGuestMode(mode); setNotice(""); }} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${guestMode === mode ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"}`}>{mode === "signin" ? copy.signIn : mode === "signup" ? copy.signUp : copy.lookup}</button>)}
            </div>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              {guestMode === "signup" && <label className="block space-y-1.5 text-sm"><span>{copy.name}</span><input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" autoComplete="name" /></label>}
              {guestMode === "booking" ? <label className="block space-y-1.5 text-sm"><span>{copy.bookingRef}</span><input required value={bookingRef} onChange={(e) => setBookingRef(e.target.value)} placeholder="e.g. HTL-2026-0001" className="h-11 w-full rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" /></label> : <label className="block space-y-1.5 text-sm"><span>{copy.email}</span><input required value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" autoComplete="username" /></label>}
              {guestMode === "signin" && <label className="block space-y-1.5 text-sm"><span>{copy.password}</span><input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" autoComplete="current-password" /></label>}
              <button type="submit" className="h-11 w-full rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">{guestMode === "signup" ? copy.signUp : guestMode === "booking" ? copy.continue : copy.signIn}</button>
            </form>
            <p className="mt-4 text-xs leading-6 text-muted-foreground">{copy.guestNote}</p>
          </>
        ) : audience === "staff" && staffMode === "invitation" ? (
          <>
            <div className="mt-4 flex gap-2"><button type="button" onClick={() => { setStaffMode("signin"); setNotice(""); }} className="rounded-full border px-3 py-1.5 text-xs">{ar ? "العودة لتسجيل الدخول" : "Back to sign in"}</button></div>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <label className="block space-y-1.5 text-sm"><span>{ar ? "رمز الدعوة" : "Invitation token"}</span><input required value={inviteToken} onChange={(e) => setInviteToken(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" autoComplete="one-time-code" /></label>
              <label className="block space-y-1.5 text-sm"><span>{copy.name}</span><input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" autoComplete="name" /></label>
              <label className="block space-y-1.5 text-sm"><span>{copy.email}</span><input required value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" autoComplete="email" /></label>
              <label className="block space-y-1.5 text-sm"><span>{ar ? "إنشاء كلمة مرور (10 أحرف على الأقل)" : "Create password (10+ characters)"}</span><input required minLength={10} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" autoComplete="new-password" /></label>
              <button type="submit" className="h-11 w-full rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">{ar ? "قبول الدعوة" : "Accept invitation"}</button>
            </form>
            <p className="mt-3 text-xs leading-6 text-muted-foreground">{ar ? "الدعوة المفترضة مرتبطة بشركة وعقار وقسم ودور محدد، لمرة واحدة وبمدة صلاحية. لا تمنح صلاحية مدير المنصة." : "An invitation is scoped to a company, property, department and role; it is single-use and expires. It cannot grant platform-admin access."}</p>
          </>
        ) : audience === "company" && companyMode === "request" ? (
          <>
            <div className="mt-4"><button type="button" onClick={() => { setCompanyMode("signin"); setNotice(""); }} className="rounded-full border px-3 py-1.5 text-xs">{ar ? "العودة لتسجيل الدخول" : "Back to sign in"}</button></div>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <label className="block space-y-1.5 text-sm"><span>{ar ? "اسم الشركة / المجموعة" : "Company / group name"}</span><input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" /></label>
              <label className="block space-y-1.5 text-sm"><span>{ar ? "اسم المالك أو المسؤول المقترح" : "Owner / proposed administrator"}</span><input required value={companyOwner} onChange={(e) => setCompanyOwner(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" /></label>
              <label className="block space-y-1.5 text-sm"><span>{ar ? "بريد أو هاتف للتواصل" : "Contact email or phone"}</span><input required value={companyContact} onChange={(e) => setCompanyContact(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" /></label>
              <div className="grid grid-cols-2 gap-3"><label className="block space-y-1.5 text-sm"><span>{ar ? "عدد المنشآت" : "Property count"}</span><input required type="number" min="1" max="500" value={propertyCount} onChange={(e) => setPropertyCount(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" /></label><label className="block space-y-1.5 text-sm"><span>{ar ? "أول منشأة" : "First property"}</span><input required value={firstProperty} onChange={(e) => setFirstProperty(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" /></label></div>
              <button type="submit" className="h-11 w-full rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">{ar ? "إرسال طلب الاعتماد" : "Submit approval request"}</button>
            </form>
            <p className="mt-3 text-xs leading-6 text-muted-foreground">{ar ? "الطلب لا ينشئ شركة أو حسابًا بصلاحيات إدارية. المنصة تتحقق من الشركة وتعيّن المسؤول الأول بعد الموافقة." : "The request does not create a company or privileged account. Platform verification and approval must precede initial-admin provisioning."}</p>
          </>
        ) : (
          <>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <label className="block space-y-1.5 text-sm"><span>{copy.email}</span><input required value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" autoComplete="username" /></label>
              <label className="block space-y-1.5 text-sm"><span>{copy.password}</span><input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3 outline-none focus:ring-2 focus:ring-ring" autoComplete="current-password" /></label>
              <button type="submit" className="h-11 w-full rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">{copy.signIn}</button>
            </form>
            <div className="mt-4 rounded-lg bg-muted/60 p-3 text-xs leading-6 text-muted-foreground">{audience === "staff" ? copy.invitation : copy.companyNote}</div>
            {audience === "staff" && <button type="button" onClick={() => { setStaffMode("invitation"); setNotice(""); }} className="text-xs font-medium text-primary hover:underline">{ar ? "لديك دعوة؟ قبول دعوة الموظف" : "Have an invitation? Accept staff invitation"}</button>}
            {audience === "company" && <button type="button" onClick={() => { setCompanyMode("request"); setNotice(""); }} className="text-xs font-medium text-primary hover:underline">{ar ? "تقديم طلب انضمام شركة / مجموعة فنادق" : "Request company / hotel-group onboarding"}</button>}
          </>
        )}
        {notice && <p role="status" className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm leading-6">{notice}</p>}
        <div className="mt-6 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground"><Link to="/" className="inline-flex items-center gap-1 hover:text-foreground"><ArrowLeft className="size-3.5" />{ar ? "العودة للتطبيق" : "Back to app"}</Link><span>{ar ? "نسخة واجهة تجريبية" : "UI preview"}</span></div>
      </section>
    </div>
  );
}
