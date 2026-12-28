import {Destination} from "../customer/market";
import { useState, type FormEvent } from "react";
import { readPortfolio, savePortfolio, WorkspaceError } from "@/services/live-workspace";
import type { Portfolio } from "@/lib/platform-directory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PlatformDirectory({
  token,
  ar,
  expired,
}: {
  token: string;
  ar: boolean;
  expired: () => void;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, setData] = useState<Portfolio>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState("");
  const company = data?.companies.find((x) => x.id === selected);
  async function run(command?: object) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    let saved = false;
    try {
      if (command) {
        await savePortfolio(token, command);
        saved = true;
      }
      setData(await readPortfolio(token));
      if (saved)
        setNotice(
          t(
            "تم الحفظ. حدّث قائمة الفنادق قبل الدخول.",
            "Saved. Refresh hotel access before entering.",
          ),
        );
    } catch (e) {
      setData(undefined);
      if (e instanceof WorkspaceError && e.code === "expired") {
        expired();
        return;
      }
      setNotice(
        saved
          ? t("تم الحفظ. أعد تحميل السجل.", "Saved. Reload the register.")
          : e instanceof WorkspaceError && e.code === "denied"
            ? t("يتطلب هذا الإجراء صلاحية إدارة المنصة.", "Platform access required.")
            : t(
                "تعذّر تأكيد العملية. راجع السجل والكود والبريد المؤكد قبل إعادة المحاولة.",
                "Could not confirm. Check the register, code and confirmed email before retrying.",
              ),
      );
    } finally {
      setBusy(false);
    }
  }
  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const fields = Object.fromEntries(new FormData(f));
    if (
      !window.confirm(
        t("تأكيد منح الصلاحية إلى ", "Confirm role assignment to ") +
          fields["email"] +
          " — " +
          (company?.name ?? fields["name"]),
      )
    )
      return;
    void run({
      ...fields,
      ...(company
        ? { companyId: company.id, action: "platformHotel" }
        : { action: "platformCompany" }),
    });
  }
  function status(item: { name: string; id: string; active: boolean }, parent?: string) {
    const title = item.active ? t("إيقاف", "Suspend") : t("تفعيل", "Activate");
    return (
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => {
          const reason = window.prompt(
            title +
              " — " +
              item.name +
              " · " +
              t("السبب (٣ حروف على الأقل)", "Reason (3 characters minimum)"),
          );
          if (reason === null) return;
          if (reason.trim().length < 3 || reason.length > 500) {
            setNotice(t("اكتب سببًا من ٣ إلى ٥٠٠ حرف.", "Enter a reason of 3–500 characters."));
            return;
          }
          void run({
            action: "platformStatus",
            companyId: parent ?? item.id,
            ...(parent ? { propertyId: item.id } : {}),
            active: !item.active,
            reason,
          });
        }}
      >
        {title}
      </Button>
    );
  }
  const leadership = (
    companyId: string,
    managers: { id: string; email: string | null }[],
    propertyId?: string,
  ) => (
    <details className="rounded-lg border p-3 space-y-2">
      <summary className="font-medium">
        {propertyId ? t("مديرو الفندق", "Hotel managers") : t("ملاك الشركة", "Company owners")}
      </summary>
      {managers.map((m) => (
        <div key={m.id} className="flex flex-wrap gap-2 items-center">
          <span>{m.email ?? m.id}</span>
          <Button
            type="button"
            variant="outline"
            disabled={managers.length <= 1}
            onClick={() => {
              const reason = prompt(t("سبب سحب الصلاحية", "Reason for revocation"));
              if (
                reason &&
                reason.trim().length >= 3 &&
                confirm(t("تأكيد سحب الصلاحية", "Confirm revocation"))
              )
                void run({ action: "platformRevoke", companyId, propertyId, userId: m.id, reason });
            }}
          >
            {t("سحب الصلاحية", "Revoke")}
          </Button>
        </div>
      ))}
      <form
        className="grid gap-2 sm:grid-cols-2 items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (confirm(t("تأكيد منح الصلاحية", "Confirm role grant")))
            void run({
              action: "platformGrant",
              companyId,
              propertyId,
              email: f.get("email"),
              reason: f.get("reason"),
            });
        }}
      >
        <label>
          {t("بريد حساب مؤكد", "Verified account email")}
          <Input name="email" type="email" required />
        </label>
        <label>
          {t("السبب", "Reason")}
          <Input name="reason" minLength={3} maxLength={500} required />
        </label>
        <Button>{t("إضافة مدير", "Grant access")}</Button>
      </form>
    </details>
  );
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <Button
        variant="outline"
        disabled={busy}
        onClick={() => {
          setData(undefined);
          setNotice("");
          if (!data) void run();
        }}
      >
        {data
          ? t("إغلاق الإدارة", "Close administration")
          : t("سجل الشركات والفنادق وتفويض الإدارة", "Company directory and delegated management")}
      </Button>
      {notice && <p role="status">{notice}</p>}
      {data && (
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <label className="grid gap-2">
            {t("الشركة", "Company")}
            <select
              className="min-h-11 min-w-0 rounded-lg border bg-background p-2"
              value={selected}
              onChange={(e) => {
                setSelected(e.target.value);
                setNotice("");
              }}
            >
              <option value="">{t("إنشاء شركة", "Create company")}</option>
              {data.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code}){" "}
                  {c.independent ? t("· فندق مستقل", "· Independent hotel") : ""}
                </option>
              ))}
            </select>
          </label>
          {company && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{company.name}</strong>
                {status(company)}
              </div>
              {leadership(company.id, company.managers)}
              {company.hotels.map((h) => (
                <div key={h.id} className="space-y-3 rounded-xl border p-3">
                  <span>
                    {h.name} · {t("كود الدخول", "Login code")}{" "}
                    <bdi dir="ltr">
                      {company.code}/{h.code}
                    </bdi>
                  </span>
                  {company.active && status(h, company.id)}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      [t("الغرف", "Rooms"), h.rooms],
                      [t("مقيمون", "In house"), h.inHouse],
                      [t("وصول اليوم", "Arrivals today"), h.arrivals],
                      [t("طلبات الحجز", "Web requests"), h.pending],
                    ].map(([label, value]) => (
                      <div className="rounded-lg bg-muted p-2" key={label}>
                        <p className="text-xs">{label}</p>
                        <strong>{value}</strong>
                      </div>
                    ))}
                  </div>
                  {leadership(company.id, h.managers, h.id)}
                  <Destination token={token} scope={{companyId:company.id,propertyId:h.id}} ar={ar}/>
                  <details className="rounded-lg border p-3">
                    <summary>{t("هوية الفرع والمميزات", "Hotel branding and features")}</summary>
                    <form
                      key={
                        (h.brand ?? h.name) +
                        (h.accent ?? "") +
                        String(h.onlineBooking) +
                        String(h.guestOrders)
                      }
                      className="grid gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void run({
                          action: "platformExperience",
                          companyId: company.id,
                          propertyId: h.id,
                          brand: f.get("brand"),
                          accent: f.get("accent"),
                          onlineBooking: f.get("onlineBooking") === "on",
                          guestOrders: f.get("guestOrders") === "on",
                          reason: f.get("reason"),
                        });
                      }}
                    >
                      <label>
                        {t("الاسم الظاهر للنزيل", "Guest-facing name")}
                        <Input
                          name="brand"
                          required
                          maxLength={100}
                          defaultValue={h.brand ?? h.name}
                        />
                      </label>
                      <label>
                        {t("لون الهوية", "Brand color")}
                        <Input name="accent" type="color" defaultValue={h.accent ?? "#2563eb"} />
                      </label>
                      <label className="flex gap-2">
                        <input
                          type="checkbox"
                          name="onlineBooking"
                          defaultChecked={h.onlineBooking}
                        />
                        {t("السماح بطلبات حجز جديدة من الموقع", "Allow new web booking requests")}
                      </label>
                      <label className="flex gap-2">
                        <input type="checkbox" name="guestOrders" defaultChecked={h.guestOrders} />
                        {t("السماح بطلبات الكوفي الجديدة", "Allow new café orders")}
                      </label>
                      <label>
                        {t("سبب التعديل", "Change reason")}
                        <Input name="reason" required minLength={3} maxLength={500} />
                      </label>
                      <Button>{t("حفظ", "Save")}</Button>
                    </form>
                  </details>
                </div>
              ))}
            </>
          )}
          {company?.independent && (
            <p>
              {t(
                "الفندق المستقل له مساحة خاصة. لإضافة فرع، اختر شركة متعددة الفنادق.",
                "Independent hotels have their own workspace. Select a company to add a branch.",
              )}
            </p>
          )}
          {(!company || (company.active && !company.independent)) && (
            <form
              key={selected + String(data.companies.length) + String(company?.hotels.length)}
              onSubmit={create}
              className="grid gap-3 sm:grid-cols-2"
            >
              <label>
                {company ? t("اسم الفندق", "Hotel name") : t("اسم الشركة", "Company name")}
                <Input required name="name" maxLength={200} />
              </label>
              <label>
                {t("الكود بالإنجليزية", "Code")}
                <Input
                  dir="ltr"
                  required
                  name="code"
                  pattern="[a-zA-Z0-9][a-zA-Z0-9\x2D]{1,31}"
                  maxLength={32}
                />
              </label>
              {company && (
                <>
                  <label>
                    {t("العملة", "Currency")}
                    <Input required name="currency" defaultValue="SAR" pattern="[A-Z]{3}" />
                  </label>
                  <label>
                    {t("المنطقة الزمنية", "Time zone")}
                    <Input required name="zone" defaultValue="Asia/Riyadh" />
                  </label>
                </>
              )}
              <label>
                {company
                  ? t("بريد مدير الفندق (حساب مؤكد غير حسابك)", "Confirmed hotel manager email")
                  : t("بريد مالك الشركة (حساب مؤكد غير حسابك)", "Confirmed company owner email")}
                <Input dir="ltr" type="email" required name="email" maxLength={254} />
              </label>
              <label>
                {t("سبب الإنشاء", "Reason")}
                <Input required name="reason" minLength={3} maxLength={500} />
              </label>
              <Button type="submit">
                {company ? t("إنشاء الفندق", "Create hotel") : t("إنشاء الشركة", "Create company")}
              </Button>
            </form>
          )}
        </fieldset>
      )}
    </section>
  );
}
