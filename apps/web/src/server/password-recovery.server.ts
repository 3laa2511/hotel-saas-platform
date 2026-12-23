import { z } from "zod";
import { AccessError, nativeCancelRecovery, nativeIssueRecovery } from "./postgres.server";

const mailConfig = z.object({
  enabled: z.literal("true"),
  apiKey: z.string().regex(/^re_[A-Za-z0-9_-]+$/),
  from: z.string().email(),
  redirect: z.string().url(),
});
type RecoveryStore = {
  issue: typeof nativeIssueRecovery;
  cancel: typeof nativeCancelRecovery;
};
const nativeStore: RecoveryStore = { issue: nativeIssueRecovery, cancel: nativeCancelRecovery };

/** Accept a recovery request, not a promise of delivery. No account existence or delivery
 * information is returned to an anonymous caller. Provider errors are recorded without PII. */
export async function requestNativeRecovery(
  email: string,
  fetcher: typeof fetch = fetch,
  store: RecoveryStore = nativeStore,
  config: unknown = {
    enabled: process.env["HOTEL_AUTH_PASSWORD_RECOVERY_ENABLED"],
    apiKey: process.env["HOTEL_RESEND_API_KEY"],
    from: process.env["HOTEL_EMAIL_FROM"],
    redirect: process.env["HOTEL_AUTH_RECOVERY_REDIRECT_URL"],
  },
) {
  const parsed = mailConfig.safeParse(config);
  if (!parsed.success) throw new AccessError(503, "identity_unavailable");
  const target = new URL(parsed.data.redirect);
  if (target.protocol !== "https:" || target.username || target.password ||
      target.pathname !== "/access" || target.search || target.hash)
    throw new AccessError(503, "identity_unavailable");
  // Use the same minimum duration whether a matching account exists or not.
  // SMTP/provider outcomes are deliberately not exposed as an account oracle.
  const started = Date.now();
  const result = await store.issue(email.toLowerCase());
  if (result) {
    // Fragment keeps the token out of HTTP request URLs; the existing page removes it.
    target.hash = new URLSearchParams({ type: "recovery", access_token: result.token }).toString();
    let accepted = false;
    try {
      const response = await fetcher("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + parsed.data.apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: parsed.data.from,
          to: [result.recipient],
          subject: "استعادة كلمة المرور | Password recovery",
          text: "استخدم الرابط خلال 15 دقيقة. إذا لم تطلب استعادة كلمة المرور، تجاهل الرسالة.\nUse this link within 15 minutes. If you did not request a password reset, ignore this message.\n" + target.href,
        }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      accepted = response.ok && z.object({ id: z.string().min(1) }).safeParse(await response.json()).success;
    } catch {
      // An ambiguous dispatch is not retried and the original token is revoked below.
      accepted = false;
    }
    if (!accepted) {
      await store.cancel(result.token);
      console.warn("Password recovery mail was not confirmed; recovery token canceled.");
    }
  }
  // The request was processed. Never disclose whether an account exists or email was sent.
  await new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, 11_000 - (Date.now() - started))));
  return { accepted: true };
}
