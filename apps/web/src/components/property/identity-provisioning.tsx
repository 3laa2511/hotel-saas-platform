import { useState, type ComponentProps, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  onCreated?: () => void;
  mode: "companyOwner" | "hotelManager" | "staff";
  targetName?: string;
  loginCode?: string;
  token: string;
  ar: boolean;
  companyId?: string;
  propertyId?: string;
};
const departments = [
  { code: "frontOffice", role: "frontDesk", ar: "الاستقبال", en: "Front desk" },
  { code: "housekeeping", role: "housekeeping", ar: "التدبير الفندقي", en: "Housekeeping" },
  {
    code: "foodBeverage",
    role: "foodBeverageStaff",
    ar: "الأغذية والمشروبات",
    en: "Food & beverage",
  },
  { code: "guestRelations", role: "guestRelations", ar: "علاقات النزلاء", en: "Guest relations" },
  {
    code: "maintenance",
    role: "maintenance",
    ar: "فني صيانة / كهربائي",
    en: "Maintenance technician",
  },
  { code: "general", role: "employee", ar: "عامل خدمات عامة", en: "General service worker" },
] as const;

export function IdentityProvisioning({
  onCreated,
  mode,
  targetName,
  loginCode,
  token,
  ar,
  companyId,
  propertyId,
}: Props) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [created, setCreated] = useState<{ username: string } | null>(null);
  const [department, setDepartment] = useState<string>("frontOffice");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    const username = String(form.get("username") ?? "")
      .trim()
      .toLowerCase();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setNotice("");
    setCreated(null);
    try {
      const selected = departments.find((x) => x.code === department) ?? departments[0];
      if (!companyId || (mode !== "companyOwner" && !propertyId))
        throw new Error(t("اختر المنشأة أولاً", "Select the destination first"));
      if (
        mode !== "staff" &&
        !window.confirm(
          t("تأكيد إنشاء حساب ", "Create account ") +
            username +
            " · " +
            (mode === "companyOwner"
              ? t("مالك الشركة بكل فنادقها", "Owner of company and all its hotels")
              : t("مدير لهذا الفندق فقط", "Manager of this hotel only")) +
            " · " +
            targetName +
            "؟",
        )
      )
        return;
      const payload = {
        action: mode,
        companyId,
        ...(mode === "companyOwner" ? {} : { propertyId }),
        username,
        password,
        displayName: String(form.get("displayName") ?? "").trim(),
        ...(mode === "staff" ? { departmentCode: selected.code, role: selected.role } : {}),
      };
      const response = await fetch("/api/access/provision", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify(payload),
        cache: "no-store",
        redirect: "error",
      });
      const result = await response.json().catch(() => ({}));
      if (
        !response.ok ||
        result.ok !== true ||
        (mode !== "staff" &&
          (result.action !== mode ||
            result.companyId !== companyId ||
            result.propertyId !== payload.propertyId))
      ) {
        const messages: Record<string, string> = {
          check_directory: t(
            "لم يتأكد الربط. راجع السجل قبل إعادة المحاولة.",
            "Link unconfirmed. Check the directory before retrying.",
          ),
          forbidden: t(
            "ليس لديك صلاحية إنشاء هذا الحساب.",
            "You are not allowed to create this account.",
          ),
          username_unavailable: t(
            "اسم المستخدم مستخدم بالفعل.",
            "That username is already in use.",
          ),
          username_or_code_unavailable: t(
            "اسم المستخدم أو كود المنشأة مستخدم بالفعل.",
            "Username or property code already exists.",
          ),
          invalid_request: t("راجع البيانات المدخلة.", "Check the submitted details."),
          invalid_credentials: t(
            "اسم المستخدم غير صالح أو كلمة المرور أقل من 12 حرفًا.",
            "Invalid username or password must be at least 12 characters.",
          ),
          provisioning_unavailable: t(
            "خدمة إنشاء الحسابات غير متاحة حاليًا.",
            "Account provisioning is temporarily unavailable.",
          ),
        };
        throw new Error(
          messages[String(result.error)] ??
            t("تعذر إنشاء الحساب. حاول مرة أخرى.", "Could not create the account. Try again."),
        );
      }
      element.reset();
      setCreated({ username });
      onCreated?.();
      setNotice(
        mode !== "staff"
          ? t(
              "تم ربط الحساب بالمنشأة الموجودة · " + targetName,
              "Account linked to the existing organization · " + targetName,
            )
          : t(
              "تم إنشاء حساب الموظف وربطه بالفندق والقسم.",
              "Employee account was created and scoped to this hotel and department.",
            ),
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : t("حدث خطأ غير متوقع.", "An unexpected error occurred."),
      );
    } finally {
      setBusy(false);
    }
  }

  const field = (label: string, name: string, props: ComponentProps<typeof Input> = {}) => (
    <label className="grid gap-1.5 text-sm font-medium" key={name}>
      {label}
      <Input name={name} required {...props} />
    </label>
  );

  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <div>
        <h3 className="font-semibold">
          {mode !== "staff"
            ? (mode === "companyOwner"
                ? t("مالك الشركة", "Company owner")
                : t("مدير الفندق", "Hotel manager")) +
              " · " +
              targetName
            : t("إنشاء حساب موظف", "Create employee account")}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {mode !== "staff"
            ? mode === "companyOwner"
              ? t(
                  "ملكية على مستوى الشركة. لتشغيل الغرف، اربط نفس الحساب كمدير للفندق المطلوب.",
                  "Company-wide ownership. For room operations, link this account as a manager at the relevant hotel.",
                )
              : t(
                  "إدارة هذا الفندق فقط. لن يتم إنشاء فندق جديد.",
                  "Access is limited to this hotel. No new hotel will be created.",
                )
            : t(
                "ينشئ مدير الفندق حسابات موظفي فندقه فقط دون بريد إلكتروني. يجب أن يكون اسم المستخدم فريدًا على مستوى المنصة.",
                "Hotel managers create accounts only for their hotel, without email. Usernames must be unique across the platform.",
              )}
        </p>
      </div>
      {(!created || mode === "staff") && (
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={submit}
          onBlur={(e) => {
            if (
              mode !== "staff" ||
              !(e.target instanceof HTMLInputElement) ||
              e.target.name !== "displayName"
            )
              return;
            const username = e.currentTarget.elements.namedItem("username");
            const suggestion = e.target.value
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, ".")
              .replace(/^\.|\.$/g, "")
              .slice(0, 32);
            if (username instanceof HTMLInputElement && !username.value && suggestion.length >= 3)
              username.value = suggestion;
          }}
        >
          {field(t("الاسم الكامل", "Full name"), "displayName", {
            maxLength: 120,
            autoComplete: "name",
          })}
          {field(t("اسم المستخدم", "Username"), "username", {
            minLength: 3,
            maxLength: 32,
            pattern: "[A-Za-z0-9][A-Za-z0-9._-]{2,31}",
            autoComplete: "off",
            dir: "ltr",
          })}
          {field(t("كلمة المرور (12 حرفًا على الأقل)", "Password (12+ characters)"), "password", {
            type: "password",
            minLength: 12,
            maxLength: 72,
            autoComplete: "new-password",
            dir: "ltr",
          })}
          {mode === "staff" && (
            <label className="grid gap-1.5 text-sm font-medium">
              {t("القسم", "Department")}
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="min-h-11 rounded-lg border bg-background px-3"
              >
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {ar ? d.ar : d.en}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>
              {busy
                ? t("جارٍ إنشاء الحساب...", "Creating account...")
                : mode === "companyOwner"
                  ? t("إنشاء حساب مالك الشركة", "Create company owner")
                  : mode === "hotelManager"
                    ? t("إنشاء حساب مدير الفندق", "Create hotel manager")
                    : t("إنشاء الحساب", "Create account")}
            </Button>
          </div>
        </form>
      )}
      {notice && (
        <p role="status" className="rounded-lg border bg-muted/40 p-3 text-sm">
          {notice}
        </p>
      )}
      {created && (
        <div className="rounded-lg border border-emerald-600/30 p-3 text-sm">
          <p className="font-semibold">{t("بيانات الحساب", "Account credentials")}</p>
          <p className="mt-1">
            {t("اسم المستخدم:", "Username:")} <bdi dir="ltr">{created.username}</bdi>
          </p>
          <p>
            {t(
              "كلمة المرور هي التي أدخلتها في النموذج.",
              "The password is the one entered in the form.",
            )}
          </p>
          {mode !== "staff" && (
            <p className="mt-2">
              {mode === "companyOwner"
                ? t(
                    "الدخول من إدارة الشركة باسم المستخدم",
                    "Sign in as company administrator using the username",
                  )
                : t("الدخول من مدير الفندق بالكود ", "Sign in as hotel manager with code ")}{" "}
              <bdi>{loginCode}</bdi>
            </p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            {t(
              "سلّم بيانات الدخول للموظف أو المالك عبر قناة خاصة. لن نرسل بريدًا إلكترونيًا.",
              "Share the credentials privately. No email is sent.",
            )}
          </p>
        </div>
      )}
    </section>
  );
}
