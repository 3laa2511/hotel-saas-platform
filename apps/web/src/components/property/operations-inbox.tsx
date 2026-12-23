import { useEffect, useState } from "react";
import { operationsInbox } from "@/services/live-workspace";
import type { InboxRows } from "@/lib/operations-inbox";
const labels: Record<string, string> = {
  maintenance: "صيانة",
  cleaning: "نظافة",
  message: "رسالة",
  complaint: "شكوى",
  cafe: "مقهى",
  supply: "عهدة",
  reported: "تم الإبلاغ",
  inProgress: "قيد التنفيذ",
  repaired: "تم الإصلاح",
  closed: "مغلق",
  queued: "بالانتظار",
  assigned: "تم التكليف",
  inspection: "فحص",
  completed: "مكتمل",
  exception: "استثناء",
  open: "مفتوح",
  sent: "تم الإرسال",
  delivered: "تم التسليم",
  done: "تم",
  rejected: "مرفوض",
  returned: "مرتجع",
};
export function OperationsInbox({
  token,
  ar,
  defaultExpanded = false,
}: {
  token: string;
  ar: boolean;
  defaultExpanded?: boolean;
}) {
  const [expanded, show] = useState(defaultExpanded);
  const t = (a: string, b: string) => (ar ? a : b);
  return (
    <section className="rounded-2xl border bg-card p-4">
      <button
        className="flex w-full justify-between gap-3 text-start font-semibold"
        aria-expanded={expanded}
        onClick={() => show(!expanded)}
      >
        {t("مركز متابعة الفنادق", "Hotel operations inbox")}
        <span aria-hidden>{expanded ? "−" : "+"}</span>
      </button>
      {expanded && <Queue key={token} token={token} ar={ar} />}
    </section>
  );
}
function Queue({ token, ar }: { token: string; ar: boolean }) {
  const [offset, page] = useState(0),
    [closed, all] = useState(false),
    [rev, refresh] = useState(0),
    [query, search] = useState("");
  const [rows, save] = useState<InboxRows | null>(),
    t = (a: string, b: string) => (ar ? a : b);
  const label = (s: string) => (ar ? (labels[s] ?? s) : s.replace(/([A-Z])/g, " $1"));
  useEffect(() => {
    const c = new AbortController();
    save(undefined);
    operationsInbox(token, offset, closed, c.signal)
      .then((r) => {
        if (!c.signal.aborted) save(r);
      })
      .catch(() => {
        if (!c.signal.aborted) save(null);
      });
    return () => c.abort();
  }, [token, offset, closed, rev]);
  const list = rows
    ?.slice(0, 50)
    .filter((x) =>
      [x.hotel, x.room, label(x.kind), label(x.status), x.owner, x.detail]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  const btn = "rounded-lg border px-3 py-2 disabled:opacity-50";
  return (
    <div className="mt-4 space-y-3 text-sm">
      <p>
        {t(
          "الفنادق المفوّضة لك فقط. الأولوية للبلاغات العاجلة المفتوحة. الاستجابة من وقت التسجيل حتى بدء العمل أو أول رد.",
          "Authorized hotels only. Urgent open issues first. Response measures time to work starting or first reply.",
        )}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="min-w-0 flex-1 rounded-lg border bg-background p-2"
          aria-label={t("بحث في بلاغات الصفحة", "Filter this page")}
          placeholder={t("الفندق أو الغرفة أو الحالة", "Hotel, room or status")}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <label>
          <input
            type="checkbox"
            checked={closed}
            onChange={(e) => {
              all(e.target.checked);
              page(0);
            }}
          />{" "}
          {t("عرض المغلق أيضًا", "Include resolved")}
        </label>
        <button className={btn} onClick={() => refresh(rev + 1)}>
          {t("تحديث", "Refresh")}
        </button>
      </div>
      {rows === undefined ? (
        <p role="status">{t("تحميل البلاغات…", "Loading…")}</p>
      ) : rows === null ? (
        <p role="alert">
          {t(
            "تعذر جلب البلاغات. أعد المحاولة أو تحقق من صلاحياتك.",
            "Could not load issues. Retry or check access.",
          )}
        </p>
      ) : !list?.length ? (
        <p>{t("لا توجد بلاغات مطابقة في الصفحة.", "No matching issues on this page.")}</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {list.map((x) => (
            <li className="rounded-xl border p-4 space-y-2 break-words" key={x.kind + x.id}>
              <div className="flex flex-wrap justify-between gap-2">
                <strong>
                  {x.hotel} · {x.room}
                </strong>
                <span className={x.urgent ? "text-destructive font-bold" : "text-muted-foreground"}>
                  {x.urgent && t("عاجل · ", "Urgent · ")}
                  {label(x.kind)} · {label(x.status)}
                </span>
              </div>
              {x.detail && <p>{x.detail}</p>}
              <p>
                {t("المسؤول أو أول مجيب", "Assignee or first responder")} ·{" "}
                <bdi>{x.owner ?? t("غير مسجل", "Unrecorded")}</bdi>
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(x.created).toLocaleString(ar ? "ar-EG" : "en-GB")} ·{" "}
                {t("الاستجابة", "Response")}{" "}
                {x.response
                  ? Math.max(
                      0,
                      Math.round((Date.parse(x.response) - Date.parse(x.created)) / 60000),
                    ) + t(" دقيقة", " min")
                  : t("غير مسجلة", "Unrecorded")}
              </p>
              {x.last && (
                <p>
                  {t("آخر إجراء", "Latest action")} · {x.last}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <button className={btn} disabled={!offset} onClick={() => page(offset - 50)}>
          {t("السابق", "Previous")}
        </button>
        <button className={btn} disabled={rows?.length !== 51} onClick={() => page(offset + 50)}>
          {t("التالي", "Next")}
        </button>
      </div>
    </div>
  );
}
