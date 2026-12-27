import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { employeeRecords, roomWork } from "@/lib/room-work";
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
    [busy, lock] = useState(false);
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
              .filter((x) => x.name.toLowerCase().includes(query.toLowerCase()))
              .map((x) => (
                <button
                  type="button"
                  key={x.id}
                  onClick={() => select(x.id)}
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
                  "تعديل الملف لا يغير المسيرات السابقة. إيقاف الحساب من سجل صلاحيات الموظفين.",
                  "Profile edits do not change prior payroll runs. Disable accounts in the staff access register.",
                )}
              </p>
              <Button disabled={!emp.active || busy}>{t("حفظ الملف", "Save profile")}</Button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
