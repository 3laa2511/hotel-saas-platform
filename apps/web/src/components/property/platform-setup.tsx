import { MESSAGES } from "@/i18n/config";
import { WorkspaceChoices } from "@/components/common/workspace-choices";
import { useEffect, useState, type FormEvent } from "react";
import { Building2, Hotel, Plus } from "lucide-react";
import { createWorkspace, ownCompanies, WorkspaceError } from "@/services/live-workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Mode = "setupCompany" | "setupStandalone" | "setupHotel";
export function PlatformSetup({
  token,
  ar,
  empty,
  onCreated,
}: {
  token: string;
  ar: boolean;
  empty: boolean;
  onCreated: (id: string) => void;
}) {
  const messages = MESSAGES[ar ? "ar" : "en"].meridian;
  const t = (a: string, e: string) => (ar ? a : e);
  const [companies, setCompanies] = useState<Awaited<ReturnType<typeof ownCompanies>>>();
  const [companyId, setCompanyId] = useState("");
  const [mode, setMode] = useState<Mode>("setupStandalone");
  const [expanded, setExpanded] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    ownCompanies(token, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setCompanies(list);
        if (list.length && empty) {
          setMode("setupHotel");
          if (list.length === 1) setCompanyId(list[0]!.id);
        }
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setCompanies(undefined);
        if (!(e instanceof WorkspaceError && e.code === "denied")) setFailed(true);
      });
    return () => controller.abort();
  }, [token, retry, empty]);
  if (failed)
    return (
      <Button variant="outline" onClick={() => setRetry((n) => n + 1)}>
        {t("إعادة تحميل خيارات الإدارة", "Retry administration options")}
      </Button>
    );
  if (!companies) return null;
  const options = [
    ["setupStandalone", Hotel, t("فندق مستقل", "Standalone hotel")],
    ["setupCompany", Building2, t("شركة جديدة", "New company")],
    ["setupHotel", Plus, t("فندق تابع لشركتي", "Hotel in my company")],
  ] as const;
  const companyOnly = mode === "setupCompany";
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const name = String(fields["name"]).trim(),
      code = String(fields["code"]).trim().toLowerCase();
    if (!name) {
      setNotice(t("اكتب الاسم.", "Enter a name."));
      return;
    }
    if (
      !window.confirm(
        t("تأكيد إنشاء ", "Confirm creation of ") +
          name +
          " · " +
          code +
          (mode === "setupHotel"
            ? " · " + (companies?.find((c) => c.id === companyId)?.name ?? "")
            : "") +
          (companyOnly ? "" : " · " + fields["currency"] + " · " + fields["zone"]) +
          t(
            " باستخدام حسابك الحالي؟ لن يتم إنشاء حساب آخر.",
            " under your current account? No additional login will be created.",
          ),
      )
    )
      return;
    setBusy(true);
    setNotice("");
    try {
      const saved = await createWorkspace(token, { ...fields, action: mode });
      if (!saved.propertyId) {
        setCompanies((old) => [...(old ?? []), { id: saved.companyId, name, code }]);
        setCompanyId(saved.companyId);
        setMode("setupHotel");
        setNotice(
          t(
            "تم إنشاء الشركة. أضف أول فندق لها الآن.",
            "Company created. Add your first hotel below.",
          ),
        );
      } else {
        setNotice(t("تم إنشاء الفندق. جارٍ فتح الإعداد.", "Hotel created. Opening setup."));
        setExpanded(false);
        onCreated(saved.propertyId);
      }
    } catch (e) {
      setNotice(
        e instanceof WorkspaceError && e.code === "conflict"
          ? t(
              "تعذر الإنشاء. راجع تكرار الكود والمنطقة الزمنية.",
              "Check for duplicate codes or an invalid time zone.",
            )
          : t(
              "لم يتأكد الحفظ. حدّث القائمة قبل إعادة المحاولة.",
              "Save not confirmed. Refresh the list before retrying.",
            ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {t("إضافة منشأة جديدة", "New property or company")}
        </h2>
        <Button
          disabled={busy}
          variant="outline"
          aria-expanded={expanded}
          onClick={() => {
            setExpanded(!expanded);
            setNotice("");
          }}
        >
          {expanded ? t("إغلاق", "Close") : t("إنشاء شركة أو فندق", "Create company or hotel")}
        </Button>
      </div>
      {notice && (
        <p role="status" className="rounded-lg bg-muted p-3">
          {notice}
        </p>
      )}
      {expanded && (
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <WorkspaceChoices
            label={messages.workspaceType}
            selected={mode}
            disabled={busy}
            choices={options
              .filter(([id]) => id !== "setupHotel" || companies.length > 0)
              .map(([id, icon, label]) => ({ id, icon, label }))}
            onSelect={(id) => {
              setMode(id);
              if (id === "setupHotel" && companies.length === 1) setCompanyId(companies[0]!.id);
              setNotice("");
            }}
          />
          <p className="text-sm text-muted-foreground">
            {companyOnly
              ? t(
                  "هتكون مالك الشركة، وبعد الحفظ تقدر تضيف فنادقها.",
                  "You'll own the company and can add hotels after saving.",
                )
              : mode === "setupStandalone"
                ? t(
                    "هنفتح مساحة مستقلة لفندق واحد، وهتديرها بحسابك الحالي.",
                    "Creates an independent workspace for one hotel, managed by your account.",
                  )
                : t(
                    "هتكون مدير الفندق الجديد بحسابك الحالي.",
                    "You'll manage this new hotel with your current account.",
                  )}
          </p>
          <form key={mode} onSubmit={create} className="grid gap-4 sm:grid-cols-2">
            {mode === "setupHotel" && (
              <label className="grid gap-2 sm:col-span-2">
                {t("الشركة المالكة", "Owner company")}
                <select
                  name="companyId"
                  required
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="rounded-lg border bg-background p-2"
                >
                  <option value="" disabled>
                    {t("اختر الشركة", "Select company")}
                  </option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.code}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="grid gap-2">
              {companyOnly ? t("اسم الشركة", "Company name") : t("اسم الفندق", "Hotel name")}
              <Input
                required
                name="name"
                maxLength={200}
                onBlur={(e) => {
                  const field = e.target.form?.elements.namedItem("code");
                  if (field instanceof HTMLInputElement && !field.value) {
                    const suggested = e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "")
                      .slice(0, 32);
                    if (suggested.length >= 2) field.value = suggested;
                  }
                }}
              />
            </label>
            <label className="grid gap-2">
              {t("الكود بالإنجليزية", "Code in English")}
              <Input
                name="code"
                required
                minLength={2}
                maxLength={32}
                dir="ltr"
                pattern="[A-Za-z0-9][A-Za-z0-9\x2D]{1,31}"
                placeholder="hotel-01"
              />
            </label>
            {!companyOnly && (
              <>
                <label className="grid gap-2">
                  {t("العملة", "Currency")}
                  <Input name="currency" required pattern="[A-Z]{3}" defaultValue="SAR" dir="ltr" />
                </label>
                <label className="grid gap-2">
                  {t("المنطقة الزمنية", "Time zone")}
                  <Input
                    name="zone"
                    required
                    defaultValue="Asia/Riyadh"
                    maxLength={100}
                    dir="ltr"
                    list="hotel-zones"
                  />
                  <datalist id="hotel-zones">
                    <option value="Asia/Riyadh" />
                    <option value="Africa/Cairo" />
                    <option value="Asia/Dubai" />
                  </datalist>
                </label>
              </>
            )}
            <Button type="submit" className="sm:col-span-2" disabled={busy}>
              {busy
                ? t("جارٍ الحفظ…", "Saving…")
                : companyOnly
                  ? t("إنشاء الشركة وإضافة فندق", "Create company and add hotel")
                  : t("إنشاء الفندق وفتح مساحة العمل", "Create hotel and open workspace")}
            </Button>
          </form>
        </fieldset>
      )}
    </section>
  );
}
