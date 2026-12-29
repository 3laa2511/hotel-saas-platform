import { useEffect, useState, useRef, type FormEvent } from "react";
import type { z } from "zod";
import { bookingCashier, WorkspaceError } from "@/services/live-workspace";
import { cashierBalance, invitation, networks, returningLink } from "@/lib/booking-cashier";
import { formatMinorUnits, parseMoneyToMinorUnits, getCurrencyMetadata } from "@/services/money";
import { GuestInvitation } from "../customer/guest-services";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
type Balance = z.infer<typeof cashierBalance>;
type Draft = {
  op: "collect";
  reservationId: string;
  requestId: string;
  shiftId: string;
  expectedDue: number;
  amountMinor: number;
  currency: string;
  method: string;
  network?: string;
  reference: string;
};
type Props = {
  scope: { companyId: string; propertyId: string };
  token: string;
  ar: boolean;
  id: string;
  onChange?: () => void;
  allowInvite?: boolean;
};
export function BookingCashier({ token, scope, ar, id, onChange, allowInvite = true }: Props) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, set] = useState<Balance>(),
    [revision, reload] = useState(0),
    [message, notify] = useState(""),
    [busy, lock] = useState(false),
    [draft, review] = useState<Draft>(),
    [code, issue] = useState(""),
    [method, choose] = useState(""),
    [uncertain, reconcile] = useState(false);
  const pending = useRef(false);
  const { companyId, propertyId } = scope;
  useEffect(() => {
    let live = true;
    void bookingCashier(token, { companyId, propertyId }, { op: "balance", reservationId: id })
      .then((v) => {
        if (live) set(cashierBalance.parse(v));
      })
      .catch(() => {
        if (live)
          notify(
            ar
              ? "تعذر قراءة الرصيد. راجع صلاحيات الفندق."
              : "Unable to read balance. Check hotel access.",
          );
      });
    return () => {
      live = false;
    };
  }, [token, companyId, propertyId, id, revision, ar]);
  const refresh = () => {
    set(undefined);
    review(undefined);
    choose("");
    notify("");
    reconcile(false);
    reload((n) => n + 1);
  };
  if (!data)
    return (
      <div role="status">
        {message || t("جارٍ تحميل حساب النزيل…", "Loading guest balance…")}
        {message && (
          <Button type="button" onClick={refresh}>
            {t("إعادة المحاولة", "Retry")}
          </Button>
        )}
      </div>
    );
  const { summary: s, shiftId } = data,
    due = s.dueMinor ?? 0,
    currency = s.currency;
  const money = (n: number) => formatMinorUnits(n, currency, ar ? "ar" : "en");
  const methods: Record<string, string> = {
    cash: t("كاش", "Cash"),
    mada: t("مدى", "Mada"),
    visa: t("فيزا", "Visa"),
    mastercard: t("ماستركارد", "Mastercard"),
    other: t("بطاقة أخرى", "Other card"),
    bankTransfer: t("تحويل بنكي", "Bank transfer"),
    externalCard: t("بطاقة", "Card"),
  };
  const link =
    window.location.origin +
    "/guest/login?" +
    new URLSearchParams({ companyId, propertyId }).toString() +
    "#signup";
  async function perform(job: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    lock(true);
    notify("");
    try {
      await job();
    } catch (e) {
      notify(
        e instanceof WorkspaceError && e.code === "denied"
          ? t("لا توجد صلاحية لهذه العملية.", "Permission denied.")
          : t(
              "تعذر إتمام العملية. راجع البيانات والاتصال.",
              "Unable to complete the action. Check details and connection.",
            ),
      );
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  function prepare(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!shiftId || !method || draft || busy) return;
    const fields = new FormData(e.currentTarget),
      amount = parseMoneyToMinorUnits(String(fields.get("amount")), currency),
      requestId = crypto.randomUUID();
    const reference =
      method === "cash" ? "CASH-" + requestId : String(fields.get("reference") ?? "").trim();
    if (!amount || amount > due || !/^[A-Za-z0-9_.:-]{1,120}$/.test(reference)) {
      notify(t("راجع المبلغ المتبقي ومرجع العملية.", "Check outstanding amount and reference."));
      return;
    }
    const card = networks.some((n) => n === method);
    notify("");
    review({
      op: "collect",
      reservationId: id,
      requestId,
      shiftId,
      expectedDue: due,
      currency,
      amountMinor: amount,
      reference,
      method: card ? "externalCard" : method,
      ...(card ? { network: method } : {}),
    });
  }
  async function collect(d: Draft) {
    try {
      const updated = cashierBalance.parse(await bookingCashier(token, scope, d));
      if (updated.id !== id || !updated.entryId) throw Error();
      set(updated);
      review(undefined);
      choose("");
      reconcile(false);
      notify(t("تم تسجيل التحصيل. رقم الإيصال ", "Payment recorded. Receipt ") + updated.entryId);
      onChange?.();
    } catch (e) {
      if (e instanceof WorkspaceError && ["denied", "invalid", "conflict"].includes(e.code)) {
        review(undefined);
        reconcile(false);
        notify(
          t(
            "لم تُقبل الدفعة. حدّث الرصيد وراجع الوردية ومرجع العملية قبل المتابعة.",
            "Payment rejected. Refresh and verify shift, balance and reference.",
          ),
        );
      } else {
        reconcile(true);
        notify(
          t(
            "لم يصل التأكيد. أعد نفس الطلب أو حدّث السجل للتحقق قبل أي دفعة جديدة.",
            "Confirmation unavailable. Retry the same request or reload the ledger before paying again.",
          ),
        );
      }
    }
  }
  return (
    <section
      className="min-w-0 space-y-4 rounded-2xl border bg-card p-4"
      data-testid="booking-cashier"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{data.guest}</h3>
        <Button type="button" variant="outline" disabled={busy} onClick={refresh}>
          {t("تحديث الرصيد", "Refresh balance")}
        </Button>
      </header>
      <div className="grid gap-2 sm:grid-cols-3">
        {[
          [t("إجمالي الحجز", "Total"), money(s.totalMinor)],
          [t("صافي المدفوع", "Net paid"), money(s.recordedNetMinor)],
          [
            s.creditMinor ? t("رصيد دائن", "Credit") : t("المتبقي", "Due"),
            s.dueMinor === null ? "—" : money(s.creditMinor || due),
          ],
        ].map(([k, v]) => (
          <div className="rounded-lg bg-muted p-3" key={k}>
            <p className="text-xs">{k}</p>
            <b>{v}</b>
          </div>
        ))}
      </div>
      {message && (
        <p className="break-words rounded-lg bg-muted p-3" role="status">
          {message}
        </p>
      )}
      {data.status !== "confirmed" || s.reviewRequired || s.dueMinor === null ? (
        <p>
          {t(
            "يلزم حجز مؤكد ورصيد قابل للتحصيل.",
            "A confirmed booking with a payable balance is required.",
          )}
        </p>
      ) : due === 0 ? (
        <p className="font-semibold text-emerald-800 dark:text-emerald-300">
          {s.creditMinor
            ? t(
                "يوجد رصيد دائن. راجع الإدارة للاسترداد.",
                "Credit available. Contact management for refunds.",
              )
            : t("تم السداد بالكامل", "Paid in full")}
        </p>
      ) : (
        <>
          {!shiftId && (
            <form
              className="grid gap-2 rounded-xl border border-amber-500/50 p-3"
              onSubmit={(e) => {
                e.preventDefault();
                const amountMinor = parseMoneyToMinorUnits(
                  String(new FormData(e.currentTarget).get("opening")),
                  currency,
                );
                if (amountMinor === null || amountMinor < 0) {
                  notify(t("راجع الرصيد الافتتاحي", "Check opening cash"));
                  return;
                }
                void perform(async () => {
                  const r = await fetch("/api/customer/offers", {
                    method: "POST",
                    headers: {
                      Authorization: "Bearer " + token,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      ...scope,
                      action: "operationalFinance",
                      command: { op: "openShift", amountMinor, requestId: crypto.randomUUID() },
                    }),
                  });
                  if (!r.ok || (await r.json()).ok !== true) {
                    notify(
                      t(
                        "تعذر فتح الوردية، حدّث الرصيد أولًا.",
                        "Could not open shift. Refresh balance first.",
                      ),
                    );
                    return;
                  }
                  refresh();
                  onChange?.();
                });
              }}
            >
              <p>
                {t(
                  "لا توجد وردية مفتوحة لك. أدخل النقد الموجود فعليًا في الصندوق قبل التحصيل.",
                  "Open your shift with the actual cash in your drawer before collecting.",
                )}
              </p>
              <label>
                {t("رصيد افتتاحي", "Opening cash")} ({currency})
                <Input name="opening" required inputMode="decimal" placeholder="0" />
              </label>
              <Button disabled={busy}>{t("فتح وردية الصندوق", "Open cashier shift")}</Button>
            </form>
          )}
          {!draft ? (
            <form className="grid gap-3" onSubmit={prepare}>
              <fieldset disabled={busy} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <legend className="mb-2 font-medium">{t("طريقة التحصيل", "Payment method")}</legend>
                {["cash", "mada", "visa", "mastercard", "bankTransfer", "other"].map((k) => (
                  <Button
                    type="button"
                    key={k}
                    variant={method === k ? "default" : "outline"}
                    aria-pressed={method === k}
                    onClick={() => choose(k)}
                  >
                    {methods[k]}
                  </Button>
                ))}
              </fieldset>
              <label>
                {t("المبلغ المحصّل", "Collected amount")} ({currency})
                <Input
                  name="amount"
                  inputMode="decimal"
                  required
                  defaultValue={(
                    due /
                    10 ** (getCurrencyMetadata(currency)?.minorUnitExponent ?? 2)
                  ).toFixed(getCurrencyMetadata(currency)?.minorUnitExponent ?? 2)}
                />
              </label>
              {method && method !== "cash" && (
                <label>
                  {t(
                    "مرجع التحويل أو إيصال الجهاز فقط، بدون رقم البطاقة",
                    "Transfer or terminal reference only, no card number",
                  )}
                  <Input name="reference" required maxLength={120} autoComplete="off" />
                </label>
              )}
              <Button disabled={busy || !shiftId || !method}>
                {t("مراجعة الدفعة", "Review payment")}
              </Button>
            </form>
          ) : (
            <div className="space-y-2 rounded-xl border p-4">
              <p>
                {methods[draft.network ?? draft.method]} · {money(draft.amountMinor)} ·{" "}
                <bdi className="break-all">{draft.reference}</bdi>
              </p>
              <p>
                {t(
                  "أكد استلام المبلغ فعليًا. هذا التسجيل لا يخصم من البطاقة.",
                  "Confirm money was received. Recording does not charge a card.",
                )}
              </p>
              <Button
                disabled={busy}
                type="button"
                onClick={() => void perform(() => collect(draft))}
              >
                {uncertain
                  ? t("إعادة نفس الطلب", "Retry same request")
                  : t("تأكيد استلام المبلغ", "Confirm receipt")}
              </Button>
              {!uncertain && (
                <Button
                  disabled={busy}
                  type="button"
                  variant="outline"
                  onClick={() => review(undefined)}
                >
                  {t("تعديل", "Edit")}
                </Button>
              )}
            </div>
          )}
        </>
      )}
      {data.receipts.map((r) => (
        <article key={r.id} className="space-y-1 border-t pt-3 text-sm break-words">
          <b>
            {r.kind === "refund" ? t("استرداد", "Refund") : t("إيصال تحصيل", "Receipt")} ·{" "}
            {methods[r.network ?? r.method]} · {money(r.amount)}
          </b>
          <p>
            {new Date(r.at).toLocaleString(ar ? "ar" : "en")} · <bdi>{r.reference}</bdi>
          </p>
          <p className="text-xs">{r.id}</p>
        </article>
      ))}
      {allowInvite && data.status === "confirmed" && (
        <div className="space-y-3 border-t pt-4">
          <h4 className="font-semibold">{t("رابط العميل", "Guest access")}</h4>
          <Input
            dir="ltr"
            readOnly
            value={data.linked ? link.split("#")[0] : link}
            onFocus={(e) => e.target.select()}
          />
          <Button
            variant="outline"
            type="button"
            onClick={() =>
              void perform(async () => {
                await navigator.clipboard.writeText(data.linked ? link.split("#")[0]! : link);
                notify(t("تم نسخ رابط العميل", "Guest link copied"));
              })
            }
          >
            {t("نسخ رابط العميل", "Copy guest link")}
          </Button>
          {data.linked ? (
            <p>{t("الحجز مرتبط بحساب النزيل.", "Already linked to the guest.")}</p>
          ) : code ? (
            <GuestInvitation ar={ar} scope={scope} id={id} code={code} hide={() => issue("")} />
          ) : (
            <form
              className="grid gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const email = String(new FormData(e.currentTarget).get("email"));
                const submitter = (e.nativeEvent as SubmitEvent).submitter;
                const linkExisting =
                  submitter instanceof HTMLButtonElement && submitter.value === "linkExisting";
                void perform(async () => {
                  try {
                    if (linkExisting) {
                      const result = returningLink.parse(
                        await bookingCashier(token, scope, {
                          op: "linkExisting",
                          reservationId: id,
                          email,
                        }),
                      );
                      if (result.linked) {
                        set({ ...data, linked: true });
                        notify(
                          t("تم ربط الحجز بحساب النزيل.", "Booking linked to the guest account."),
                        );
                      } else {
                        notify(
                          t(
                            "لم يتم الربط الآمن. استخدم رمز ربط الحجز.",
                            "No safe match. Use the booking code instead.",
                          ),
                        );
                      }
                      return;
                    }
                    issue(
                      invitation.parse(
                        await bookingCashier(token, scope, {
                          op: "invite",
                          reservationId: id,
                          email,
                        }),
                      ).code,
                    );
                  } catch {
                    notify(
                      t(
                        "تعذر إصدار الرمز. راجع البريد وحالة الحجز.",
                        "Check the registered email and booking status.",
                      ),
                    );
                  }
                });
              }}
            >
              <p>
                {t(
                  "الرابط يفتح بوابة الفندق. لعرض الحجز تحقّق من بريد النزيل وسلّمه رمزًا خاصًا. إصدار رمز جديد يلغي السابق.",
                  "The link opens the portal. Verify the guest email and share a private code. A new code replaces the old one.",
                )}
              </p>
              <label>
                {t("بريد النزيل المؤكد معك", "Verified guest email")}
                <Input type="email" required name="email" maxLength={254} />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy} type="submit">
                  {t("إصدار رمز ربط الحجز", "Issue booking code")}
                </Button>
                <Button disabled={busy} value="linkExisting" type="submit" variant="outline">
                  {t("ربط بحساب نزيل سابق", "Link returning guest")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {t(
                  "الربط المباشر متاح فقط بموافقة النزيل وتطابق رقم الهاتف والبريد المؤكد.",
                  "Direct linking requires guest consent and a matching phone and verified email.",
                )}
              </p>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
