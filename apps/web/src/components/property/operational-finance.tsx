import { MESSAGES } from "@/i18n/config";
import { BookingCashier } from "./booking-cashier";
import { extendedFinance } from "@/lib/finance-mode";
import { FinanceAccounts } from "./finance-accounts";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { formatMinorUnits, parseMoneyToMinorUnits } from "@/services/money";
const n = z.number().int().safe(),
  s = z.string(),
  ns = s.nullable();
const totals = z.object({ room: n, cafe: n, refunds: n, expenses: n, cash: n, card: n, bank: n });
const response = z.object({
  manager: z.boolean(),
  currency: s,
  day: s,
  actor: s,
  totals,
  unassigned: n,
  shifts: z.array(
    z.object({
      id: s,
      actor: s,
      employee: s,
      opened_at: s,
      closed_at: ns,
      opening_minor: n,
      counted_minor: n.nullable(),
      expected: n,
      close_reason: ns,
      totals,
    }),
  ),
  expenses: z.array(
    z.object({
      id: s,
      category: s,
      description: s,
      payee: s,
      amount_minor: n,
      method: s,
      reference: s,
      recorded_at: s,
      drawer: z.boolean(),
      void_reason: ns,
    }),
  ),
  stays: z.array(
    z.object({
      id: s,
      guest_name: s,
      status: s,
      in_house: z.boolean(),
      individual: z.boolean(),
      folio: z.object({
        room: z
          .object({
            totalMinor: n,
            recordedReceiptsMinor: n,
            recordedRefundsMinor: n,
            recordedNetMinor: n,
            dueMinor: n.nullable(),
            creditMinor: n.nullable(),
          })
          .nullable(),
        services: z.array(z.object({ currency: s, charged: n, collected: n, due: n })),
        extras: z.array(
          z.object({ id: s, title: s, quantity: n, amountMinor: n, credited: z.boolean() }),
        ),
      }),
    }),
  ),
  entries: z.array(
    z.object({
      id: s,
      kind: s,
      method: s,
      amount_minor: n,
      reference: s,
      recorded_at: s,
      cashier_shift_id: ns,
      employee: s,
      guest_name: ns,
    }),
  ),
});
type Data = z.infer<typeof response>;
const reportResponse = z.object({
  propertyId: s,
  currency: s,
  timeZone: s,
  fromDate: s,
  toDate: s,
  generatedAt: s,
  totals: z.object({
    receiptsMinor: n,
    refundsMinor: n,
    expensesMinor: n,
    paidExpensesMinor: n,
    payrollAccruedMinor: n,
    payrollPaymentsMinor: n,
    netMovementMinor: n,
    transactionCount: n,
  }),
  daily: z.array(
    z.object({
      date: s,
      receiptsMinor: n,
      refundsMinor: n,
      expensesMinor: n,
      paidExpensesMinor: n,
      payrollAccruedMinor: n,
      payrollPaymentsMinor: n,
      netMovementMinor: n,
      transactionCount: n,
    }),
  ),
  paymentMethods: z.array(
    z.object({ method: s, receiptsMinor: n, refundsMinor: n, expensesMinor: n }),
  ),
  expenseCategories: z.array(z.object({ category: s, amountMinor: n, transactionCount: n })),
});
type Report = z.infer<typeof reportResponse>;
const accountsResponse = z.object({
  currency: s,
  accounts: z.array(
    z.object({
      id: s,
      code: s,
      name: s,
      accountType: s,
      currency: s,
      custodianId: ns,
      active: z.boolean(),
      openingMinor: n,
      balanceMinor: n,
    }),
  ),
  routes: z.array(
    z.object({ id: s, method: s, actorId: ns, accountId: s, accountName: s, accountType: s }),
  ),
  transfers: z.array(
    z.object({
      id: s,
      fromAccountId: s,
      fromAccountName: s,
      toAccountId: s,
      toAccountName: s,
      amountMinor: n,
      feeMinor: n,
      currency: s,
      reference: s,
      createdAt: s,
    }),
  ),
  fundExpenses: z.array(
    z.object({
      id: s,
      accountId: s,
      accountName: s,
      category: s,
      description: s,
      payee: s,
      amountMinor: n,
      currency: s,
      reference: s,
      occurredAt: s,
      voidReason: ns,
    }),
  ),
  unassigned: z.object({ count: n, amountMinor: n }),
});
type Accounts = z.infer<typeof accountsResponse>;
type Command = Record<string, string | number | boolean>;
const categories = [
  ["cafe_supplier", "مشتريات وفواتير الكوفي", "Café supplier bills"],
  ["electricity", "كهرباء", "Electricity"],
  ["water", "مياه", "Water"],
  ["operating_service", "خدمات تشغيلية وإيواء", "Operating services"],
  ["worker_wages", "أجور العمال", "Worker wages"],
  ["room_supplies", "مستلزمات الغرف (سليبر، كراتين، مفارش)", "Room supplies"],
  ["maintenance", "صيانة", "Maintenance"],
  ["other", "مصروفات أخرى", "Other"],
];
const input = "rounded-md border bg-background p-2 text-sm min-w-0",
  btn = "rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50",
  panel = "rounded-lg border p-3 space-y-3";
