import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BedDouble, CalendarDays, Users } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";

export const Route = createFileRoute("/book")({
  head: () => ({ meta: [{ title: "Direct booking · Hotel Platform" }] }),
  component: BookingPage,
});

const categories = [
  { id: "standard", ar: "غرفة قياسية", en: "Standard room" },
  { id: "deluxe", ar: "غرفة ديلوكس", en: "Deluxe room" },
  { id: "suite", ar: "جناح", en: "Suite" },
];

function BookingPage() {
  const { locale } = usePreferences();
  const ar = locale === "ar";
  const [step, setStep] = useState(1);
  const [arrival, setArrival] = useState("2026-12-10");
  const [departure, setDeparture] = useState("2026-12-12");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [category, setCategory] = useState("standard");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notice, setNotice] = useState("");
  const nights = Math.max(0, Math.round((new Date(departure).getTime() - new Date(arrival).getTime()) / 86400000));
  const selected = categories.find((item) => item.id === category)!;
  const next = () => {
    if (step === 1) {
      if (nights < 1 || adults < 1) { setNotice(ar ? "راجع التواريخ وعدد النزلاء." : "Check dates and guest count."); return; }
      setStep(2); setNotice(""); return;
    }
    if (step === 2) { setStep(3); setNotice(""); return; }
    if (!name.trim() || !email.trim() || !phone.trim()) { setNotice(ar ? "أكمل بيانات التواصل." : "Complete contact details."); return; }
    setNotice(ar ? "معاينة فقط: لم يتم إنشاء حجز حقيقي أو إرسال بيانات إلى الفندق." : "Preview only: no real booking was created and no data was sent to the hotel.");
  };
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to="/access" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" />{ar ? "بوابة الحسابات" : "Account access"}</Link>
      <header className="rounded-2xl border bg-card p-6">
        <p className="text-sm text-primary">{ar ? "حجوزات مباشرة" : "Direct reservations"}</p>
        <h1 className="mt-2 text-3xl font-semibold">{ar ? "احجز إقامتك مباشرة" : "Book your stay directly"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{ar ? "ابدأ كضيف، ويمكنك إنشاء حساب بعد الحجز وربطه بطريقة آمنة." : "Start as a guest. You can create an account after booking and securely link it."}</p>
        <div className="mt-5 grid grid-cols-3 gap-2">{(ar ? ["التواريخ والنزلاء", "اختيار الغرفة", "بيانات النزيل"] : ["Dates & guests", "Room selection", "Guest details"]).map((label, i) => <div key={label} className={`rounded-lg border p-3 text-xs ${step === i + 1 ? "border-primary bg-primary/5" : "text-muted-foreground"}`}>{i + 1}. {label}</div>)}</div>
      </header>
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <section className="rounded-2xl border bg-card p-5 sm:p-7">
          {step === 1 && <div className="space-y-4"><h2 className="font-semibold">{ar ? "تفاصيل الإقامة" : "Stay details"}</h2><div className="grid gap-3 sm:grid-cols-2"><label className="space-y-2 text-sm">{ar ? "الوصول" : "Check-in"}<input type="date" value={arrival} onChange={(e) => setArrival(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" /></label><label className="space-y-2 text-sm">{ar ? "المغادرة" : "Check-out"}<input type="date" min={arrival} value={departure} onChange={(e) => setDeparture(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" /></label></div><div className="grid grid-cols-2 gap-3"><label className="space-y-2 text-sm">{ar ? "بالغون" : "Adults"}<input type="number" min="1" max="8" value={adults} onChange={(e) => setAdults(Number(e.target.value))} className="h-11 w-full rounded-md border bg-background px-3" /></label><label className="space-y-2 text-sm">{ar ? "أطفال" : "Children"}<input type="number" min="0" max="6" value={children} onChange={(e) => setChildren(Number(e.target.value))} className="h-11 w-full rounded-md border bg-background px-3" /></label></div></div>}
          {step === 2 && <div className="space-y-3"><h2 className="font-semibold">{ar ? "اختر نوع الإقامة" : "Choose accommodation"}</h2>{categories.map((item) => <button key={item.id} type="button" onClick={() => setCategory(item.id)} className={`flex w-full items-center gap-3 rounded-xl border p-4 text-start ${category === item.id ? "border-primary bg-primary/5" : "hover:bg-accent/40"}`}><BedDouble className="size-5" /><span className="flex-1 text-sm">{ar ? item.ar : item.en}</span><span className="text-xs text-amber-700 dark:text-amber-400">{ar ? "السعر غير معتمد" : "Rate not approved"}</span></button>)}</div>}
          {step === 3 && <div className="space-y-4"><h2 className="font-semibold">{ar ? "بيانات النزيل الرئيسي" : "Lead guest details"}</h2>{[[ar ? "الاسم الكامل" : "Full name", name, setName, "text"], [ar ? "البريد الإلكتروني" : "Email", email, setEmail, "email"], [ar ? "رقم الهاتف" : "Phone", phone, setPhone, "tel"]].map(([label, value, setter, type]) => <label key={String(label)} className="block space-y-2 text-sm">{label as string}<input type={String(type)} value={String(value)} onChange={(e) => (setter as (v: string) => void)(e.target.value)} className="h-11 w-full rounded-md border bg-background px-3" /></label>)}</div>}
          {notice && <p role="status" className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
          <div className="mt-6 flex justify-between border-t pt-4">{step > 1 ? <button type="button" onClick={() => { setStep(step - 1); setNotice(""); }} className="rounded-md border px-4 py-2 text-sm">{ar ? "رجوع" : "Back"}</button> : <span />}<button type="button" onClick={next} className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground">{step === 3 ? (ar ? "إرسال الطلب التجريبي" : "Submit sample request") : (ar ? "متابعة" : "Continue")}</button></div>
        </section>
        <aside className="h-fit space-y-3 rounded-2xl border bg-card p-5"><h2 className="font-semibold">{ar ? "ملخص البحث" : "Search summary"}</h2><p className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays className="size-4" />{arrival} – {departure}</p><p className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4" />{adults} {ar ? "بالغون" : "adults"} · {children} {ar ? "أطفال" : "children"}</p><p className="flex items-center gap-2 text-sm text-muted-foreground"><BedDouble className="size-4" />{ar ? selected.ar : selected.en}</p><p className="text-xl font-semibold">{nights} <span className="text-xs font-normal text-muted-foreground">{ar ? "ليالٍ" : "nights"}</span></p><p className="rounded-lg bg-muted p-3 text-xs leading-6 text-muted-foreground">{ar ? "الأسعار والتوافر تجريبية؛ لا يتم حجز غرفة أو تحصيل أموال." : "Rates and availability are sample-only; no room is held and no payment is collected."}</p><Link to="/access" className="text-xs text-primary">{ar ? "لديك حساب؟ تسجيل الدخول" : "Have an account? Sign in"}</Link></aside>
      </div>
    </div>
  );
}
