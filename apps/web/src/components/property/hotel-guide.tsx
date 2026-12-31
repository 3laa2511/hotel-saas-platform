import { Check, Building2, BedDouble, DoorOpen, CalendarRange, ClipboardCheck } from "lucide-react";
import type { DeskCatalog } from "@/lib/room-desk";

import { setupProgress } from "@/lib/setup-progress";
export function HotelGuide({
  data,
  ar,
  go,
  compact = false,
}: {
  data: DeskCatalog;
  ar: boolean;
  go: (step: number) => void;
  compact?: boolean;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const { counts, next, completed, pending } = setupProgress(data);
  const icons = [Building2, BedDouble, DoorOpen, CalendarRange, ClipboardCheck];
  const labels = [
    t("المباني والأدوار", "Buildings & floors"),
    t("أنواع الغرف", "Room types"),
    t("الوحدات النشطة", "Active units"),
    t("أسعار معتمدة", "Approved rates"),
    t("غرف جاهزة بسعر", "Inspected & priced"),
  ];
  const hints = [
    t("أضف المبنى والأدوار الموجودة فيه.", "Add a building and its floors."),
    t("أنشئ نوع الغرفة وحدد السعة القصوى.", "Create a room type and set its capacity."),
    t(
      "أضف وحدات للدور المختار أو راجع الوحدات المتوقفة في الغرف والإتاحة.",
      "Add units to a floor or check suspended rooms under Rooms & availability.",
    ),
    !data.pricing
      ? t("اطلب من مدير الفندق مراجعة التسعير.", "Ask a hotel manager to review rates.")
      : pending.some((x) => x.canApprove)
        ? t(
            "راجع السعر المقدّم واعتمده إذا كان صحيحًا.",
            "Review the submitted price before approval.",
          )
        : data.directPricing
          ? t(
              "اختر نوع غرفة نشطًا وحدد السعر والفترة ثم اضغط حفظ ونشر السعر.",
              "Choose an active room type, enter the rate and dates, then save and publish.",
            )
          : pending.length
            ? t(
                "السعر بانتظار اعتماد مسؤول آخر. افتح الأسعار لمراجعة الطلب.",
                "Another reviewer must approve the submitted rate. Open Rates to review.",
              )
            : t(
                "قدّم سعرًا لنوع له غرف نشطة. يحتاج السعر لاعتماد شخص آخر.",
                "Submit a rate for an active room type. A different person must approve it.",
              ),
    t(
      "من تشغيل الفندق افتح النظافة وجاهزية الغرف. سجّل التنظيف والفحص قبل التسكين.",
      "Under Hotel operations open Housekeeping. Record cleaning and inspection before check-in.",
    ),
  ];
  if (compact && next < 0) return null;
  return (
    <section
      className={
        "hotel-desk-guide rounded-xl border bg-card" + (compact ? " hotel-desk-guide-compact" : "")
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex items-center justify-between gap-2 text-sm">
            <h3 className="font-semibold">
              {compact
                ? t("جاهزية إعداد الفندق", "Hotel setup readiness")
                : t("تجهيز أول غرفة", "First room setup")}
            </h3>
            <span dir="ltr">{completed} / 5</span>
          </div>
          <progress
            className="my-2 block h-2 w-full accent-[#dfbb83]"
            aria-label={t("تقدم التجهيز", "Setup progress")}
            value={completed}
            max={5}
          />
          <p className="hotel-desk-guide-hint text-xs leading-5 text-muted-foreground">
            {next < 0
              ? t(
                  "ابحث بتواريخ الإقامة للتحقق من السعر والإتاحة الفعلية.",
                  "Search the stay dates to check actual availability and pricing.",
                )
              : hints[next]}
          </p>
        </div>
        <button
          type="button"
          onClick={() => go(next)}
          className="rounded-lg bg-primary px-3 py-2 font-semibold text-primary-foreground"
        >
          {next < 0
            ? t("البحث عن غرفة", "Find a room")
            : next === 4
              ? t("فتح التشغيل", "Open operations")
              : next === 3 && !data.pricing
                ? t("الصلاحيات", "Access")
                : t("التالي · ", "Next · ") + labels[next]}
        </button>
      </div>
      {!compact && (
        <details className="border-t">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
            {t("تفاصيل جاهزية الفندق", "Hotel readiness details")}
          </summary>
          <div className="grid grid-cols-2 divide-y sm:grid-cols-5 sm:divide-y-0">
            {labels.map((label, i) => {
              const Icon = icons[i]!;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  className={
                    "flex min-w-0 flex-col gap-2 p-3 text-start hover:bg-muted " +
                    (next === i ? "bg-primary/10 ring-1 ring-primary ring-inset " : "") +
                    (i === 4 ? "col-span-2 sm:col-span-1" : "")
                  }
                >
                  <span className="flex w-full items-center gap-2">
                    <Icon size={17} />
                    <strong className="tabular-nums">{counts[i]}</strong>
                    {!!counts[i] && (
                      <Check
                        aria-label={t("مكتمل", "Complete")}
                        size={16}
                        className="ms-auto text-emerald-800 dark:text-emerald-300"
                      />
                    )}
                  </span>
                  <span className="text-xs font-medium">{label}</span>
                </button>
              );
            })}
          </div>
        </details>
      )}
    </section>
  );
}
