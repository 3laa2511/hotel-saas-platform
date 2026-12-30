import { Destination } from "../customer/market";
import { IdentityProvisioning } from "./identity-provisioning";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { readPortfolio, savePortfolio, WorkspaceError } from "@/services/live-workspace";
import type { Portfolio } from "@/lib/platform-directory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PlatformDirectory({
  token,
  ar,
  expired,
  focus,
  dismiss,
}: {
  token: string;
  ar: boolean;
  expired: () => void;
  focus?: { company: string; hotel: string } | undefined;
  dismiss?: () => void;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, setData] = useState<Portfolio>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(focus?.company ?? "");
  const dialog = useRef<HTMLDialogElement>(null);
  const [account, choose] = useState("");
  useEffect(() => {
    if (!focus) return;
    const el = dialog.current;
    el?.showModal();
    let live = true;
    setBusy(true);
    void readPortfolio(token)
      .then((d) => {
        if (live) setData(d);
      })
      .catch(() => {
        if (live)
          setNotice(
            ar ? "تعذر تحميل الصلاحيات. أعد المحاولة." : "Could not load access. Try again.",
          );
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [focus, token, ar]);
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
      if (!focus) setData(undefined);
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
    <details open={!!focus} className="rounded-2xl border p-4 space-y-3">
      <summary className="font-medium">
        {propertyId ? t("مديرو الفندق", "Hotel managers") : t("ملاك الشركة", "Company owners")}
      </summary>
      {managers.map((m) => (
        <div key={m.id} className="flex flex-wrap gap-2 items-center">
          <bdi className="break-all" dir="ltr">
            {m.email?.replace(/@staff\.hotel-saas\.invalid$/i, "") ?? m.id}
          </bdi>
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
      {company?.active &&
        company.hotels.some((h) => h.active && (!propertyId || propertyId === h.id)) && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                choose(account === (propertyId ?? companyId) ? "" : (propertyId ?? companyId))
              }
            >
              {account === (propertyId ?? companyId)
                ? t("إغلاق نموذج الحساب", "Close form")
                : propertyId
                  ? t("حساب مدير جديد", "New hotel manager")
                  : t("حساب مالك جديد", "New company owner")}
            </Button>
            {account === (propertyId ?? companyId) && (
              <IdentityProvisioning
                key={account}
                ar={ar}
                token={token}
                companyId={companyId}
                {...(propertyId
                  ? {
                      propertyId,
                      mode: "hotelManager" as const,
                      targetName: company.hotels.find((h) => h.id === propertyId)!.name,
                      loginCode:
                        company.code + "/" + company.hotels.find((h) => h.id === propertyId)!.code,
                    }
                  : { mode: "companyOwner" as const, targetName: company.name })}
                onCreated={() => void run()}
              />
            )}
          </>
        )}
      <details className="rounded-xl bg-muted/50 p-3">
        <summary>{t("ربط حساب موجود", "Link existing account")}</summary>
        <form
          className="grid gap-2 sm:grid-cols-2 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const identifier = String(f.get("email")).trim().toLowerCase();
            if (
              confirm(
                (propertyId
                  ? t("تعيين مدير الفندق", "Assign hotel manager")
                  : t("منح ملكية الشركة بكل فنادقها", "Grant ownership across company hotels")) +
                  " · " +
                  (propertyId
                    ? company?.hotels.find((h) => h.id === propertyId)?.name
                    : company?.name) +
                  " · " +
                  identifier,
              )
            )
              void run({
                action: "platformGrant",
                companyId,
                propertyId,
                email: identifier.includes("@")
                  ? identifier
                  : identifier + "@staff.hotel-saas.invalid",
                reason: f.get("reason"),
              });
          }}
        >
          <label>
            {t("اسم المستخدم أو بريد حساب مؤكد", "Username or verified email")}
            <Input name="email" dir="ltr" required minLength={3} maxLength={254} />
          </label>
          <label>
            {t("السبب", "Reason")}
            <Input name="reason" minLength={3} maxLength={500} required />
          </label>
          <Button>
            {propertyId
              ? t("تعيين مدير الفندق", "Assign manager")
              : t("تعيين مالك الشركة", "Assign owner")}
          </Button>
        </form>
      </details>
    </details>
  );
  if (focus) {
    const hotel = company?.hotels.find((h) => h.id === focus.hotel);
    return (
      <dialog
        ref={dialog}
        className="leadership-panel"
        onClose={dismiss}
        aria-label={t("المالك والمديرون", "Owners & managers")}
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-slate-950 p-5 text-white">
          <div>
            <p className="text-sm text-teal-200">{company?.name}</p>
            <h2 className="text-xl font-bold">
              {hotel?.name ?? t("المالك والمديرون", "Owners & managers")}
            </h2>
          </div>
          <Button variant="ghost" onClick={() => dialog.current?.close()}>
            {t("إغلاق", "Close")}
          </Button>
        </header>
        <div className="space-y-4 p-4">
          {busy && <p role="status">{t("جارٍ التحديث…", "Updating…")}</p>}
          {notice && <p role="status">{notice}</p>}
          {hotel && company ? (
            <fieldset className="min-w-0 space-y-4" disabled={busy}>
              <p className="rounded-xl bg-muted p-3 text-sm">
                {t("كود دخول المدير", "Manager sign-in code")} ·{" "}
                <bdi dir="ltr">
                  {company.code}/{hotel.code}
                </bdi>
              </p>
              {leadership(company.id, hotel.managers, hotel.id)}
              <p className="text-sm text-muted-foreground">
                {t(
                  "ملكية الشركة تشمل جميع فنادقها. لإدارة هذا الفندق وحده استخدم مدير الفندق.",
                  "Company ownership covers all branches. Use hotel manager for this property alone.",
                )}
              </p>
              {leadership(company.id, company.managers)}
            </fieldset>
          ) : (
            !busy && <Button onClick={() => void run()}>{t("إعادة تحميل", "Retry")}</Button>
          )}
        </div>
      </dialog>
    );
  }
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <Button
        variant="outline"
        disabled={busy}
        onClick={() => {
          choose("");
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
                choose("");
                setSelected(e.target.value);
                setNotice("");
              }}
            >
              <option value="">
                {t("اختر شركة أو فندقًا مستقلًا", "Select a company or independent hotel")}
              </option>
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
                  <Destination
                    token={token}
                    scope={{ companyId: company.id, propertyId: h.id }}
                    ar={ar}
                  />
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
          {company?.active && !company.independent && (
            <details className="rounded-xl border p-4">
              <summary>
                {t(
                  "إضافة فرع جديد بمدير لديه حساب مؤكد",
                  "Add a new branch with an existing manager",
                )}
              </summary>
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
                  {company
                    ? t("إنشاء الفندق", "Create hotel")
                    : t("إنشاء الشركة", "Create company")}
                </Button>
              </form>
            </details>
          )}
        </fieldset>
      )}
    </section>
  );
}
