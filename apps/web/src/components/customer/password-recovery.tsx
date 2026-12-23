import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { z } from "zod";
export function PasswordRecovery({
  ar,
  allowCompletion = false,
}: {
  ar: boolean;
  allowCompletion?: boolean;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [token, setToken] = useState<string>(),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!allowCompletion) return;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") {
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
      setNotice(
        t(
          "إذا كان البريد مسجلًا وخدمة البريد فعّالة، سيصلك رابط الاستعادة. راجع بريدك.",
          "If the address is registered and mail is configured, check your email for a reset link.",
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
    <details className="rounded-xl border p-3 space-y-2" open={!!token || !!notice || undefined}>
      <summary className="cursor-pointer font-medium">
        {token
          ? t("تعيين كلمة مرور جديدة", "Set a new password")
          : t("نسيت كلمة المرور؟", "Forgot your password?")}
      </summary>
      {token ? (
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
            {t("كلمة المرور الجديدة (١٢ حرفًا على الأقل)", "New password (at least 12 characters)")}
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
          <Button disabled={busy}>{t("حفظ وتسجيل الدخول", "Save password")}</Button>
        </form>
      ) : (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(String(new FormData(e.currentTarget).get("email")));
          }}
        >
          <label>
            {t("البريد المسجل", "Registered email")}
            <Input type="email" name="email" autoComplete="email" required maxLength={254} />
          </label>
          <Button disabled={busy}>{t("إرسال رابط الاستعادة", "Request recovery link")}</Button>
        </form>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
    </details>
  );
}
