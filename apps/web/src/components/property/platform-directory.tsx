import { Users, Crown, Landmark, Palette, Power, Building2 } from "lucide-react";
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
  const [property, pick] = useState(focus?.hotel ?? "");
  const [task, change] = useState("managers");
  const company =
    data?.companies.find((x) => x.id === selected) ??
    (!selected && data?.companies.length === 1 ? data.companies[0] : undefined);
  const h =
    company?.hotels.find((x) => x.id === property) ??
    (!property && company?.hotels.length === 1 ? company.hotels[0] : undefined);
  function go(id: string) {
    choose("");
    setNotice("");
    change(id);
  }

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
    <section className="rounded-2xl border p-4 space-y-3">
      <h3 className="font-medium">
        {propertyId ? t("مديرو الفندق", "Hotel managers") : t("ملاك الشركة", "Company owners")}
      </h3>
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
      {!account && (
        <details key={account} className="rounded-xl bg-muted/50 p-3">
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
      )}
    </section>
  );
  const body = (
    <div className="portfolio-tools">
      {busy && <p role="status">{t("جارٍ التحديث…", "Updating…")}</p>}
      {notice && <p role="status">{notice}</p>}
      {!busy && !data && <Button onClick={() => void run()}>{t("إعادة تحميل", "Retry")}</Button>}
      {data && (
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          {!focus && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                {t("الشركة", "Company")}
                <select
                  value={company?.id ?? ""}
                  onChange={(e) => {
                    setSelected(e.target.value);
                    pick("");
                    go("managers");
                  }}
                >
                  <option value="">{t("اختر الشركة", "Choose company")}</option>
                  {data.companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.code}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("الفندق", "Hotel")}
                <select
                  disabled={!company?.hotels.length}
                  value={h?.id ?? ""}
                  onChange={(e) => {
                    pick(e.target.value);
                    go("managers");
                  }}
                >
                  <option value="">{t("اختر الفندق", "Choose hotel")}</option>
                  {company?.hotels.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name} · {x.code}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {!data.companies.length && (
            <p>
              {t(
                "لا توجد شركات. اختر «إنشاء جديد» للبدء.",
                "No companies. Choose Create to start.",
              )}
            </p>
          )}
          {company && (
            <div className={focus ? "" : "portfolio-split"}>
              <nav aria-label={t("مهام الإدارة", "Management tasks")} className="portfolio-actions">
                {(
                  [
                    ["managers", Users, t("مديرو الفندق", "Managers")],
                    ["owners", Crown, t("ملاك الشركة", "Owners")],
                    ["bank", Landmark, t("التحويلات", "Transfers")],
                    ["brand", Palette, t("هوية الفندق", "Branding")],
                    ["branch", Building2, t("إضافة فرع", "Add branch")],
                    ["status", Power, t("حالة التشغيل", "Status")],
                  ] as const
                )
                  .filter(([id]) =>
                    focus
                      ? ["owners", "managers"].includes(id)
                      : id !== "branch" || (!company.independent && company.active),
                  )
                  .map(([id, Icon, title]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={task === id}
                      onClick={(event) => {
                        go(id);
                        event.currentTarget
                          .closest(".portfolio-split")
                          ?.scrollIntoView({ block: "start" });
                      }}
                    >
                      <Icon size={18} />
                      {title}
                    </button>
                  ))}
              </nav>
              <div className="portfolio-task" key={company.id + ":" + h?.id + ":" + task}>
                {!h && ["managers", "brand", "bank"].includes(task) && (
                  <p>
                    {t(
                      "اختر الفندق من القائمة لعرض إعداداته.",
                      "Choose a hotel to see its settings.",
                    )}
                  </p>
                )}
                {task === "managers" && h && (
                  <>
                    <p>
                      {t("كود دخول المدير", "Manager sign-in code")} ·{" "}
                      <bdi dir="ltr">
                        {company.code}/{h.code}
                      </bdi>
                    </p>
                    {leadership(company.id, h.managers, h.id)}
                  </>
                )}
                {task === "owners" && (
                  <>
                    <p>
                      {t("الملكية تشمل كل فنادق الشركة", "Ownership covers all hotels in")} ·{" "}
                      {company.name}
                    </p>
                    {leadership(company.id, company.managers)}
                  </>
                )}
                {task === "bank" && h && (
                  <Destination
                    token={token}
                    scope={{ companyId: company.id, propertyId: h.id }}
                    ar={ar}
                  />
                )}
                {task === "brand" && h && (
                  <>
                    {" "}
                    <h3>{t("هوية الفندق وخدمات النزلاء", "Branding and guest services")}</h3>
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
                  </>
                )}
                {task === "status" && (
                  <>
                    {[company, ...(h ? [h] : [])].map((item) => (
                      <div
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
                        key={item.id}
                      >
                        <div>
                          <small>
                            {item === company ? t("الشركة", "Company") : t("الفندق", "Hotel")}
                          </small>
                          <h3>{item.name}</h3>
                          {item.active ? t("نشط", "Active") : t("متوقف", "Suspended")}
                        </div>
                        {item === company
                          ? status(company)
                          : company.active && status(item, company.id)}
                      </div>
                    ))}
                    <p>
                      {t(
                        "إيقاف الشركة يؤثر على كل فنادقها.",
                        "Suspending a company affects all its hotels.",
                      )}
                    </p>
                  </>
                )}
                {task === "branch" && company.active && !company.independent && (
                  <>
                    <h3>
                      {t("إضافة فرع بمدير لديه حساب مؤكد", "Add branch with an existing manager")}
                    </h3>
                    <form
                      key={
                        selected + String(data.companies.length) + String(company?.hotels.length)
                      }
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
                          ? t(
                              "بريد مدير الفندق (حساب مؤكد غير حسابك)",
                              "Confirmed hotel manager email",
                            )
                          : t(
                              "بريد مالك الشركة (حساب مؤكد غير حسابك)",
                              "Confirmed company owner email",
                            )}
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
                  </>
                )}
              </div>
            </div>
          )}
        </fieldset>
      )}
    </div>
  );
  if (!focus) return body;
  return (
    <dialog
      ref={dialog}
      className="leadership-panel"
      onClose={dismiss}
      aria-label={t("المالك والمديرون", "Owners & managers")}
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-slate-950 p-5 text-white">
        <div className="break-all">
          <p className="text-sm text-teal-200">{company?.name}</p>
          <h2 className="text-xl font-bold">{h?.name}</h2>
        </div>
        <Button variant="ghost" onClick={() => dialog.current?.close()}>
          {t("إغلاق", "Close")}
        </Button>
      </header>
      {body}
    </dialog>
  );
}
