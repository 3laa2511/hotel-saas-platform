import { createFileRoute, Link } from "@tanstack/react-router";
import { BedDouble, ShieldCheck, MessagesSquare, ReceiptText } from "lucide-react";
import { usePreferences } from "@/providers/preferences-provider";
export const Route = createFileRoute("/about")({
  component: About,
  head: () => ({ meta: [{ title: "إقامتك معنا · Your stay | HospitalityOS" }] }),
});
function About() {
  const ar = usePreferences().locale === "ar",
    t = (a: string, b: string) => (ar ? a : b);
  return (
    <article className="mx-auto max-w-6xl space-y-6">
      <header className="stay-panorama">
        <span className="stay-kicker">{t("ضيافتنا", "Our hospitality")}</span>
        <h1 className="text-3xl font-bold sm:text-5xl">
          {t("راحتك حقك، من الحجز لحد المغادرة", "Comfort from booking to check-out")}
        </h1>
        <p>
          {t(
            "في فنادقنا، من حقك تعرف تفاصيل إقامتك، تسأل قبل ما تحجز، وتلاقي حد يسمعك لو احتجت مساعدة.",
            "Explore our hotels, ask before booking and reach the people responsible for your stay.",
          )}
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            [
              ReceiptText,
              "السعر واضح قبل ما تقرر",
              "Know the total",
              "راجع الليالي وعدد النزلاء وإجمالي الإقامة بالضريبة. الدفع عند الاستقبال أو بتحويل بنكي بعد التأكيد لو الفندق بيوفّره.",
              "Review dates, guests and the tax-inclusive total. Pay at reception or by bank transfer after confirmation where available.",
            ],
            [
              BedDouble,
              "غرفتك على راحتك",
              "Make yourself comfortable",
              "لو محتاج نظافة أو مفروشات إضافية أو صيانة، تواصل مع الاستقبال من حسابك ووضّح طلبك.",
              "Message reception for housekeeping, fresh linen or maintenance.",
            ],
            [
              ShieldCheck,
              "خصوصيتك تهمنا",
              "Protect your privacy",
              "محادثاتك مرتبطة بحسابك والجهة اللي بتختارها. ما تبعتش كلمة المرور أو رمز التحقق أو بيانات البطاقة في الرسائل.",
              "Your account and selected team determine access. Never send a password, verification code or card details in chat.",
            ],
            [
              MessagesSquare,
              "صوتك يوصل",
              "We listen",
              "تقدر تكلم مدير الفندق مباشرة، أو تراسل صاحب المنصة وتقدّم شكوى خاصة بعيدًا عن صندوق الاستقبال. في الطوارئ اتصل بخدمات الطوارئ المحلية.",
              "Contact the hotel manager, reach the platform owner or send a private complaint outside reception. For emergencies, call local emergency services.",
            ],
          ] as const
        ).map(([Icon, a, b, c, d]) => (
          <section
            key={b}
            className="rounded-3xl border bg-card p-6 text-card-foreground shadow-sm"
          >
            <Icon className="mb-4 size-12 rounded-2xl bg-brand-soft p-3 text-brand-ink" />
            <h2 className="text-xl font-bold">{t(a, b)}</h2>
            <p className="mt-2 leading-8 text-muted-foreground">{t(c, d)}</p>
          </section>
        ))}
      </div>
      <footer className="flex flex-wrap gap-4">
        <Link to="/book" className="rounded-xl bg-teal-800 px-6 py-3 font-bold text-white">
          {t("استكشف الفنادق", "Explore hotels")}
        </Link>
        <Link to="/guest/login" className="rounded-xl border bg-card px-6 py-3">
          {t("حسابي وحجوزاتي", "My account and bookings")}
        </Link>
      </footer>
    </article>
  );
}
