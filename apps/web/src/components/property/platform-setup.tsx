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
          t(" باستخدام حسابك الحالي؟", " under your current account?"),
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
        setNotice(
          t(
            "تم إنشاء الفندق. اختره من مساحة العمل للبدء.",
            "Hotel created. Select it in the workspace to begin.",
          ),
        );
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
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("إدارة منصتي", "My platform")}</h2>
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
          <div className="flex flex-wrap gap-2">
            {options.map(([id, Icon, title]) =>
              id === "setupHotel" && !companies.length ? null : (
                <Button
                  key={id}
                  variant={mode === id ? "default" : "outline"}
                  aria-pressed={mode === id}
                  onClick={() => {
                    setMode(id);
                    setNotice("");
                  }}
                >
                  <Icon size={16} />
                  {title}
                </Button>
              ),
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {companyOnly
              ? t(
                  "هتكون مالك الشركة، وبعد الحفظ تقدر تضيف فنادقها.",
                  "You'll own the company and can add hotels after saving.",
                )
              : mode === "setupStandalone"
                ? t(
                    "هننشئ شركة باسم الفندق ونفس الكود، وهتكون مالك الشركة ومدير الفندق بحسابك الحالي.",
                    "Creates a company with the same name and code. You will own it and manage the hotel.",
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
              <Input required name="name" maxLength={200} />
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
