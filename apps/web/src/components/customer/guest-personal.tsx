import { useEffect, useState, type FormEvent } from "react";
import type { z } from "zod";
import {
  myProfile,
  matches,
  profileRequest,
  profileCommand,
  phoneNumber,
} from "@/lib/guest-personal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
type Props = { scope: { companyId: string; propertyId: string }; token: string; ar: boolean };

export function GuestPersonal({
  scope,
  token,
  ar,
  onName,
}: Props & { onName: (value: string) => void }) {
  const [profile, set] = useState<z.infer<typeof myProfile>>();
  const [message, notify] = useState("");
  const [revision, reload] = useState(0);
  const [busy, lock] = useState(false);
  const { companyId, propertyId } = scope;
  useEffect(() => {
    const c = new AbortController();
    set(undefined);
    notify("");
    onName("");
    void profileRequest(
      token,
      { companyId, propertyId },
      { action: "myProfile", command: { op: "read" } },
      c.signal,
    )
      .then((raw) => {
        if (c.signal.aborted) return;
        const data = myProfile.parse(raw);
        set(data);
        onName(data.linked ? data.name : "");
      })
      .catch(() => {
        if (!c.signal.aborted) notify(ar ? "تعذر تحميل الملف" : "Unable to load profile");
      });
    return () => c.abort();
  }, [companyId, propertyId, token, revision, onName, ar]);
  const t = (a: string, b: string) => (ar ? a : b);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profile?.linked || busy) return;
    const f = new FormData(e.currentTarget);
    const command = profileCommand.safeParse({
      op: "save",
      name: f.get("name"),
      phone: f.get("phone"),
      language: f.get("language"),
      share: f.has("share"),
      autoLink: f.has("autoLink"),
      revision: profile.revision,
    });
    if (!command.success) {
      notify(
        t(
          "راجع الاسم وأدخل رقم هاتف من ٧ إلى ١٥ رقمًا.",
          "Check the name and enter a 7–15 digit phone number.",
        ),
      );
      return;
    }
    lock(true);
    notify("");
    try {
      const saved = myProfile.parse(
        await profileRequest(token, scope, { action: "myProfile", command: command.data }),
      );
      if (!saved.linked) throw Error();
      set(saved);
      onName(saved.name);
      notify(t("تم حفظ بياناتك للحجوزات القادمة.", "Saved for future bookings."));
    } catch (err) {
      notify(
        err instanceof Error && err.message === "conflict"
          ? t(
              "تغيّرت البيانات. أعد تحميل الملف قبل الحفظ.",
              "Profile changed. Reload before saving.",
            )
          : t("تعذر تأكيد الحفظ. أعد تحميل الملف.", "Save not confirmed. Reload your profile."),
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section id="guest-profile" className="min-w-0 [overflow-wrap:anywhere] rounded-2xl border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <h2 className="text-lg font-semibold">{t("ملفي الشخصي", "My profile")}</h2>
        <Button
          variant="outline"
          type="button"
          disabled={busy}
          onClick={() => reload((x) => x + 1)}
        >
          {t("إعادة تحميل الملف", "Reload profile")}
        </Button>
      </div>
      {!profile && !message && <p>{t("جارٍ تحميل بياناتك…", "Loading your details…")}</p>}
      {profile && !profile.linked && (
        <a href="#guest-reservations" className="underline">
          {t(
            "اربط أول حجز من «حجوزاتي» لتفعيل ملفك في هذا الفندق.",
            "Link your first reservation under My bookings to enable this hotel profile.",
          )}
        </a>
      )}
      {profile?.linked && (
        <>
          <p className="[overflow-wrap:anywhere] text-sm text-muted-foreground">
            <bdi>{profile.email}</bdi> · {t("الحجوزات المرتبطة", "Linked bookings")} (
            {profile.bookings})
          </p>
          <form key={profile.revision} onSubmit={save}>
            <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
              <label>
                {t("الاسم الكامل", "Full name")}
                <Input
                  autoComplete="name"
                  name="name"
                  required
                  maxLength={100}
                  defaultValue={profile.name}
                />
              </label>
              <label>
                {t("رقم الهاتف", "Phone number")}
                <Input
                  name="phone"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  required
                  maxLength={64}
                  defaultValue={profile.phone}
                />
              </label>
              <label>
                {t("اللغة المفضلة", "Preferred language")}
                <select
                  className="block w-full rounded-md border bg-background p-2"
                  name="language"
                  defaultValue={profile.revision ? profile.language : ar ? "ar" : "en"}
                >
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="share" defaultChecked={profile.share} />
                {t(
                  "أسمح لاستقبال هذا الفندق باسترجاع اسمي ولغتي برقم الهاتف عند الحجز.",
                  "Let this hotel's reception find my name and language by phone when booking.",
                )}
              </label>
              <label className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  name="autoLink"
                  defaultChecked={profile.autoLink ?? false}
                  className="mt-1"
                />
                {t(
                  "أوافق على ربط حجوزاتي المؤكدة القادمة في هذا الفندق بحسابي عند تطابق هاتفي وبريدي المؤكد. يمكنني إلغاء الموافقة في أي وقت.",
                  "Allow this hotel to link future confirmed bookings to my account when my phone and verified email match. I can withdraw consent at any time.",
                )}
              </label>
              <Button>
                {busy ? t("جارٍ الحفظ…", "Saving…") : t("حفظ بياناتي", "Save my details")}
              </Button>
            </fieldset>
          </form>
        </>
      )}
      <p role="status" className="text-sm">
        {message}
      </p>
    </section>
  );
}

