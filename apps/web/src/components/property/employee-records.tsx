import { searchKey } from "@/lib/daily-work";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { employeeRecords, reactivationRole, roomWork } from "@/lib/room-work";
import { formatMinorUnits, parseMoneyToMinorUnits } from "@/services/money";
import type { z } from "zod";
type Scope = { companyId: string; propertyId: string };
type RecordData = z.infer<typeof employeeRecords>;
export function EmployeeRecords({
  scope,
  token,
  ar,
}: {
  scope: Scope;
  token: string;
  ar: boolean;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, setData] = useState<RecordData>(),
    [selected, select] = useState(""),
    [query, setQuery] = useState(""),
    [error, notice] = useState(""),
    [busy, lock] = useState(false),
    [filter, setFilter] = useState<"all" | "active" | "inactive">("all"),
    [departure, setDeparture] = useState<{ id: string; reason: string; requestId: string }>(),
    [restore, setRestore] = useState<{
      id: string;
      role: z.infer<typeof reactivationRole>;
      reason: string;
      requestId: string;
    }>();
  const blockerLabels: Record<string, [string, string]> = {
    self: ["لا يمكنك إيقاف حسابك بنفسك.", "You cannot disable your own account."],
    elevated: [
      "صلاحيات إدارية أو خاصة: راجع إدارة الصلاحيات.",
      "Elevated access: review permissions separately.",
    ],
    inactive: ["الحساب غير نشط في هذا الفندق.", "Account is inactive at this hotel."],
    drawer: ["أغلق وردية الصندوق أولًا.", "Close the cashier shift first."],
    shift: ["أنهِ أو أعد جدولة الورديات المفتوحة أولًا.", "Resolve active shifts first."],
    cleaning: ["أنه أو أعد إسناد مهام النظافة أولًا.", "Resolve housekeeping tasks first."],
    maintenance: ["أنه أو أعد إسناد بلاغات الصيانة أولًا.", "Resolve maintenance tickets first."],
    roomTasks: ["أنه أو ألغِ تكليفات الغرف المفتوحة أولًا.", "Resolve open room tasks first."],
  };
  const read = useCallback(
    async (signal?: AbortSignal) => {
      const d = employeeRecords.parse(
        await roomWork(
          token,
          { companyId: scope.companyId, propertyId: scope.propertyId },
          { action: "employeeRecords", command: { op: "read" } },
          signal,
        ),
      );
      if (!signal?.aborted) setData(d);
    },
    [scope.companyId, scope.propertyId, token],
  );
  useEffect(() => {
    const c = new AbortController();
    void read(c.signal).catch(() => {
      if (!c.signal.aborted)
        notice(
          ar
            ? "تعذر تحميل الملفات أو لا توجد صلاحية إدارة الموظفين"
            : "Unable to load records or no HR management access",
        );
    });
    return () => c.abort();
  }, [read, ar]);
  const [missing, onlyMissing] = useState(false);
  const emp = data?.items.find((x) => x.id === selected);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!emp || !data || busy) return;
    const f = new FormData(e.currentTarget);
    const amount = parseMoneyToMinorUnits(String(f.get("salary") ?? ""), data.currency);
    if (amount == null || amount < 0 || amount > 100000000000) {
      notice(t("راجع قيمة الراتب", "Check the salary amount"));
      return;
    }
    lock(true);
    notice("");
    try {
      setData(
        employeeRecords.parse(
          await roomWork(token, scope, {
            action: "employeeRecords",
            command: {
              op: "save",
              workerId: emp.id,
              name: String(f.get("name") ?? "").trim(),
              monthlyMinor: amount,
              version: emp.version,
            },
          }),
        ),
      );
      notice(t("تم حفظ الملف", "Profile saved"));
    } catch {
      notice(
        t(
          "لم يتم الحفظ. حدّث البيانات وراجع الصلاحيات.",
          "Not saved. Refresh and check permissions.",
        ),
      );
    } finally {
      lock(false);
    }
  }
  async function deactivate() {
    if (!emp || !departure || departure.id !== emp.id || !departure.reason.trim() || busy) return;
    lock(true);
    notice("");
    try {
      const updated = employeeRecords.parse(
        await roomWork(token, scope, {
          action: "employeeRecords",
          command: {
            op: "deactivate",
            workerId: emp.id,
            requestId: departure.requestId,
            reason: departure.reason.trim(),
          },
        }),
      );
      if (updated.items.find((x) => x.id === emp.id)?.active !== false)
        throw Error("not confirmed");
      setData(updated);
      setDeparture(undefined);
      notice(
        t(
          "تم إيقاف صلاحيات الموظف في هذا الفندق وحفظ سجلاته.",
          "Employee access in this hotel disabled; records retained.",
        ),
      );
    } catch {
      notice(
        t(
          "لم يتم تأكيد الإيقاف. حدّث القائمة وتحقق من المهام والصلاحيات.",
          "Deactivation not confirmed. Refresh and check open work and permissions.",
        ),
      );
      await read().catch(() => undefined);
    } finally {
      lock(false);
    }
  }
  async function reactivate() {
    if (!emp || !restore || restore.id !== emp.id || !restore.reason.trim() || busy) return;
    lock(true);
    notice("");
    try {
      const updated = employeeRecords.parse(
        await roomWork(token, scope, {
          action: "employeeRecords",
          command: {
            op: "reactivate",
            workerId: emp.id,
            role: restore.role,
            reason: restore.reason.trim(),
            requestId: restore.requestId,
          },
        }),
      );
      if (updated.items.find((x) => x.id === emp.id)?.active !== true) throw Error("not confirmed");
      setData(updated);
      setRestore(undefined);
      notice(
        t(
          "تم تفعيل الحساب في هذا الفندق. يمكن للموظف الدخول بحسابه الحالي.",
          "Hotel access restored. The employee can sign in with the existing account.",
        ),
      );
    } catch {
      notice(
        t(
          "لم يتم تأكيد التفعيل. حدّث القائمة وراجع الصلاحيات.",
          "Reactivation not confirmed. Refresh and review access.",
        ),
      );
      await read().catch(() => undefined);
    } finally {
      lock(false);
    }
  }
  const roleLabel: Record<z.infer<typeof reactivationRole>, [string, string]> = {
    employee: ["عامل خدمات", "Service worker"],
    maintenance: ["فني صيانة", "Technician"],
    frontDesk: ["استقبال", "Reception"],
    housekeeping: ["نظافة", "Housekeeping"],
    foodBeverageStaff: ["أطعمة ومشروبات", "Food & beverage"],
    guestRelations: ["علاقات النزلاء", "Guest relations"],
  };
  const digits = data
    ? (new Intl.NumberFormat("en", { style: "currency", currency: data.currency }).resolvedOptions()
        .maximumFractionDigits ?? 2)
    : 2;
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold">
          {t("ملفات الموظفين والراتب الشهري", "Employee profiles & monthly salary")}
        </h3>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => {
            notice("");
            void read().catch(() => notice(t("تعذر التحديث", "Refresh failed")));
          }}
        >
          {t("تحديث", "Refresh")}
        </Button>
      </div>
      {error && (
        <p role="status" className="text-sm">
          {error}
        </p>
      )}
      {data && (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            {(
              [
                ["all", t("الكل", "All"), data.items.length],
                ["active", t("نشط", "Active"), data.items.filter((x) => x.active).length],
                ["inactive", t("موقوف", "Inactive"), data.items.filter((x) => !x.active).length],
              ] as const
            ).map(([key, label, total]) => (
              <button
                type="button"
                key={key}
                onClick={() => {
                  onlyMissing(false);
                  setFilter(key);
                }}
                aria-pressed={filter === key}
                className={
                  "rounded-xl border p-3 " +
                  (filter === key ? "border-primary bg-brand-soft" : "bg-muted/30")
                }
              >
                <span className="block text-xl font-bold tabular-nums">{total}</span>
                <span className="text-xs">{label}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-muted p-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                {t(
                  "إجمالي الرواتب الأساسية المسجلة للنشطين",
                  "Recorded monthly base pay for active employees",
                )}
              </p>
              <strong className="text-xl">
                {formatMinorUnits(
                  data.items.filter((x) => x.active).reduce((n, x) => n + (x.monthlyMinor ?? 0), 0),
                  data.currency,
                  ar ? "ar" : "en",
                )}
              </strong>
            </div>
            <Button
              type="button"
              variant={missing ? "default" : "outline"}
              aria-pressed={missing}
              onClick={() => {
                onlyMissing(!missing);
                setFilter("active");
                setQuery("");
              }}
            >
              {t("نشط بلا راتب مسجل", "Active without salary")} ·{" "}
              {data.items.filter((x) => x.active && x.monthlyMinor === null).length}
            </Button>
          </div>
          <Input
            type="search"
            placeholder={t("بحث باسم الموظف", "Search employee name")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {!data.items.length && (
            <p>
              {t(
                "أنشئ أول حساب للموظف ثم حدّث القائمة.",
                "Create an employee account, then refresh the list.",
              )}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {data.items
              .filter(
                (x) =>
                  (filter === "all" || (filter === "active") === x.active) &&
                  (!missing || x.monthlyMinor === null) &&
                  searchKey(x.name).includes(searchKey(query)),
              )
              .map((x) => (
                <button
                  type="button"
                  key={x.id}
                  onClick={() => {
                    select(x.id);
                    setDeparture(undefined);
                    setRestore(undefined);
                  }}
                  className={
                    "rounded-xl border p-3 text-start " +
                    (selected === x.id ? "border-primary bg-brand-soft" : "hover:bg-muted/50")
                  }
                >
                  <strong>{x.name}</strong>
                  <p className="text-sm">
                    {x.monthlyMinor === null
                      ? t("راتب غير مسجل", "Salary not set")
                      : formatMinorUnits(x.monthlyMinor, data.currency, ar ? "ar" : "en")}{" "}
                    · {x.active ? t("نشط", "Active") : t("موقوف", "Inactive")}
                  </p>
                </button>
              ))}
          </div>
          {emp && (
            <>
              <form
                key={emp.id + ":" + emp.version}
                className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2"
                onSubmit={save}
              >
                <label>
                  {t("الاسم الكامل", "Full name")}
                  <Input
                    name="name"
                    defaultValue={emp.name}
                    maxLength={120}
                    required
                    disabled={!emp.active || busy}
                  />
                </label>
                <label>
                  {t("الراتب الشهري الأساسي", "Monthly base salary")} ({data.currency})
                  <Input
                    name="salary"
                    type="number"
                    min="0"
                    step={10 ** -digits}
                    defaultValue={
                      emp.monthlyMinor === null
                        ? ""
                        : (emp.monthlyMinor / 10 ** digits).toFixed(digits)
                    }
                    required
                    disabled={!emp.active || busy}
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "تعديل الملف لا يغير المسيرات السابقة.",
                    "Profile edits do not change prior payroll runs.",
                  )}
                </p>
                <Button disabled={!emp.active || busy}>{t("حفظ الملف", "Save profile")}</Button>
              </form>
              {!emp.active && !!emp.reactivationRoles?.length && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3 space-y-3">
                  <h4 className="font-semibold">
                    {t("استعادة دخول الموظف", "Restore employee access")}
                  </h4>
                  {restore?.id === emp.id ? (
                    <>
                      <label className="block text-sm">
                        {t("الصلاحية المسموح باستعادتها", "Role to restore")}
                        <select
                          className="w-full rounded-md border bg-background p-2"
                          value={restore.role}
                          disabled={busy}
                          onChange={(e) =>
                            setRestore({
                              ...restore,
                              role: reactivationRole.parse(e.target.value),
                              requestId: crypto.randomUUID(),
                            })
                          }
                        >
                          {emp.reactivationRoles.map((role) => (
                            <option key={role} value={role}>
                              {t(...roleLabel[role])}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm">
                        {t("سبب إعادة التفعيل", "Reason for reactivation")}
                        <Input
                          value={restore.reason}
                          maxLength={500}
                          disabled={busy}
                          onChange={(e) =>
                            setRestore({
                              ...restore,
                              reason: e.target.value,
                              requestId: crypto.randomUUID(),
                            })
                          }
                        />
                      </label>
                      <div className="flex gap-2 flex-wrap">
                        <Button
                          type="button"
                          disabled={busy || !restore.reason.trim()}
                          onClick={() => void reactivate()}
                        >
                          {t("تأكيد التفعيل", "Confirm reactivation")}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          onClick={() => setRestore(undefined)}
                        >
                          {t("إلغاء", "Cancel")}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setRestore({
                          id: emp.id,
                          role: emp.reactivationRoles![0]!,
                          reason: "",
                          requestId: crypto.randomUUID(),
                        })
                      }
                    >
                      {t("إعادة التفعيل", "Reactivate")}
                    </Button>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "تستعيد صلاحية واحدة بهذا الفندق فقط؛ الراتب والسجلات لا تتغير. على الموظف تفعيل إشعارات جهازه مرة أخرى.",
                      "Restore one role in this hotel only; salary and history remain unchanged. The worker must enable device alerts again.",
                    )}
                  </p>
                </div>
              )}
              {emp.active && (
                <div className="rounded-xl border p-3 space-y-2">
                  {emp.departureBlocker ? (
                    <p className="text-sm text-muted-foreground">
                      {t(...blockerLabels[emp.departureBlocker]!)}
                    </p>
                  ) : (
                    emp.departureBlocker === null &&
                    (departure?.id === emp.id ? (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">
                          {t(
                            "إيقاف الدخول لهذا الفندق فقط؟ ستظل الرواتب والسجلات السابقة محفوظة.",
                            "Disable access to this hotel only? Payroll and history are retained.",
                          )}
                        </p>
                        <label className="block text-sm">
                          {t("سبب الإيقاف", "Reason")}
                          <Input
                            value={departure.reason}
                            maxLength={500}
                            onChange={(e) =>
                              setDeparture({
                                ...departure,
                                reason: e.target.value,
                                requestId: crypto.randomUUID(),
                              })
                            }
                            disabled={busy}
                          />
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="destructive"
                            disabled={busy || !departure.reason.trim()}
                            onClick={() => void deactivate()}
                          >
                            {t("تأكيد الإيقاف", "Confirm deactivation")}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={() => setDeparture(undefined)}
                          >
                            {t("إلغاء", "Cancel")}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          setDeparture({ id: emp.id, reason: "", requestId: crypto.randomUUID() })
                        }
                      >
                        {t("إيقاف صلاحيات الموظف", "Disable hotel access")}
                      </Button>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
