import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeyRound, X, MailCheck } from "lucide-react";
import { z } from "zod";
export function PasswordRecovery({
  ar,
  allowCompletion = false,
}: {
  ar: boolean;
  allowCompletion?: boolean;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const dialog = useRef<HTMLDialogElement>(null);
  const [sent, done] = useState(false);
  const [token, setToken] = useState<string>(),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!allowCompletion) return;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") {
      dialog.current?.showModal();
      const recovery = hash.get("access_token");
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      if (recovery && recovery.length <= 8192) setToken(recovery);
      else setNotice(t("رابط الاستعادة غير صالح", "Invalid recovery link"));
    }
  }, [allowCompletion, ar]);
  async function submit(email: string) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      const r = await fetch("/api/customer/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "passwordResetRequest", email }),
        cache: "no-store",
      });
      if (!r.ok) throw Error();
      done(true);
      setNotice(
        t(
          "لو البريد مسجل، راجع صندوق الوارد والرسائل غير المرغوب فيها للعثور على رابط الاستعادة.",
          "If the address is registered, check your inbox and spam folder for the reset link.",
        ),
      );
    } catch {
      setNotice(
        t("تعذر إرسال الطلب، حاول لاحقًا.", "Could not request recovery. Try again later."),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="recovery-entry">
      <button
        type="button"
        className="reset-trigger"
        onClick={() => {
          if (!token) {
            done(false);
            setNotice("");
          }
          dialog.current?.showModal();
        }}
      >
        <KeyRound size={17} />
        {token
          ? t("تعيين كلمة مرور جديدة", "Set a new password")
          : t("نسيت كلمة المرور؟", "Forgot your password?")}
      </button>
      <dialog
        ref={dialog}
        className="reset-window"
        aria-label={t("استعادة الحساب", "Account recovery")}
      >
        <div className="flex items-center justify-between">
          <span className="rounded-2xl bg-teal-100 p-3 text-teal-900">
            {sent ? <MailCheck /> : <KeyRound />}
          </span>
          <button
            type="button"
            aria-label={t("إغلاق", "Close")}
            className="grid size-11 place-items-center rounded-full bg-muted"
            onClick={() => dialog.current?.close()}
          >
            <X size={19} />
          </button>
        </div>
        <h2 className="mt-5 text-2xl font-bold">
          {sent
            ? t("تم تنفيذ الطلب", "Request complete")
            : token
              ? t("اختار كلمة مرور جديدة", "Choose a new password")
              : t("استعادة حسابك", "Recover your account")}
        </h2>
        {!token && !sent && (
          <p className="my-3 text-sm leading-7 text-muted-foreground">
            {t(
              "اكتب البريد المرتبط بحسابك لاستلام رابط خاص لتغيير كلمة المرور. لو بتدخل باسم مستخدم فقط، تواصل مع مدير الفندق.",
              "Enter your account email to receive a reset link. If you use only a staff username, contact your hotel manager.",
            )}
          </p>
        )}
        {sent ? null : token ? (
          <form
            className="grid gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const f = new FormData(e.currentTarget),
                password = String(f.get("password"));
              if (password !== f.get("confirm")) {
                setNotice(t("كلمات المرور غير متطابقة", "Passwords do not match"));
                return;
              }
              setBusy(true);
              setNotice("");
              try {
                const r = await fetch("/api/customer/offers", {
                  method: "POST",
                  headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
                  body: JSON.stringify({ action: "passwordResetComplete", password }),
                  cache: "no-store",
                });
                if (!r.ok) throw Error();
                const result = z
                  .object({ updated: z.literal(true), revoked: z.boolean() })
                  .parse(await r.json());
                setToken(undefined);
                done(true);
                setNotice(
                  result.revoked
                    ? t(
                        "تم تغيير كلمة المرور. سجّل الدخول من جديد.",
                        "Password changed. Sign in again.",
                      )
                    : t(
                        "تم تغيير كلمة المرور. تعذر تأكيد إغلاق الجلسات الأخرى.",
                        "Password changed; other session revocation could not be confirmed.",
                      ),
                );
              } catch {
                setNotice(
                  t(
                    "تعذر تغيير كلمة المرور. اطلب رابطًا جديدًا.",
                    "Unable to change password. Request a new link.",
                  ),
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              {t(
                "كلمة المرور الجديدة (١٢ حرفًا على الأقل)",
                "New password (at least 12 characters)",
              )}
              <Input
                type="password"
                name="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={72}
              />
            </label>
            <label>
              {t("تأكيد كلمة المرور", "Confirm password")}
              <Input
                type="password"
                name="confirm"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={72}
              />
            </label>
            <Button disabled={busy}>{t("حفظ كلمة المرور", "Save password")}</Button>
          </form>
        ) : (
          <form
            className="grid gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(String(new FormData(e.currentTarget).get("recoveryEmail")));
            }}
          >
            <label>
              {t("البريد المسجل", "Registered email")}
              <Input
                dir="ltr"
                placeholder="name@example.com"
                type="email"
                name="recoveryEmail"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
            <Button disabled={busy}>
              {busy
                ? t("جارٍ الإرسال…", "Sending…")
                : t("إرسال رابط الاستعادة", "Request recovery link")}
            </Button>
          </form>
        )}
        {notice && (
          <p role="status" className="my-4 rounded-xl bg-muted p-4 text-sm leading-7">
            {notice}
          </p>
        )}
        <button
          className="mt-3 min-h-11 w-full rounded-xl font-semibold text-primary hover:bg-muted"
          type="button"
          onClick={() => dialog.current?.close()}
        >
          {t("العودة لتسجيل الدخول", "Back to sign-in")}
        </button>
      </dialog>
    </div>
  );
}