export function ReturningGuest({ token, scope, ar }: Props) {
  const [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [list, setList] = useState<z.infer<typeof matches>>(),
    [busy, lock] = useState(false),
    [error, notify] = useState("");
  const t = (a: string, b: string) => (ar ? a : b);
  async function lookup() {
    if (busy) return;
    const parsed = phoneNumber.safeParse(phone);
    setList(undefined);
    notify("");
    if (!parsed.success) {
      notify(
        t(
          "أدخل رقم الهاتف كاملًا مع كود الدولة إن كان مسجّلًا.",
          "Enter the full phone number, including country code if registered.",
        ),
      );
      return;
    }
    lock(true);
    try {
      setList(
        matches.parse(
          await profileRequest(token, scope, { action: "returningGuests", phone: parsed.data }),
        ),
      );
    } catch {
      notify(
        t(
          "تعذر البحث. راجع الاتصال وصلاحيات الاستقبال.",
          "Search failed. Check connection and front desk access.",
        ),
      );
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <label>
        {t("الهاتف", "Phone")}
        <Input
          required
          readOnly={busy}
          name="phone"
          type="tel"
          dir="ltr"
          minLength={3}
          maxLength={64}
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);

            setList(undefined);
            notify("");
          }}
        />
      </label>
      <Button type="button" variant="outline" disabled={busy} onClick={() => void lookup()}>
        {busy ? t("جارٍ البحث…", "Searching…") : t("بحث عن نزيل سابق", "Find returning guest")}
      </Button>
      {error && <p role="alert">{error}</p>}
      {list && (
        <div className="col-span-full space-y-2 rounded-lg border p-3">
          <p role="status">
            {list.length
              ? t(
                  "تحقق من هوية النزيل قبل اختيار اسمه. الاختيار لا يمنح الوصول للحجوزات.",
                  "Verify identity first. Selection does not grant booking access.",
                )
              : t(
                  "لا توجد بيانات متاحة بهذا الرقم. أدخل الاسم أدناه.",
                  "No available match. Enter the name below.",
                )}
          </p>
          {list.map((x, i) => (
            <Button
              key={i}
              type="button"
              variant="outline"
              className="h-auto max-w-full whitespace-normal break-words"
              onClick={() => {
                setName(x.name);
                setPhone(x.phone);
                setList(undefined);
              }}
            >
              {x.name} · {x.language} ·{" "}
              {x.source === "account"
                ? t("ملف النزيل", "Guest profile")
                : t("سجل الفندق", "Hotel directory")}
            </Button>
          ))}
        </div>
      )}
      <label>
        {t("اسم النزيل", "Guest name")}
        <Input
          required
          name="guest"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
    </>
  );
}
