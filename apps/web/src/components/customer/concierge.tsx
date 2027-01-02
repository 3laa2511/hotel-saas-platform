import { Attachment, MediaPicker, type Media } from "./chat-media";
import { useEffect, useRef, useState } from "react";
import {
  ConciergeBell,
  BriefcaseBusiness,
  ShieldCheck,
  MessageCircle,
  MessageSquareWarning,
  X,
  Send,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { z } from "zod";
const channels = ["desk", "manager", "owner", "complaint"] as const;
type Channel = (typeof channels)[number];
const room = z.object({ id: z.string().uuid(), channel: z.enum(channels) });
const inbox = z.object({
  threads: z.array(
    room.extend({
      hotel: z.string().nullable(),
      waiting: z.boolean(),
      unread: z.boolean().default(false),
      last: z.string(),
      at: z.string(),
    }),
  ),
});
const conversation = room.extend({
  typing: z.boolean().default(false),
  seen: z.string().default("0"),
  messages: z.array(
    z.object({
      id: z.string(),
      guest: z.boolean(),
      mime: z.string().nullish(),
      text: z.string(),
      at: z.string(),
    }),
  ),
});
const hotels = z.array(z.object({ name: z.string(), propertyId: z.string().uuid() }));
type Thread = z.infer<typeof conversation>;
async function api(token: string, command?: object) {
  const r = await fetch("/api/customer/offers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(command && "file" in command && command.file ? { "x-chat-media": "1" } : {}),
      ...(command ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(command ? { action: "concierge", command } : { action: "market" }),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error(String(r.status));
  return r.json() as Promise<unknown>;
}
export function Concierge({
  token,
  guest,
  ar,
}: {
  token: string | null;
  guest: boolean;
  ar: boolean;
}) {
  const t = (a: string, b: string) => (ar ? a : b);
  const labels = {
    desk: t("الاستقبال", "Reception"),
    manager: t("مدير الفندق", "Hotel manager"),
    owner: t("صاحب المنصة", "Platform owner"),
    complaint: t("شكوى خاصة", "Private complaint"),
  };
  const icons = {
    desk: ConciergeBell,
    manager: BriefcaseBusiness,
    owner: ShieldCheck,
    complaint: MessageSquareWarning,
  };
  const [open, show] = useState(false),
    [target, pick] = useState<Channel>(),
    [property, select] = useState(""),
    [options, setHotels] = useState<z.infer<typeof hotels>>(),
    [threads, list] = useState<z.infer<typeof inbox>["threads"]>(),
    [active, view] = useState<Thread>(),
    [text, edit] = useState(""),
    [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [offset, page] = useState(0),
    [version, retry] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null),
    end = useRef<HTMLDivElement>(null),
    nonce = useRef(""),
    running = useRef(false);
  const thread = active?.id;
  const [file, setFile] = useState<Media>(),
    [preparing, prepare] = useState(false),
    [count, badge] = useState(0),
    [enabled, enable] = useState(false);
  const lastTyped = useRef(0),
    lastAlert = useRef(""),
    observed = useRef("");
  useEffect(() => {
    if (!token || open) return;
    let live = true,
      waiting = false;
    async function poll() {
      if (!live || waiting) return;
      waiting = true;
      try {
        const data = z
          .object({ unread: z.number(), latest: z.string() })
          .parse(await api(token!, { op: "alerts" }));
        if (!live) return;
        badge(data.unread);
        if (
          enabled &&
          data.unread > 0 &&
          lastAlert.current &&
          lastAlert.current !== data.latest &&
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        ) {
          try {
            const note = new Notification(ar ? "رسالة جديدة" : "New message", {
              tag: "hotel-private-message",
              body: ar ? "افتح المحادثات لقراءة الرد." : "Open chat to read the reply.",
            });
            note.onclick = () => {
              window.focus();
              note.close();
              if (live) {
                show(true);
                dialog.current?.showModal();
              }
            };
          } catch {
            enable(false);
          }
        }
        lastAlert.current = data.latest;
      } catch {
        if (live) badge(0);
      } finally {
        waiting = false;
      }
    }
    void poll();
    const timer = setInterval(poll, 20000);
    window.addEventListener("focus", poll);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("focus", poll);
    };
  }, [open, token, ar, enabled]);
  const latestId = active?.messages.at(-1)?.id;
  useEffect(() => {
    if (!thread || !token || !open || !latestId || !end.current) return;
    const marker = end.current;
    let live = true;
    const mark = () => {
      if (
        document.hidden ||
        !dialog.current?.open ||
        !document.hasFocus() ||
        observed.current === latestId
      )
        return;
      const rect = marker.getBoundingClientRect(),
        parent = marker.parentElement!.getBoundingClientRect();
      if (rect.top > parent.bottom + 1 || rect.bottom < parent.top) return;
      observed.current = latestId;
      void api(token, { op: "seen", thread, message: latestId }).catch(() => {
        if (live) observed.current = "";
      });
    };
    const watcher = new IntersectionObserver(mark);
    watcher.observe(marker);
    window.addEventListener("focus", mark);
    document.addEventListener("visibilitychange", mark);
    return () => {
      live = false;
      watcher.disconnect();
      window.removeEventListener("focus", mark);
      document.removeEventListener("visibilitychange", mark);
    };
  }, [thread, token, open, latestId]);
  const needsHotel = target === "desk" || target === "manager";
  const errorText = t(
    "تعذر الاتصال. راجع تسجيل الدخول وحاول مجددًا.",
    "Connection failed. Check sign-in and retry.",
  );
  useEffect(() => {
    if (!token || !open || busy) return;
    let live = true,
      pending = false;
    async function load() {
      if (pending || !live || document.hidden) return;
      pending = true;
      try {
        if (thread) {
          const result = conversation.parse(await api(token!, { op: "read", thread }));
          if (live)
            view((old) =>
              old?.id === thread
                ? {
                    ...result,
                    messages: [
                      ...old.messages.filter(
                        (m) => BigInt(m.id) < BigInt(result.messages[0]?.id ?? 0),
                      ),
                      ...result.messages,
                    ],
                  }
                : old,
            );
        } else if (target) {
          if (needsHotel || target === "complaint") {
            const h = hotels.parse(await api(token!));
            if (live) {
              setHotels(h);
              if (needsHotel && h.length === 1) select(h[0]!.propertyId);
            }
          }
        } else {
          const result = inbox.parse(await api(token!, { op: "list", offset }));
          if (live) list(result.threads);
        }
      } catch {
        if (live) fail(errorText);
      } finally {
        pending = false;
      }
    }
    void load();
    const timer = target && !thread ? undefined : window.setInterval(load, thread ? 3500 : 8000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [token, open, thread, target, busy, version, offset, errorText, needsHotel]);
  const latest = active?.messages.at(-1)?.id;
  useEffect(() => {
    if (open && latest) end.current?.scrollIntoView({ block: "nearest" });
  }, [open, latest]);
  function back() {
    setFile(undefined);
    prepare(false);
    view(undefined);
    pick(undefined);
    select("");
    edit("");
    fail("");
    nonce.current = "";
    list(undefined);
    page(0);
  }
  async function run(command: object, older = false) {
    if (!token || running.current) return;
    running.current = true;
    lock(true);
    fail("");
    try {
      const result = conversation.parse(await api(token, command));
      view(
        older && active
          ? { ...active, messages: [...result.messages, ...active.messages] }
          : result,
      );
      if (!older) {
        setFile(undefined);
        edit("");
        nonce.current = "";
      }
    } catch {
      fail(errorText);
    } finally {
      lock(false);
      running.current = false;
    }
  }
  const title = t("تواصل معنا", "Contact us"),
    name = guest ? title : t("رسائل النزلاء", "Guest messages");
  const current = active?.channel ?? target;
  return (
    <>
      <button
        className="concierge-launch"
        type="button"
        title={name}
        aria-label={name}
        onClick={() => {
          show(true);
          dialog.current?.showModal();
        }}
      >
        <MessageCircle size={25} />
        {count > 0 && !open && (
          <span className="concierge-count" role="status">
            {count}
          </span>
        )}
      </button>
      <dialog
        ref={dialog}
        className="concierge-panel"
        aria-label={name}
        onClose={() => {
          show(false);
          prepare(false);
        }}
      >
        <div className="flex h-full min-h-0 flex-col">
          <header className="flex items-center justify-between gap-3 bg-teal-950 px-4 py-3 text-white">
            {current && (
              <button
                type="button"
                className="min-h-11 underline"
                disabled={busy || preparing}
                onClick={back}
              >
                {t("رجوع", "Back")}
              </button>
            )}
            <h2 className="font-bold">{current ? labels[current] : name}</h2>
            <button
              className="grid size-11 place-items-center rounded-full bg-white/10"
              aria-label={t("إغلاق المحادثة", "Close chat")}
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </button>
          </header>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
            {!current && guest && (
              <>
                <p className="font-bold">{t("تحب تتواصل مع مين؟", "Who can help you?")}</p>
                <div className="grid grid-cols-2 gap-2">
                  {channels.map((c) => {
                    const Icon = icons[c];
                    return (
                      <button
                        key={c}
                        className="grid min-h-24 place-items-center gap-1 rounded-2xl border bg-muted p-2 text-sm font-semibold hover:border-primary"
                        onClick={() => {
                          pick(c);
                          fail("");
                        }}
                      >
                        <Icon className="text-primary" />
                        {labels[c]}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {!token ? (
              <div className="space-y-3">
                <p>
                  {guest
                    ? t(
                        "سجّل الدخول لحفظ رسائلك ومتابعة الردود بخصوصية.",
                        "Sign in to keep messages private and follow replies.",
                      )
                    : t(
                        "سجّل الدخول للوصول إلى الرسائل المصرّح بها.",
                        "Sign in to access authorized conversations.",
                      )}
                </p>
                {guest && (
                  <Link
                    className="block rounded-xl bg-teal-800 p-3 text-center text-white"
                    to="/guest/login"
                    hash="guest-signin"
                    onClick={() => {
                      dialog.current?.close();
                      const node = document.getElementById("guest-signin");
                      if (node instanceof HTMLDetailsElement) {
                        node.open = true;
                        node.scrollIntoView();
                      }
                    }}
                  >
                    {t("دخول النزيل", "Guest sign-in")}
                  </Link>
                )}
              </div>
            ) : !current ? (
              <>
                {typeof Notification !== "undefined" && !enabled && (
                  <button
                    className="min-h-11 w-full rounded-xl border text-sm font-semibold"
                    onClick={async () => {
                      try {
                        if ((await Notification.requestPermission()) === "granted") {
                          enable(true);
                          fail("");
                        } else
                          fail(
                            t(
                              "اسمح بالإشعارات من إعدادات المتصفح.",
                              "Allow notifications in browser settings.",
                            ),
                          );
                      } catch {
                        fail(errorText);
                      }
                    }}
                  >
                    {t(
                      "تفعيل تنبيهات الرسائل أثناء فتح الموقع",
                      "Enable alerts while this site is open",
                    )}
                  </button>
                )}
                {enabled && (
                  <button className="text-sm underline" onClick={() => enable(false)}>
                    {t("إيقاف تنبيهات الرسائل", "Turn off alerts")}
                  </button>
                )}
                <h3 className="font-bold">{t("المحادثات", "Conversations")}</h3>
                {!threads && !error && <p>{t("جارٍ التحميل…", "Loading…")}</p>}
                {threads?.length === 0 && (
                  <p>{t("لا توجد محادثات هنا.", "No conversations here.")}</p>
                )}
                {threads?.map((x) => (
                  <button
                    key={x.id}
                    disabled={busy}
                    className="block w-full space-y-1 rounded-xl border p-3 text-start hover:bg-muted"
                    onClick={() => void run({ op: "read", thread: x.id })}
                  >
                    <strong>
                      {x.unread && (
                        <span className="me-2 rounded-lg bg-teal-800 px-2 text-white">
                          {t("جديدة", "New")}
                        </span>
                      )}
                      {labels[x.channel]} · {x.id.slice(0, 8)}
                    </strong>
                    <span className="block">{x.hotel}</span>
                    <span className="block truncate text-sm">{x.last}</span>
                    {x.waiting && (
                      <span className="text-sm text-primary">
                        {t("بانتظار ردك", "Awaiting your reply")}
                      </span>
                    )}
                  </button>
                ))}
                {offset > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      list(undefined);
                      page(offset - 50);
                    }}
                  >
                    {t("الأحدث", "Newer")}
                  </Button>
                )}
                {threads?.length === 50 && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      list(undefined);
                      page(offset + 50);
                    }}
                  >
                    {t("الأقدم", "Older")}
                  </Button>
                )}
              </>
            ) : active ? (
              <>
                <p className="text-xs text-muted-foreground">
                  {t("مرجع المحادثة", "Reference")} · {active.id.slice(0, 8)}
                </p>
                {active.messages.length >= 100 && active.messages.length % 100 === 0 && (
                  <Button
                    disabled={busy}
                    variant="outline"
                    onClick={() =>
                      void run({ op: "read", thread, before: active.messages[0]?.id }, true)
                    }
                  >
                    {t("رسائل أقدم", "Earlier messages")}
                  </Button>
                )}
                <div role="log" className="space-y-3">
                  {active.messages.map((m) => (
                    <div
                      key={m.id}
                      className={
                        "w-fit max-w-[90%] whitespace-pre-wrap rounded-2xl p-3 [overflow-wrap:anywhere] " +
                        (m.guest === guest
                          ? "ms-auto bg-teal-800 text-white"
                          : "bg-muted text-foreground")
                      }
                    >
                      {m.mime && (
                        <Attachment
                          load={() => api(token!, { op: "file", thread: active.id, message: m.id })}
                          ar={ar}
                          mime={m.mime}
                        />
                      )}
                      <p dir="auto">{m.text}</p>
                      <time className="block text-xs" dateTime={m.at}>
                        {new Date(m.at).toLocaleString(ar ? "ar" : "en", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                        {m.guest === guest && (
                          <span>
                            {" "}
                            ·{" "}
                            {BigInt(active.seen) >= BigInt(m.id)
                              ? t("تمت القراءة", "Read")
                              : t("تم الإرسال", "Sent")}
                          </span>
                        )}
                      </time>
                    </div>
                  ))}
                </div>
                {guest &&
                  ["desk", "manager"].includes(active.channel) &&
                  active.messages.at(-1)?.guest && (
                    <p className="text-sm text-muted-foreground">
                      {t(
                        "رسالتك محفوظة في قائمة الانتظار حتى يردّ أحد المتاحين من الفريق.",
                        "Your message stays in the queue until an available team member replies.",
                      )}
                    </p>
                  )}
                {active.typing && (
                  <p role="status" className="text-sm text-muted-foreground">
                    {t("يكتب الآن…", "Typing…")}
                  </p>
                )}
                <div className="h-px" ref={end} />
              </>
            ) : (
              <>
                {target === "complaint" && (
                  <p>
                    {t(
                      "تصل الشكوى لصاحب المنصة مباشرة دون المرور بالاستقبال.",
                      "Complaints go directly to the platform owner, outside reception.",
                    )}
                  </p>
                )}
                {(needsHotel || target === "complaint") && (
                  <label className="grid gap-2">
                    {t("الفندق", "Hotel")}
                    <select
                      className="min-h-12 w-full rounded-xl border bg-background p-2"
                      value={property}
                      disabled={busy}
                      onChange={(e) => {
                        select(e.target.value);
                        nonce.current = "";
                      }}
                    >
                      <option value="">
                        {needsHotel
                          ? t("اختر الفندق", "Select hotel")
                          : t("شكوى عامة", "General complaint")}
                      </option>
                      {options?.map((h) => (
                        <option key={h.propertyId} value={h.propertyId}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {needsHotel && options?.length === 0 && (
                  <p>
                    {t(
                      "لا توجد فنادق متاحة حاليًا. يمكنك مراسلة صاحب المنصة.",
                      "No hotels available. You can contact the platform owner.",
                    )}
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  {t(
                    "ما تبعتش أرقام بطاقات أو كلمات مرور. الرسائل ليست للطوارئ.",
                    "Never share passwords or card numbers. Not for emergencies.",
                  )}
                </p>
              </>
            )}
          </div>
          {error && (
            <div role="alert" className="p-3 text-sm">
              {error}{" "}
              <button
                className="underline"
                onClick={() => {
                  fail("");
                  retry((v) => v + 1);
                }}
              >
                {t("تحديث", "Refresh")}
              </button>
            </div>
          )}
          {open && token && current && (
            <MediaPicker
              ar={ar}
              file={file}
              change={(v) => {
                setFile(v);
                nonce.current = "";
              }}
              disabled={busy}
              onBusy={prepare}
            />
          )}
          {token && current && (
            <form
              className="flex items-end gap-2 border-t p-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  (!text.trim() && !file) ||
                  preparing ||
                  busy ||
                  (!thread && needsHotel && !property)
                )
                  return;
                nonce.current ||= crypto.randomUUID();
                void run({
                  op: "send",
                  nonce: nonce.current,
                  file,
                  body:
                    text.trim() ||
                    (file?.mime === "image/webp"
                      ? t("صورة", "Photo")
                      : t("رسالة صوتية", "Voice message")),
                  ...(thread ? { thread } : { channel: target, property: property || undefined }),
                });
              }}
            >
              <textarea
                rows={2}
                maxLength={1500}
                required={!file}
                disabled={busy}
                value={text}
                onChange={(e) => {
                  if (
                    token &&
                    thread &&
                    e.target.value.trim() &&
                    Date.now() - lastTyped.current > 3000
                  ) {
                    lastTyped.current = Date.now();
                    void api(token, { op: "typing", thread }).catch(() => {});
                  }
                  edit(e.target.value);
                  nonce.current = "";
                }}
                className="min-w-0 flex-1 resize-none rounded-xl border bg-background p-3"
                aria-label={t("نص الرسالة", "Message")}
                placeholder={t("اكتب رسالتك…", "Write a message…")}
              />
              <Button
                type="submit"
                className="min-h-12"
                aria-label={t("إرسال الرسالة", "Send message")}
                disabled={
                  busy ||
                  preparing ||
                  (!text.trim() && !file) ||
                  (!thread && needsHotel && !property)
                }
              >
                <Send size={18} />
              </Button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
