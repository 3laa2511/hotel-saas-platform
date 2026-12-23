import { z } from "zod";
import { AccessError, nativeCancelStaffSignup, nativePrepareStaffSignup } from "./postgres.server";

const deliveryConfig = z.object({
  apiKey: z.string().regex(/^re_[A-Za-z0-9_-]+$/),
  from: z.string().email(),
  redirect: z.string().url(),
});
type Input = { email: string; password: string; invitationId: string; code: string };
type Store = { prepare: typeof nativePrepareStaffSignup; cancel: typeof nativeCancelStaffSignup };
export async function requestNativeStaffSignup(
  input: Input,
  fetcher: typeof fetch = fetch,
  store: Store = { prepare: nativePrepareStaffSignup, cancel: nativeCancelStaffSignup },
  config: unknown = {
    apiKey: process.env["HOTEL_RESEND_API_KEY"],
    from: process.env["HOTEL_EMAIL_FROM"],
    redirect: process.env["HOTEL_AUTH_STAFF_CONFIRM_REDIRECT_URL"],
  },
) {
  const parsed = deliveryConfig.safeParse(config);
  if (!parsed.success) throw new AccessError(503, "identity_unavailable");
  const url = new URL(parsed.data.redirect);
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/staff/login" || url.search || url.hash)
    throw new AccessError(503, "identity_unavailable");
  const email = input.email.toLowerCase();
  const token = await store.prepare(email, input.password, input.invitationId, input.code);
  url.hash = new URLSearchParams({ type: "staff-confirmation", token }).toString();
  let accepted = false;
  try {
    const response = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + parsed.data.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: parsed.data.from,
        to: [email],
        subject: "تأكيد حساب العمل | Confirm work account",
        text: "أكد حسابك خلال 15 دقيقة باستخدام كلمة المرور التي اخترتها. تجاهل الرسالة إذا لم تطلب التسجيل.\nConfirm your account within 15 minutes using the password you chose. Ignore this message if you did not sign up.\n" + url.href,
      }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
    });
    accepted = response.ok && z.object({ id: z.string().min(1) }).safeParse(await response.json()).success;
  } catch {
    accepted = false;
  }
  if (!accepted) {
    await store.cancel(token);
    throw new AccessError(503, "identity_unavailable");
  }
  return { confirmationRequired: true };
}
