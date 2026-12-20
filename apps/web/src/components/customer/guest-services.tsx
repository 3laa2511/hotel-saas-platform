import { useState, useEffect, useRef, useCallback } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
const str = z.string(),
  num = z.number(),
  opt = str.nullable();
const menu = z.object({
  id: str,
  title: str,
  kind: str,
  price: num,
  cap: num,
  active: z.boolean(),
});
const ticket = z.object({
  id: str,
  item: opt,
  kind: str,
  qty: num,
  state: str,
  note: opt,
  reply: opt,
  method: opt,
  total: num,
  worker: opt,
  created: str,
  currency: str,
  paid: opt,
});
const view = z.object({
  manager: z.boolean(),
  currency: str,
  menu: z.array(menu),
  stays: z.array(
    z.object({
      id: str,
      room: str,
      guest: str,
      arrived: str,
      departed: opt,
      tickets: z.array(ticket),
    }),
  ),
});
type Props = {
  scope: { companyId: string; propertyId: string };
  staff: boolean;
  ar: boolean;
  token: string;
};
const panel = "rounded-xl border bg-card p-4 space-y-3";
const line = "flex flex-wrap items-center gap-2";
const styles = "rounded-md border bg-background px-2 py-2";
export function GuestServices({ scope, token, staff, ar }: Props) {
  const t = (a: string, b: string) => (ar ? a : b);
  const [data, setData] = useState<z.infer<typeof view>>(),
    [selected, select] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [claim, setClaim] = useState("");
  const seq = useRef(0);
  const { companyId, propertyId } = scope;
  const call = useCallback(
    async (command: object) => {
      const r = await fetch("/api/customer/offers", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          companyId,
          propertyId,
          action: "guestService",
          command: { staff, ...command },
        }),
      });
      if (!r.ok) throw Error();
      return r.json() as Promise<unknown>;
    },
    [companyId, propertyId, staff, token],
  );
  const refresh = useCallback(async () => {
    const id = ++seq.current;
    try {
      const next = view.parse(await call({ op: "view" }));
      if (seq.current === id) setData(next);
    } catch {
      if (seq.current === id) setData(undefined);
    }
  }, [call]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 20000);
    return () => {
      clearInterval(timer);
      seq.current++;
    };
  }, [refresh]);
  const stays = data?.stays ?? [];
  const stay = stays.find((x) => x.id === selected) ?? stays.find((x) => !x.departed) ?? stays[0];
  async function act(op: string, values: object = {}, form?: HTMLFormElement) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setClaim("");
    try {
      const response = await call({ op, stay: stay?.id, ...values });
      if (op === "claim") setClaim(z.object({ code: str }).parse(response).code);
      form?.reset();
      setNotice(t("تم الحفظ", "Saved"));
    } catch {
      setNotice(
        t(
          "تعذر تأكيد العملية. راجع السجل والصلاحيات قبل إعادة المحاولة.",
          "Could not confirm. Check the log and permissions before retrying.",
        ),
      );
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  const labels: Record<string, string> = {
    open: t("عند الاستقبال", "At reception"),
    sent: t("في الطريق", "On the way"),
    exception: t("بانتظار موافقة مدير الفندق", "Manager approval required"),
    done: t("مكتمل", "Completed"),
    returned: t("تم الإرجاع", "Returned"),
    rejected: t("مرفوض", "Declined"),
    complaint: t("شكوى", "Complaint"),
    message: t("رسالة", "Message"),
    cash: t("كاش", "Cash"),
    terminal: t("شبكة عند التوصيل", "Card terminal at delivery"),
  };
  const date = (s: string) => new Date(s).toLocaleString(ar ? "ar-EG" : "en-GB");
  const scale = (currency: string) =>
    10 **
    (new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2);
  function money(n: number, currency: string) {
    return new Intl.NumberFormat(ar ? "ar-SA" : "en", { style: "currency", currency }).format(
      n / scale(currency),
    );
  }
  const pending = (x: (typeof stays)[number]) =>
    x.tickets.filter((v) => ["open", "sent", "exception"].includes(v.state)).length;
  return (
    <fieldset disabled={busy} className={panel}>
      <div className={line}>
        <h2 className="text-lg font-bold">
          {staff
            ? t("خدمة النزلاء", "Guest services")
            : t("إقامتي وخدمة الغرف", "My stay & room service")}
        </h2>
        <Button variant="outline" onClick={() => void refresh()}>
          {t("تحديث", "Refresh")}
        </Button>
      </div>
      <p role="status">{notice}</p>
      {!data ? (
        <p>
          {t(
            "لو لم تظهر البيانات، تحقق من الجلسة والصلاحيات.",
            "If data does not load, check session and permissions.",
          )}
        </p>
      ) : (
        <>
          {data.manager && (
            <details className={panel}>
              <summary>{t("إدارة قائمة الكوفي والمستلزمات", "Manage café and supplies")}</summary>
              <p>
                {t(
                  "أضف المفاتيح والمناشف والمناديل والبطانيات كمستلزمات. لتعديل الحد أو السعر استخدم نفس الاسم والنوع.",
                  "Add keys, towels, tissues and blankets as supplies. Reuse the name and type to update limits or prices.",
                )}
              </p>
              <form
                className={line}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget,
                    v = new FormData(f);
                  void act(
                    "menu",
                    {
                      title: v.get("title"),
                      kind: v.get("kind"),
                      price:
                        v.get("kind") === "supply"
                          ? 0
                          : Math.round(Number(v.get("price")) * scale(data.currency)),
                      cap: Number(v.get("cap")),
                    },
                    f,
                  );
                }}
              >
                <select name="kind" className={styles}>
                  <option value="supply">{t("مستلزمات", "Supplies")}</option>
                  <option value="cafe">{t("كوفي", "Café")}</option>
                </select>
                <label>
                  {t("الصنف", "Item")}
                  <Input required name="title" maxLength={80} />
                </label>
                <label>
                  {t("سعر الكوفي", "Café price")} · {data.currency}
                  <Input type="number" min="0" step={1 / scale(data.currency)} name="price" />
                </label>
                <label>
                  {t("الحد لكل إقامة", "Stay limit")}
                  <Input required type="number" min="0" max="999" name="cap" />
                </label>
                <Button>{t("حفظ", "Save")}</Button>
              </form>
              {data.menu.map((m) => (
                <div className={line} key={m.id}>
                  {m.title} · {money(m.price, data.currency)} · {t("الحد", "Limit")} {m.cap}
                  <Button
                    variant="outline"
                    onClick={() => void act("toggle", { item: m.id, active: !m.active })}
                  >
                    {m.active ? t("إخفاء", "Hide") : t("إتاحة", "Enable")}
                  </Button>
                </div>
              ))}
            </details>
          )}
          {!stay ? (
            <p>
              {staff
                ? t("لا توجد إقامات مفتوحة", "No open stays")
                : t(
                    "اربط حجزك من قسم الحجوزات بالأسفل. تظهر الخدمات بعد تسجيل الوصول.",
                    "Link your booking below. Services appear after check-in.",
                  )}
            </p>
          ) : (
            <>
              <div className={line}>
                {stays.map((s) => (
                  <Button
                    key={s.id}
                    variant={s.id === stay.id ? "default" : "outline"}
                    onClick={() => {
                      select(s.id);
                      setClaim("");
                      setNotice("");
                    }}
                  >
                    {staff ? s.guest : s.departed ? t("سابقة", "Previous") : t("حالية", "Current")}{" "}
                    · {s.room} · {date(s.arrived).split(" ")[0]}{" "}
                    {pending(s) > 0 && "(" + pending(s) + ")"}
                  </Button>
                ))}
              </div>
              <div key={stay.id} className="space-y-4">
                <h3 className="font-semibold">
                  {stay.guest} · {t("غرفة", "Room")} {stay.room}
                </h3>
                <p>
                  {date(stay.arrived)} —{" "}
                  {stay.departed ? date(stay.departed) : t("مقيم الآن", "In house")}
                </p>
                <p className="break-all text-xs">{stay.id}</p>
                {!stay.departed && staff && (
                  <details>
                    <summary>{t("ربط حساب النزيل", "Link guest account")}</summary>
                    <form
                      className={line}
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (
                          confirm(
                            t(
                              "تحققت من هوية النزيل والبريد؟",
                              "Guest identity and email verified?",
                            ),
                          )
                        )
                          void act("claim", { note: new FormData(e.currentTarget).get("email") });
                      }}
                    >
                      <Input type="email" name="email" required placeholder="Email" />
                      <Button>{t("إصدار رمز خاص", "Issue private code")}</Button>
                    </form>
                    {claim && (
                      <p className="break-all">
                        {t(
                          "سلّم رقم الحجز والرمز للنزيل فقط",
                          "Share reservation ID and code only with the guest",
                        )}{" "}
                        · {claim}
                      </p>
                    )}
                  </details>
                )}
                {!stay.departed && !staff && (
                  <form
                    className={panel}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = e.currentTarget,
                        v = new FormData(f);
                      void act(
                        "request",
                        {
                          kind: v.get("kind"),
                          note: v.get("note"),
                          requestId: crypto.randomUUID(),
                        },
                        f,
                      );
                    }}
                  >
                    <select className={styles} name="kind">
                      <option value="message">
                        {t("تواصل مع الاستقبال", "Contact reception")}
                      </option>
                      <option value="complaint">{t("تقديم شكوى", "File complaint")}</option>
                    </select>
                    <textarea
                      className={styles + " w-full"}
                      required
                      maxLength={800}
                      name="note"
                      placeholder={t("اكتب رسالتك هنا", "Write your message")}
                    />
                    <Button>{t("إرسال", "Send")}</Button>
                  </form>
                )}
                {!stay.departed &&
                  (staff ? ["supply"] : ["supply", "cafe"]).map((kind) => (
                    <section key={kind} className="space-y-2">
                      <h3 className="font-semibold">
                        {kind === "cafe"
                          ? t("الكوفي · الدفع عند التوصيل", "Café · pay on delivery")
                          : t("المستلزمات والعهد", "Amenities and issued items")}
                      </h3>
                      <p className="text-sm">
                        {t(
                          "تجاوز الحد يحتاج موافقة مدير الفندق. الطلبات المفتوحة محسوبة.",
                          "Open orders count toward the limit. Extras require manager approval.",
                        )}
                      </p>
                      {!data.menu.some((m) => m.kind === kind && m.active) && (
                        <p>{t("لا توجد أصناف متاحة حاليًا", "No items available")}</p>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2">
                        {data.menu
                          .filter((m) => m.kind === kind && m.active)
                          .map((m) => {
                            const records = stay.tickets.filter(
                              (x) => x.item === m.id && !["returned", "rejected"].includes(x.state),
                            );
                            const used = records.reduce((a, b) => a + b.qty, 0),
                              held = records
                                .filter((x) => x.state === "done")
                                .reduce((a, b) => a + b.qty, 0);
                            return (
                              <form
                                className={panel}
                                key={m.id}
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const f = e.currentTarget,
                                    v = new FormData(f),
                                    qty = Number(v.get("qty"));
                                  if (
                                    !confirm(
                                      m.title +
                                        " × " +
                                        qty +
                                        " " +
                                        (kind === "cafe"
                                          ? money(m.price * qty, data.currency)
                                          : "") +
                                        " · " +
                                        (qty + used > m.cap
                                          ? t("طلب استثناء", "Request exception")
                                          : staff
                                            ? t("تأكيد التسليم", "Confirm issue")
                                            : t("تأكيد الطلب", "Confirm request")),
                                    )
                                  )
                                    return;
                                  void act(
                                    "request",
                                    {
                                      kind,
                                      qty,
                                      item: m.id,
                                      price: m.price,
                                      currency: data.currency,
                                      requestId: crypto.randomUUID(),
                                      ...(kind === "cafe" ? { method: v.get("method") } : {}),
                                    },
                                    f,
                                  );
                                }}
                              >
                                <strong>
                                  {m.title} {m.price > 0 && money(m.price, data.currency)}
                                </strong>
                                <p>
                                  {t("الحد", "Limit")} {m.cap} · {t("تم التسليم", "Issued")} {held}{" "}
                                  · {t("المتبقي", "Left")} {Math.max(0, m.cap - used)}
                                </p>
                                <label>
                                  {t("الكمية", "Quantity")}
                                  <Input
                                    type="number"
                                    name="qty"
                                    min={1}
                                    max={999}
                                    defaultValue={1}
                                    required
                                  />
                                </label>
                                {kind === "cafe" && (
                                  <select className={styles} name="method">
                                    <option value="cash">{labels["cash"]}</option>
                                    <option value="terminal">{labels["terminal"]}</option>
                                  </select>
                                )}
                                <Button>
                                  {staff ? t("تسجيل عهدة", "Issue item") : t("طلب", "Order")}
                                </Button>
                              </form>
                            );
                          })}
                      </div>
                    </section>
                  ))}
                <h3 className="font-semibold">{t("الطلبات والرسائل", "Requests and messages")}</h3>
                <div aria-live="polite" className="space-y-3">
                  {stay.tickets.map((x) => {
                    const button = (op: string, title: string, promptText?: string) => (
                      <Button
                        variant="outline"
                        onClick={() => {
                          const note = promptText ? prompt(promptText)?.trim() : undefined;
                          if (promptText && !note) return;
                          if (!promptText && !confirm(title + "?")) return;
                          void act(op, {
                            ticket: x.id,
                            note,
                            ...(op === "collect" ? { total: x.total, method: x.method } : {}),
                          });
                        }}
                      >
                        {title}
                      </Button>
                    );
                    return (
                      <article key={x.id} className={panel}>
                        <div className={line}>
                          <strong>
                            {x.item
                              ? data.menu.find((m) => m.id === x.item)?.title + " × " + x.qty
                              : labels[x.kind]}
                          </strong>
                          <span>{labels[x.state]}</span>
                          <small>{date(x.created)}</small>
                        </div>
                        {x.note && <p className="break-words">{x.note}</p>}
                        {x.reply && (
                          <p className="break-words">
                            {t("رد الاستقبال", "Reception")} · {x.reply}
                          </p>
                        )}
                        {x.method && (
                          <p>
                            {money(x.total, x.currency)} · {labels[x.method]} ·{" "}
                            {x.paid
                              ? t("تم التحصيل", "Paid")
                              : t("لم يتم التحصيل", "Not collected")}{" "}
                            {staff && x.worker}
                          </p>
                        )}
                        {staff && (
                          <div className={line}>
                            {x.state === "exception" &&
                              data.manager &&
                              !stay.departed &&
                              button("approve", t("اعتماد الاستثناء", "Approve exception"))}
                            {(x.state === "open" || (x.state === "exception" && data.manager)) &&
                              button("reject", t("رفض", "Decline"), t("سبب الرفض", "Reason"))}
                            {x.state === "open" &&
                              !x.item &&
                              button(
                                "reply",
                                t("رد وإغلاق", "Reply and close"),
                                t("الرد", "Reply"),
                              )}
                            {x.state === "open" &&
                              !stay.departed &&
                              x.kind === "cafe" &&
                              button(
                                "dispatch",
                                t("إرسال مع عامل", "Dispatch"),
                                t("اسم العامل", "Worker name"),
                              )}
                            {x.state === "sent" &&
                              button(
                                "collect",
                                t("تأكيد التسليم والتحصيل", "Confirm delivery and payment") +
                                  " " +
                                  money(x.total, x.currency),
                              )}
                            {x.kind === "supply" &&
                              !stay.departed &&
                              x.state === "open" &&
                              button("issue", t("تم التسليم", "Issue"))}
                            {x.kind === "supply" &&
                              !stay.departed &&
                              x.state === "done" &&
                              button("return", t("استرجاع الكمية", "Return batch"))}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </fieldset>
  );
}