export function OperationalFinance({
  scope,
  token,
  ar,
  folioId,
  view = "finance",
  embedded = false,
}: {
  embedded?: boolean;
  view?: "finance" | "folios" | "shift" | "reports";
  folioId?: string | undefined;
  scope: { companyId: string; propertyId: string };
  token: string;
  ar: boolean;
}) {
  const messages = MESSAGES[ar ? "ar" : "en"].meridian;
  const [financePanel, setFinancePanel] = useState<"overview" | "accounts" | "expenses" | "ledger">(
    "overview",
  );
  const [data, setData] = useState<Data | null>(null),
    [day, setDay] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [pending, setPending] = useState<Command | null>(null),
    [guest, setGuest] = useState(folioId ?? "");
  const [expenseMethod, setExpenseMethod] = useState("cash");
  useEffect(() => {
    setNotice("");
    const abort = new AbortController();
    setBusy(true);
    const loadSection = async (op: "read" | "accountsRead") => {
      const r = await fetch("/api/customer/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({
          companyId: scope.companyId,
          propertyId: scope.propertyId,
          action: "operationalFinance",
          command: { op },
        }),
        cache: "no-store",
        signal: abort.signal,
      });
      if (!r.ok) throw Error();
      return r.json() as Promise<unknown>;
    };
    void loadSection("read")
      .then(async (raw) => {
        const next = response.parse(raw);
        if (abort.signal.aborted) return;
        setData(next);
        setDay(next.day);
        if (view === "finance" && extendedFinance && next.manager) {
          const financial = accountsResponse.parse(await loadSection("accountsRead"));
          if (!abort.signal.aborted) setAccounts(financial);
        }
      })
      .catch(() => {
        if (!abort.signal.aborted) setNotice(ar ? "تعذر تحميل الحساب" : "Could not load the folio");
      })
      .finally(() => {
        if (!abort.signal.aborted) setBusy(false);
      });
    return () => abort.abort();
  }, [scope.companyId, scope.propertyId, token, folioId, ar, view]);
  const [reportFrom, setReportFrom] = useState(""),
    [reportTo, setReportTo] = useState(""),
    [report, setReport] = useState<Report | null>(null);
  const [period, changePeriod] = useState(7);
  const [accounts, setAccounts] = useState<Accounts | null>(null);
  const [routeMethod, setRouteMethod] = useState("cash");
  const t = (a: string, b: string) => (ar ? a : b);
  const money = (v: number) => formatMinorUnits(v, data?.currency ?? "SAR", ar ? "ar" : "en");
  const get = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
  const amount = (f: FormData, k = "amount") => {
    const v = parseMoneyToMinorUnits(get(f, k), data?.currency ?? "");
    if (v === null || v < 0 || v > 28000000000) throw Error("invalid");
    return v;
  };
  async function call(command: Command) {
    const r = await fetch("/api/customer/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ ...scope, action: "operationalFinance", command }),
      cache: "no-store",
    });
    if (!r.ok) throw Error(r.status === 403 ? "denied" : "failed");
    return r.json() as Promise<unknown>;
  }
  async function read(d = day) {
    const next = response.parse(await call({ op: "read", ...(d ? { day: d } : {}) }));
    setData(next);
    setDay(next.day);
    return next;
  }
  async function readAccounts() {
    const next = accountsResponse.parse(await call({ op: "accountsRead" }));
    setAccounts(next);
  }
  async function loadReport() {
    if (busy || !data?.manager) return;
    const from = reportFrom || data.day,
      to = reportTo || data.day;
    if (from > to) {
      setNotice(
        t("تاريخ النهاية يجب ألا يسبق البداية.", "End date must not be before start date."),
      );
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      setReport(reportResponse.parse(await call({ op: "report", fromDate: from, toDate: to })));
    } catch {
      setReport(null);
      setNotice(
        t(
          "تعذر تحميل التقرير المالي من السجل الفعلي أو لا توجد صلاحية.",
          "Unable to load live financial report or access denied.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function load() {
    if (busy || pending) return;
    setBusy(true);
    setNotice("");
    try {
      const loaded = await read();
      if (view === "finance" && extendedFinance && loaded.manager) await readAccounts();
    } catch {
      setNotice(
        t("تعذر تحميل السجل أو لا توجد صلاحية مالية.", "Unable to load finance or access denied."),
      );
    } finally {
      setBusy(false);
    }
  }
  function prepare(e: FormEvent<HTMLFormElement>, build: (f: FormData) => Command) {
    e.preventDefault();
    if (busy || pending) return;
    try {
      setPending({ ...build(new FormData(e.currentTarget)), requestId: crypto.randomUUID() });
      setNotice("");
    } catch {
      setNotice(t("راجع القيم المدخلة.", "Check the entered values."));
    }
  }
  async function save() {
    if (!pending || busy) return;
    setBusy(true);
    try {
      z.object({ ok: z.literal(true) }).parse(await call(pending));
      setPending(null);
      setNotice(t("تم تسجيل العملية.", "Recorded."));
      try {
        const loaded = await read();
        if (view === "finance" && extendedFinance && loaded.manager) await readAccounts();
      } catch {
        setData(null);
        setAccounts(null);
      }
    } catch {
      setNotice(
        t(
          "لم يتأكد التسجيل. أعد المحاولة بنفس الطلب أو راجع السجل قبل إنشاء عملية جديدة.",
          "Recording not confirmed. Retry the same request or reconcile before a new entry.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  const label = (
    name: string,
    caption: string,
    placeholder = "",
    type = "text",
    required = true,
  ) => (
    <label className="grid gap-1 text-sm">
      {caption}
      <input
        className={input}
        name={name}
        placeholder={placeholder}
        type={type}
        required={required}
        maxLength={name === "reason" || name === "description" ? 500 : 120}
      />
    </label>
  );
  const method = (
    <label className="grid gap-1 text-sm">
      {t("وسيلة الدفع", "Payment method")}
      <select name="method" className={input}>
        <option value="cash">{t("كاش", "Cash")}</option>
        <option value="externalCard">{t("شبكة", "Card")}</option>
        <option value="bankTransfer">{t("تحويل", "Transfer")}</option>
      </select>
    </label>
  );
  const selected = data?.stays.find((v) => v.id === guest),
    own = data?.shifts.find((v) => v.actor === data.actor && !v.closed_at);
  const kinds: Record<string, string> = {
    room_receipt: t("تحصيل الغرف والخدمات", "Room and extras receipt"),
    cafe_receipt: t("تحصيل الكوفي", "Café receipt"),
    room_refund: t("استرداد", "Refund"),
    expense: t("مصروف", "Expense"),
  };
  const ops: Record<string, string> = {
    openShift: t("فتح شيفت", "Open shift"),
    closeShift: t("قفل شيفت", "Close shift"),
    receipt: t("تحصيل", "Receipt"),
    refund: t("استرداد", "Refund"),
    expense: t("مصروف مدفوع", "Paid expense"),
    voidExpense: t("تصحيح مصروف", "Void expense"),
    addExtra: t("إضافة خدمة", "Add service"),
    creditExtra: t("إلغاء رسوم خدمة", "Credit service"),
    createAccount: t("إنشاء حساب مالي", "Create financial account"),
    setRoute: t("ربط وسيلة تحصيل بحساب", "Set payment route"),
    transfer: t("تحويل بين الحسابات", "Transfer between accounts"),
    fundExpense: t("صرف من العهدة النثرية", "Petty cash expense"),
    voidFundExpense: t("عكس مصروف عهدة", "Reverse petty cash expense"),
  };
  const cat = (key: string) => categories.find((v) => v[0] === key)?.[ar ? 1 : 2] ?? key;
  const submit = (
    <button disabled={busy || !!pending} className={btn}>
      {t("مراجعة التسجيل", "Review entry")}
    </button>
  );
  return (
    <section
      className={embedded ? "min-w-0 space-y-3" : "rounded-xl border bg-card p-4 space-y-3"}
      dir={ar ? "rtl" : "ltr"}
    >
      {!embedded && (
        <h3 className="font-semibold">
          {view === "shift"
            ? t("فتح وإغلاق الوردية", "Open and close shift")
            : view === "reports"
              ? t("نتائج التشغيل", "Operating results")
              : view === "folios"
                ? t("أرصدة الحجوزات والتحصيل", "Reservation balances and payments")
                : t("الحسابات والتشغيل المالي", "Daily hotel finance")}
        </h3>
      )}
      <div className="flex flex-wrap gap-3 items-end rounded-xl border bg-muted/30 p-3 sm:p-4">
        <label className="grid gap-1 text-sm font-medium">
          {t("اليوم", "Date")}{" "}
          <input
            className={input}
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
        <button
          className={embedded ? "hotel-desk-primary-action" : btn}
          disabled={busy || !!pending}
          onClick={() => void load()}
        >
          {busy ? t("جارٍ التحميل…", "Loading…") : t("تحديث البيانات", "Load / refresh finance")}
        </button>
      </div>
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      {pending && (
        <div className="rounded-lg border p-3 space-y-2">
          <p>
            {t(
              "راجع البيانات وأكد التسجيل. التحصيل والاسترداد والمصروف تسجيل لحركة مالية تمت بالفعل.",
              "Confirm the details. Receipts, refunds and expenses record completed external transactions.",
            )}
          </p>
          <p className="text-sm font-medium">
            {ops[String(pending["op"])]} {pending["reservationId"] ? selected?.guest_name : ""}{" "}
            {String(pending["title"] ?? pending["payee"] ?? "")}{" "}
            {pending["category"] ? cat(String(pending["category"])) : ""}
          </p>
          <p className="text-sm">
            {String(pending["method"] ?? "")} {String(pending["reference"] ?? "")}{" "}
            {String(pending["description"] ?? "")} {String(pending["code"] ?? "")}
          </p>
          <p className="text-sm">
            {typeof pending["amountMinor"] === "number"
              ? money(pending["amountMinor"])
              : typeof pending["openingMinor"] === "number"
                ? t("الرصيد الافتتاحي: ", "Opening balance: ") + money(pending["openingMinor"])
                : typeof pending["unitMinor"] === "number"
                  ? money(pending["unitMinor"] * Number(pending["quantity"]))
                  : String(pending["reason"] ?? pending["op"])}
          </p>
          <button className={btn} disabled={busy} onClick={() => void save()}>
            {t("تأكيد التسجيل / إعادة المحاولة", "Confirm / retry same request")}
          </button>
          <button
            className={btn}
            disabled={busy}
            onClick={() => {
              setPending(null);
              setData(null);
              setNotice(
                t(
                  "أعد تحميل السجل قبل تسجيل عملية أخرى.",
                  "Reload before recording another entry.",
                ),
              );
            }}
          >
            {t("إغلاق ومراجعة السجل", "Close and reconcile")}
          </button>
        </div>
      )}
      {data && (
        <>
          {view === "finance" && data.manager && (
            <div
              role="group"
              aria-label={messages.dailyOverview}
              className="meridian-tabs flex gap-1 overflow-x-auto rounded-xl border bg-muted/40 p-1"
            >
              {(
                [
                  { id: "overview", label: messages.dailyOverview },
                  { id: "accounts", label: messages.funds },
                  { id: "expenses", label: messages.expenses },
                  { id: "ledger", label: messages.ledgerMovements },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={
                    "min-h-10 rounded-lg px-3 py-2 text-sm font-medium " +
                    (financePanel === option.id
                      ? "bg-card text-primary shadow-sm"
                      : "text-muted-foreground hover:bg-card/60")
                  }
                  aria-pressed={financePanel === option.id}
                  disabled={busy || !!pending}
                  onClick={() => setFinancePanel(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
          {view === "finance" &&
            financePanel === "accounts" &&
            data.manager &&
            !extendedFinance && (
              <FinanceAccounts
                key={scope.companyId + ":" + scope.propertyId}
                scope={scope}
                token={token}
                ar={ar}
              />
            )}
          {extendedFinance && (
            <>
              {view === "reports" && data.manager && (
                <div className={panel}>
                  <h4 className="font-semibold">
                    {t("التقارير المالية الفعلية", "Live financial reports")}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "تُحسب من حركات التحصيل والاسترداد والمصروفات المسجلة في قاعدة البيانات، حسب التوقيت المحلي للفندق. الحد الأقصى للفترة 367 يومًا.",
                      "Calculated from persisted receipts, refunds and paid expenses using the hotel's local timezone. Maximum range: 367 calendar days.",
                    )}
                  </p>
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="grid gap-1 text-sm">
                      {t("من", "From")}
                      <input
                        className={input}
                        type="date"
                        value={reportFrom || data.day}
                        onChange={(e) => setReportFrom(e.target.value)}
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      {t("إلى", "To")}
                      <input
                        className={input}
                        type="date"
                        value={reportTo || data.day}
                        min={reportFrom || data.day}
                        onChange={(e) => setReportTo(e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className={btn}
                      disabled={busy || !!pending}
                      onClick={() => void loadReport()}
                    >
                      {t("إنشاء التقرير", "Generate report")}
                    </button>
                  </div>
                  {report && (
                    <div className="space-y-3 border-t pt-3">
                      <p className="text-xs text-muted-foreground">
                        {report.fromDate} — {report.toDate} · {report.timeZone} ·{" "}
                        {t("وقت الإنشاء", "Generated")}:{" "}
                        {new Date(report.generatedAt).toLocaleString()}
                      </p>
                      <section className="space-y-3 rounded-2xl bg-slate-900 p-5 text-white">
                        <h4 className="font-bold">
                          {t("حركة النقد اليومية", "Daily cash movement")}
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {[7, 14, 30].map((n) => (
                            <button
                              type="button"
                              key={n}
                              className="min-h-11 rounded-lg border border-slate-500 px-3 aria-pressed:bg-teal-200 aria-pressed:text-slate-950"
                              aria-pressed={period === n}
                              onClick={() => changePeriod(n)}
                            >
                              {t("آخر ", "Last ")}
                              {n}
                              {t(" أيام من التقرير", " report days")}
                            </button>
                          ))}
                        </div>
                        {!report.daily.length && (
                          <p>{t("لا توجد حركات للفترة", "No movements for this period")}</p>
                        )}
                        {report.daily
                          .slice()
                          .sort((a, b) => a.date.localeCompare(b.date))
                          .slice(-period)
                          .map((row, _, rows) => {
                            const max = Math.max(
                              1,
                              ...rows.map((r) => Math.abs(r.netMovementMinor)),
                            );
                            return (
                              <details key={row.date}>
                                <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-3 text-sm">
                                  <span aria-hidden="true">＋</span>
                                  <bdi>{row.date}</bdi>
                                  <div className="h-2 min-w-14 flex-1 rounded-full bg-white/15">
                                    <div
                                      className={
                                        "h-full rounded-full " +
                                        (row.netMovementMinor < 0 ? "bg-orange-300" : "bg-teal-300")
                                      }
                                      style={{
                                        width: (Math.abs(row.netMovementMinor) * 100) / max + "%",
                                      }}
                                    />
                                  </div>
                                  <bdi className="font-bold">{money(row.netMovementMinor)}</bdi>
                                </summary>
                                <div className="grid gap-2 rounded-xl bg-slate-800 p-3 text-sm sm:grid-cols-2">
                                  <span>
                                    {t("التحصيلات", "Receipts")} · {money(row.receiptsMinor)}
                                  </span>
                                  <span>
                                    {t("الاستردادات", "Refunds")} · {money(row.refundsMinor)}
                                  </span>
                                  <span>
                                    {t("المصروفات المدفوعة", "Paid expenses")} ·{" "}
                                    {money(row.paidExpensesMinor)}
                                  </span>
                                  <span>
                                    {t("رواتب مدفوعة", "Payroll paid")} ·{" "}
                                    {money(row.payrollPaymentsMinor)}
                                  </span>
                                </div>
                              </details>
                            );
                          })}
                      </section>
                      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                        {[
                          [t("التحصيلات", "Receipts"), report.totals.receiptsMinor],
                          [t("الاستردادات", "Refunds"), report.totals.refundsMinor],
                          [
                            t("إجمالي المصروفات المعترف بها", "Recognized expenses"),
                            report.totals.expensesMinor,
                          ],
                          [
                            t("المصروفات المدفوعة", "Paid expenses"),
                            report.totals.paidExpensesMinor,
                          ],
                          [t("رواتب مستحقة", "Payroll accrued"), report.totals.payrollAccruedMinor],
                          [t("رواتب مدفوعة", "Payroll paid"), report.totals.payrollPaymentsMinor],
                          [
                            t("صافي حركة النقد", "Net cash movement"),
                            report.totals.netMovementMinor,
                          ],
                        ].map(([k, v]) => (
                          <div className={panel} key={String(k)}>
                            <p className="text-xs text-muted-foreground">{k}</p>
                            <strong className="tabular-nums">{money(Number(v))}</strong>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t("عدد الحركات", "Transactions")}: {report.totals.transactionCount}
                      </p>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-sm">
                          <thead>
                            <tr className="border-b text-start">
                              <th className="p-2 text-start">{t("التاريخ", "Date")}</th>
                              <th className="p-2 text-end">{t("تحصيل", "Receipts")}</th>
                              <th className="p-2 text-end">{t("استرداد", "Refunds")}</th>
                              <th className="p-2 text-end">
                                {t("مصروفات مدفوعة", "Paid expenses")}
                              </th>
                              <th className="p-2 text-end">
                                {t("رواتب مستحقة", "Payroll accrued")}
                              </th>
                              <th className="p-2 text-end">{t("رواتب مدفوعة", "Payroll paid")}</th>
                              <th className="p-2 text-end">
                                {t("إجمالي المصروف", "Recognized expense")}
                              </th>
                              <th className="p-2 text-end">{t("حركة النقد", "Cash movement")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {report.daily.map((row) => (
                              <tr className="border-b" key={row.date}>
                                <td className="p-2">{row.date}</td>
                                <td className="p-2 text-end tabular-nums">
                                  {money(row.receiptsMinor)}
                                </td>
                                <td className="p-2 text-end tabular-nums">
                                  {money(row.refundsMinor)}
                                </td>
                                <td className="p-2 text-end tabular-nums">
                                  {money(row.paidExpensesMinor)}
                                </td>
                                <td className="p-2 text-end tabular-nums">
                                  {money(row.payrollAccruedMinor)}
                                </td>
                                <td className="p-2 text-end tabular-nums">
                                  {money(row.payrollPaymentsMinor)}
                                </td>
                                <td className="p-2 text-end tabular-nums">
                                  {money(row.expensesMinor)}
                                </td>
                                <td className="p-2 text-end tabular-nums">
                                  {money(row.netMovementMinor)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="grid gap-3 lg:grid-cols-2">
                        <div>
                          <h5 className="mb-2 text-sm font-medium">
                            {t("حسب وسيلة الدفع", "By payment method")}
                          </h5>
                          {report.paymentMethods.map((row) => (
                            <p
                              key={row.method}
                              className="flex justify-between gap-2 border-b py-1 text-sm"
                            >
                              <span>{row.method}</span>
                              <span className="tabular-nums">
                                {money(row.receiptsMinor)} / {money(row.refundsMinor)} /{" "}
                                {money(row.expensesMinor)}
                              </span>
                            </p>
                          ))}
                        </div>
                        <div>
                          <h5 className="mb-2 text-sm font-medium">
                            {t("حسب فئة المصروف", "By expense category")}
                          </h5>
                          {report.expenseCategories.map((row) => (
                            <p
                              key={row.category}
                              className="flex justify-between gap-2 border-b py-1 text-sm"
                            >
                              <span>{cat(row.category)}</span>
                              <span className="tabular-nums">{money(row.amountMinor)}</span>
                            </p>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {view === "finance" && financePanel === "accounts" && data.manager && (
                <div className={panel}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold">{t("الحسابات والصناديق", "Funds & accounts")}</h4>
                    <button
                      type="button"
                      className={btn}
                      disabled={busy || !!pending}
                      onClick={() => void readAccounts()}
                    >
                      {t("تحديث الأرصدة", "Refresh balances")}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "الأرصدة محسوبة من دفتر الحركات غير القابل للتعديل. ربط وسيلة الدفع يطبّق على الحركات الجديدة فقط؛ الحركات السابقة غير المربوطة تظهر أدناه ولا تُنقل تلقائيًا.",
                      "Balances come from the append-only movement ledger. Payment routing applies to new transactions only; previously unassigned activity is shown below and is not silently backfilled.",
                    )}
                  </p>
                  {accounts && (
                    <>
                      {accounts.unassigned.count > 0 && (
                        <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
                          <strong>
                            {t(
                              "توجد حركات سابقة غير مربوطة بحساب",
                              "Some prior movements are not assigned to an account",
                            )}
                          </strong>
                          <p className="mt-1">
                            {accounts.unassigned.count} · {money(accounts.unassigned.amountMinor)}
                          </p>
                        </div>
                      )}
                      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                        {accounts.accounts.map((a) => (
                          <div key={a.id} className={panel}>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <strong>{a.name}</strong>
                                <p className="text-xs text-muted-foreground">
                                  {a.code} · {a.accountType}
                                </p>
                              </div>
                              <span className="text-xs">
                                {a.active ? t("نشط", "Active") : t("موقوف", "Inactive")}
                              </span>
                            </div>
                            <p className="text-xl font-semibold tabular-nums">
                              {money(a.balanceMinor)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {t("الرصيد الافتتاحي", "Opening balance")}: {money(a.openingMinor)}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="grid gap-3 lg:grid-cols-2">
                        <div className={panel}>
                          <h5 className="font-medium">
                            {t("إنشاء صندوق أو حساب", "Create fund or account")}
                          </h5>
                          <form
                            className="grid gap-2 sm:grid-cols-2"
                            onSubmit={(e) =>
                              prepare(e, (f) => ({
                                op: "createAccount",
                                code: get(f, "code").toUpperCase(),
                                name: get(f, "name"),
                                accountType: get(f, "accountType"),
                                openingMinor: amount(f, "opening"),
                              }))
                            }
                          >
                            {label("code", t("كود الحساب", "Account code"), "CASH-01")}
                            {label("name", t("اسم الحساب", "Account name"))}
                            <label className="grid gap-1 text-sm">
                              {t("نوع الحساب", "Account type")}
                              <select name="accountType" className={input}>
                                <option value="cash_safe">{t("خزنة نقدية", "Cash safe")}</option>
                                <option value="petty_cash">{t("عهدة نثرية", "Petty cash")}</option>
                                <option value="bank">{t("حساب بنكي", "Bank account")}</option>
                                <option value="card_clearing">
                                  {t("تسويات بطاقات / POS", "Card / POS clearing")}
                                </option>
                                <option value="wallet_clearing">
                                  {t("محافظ إلكترونية", "Wallet clearing")}
                                </option>
                              </select>
                            </label>
                            {label("opening", t("الرصيد الافتتاحي", "Opening balance"), "0")}
                            {submit}
                          </form>
                        </div>
                        <div className={panel}>
                          <h5 className="font-medium">
                            {t("ربط وسيلة التحصيل بالحساب", "Route payment method to account")}
                          </h5>
                          <p className="text-xs text-muted-foreground">
                            {t(
                              "النقد إلى خزنة الفندق، والتحويل إلى البنك، والبطاقة إلى حساب تسوية البطاقات.",
                              "Cash routes to a hotel safe, transfers to a bank account, and cards to card clearing.",
                            )}
                          </p>
                          <form
                            className="grid gap-2 sm:grid-cols-2"
                            onSubmit={(e) =>
                              prepare(e, (f) => ({
                                op: "setRoute",
                                method: get(f, "method"),
                                accountId: get(f, "accountId"),
                              }))
                            }
                          >
                            <label className="grid gap-1 text-sm">
                              {t("وسيلة التحصيل", "Payment method")}
                              <select
                                name="method"
                                className={input}
                                value={routeMethod}
                                onChange={(e) => setRouteMethod(e.target.value)}
                              >
                                <option value="cash">{t("كاش", "Cash")}</option>
                                <option value="bankTransfer">
                                  {t("تحويل بنكي", "Bank transfer")}
                                </option>
                                <option value="externalCard">
                                  {t("بطاقة / POS", "Card / POS")}
                                </option>
                              </select>
                            </label>
                            <label className="grid gap-1 text-sm">
                              {t("الحساب", "Account")}
                              <select name="accountId" className={input} required>
                                <option value="">{t("اختر الحساب", "Select account")}</option>
                                {accounts.accounts
                                  .filter((a) =>
                                    routeMethod === "cash"
                                      ? a.accountType === "cash_safe"
                                      : routeMethod === "bankTransfer"
                                        ? a.accountType === "bank"
                                        : a.accountType === "card_clearing",
                                  )
                                  .map((a) => (
                                    <option key={a.id} value={a.id}>
                                      {a.name} · {a.accountType}
                                    </option>
                                  ))}
                              </select>
                            </label>
                            {submit}
                          </form>
                          <div className="space-y-1 border-t pt-2 text-xs">
                            {accounts.routes.map((r) => (
                              <p key={r.id}>
                                {r.method} → {r.accountName}
                                {r.actorId ? " · " + r.actorId : ""}
                              </p>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className={panel}>
                        <h5 className="font-medium">
                          {t("تحويل بين الصناديق والحسابات", "Transfer between funds and accounts")}
                        </h5>
                        <p className="text-xs text-muted-foreground">
                          {t(
                            "التحويل يغيّر مكان حفظ الرصيد ولا يُسجل إيرادًا أو مصروفًا. الرسوم البنكية تسجل كمصروف مستقل.",
                            "A transfer only changes where money is held; it is not revenue or expense. Bank fees are recorded separately as an expense.",
                          )}
                        </p>
                        <form
                          className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3"
                          onSubmit={(e) =>
                            prepare(e, (f) => ({
                              op: "transfer",
                              fromAccountId: get(f, "fromAccountId"),
                              toAccountId: get(f, "toAccountId"),
                              amountMinor: amount(f, "amount"),
                              feeMinor: get(f, "fee") ? amount(f, "fee") : 0,
                              reference: get(f, "reference"),
                            }))
                          }
                        >
                          <label className="grid gap-1 text-sm">
                            {t("من حساب", "From account")}
                            <select name="fromAccountId" className={input} required>
                              <option value="">{t("اختر المصدر", "Select source")}</option>
                              {accounts.accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.name} · {money(a.balanceMinor)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="grid gap-1 text-sm">
                            {t("إلى حساب", "To account")}
                            <select name="toAccountId" className={input} required>
                              <option value="">{t("اختر الوجهة", "Select destination")}</option>
                              {accounts.accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          {label("amount", t("مبلغ التحويل", "Transfer amount"))}
                          {label(
                            "fee",
                            t("رسوم بنكية (اختياري)", "Bank fee (optional)"),
                            "0",
                            "number",
                            false,
                          )}
                          {label("reference", t("مرجع التحويل", "Transfer reference"))}
                          {submit}
                        </form>
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[650px] text-sm">
                            <thead>
                              <tr className="border-b">
                                <th className="p-2 text-start">{t("التاريخ", "Date")}</th>
                                <th className="p-2 text-start">{t("من", "From")}</th>
                                <th className="p-2 text-start">{t("إلى", "To")}</th>
                                <th className="p-2 text-end">{t("المبلغ", "Amount")}</th>
                                <th className="p-2 text-end">{t("الرسوم", "Fee")}</th>
                                <th className="p-2 text-start">{t("المرجع", "Reference")}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {accounts.transfers.map((tr) => (
                                <tr key={tr.id} className="border-b">
                                  <td className="p-2">{new Date(tr.createdAt).toLocaleString()}</td>
                                  <td className="p-2">{tr.fromAccountName}</td>
                                  <td className="p-2">{tr.toAccountName}</td>
                                  <td className="p-2 text-end tabular-nums">
                                    {money(tr.amountMinor)}
                                  </td>
                                  <td className="p-2 text-end tabular-nums">
                                    {money(tr.feeMinor)}
                                  </td>
                                  <td className="p-2">{tr.reference}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                      <div className={panel}>
                        <h5 className="font-medium">
                          {t("صرف من العهدة النثرية", "Petty cash expense")}
                        </h5>
                        <p className="text-xs text-muted-foreground">
                          {t(
                            "يُخصم الصرف من العهدة المختارة ويُسجل مصروفًا مرة واحدة. لا يمكن الصرف بأكثر من الرصيد المتاح.",
                            "The selected petty-cash fund is reduced and the amount is recorded as an expense exactly once. Spending above the available balance is blocked.",
                          )}
                        </p>
                        {accounts.accounts.some((a) => a.accountType === "petty_cash") ? (
                          <form
                            className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3"
                            onSubmit={(e) =>
                              prepare(e, (f) => ({
                                op: "fundExpense",
                                accountId: get(f, "accountId"),
                                category: get(f, "category"),
                                description: get(f, "description"),
                                payee: get(f, "payee"),
                                amountMinor: amount(f, "amount"),
                                reference: get(f, "reference"),
                              }))
                            }
                          >
                            <label className="grid gap-1 text-sm">
                              {t("العهدة", "Petty-cash fund")}
                              <select name="accountId" className={input} required>
                                <option value="">{t("اختر العهدة", "Select fund")}</option>
                                {accounts.accounts
                                  .filter((a) => a.accountType === "petty_cash")
                                  .map((a) => (
                                    <option key={a.id} value={a.id}>
                                      {a.name} · {money(a.balanceMinor)}
                                    </option>
                                  ))}
                              </select>
                            </label>
                            <label className="grid gap-1 text-sm">
                              {t("نوع المصروف", "Expense category")}
                              <select className={input} name="category">
                                {categories.map((v) => (
                                  <option key={v[0]} value={v[0]}>
                                    {v[ar ? 1 : 2]}
                                  </option>
                                ))}
                              </select>
                            </label>
                            {label("description", t("البيان", "Description"))}
                            {label("payee", t("المستفيد", "Payee"))}
                            {label("amount", t("المبلغ", "Amount"))}
                            {label("reference", t("مرجع الإيصال", "Receipt reference"))}
                            {submit}
                          </form>
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            {t(
                              "أنشئ حسابًا من نوع عهدة نثرية ثم حوّل إليه مبلغًا قبل تسجيل الصرف.",
                              "Create a petty-cash fund and transfer money into it before recording expenses.",
                            )}
                          </p>
                        )}
                        <div className="space-y-2 border-t pt-2">
                          {accounts.fundExpenses.map((e) => (
                            <div
                              key={e.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-sm"
                            >
                              <div>
                                <strong>
                                  {e.accountName} · {cat(e.category)} · {money(e.amountMinor)}
                                </strong>
                                <p className="text-xs text-muted-foreground">
                                  {e.payee} · {e.description} · {e.reference}{" "}
                                  {e.voidReason
                                    ? t("· معكوس: ", "· Reversed: ") + e.voidReason
                                    : ""}
                                </p>
                              </div>
                              {!e.voidReason && (
                                <form
                                  onSubmit={(ev) =>
                                    prepare(ev, (form) => ({
                                      op: "voidFundExpense",
                                      expenseId: e.id,
                                      reason: get(form, "reason"),
                                    }))
                                  }
                                  className="flex items-end gap-2"
                                >
                                  {label("reason", t("سبب العكس", "Reversal reason"))}
                                  {submit}
                                </form>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
          {view === "reports" && !data.manager && (
            <p>
              {t(
                "تعرض الأرقام حركاتك فقط. تقارير الفندق الكاملة تحتاج صلاحية الإدارة.",
                "Your own activity only. Full reports require management access.",
              )}
            </p>
          )}
          {view !== "folios" &&
            (view !== "finance" || !data.manager || financePanel === "overview") && (
              <>
                <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {[
                    [t("تحصيل الغرف والخدمات", "Room & extras receipts"), data.totals.room],
                    [t("تحصيل الكوفي", "Café receipts"), data.totals.cafe],
                    [t("المبالغ المستردة", "Refunds"), data.totals.refunds],
                    [t("المصروفات المدفوعة", "Paid expenses"), data.totals.expenses],
                    [
                      t("صافي حركة الأموال", "Net money movement"),
                      data.totals.room +
                        data.totals.cafe -
                        data.totals.refunds -
                        data.totals.expenses,
                    ],
                  ].map(([k, v]) => (
                    <div className={panel} key={k}>
                      <p className="text-sm">{k}</p>
                      <strong>{money(Number(v))}</strong>
                    </div>
                  ))}
                </div>
                <p className="text-sm">
                  {t("صافي النقد", "Net cash")}: {money(data.totals.cash)} · {t("الشبكة", "Card")}:{" "}
                  {money(data.totals.card)} · {t("التحويل", "Transfer")}: {money(data.totals.bank)}
                </p>
                {data.unassigned !== 0 && (
                  <p className="text-sm">
                    {t("حركات قديمة غير مرتبطة بشيفت", "Historical movements without shift")}:{" "}
                    {money(data.unassigned)}
                  </p>
                )}
              </>
            )}
          {view === "shift" && (
            <>
              <div className={panel}>
                <h4 className="font-medium">{t("شيفت التحصيل", "Cashier shift")}</h4>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "افتح شيفت قبل تسجيل أي تحصيل أو استرداد. الرصيد الافتتاحي ليس إيرادًا.",
                    "Open a shift before recording receipts or refunds. Opening cash is not revenue.",
                  )}
                </p>
                {!own ? (
                  <form
                    className="grid gap-2 sm:grid-cols-2"
                    onSubmit={(e) =>
                      prepare(e, (f) => ({ op: "openShift", amountMinor: amount(f) }))
                    }
                  >
                    {label("amount", t("رصيد الخزينة الافتتاحي", "Opening cash"), "0")}
                    {submit}
                  </form>
                ) : (
                  <form
                    className="grid gap-2"
                    onSubmit={(e) =>
                      prepare(e, (f) => ({
                        op: "closeShift",
                        shiftId: own.id,
                        amountMinor: amount(f),
                        reason: get(f, "reason"),
                      }))
                    }
                  >
                    <p>
                      {t("النقد المتوقع عند الإغلاق", "Expected cash at close")}:{" "}
                      <strong>{money(own.expected)}</strong>
                    </p>
                    {label("amount", t("النقد الفعلي بعد العد", "Counted cash"))}
                    {label("reason", t("سبب الفرق إن وجد", "Variance reason"), "", "text", false)}
                    {submit}
                  </form>
                )}
                {data.shifts.map((sh) => (
                  <div key={sh.id} className="border-t pt-2 text-sm space-y-1">
                    <strong>{sh.employee}</strong> · {new Date(sh.opened_at).toLocaleString()} —{" "}
                    {sh.closed_at ? t("مغلق", "Closed") : t("مفتوح", "Open")}
                    <p>
                      {t("الغرف + الكوفي", "Rooms + café")}:{" "}
                      {money(sh.totals.room + sh.totals.cafe)} · {t("الاسترداد", "Refund")}:{" "}
                      {money(sh.totals.refunds)} · {t("مصروفات الخزينة", "Drawer expenses")}:{" "}
                      {money(sh.totals.expenses)}
                    </p>
                    <p>
                      {t("نقد", "Cash")}: {money(sh.totals.cash)} · {t("شبكة", "Card")}:{" "}
                      {money(sh.totals.card)} · {t("تحويل", "Transfer")}: {money(sh.totals.bank)} ·{" "}
                      {t("متوقع", "Expected")}: {money(sh.expected)}
                    </p>
                    {sh.counted_minor !== null && (
                      <p>
                        {t("فعلي", "Counted")}: {money(sh.counted_minor)} · {t("فرق", "Variance")}:{" "}
                        {money(sh.counted_minor - sh.expected)} {sh.close_reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          {view === "folios" && (
            <>
              <div className={panel}>
                <h4 className="font-medium">
                  {t("حساب النزيل والخدمات الإضافية", "Guest account and extras")}
                </h4>
                {guest && !selected && (
                  <p role="alert">
                    {t(
                      "الحجز غير موجود ضمن الحجوزات المتاحة لهذا الفندق. راجع رقم الحجز والفندق.",
                      "This reservation is not in this hotel's available stays. Check the property and reservation.",
                    )}
                  </p>
                )}
                <select
                  className={input + " w-full"}
                  value={selected ? guest : ""}
                  onChange={(e) => setGuest(e.target.value)}
                >
                  <option value="">{t("اختر النزيل", "Select guest")}</option>
                  {data.stays.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.guest_name} · {v.in_house ? t("مقيم", "In house") : v.status} ·{" "}
                      {v.id.slice(0, 8)}
                    </option>
                  ))}
                </select>
                {selected?.folio.room && (
                  <>
                    <p>
                      {t("الغرفة والإضافات", "Room & extras")}:{" "}
                      {money(selected.folio.room.totalMinor)}
                    </p>
                    <p>
                      {t("إجمالي ما دفعه شامل الكوفي", "Gross paid including café")}:{" "}
                      {money(
                        selected.folio.room.recordedReceiptsMinor +
                          selected.folio.services
                            .filter((v) => v.currency === data.currency)
                            .reduce((sum, v) => sum + v.collected, 0),
                      )}{" "}
                      · {t("استردادات مسجلة", "Recorded refunds")}:{" "}
                      {money(selected.folio.room.recordedRefundsMinor)}
                    </p>
                    <p>
                      {t("صافي المدفوع شامل الكوفي", "Net paid including café")}:{" "}
                      {money(
                        selected.folio.room.recordedNetMinor +
                          selected.folio.services
                            .filter((v) => v.currency === data.currency)
                            .reduce((sum, v) => sum + v.collected, 0),
                      )}
                    </p>
                    <p>
                      {t("متبقي الغرفة والإضافات", "Outstanding room & extras")}:{" "}
                      {selected.folio.room.dueMinor === null
                        ? t("مراجعة", "Review")
                        : money(selected.folio.room.dueMinor)}{" "}
                      · {t("رصيد للاسترداد", "Refund credit")}:{" "}
                      {selected.folio.room.creditMinor === null
                        ? t("مراجعة", "Review")
                        : money(selected.folio.room.creditMinor)}
                    </p>
                    {selected.folio.services.map((v) => (
                      <p key={v.currency}>
                        {t("متبقي الكوفي", "Café due")}:{" "}
                        {formatMinorUnits(v.due, v.currency, ar ? "ar" : "en")}
                      </p>
                    ))}
                    {selected.folio.extras.map((e) => (
                      <div key={e.id} className="border-t pt-2 text-sm">
                        <p>
                          {e.title} × {e.quantity} · {money(e.amountMinor)}{" "}
                          {e.credited ? t("ملغاة", "Credited") : ""}
                        </p>
                        {data.manager && !e.credited && (
                          <form
                            className="flex flex-wrap gap-2 items-end"
                            onSubmit={(ev) =>
                              prepare(ev, (f) => ({
                                op: "creditExtra",
                                reservationId: selected.id,
                                extraId: e.id,
                                reason: get(f, "reason"),
                              }))
                            }
                          >
                            {label("reason", t("سبب إلغاء الرسوم", "Credit reason"))}
                            {submit}
                          </form>
                        )}
                      </div>
                    ))}
                    {selected.in_house && selected.individual && (
                      <form
                        className="grid gap-2 sm:grid-cols-2 border-t pt-2"
                        onSubmit={(e) =>
                          prepare(e, (f) => ({
                            op: "addExtra",
                            reservationId: selected.id,
                            title: get(f, "title"),
                            quantity: Number(get(f, "quantity")),
                            unitMinor: amount(f, "unit"),
                          }))
                        }
                      >
                        {label("title", t("اسم الخدمة", "Service"), t("سرير إضافي", "Extra bed"))}
                        {label("quantity", t("العدد", "Quantity"), "1", "number")}
                        {label("unit", t("سعر الوحدة", "Unit price"), "50")}
                        {submit}
                      </form>
                    )}
                    {selected.individual && (
                      <BookingCashier
                        key={selected.id}
                        scope={scope}
                        token={token}
                        ar={ar}
                        id={selected.id}
                        onChange={() => {
                          void read().catch(() => setData(null));
                        }}
                      />
                    )}
                    {data.manager && (selected.folio.room.creditMinor ?? 0) > 0 && (
                      <form
                        className="grid gap-2 border-t pt-2"
                        onSubmit={(e) =>
                          prepare(e, (f) => ({
                            op: "refund",
                            reservationId: selected.id,
                            amountMinor: amount(f),
                            method: get(f, "method"),
                            reference: get(f, "reference"),
                            reason: get(f, "reason"),
                          }))
                        }
                      >
                        <h5>{t("تسجيل مبلغ تم استرداده للنزيل", "Record a completed refund")}</h5>
                        {label("amount", t("مبلغ الاسترداد", "Refund amount"))}
                        {method}
                        {label(
                          "reference",
                          t("مرجع العملية (بدون بيانات بطاقة)", "Reference (no card data)"),
                        )}
                        {label("reason", t("سبب الاسترداد", "Refund reason"))}
                        {submit}
                      </form>
                    )}
                  </>
                )}
              </div>
            </>
          )}
          {view === "finance" && financePanel === "expenses" && data.manager && (
            <div className={panel}>
              <h4 className="font-medium">{t("المصروفات المدفوعة", "Paid operating expenses")}</h4>
              <form
                className="grid gap-2 sm:grid-cols-2"
                onSubmit={(e) =>
                  prepare(e, (f) => ({
                    op: "expense",
                    category: get(f, "category"),
                    description: get(f, "description"),
                    payee: get(f, "payee"),
                    amountMinor: amount(f),
                    method: get(f, "method"),
                    reference: get(f, "reference"),
                    drawer: expenseMethod === "cash" && f.has("drawer"),
                  }))
                }
              >
                <label className="grid gap-1 text-sm">
                  {t("نوع المصروف", "Category")}
                  <select className={input} name="category">
                    {categories.map((v) => (
                      <option key={v[0]} value={v[0]}>
                        {v[ar ? 1 : 2]}
                      </option>
                    ))}
                  </select>
                </label>
                {label("description", t("البيان", "Description"))}
                {label("payee", t("المورد / المستفيد", "Supplier / payee"))}
                {label("amount", t("المبلغ المدفوع", "Paid amount"))}
                <label className="grid gap-1 text-sm">
                  {t("وسيلة الدفع", "Payment method")}
                  <select
                    className={input}
                    name="method"
                    value={expenseMethod}
                    onChange={(e) => setExpenseMethod(e.target.value)}
                  >
                    <option value="cash">{t("كاش", "Cash")}</option>
                    <option value="externalCard">{t("شبكة", "Card")}</option>
                    <option value="bankTransfer">{t("تحويل", "Transfer")}</option>
                  </select>
                </label>
                {label("reference", t("مرجع السداد", "Payment reference"))}
                {expenseMethod === "cash" && (
                  <label className="text-sm">
                    <input type="checkbox" name="drawer" />{" "}
                    {t("دُفع نقدًا من شيفتي المفتوح", "Cash paid from my open drawer")}
                  </label>
                )}
                {submit}
              </form>
              {view === "finance" &&
                data.expenses.map((e) => (
                  <div key={e.id} className="border-t pt-2 text-sm">
                    <p>
                      {cat(e.category)} · {e.payee} · {money(e.amount_minor)} · {e.reference}
                    </p>
                    <p>
                      {e.description} {e.void_reason ? t("ملغى: ", "Voided: ") + e.void_reason : ""}
                    </p>
                    {!e.void_reason && (
                      <form
                        className="flex flex-wrap items-end gap-2"
                        onSubmit={(ev) =>
                          prepare(ev, (f) => ({
                            op: "voidExpense",
                            expenseId: e.id,
                            reason: get(f, "reason"),
                          }))
                        }
                      >
                        {label("reason", t("سبب تصحيح التسجيل", "Correction reason"))}
                        {submit}
                      </form>
                    )}
                  </div>
                ))}
            </div>
          )}
          {view !== "folios" &&
            (view !== "finance" || !data.manager || financePanel === "ledger") && (
              <details
                open={view === "finance" && financePanel === "ledger" ? true : undefined}
                className={panel}
              >
                <summary className="cursor-pointer font-medium">
                  {t(
                    "حركات اليوم (حتى 200 حركة؛ الإجماليات كاملة)",
                    "Daily movements (up to 200; totals are complete)",
                  )}
                </summary>
                {data.entries.map((e) => (
                  <div key={e.id} className="text-sm border-t pt-2">
                    {kinds[e.kind]} · {money(e.amount_minor)} · {e.method} ·{" "}
                    {e.guest_name ?? e.employee} · {e.reference} ·{" "}
                    {new Date(e.recorded_at).toLocaleString()}
                  </div>
                ))}
              </details>
            )}
        </>
      )}
    </section>
  );
}
