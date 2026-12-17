import { useState, useRef, useEffect, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Building2, LogOut, Search, Truck } from "lucide-react";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { usePreferences } from "@/providers/preferences-provider";
import { disableWorkforceDevicePush } from "@/components/property/workforce-push-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SupplierRegister, SupplierRequest } from "@/lib/supplier-intake";
import {
  readSuppliers,
  saveSupplier,
  signOutSupplier,
  SupplierError,
} from "@/services/supplier-intake";
import { authenticate, directory, WorkspaceError } from "@/services/live-workspace";
import type { Hotel } from "@/lib/live-workspace";
import type { Messages } from "@/i18n/messages.ar";

type Message = keyof Messages["suppliers"];
type Write = Exclude<SupplierRequest, { action: "list" }>;
const panel = "rounded-xl border bg-card p-4 shadow-sm sm:p-5";
const label = "grid min-w-0 gap-2 text-sm font-medium";

export function SupplierIntakePage() {
  const {
    t: { suppliers: m, topbar, workspacePortal },
    toggleLocale,
    locale,
  } = usePreferences();
  const {
    token,
    setToken,
    setChoices,
    selected,
    setSelected,
    setManager,
    session,
    setSession,
    busy,
    setBusy,
    setNotice: workforceNotice,
  } = useWorkforceSession();
  const [notice, setNotice] = useState<Message | null>(null);
  const [data, setData] = useState<{ token: string; register: SupplierRegister } | null>(null);
  const [search, setSearch] = useState("");
  const [hotel, setHotel] = useState(selected);
  const [intake, setIntake] = useState<{ token: string; items: Hotel[] } | null>(null);
  const choices = token && intake?.token === token ? intake.items : null;
  const retry = useRef<{ token: string; payload: string; requestId: string } | null>(null);
  const justVerified = useRef(false);
  useEffect(() => {
    if (!token) return;
    if (justVerified.current) {
      justVerified.current = false;
      return;
    }
    const controller = new AbortController();
    directory(token, controller.signal)
      .then((d) => {
        if (controller.signal.aborted) return;
        const allowed = d.items.filter((h) => h.can_intake);
        setIntake({ token, items: allowed });
        setHotel((previous) =>
          allowed.some((h) => h.property_id === previous)
            ? previous
            : (allowed[0]?.property_id ?? ""),
        );
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setIntake(null);
        if (e instanceof WorkspaceError && e.code === "expired") {
          setToken(null);
          setChoices(null);
          setSession(null);
          setSelected("");
          setManager(false);
          setNotice("expired");
        } else setNotice("failed");
      });
    return () => controller.abort();
  }, [token, setToken, setChoices, setSelected, setSession, setManager]);
  const choice = choices?.find((c) => c.property_id === hotel);
  const scope = choice ? { companyId: choice.company_id, propertyId: choice.property_id } : null;
  const register =
    token &&
    data?.token === token &&
    scope?.propertyId === data.register.propertyId &&
    scope.companyId === data.register.companyId
      ? data.register
      : null;
  const rows =
    register?.items.filter((x) =>
      (x.business_name + " " + x.category).toLowerCase().includes(search.trim().toLowerCase()),
    ) ?? [];

  function clear() {
    retry.current = null;
    setToken(null);
    setChoices(null);
    setSelected("");
    setSession(null);
    setManager(false);
    workforceNotice("");
    setData(null);
    setIntake(null);
    setHotel("");
    setSearch("");
  }
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = new FormData(e.currentTarget);
    e.currentTarget.reset();
    setBusy(true);
    setNotice(null);
    try {
      const r = await authenticate(
        String(fields.get("email")).trim(),
        String(fields.get("password")),
      );
      const hotels = r.access.items.filter((h) => h.can_intake);
      const initial = hotels[0];
      const staff = r.access.items.filter((h) => h.can_self || h.can_manage);
      justVerified.current = true;
      retry.current = null;
      setData(null);
      setIntake({ token: r.token, items: hotels });
      setToken(r.token);
      setChoices({ items: staff, count: staff.length });
      setSelected(initial?.property_id ?? "");
      setManager(!!initial?.can_manage && !initial.can_self);
      setHotel(initial?.property_id ?? "");
      workforceNotice("");
    } catch {
      setNotice("loginFailed");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    if (!token || busy) return;
    setBusy(true);
    clear();
    setNotice(null);
    try {
      if (session) await disableWorkforceDevicePush(session.scope, token).catch(() => false);
      if (!(await signOutSupplier(token))) setNotice("logoutFailed");
    } catch {
      setNotice("logoutFailed");
    } finally {
      setBusy(false);
    }
  }
  async function load(write?: Write, form?: HTMLFormElement) {
    if (busy || !token || !scope) return;
    setBusy(true);
    setNotice(null);
    let saved = false;
    try {
      if (write) {
        await saveSupplier(token, write);
        if (retry.current?.token === token && retry.current.requestId === write.requestId)
          retry.current = null;
        saved = true;
        form?.reset();
        setSearch("");
      }
      const next = await readSuppliers(token, scope);
      setData({ token, register: next });
      if (saved) setNotice("saved");
    } catch (error) {
      const code = error instanceof SupplierError ? error.code : null;
      if (
        code &&
        write &&
        retry.current?.token === token &&
        retry.current.requestId === write.requestId
      )
        retry.current = null;
      if (code === "expired") clear();
      if (code !== "invalid") setData(null);
      setNotice(
        code === "expired" ? "expired" : saved ? "stale" : (code ?? (write ? "unknown" : "failed")),
      );
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>, itemId?: string) {
    e.preventDefault();
    if (!token || !scope || !register || busy) return;
    const form = e.currentTarget,
      fields = new FormData(form);
    const get = (key: string) => String(fields.get(key) ?? "").trim();
    // An unconfirmed write may already have committed. Retry the exact command under its original key.
    const requestIdFor = (
      payload:
        | Omit<Extract<Write, { action: "submit" }>, "requestId">
        | Omit<Extract<Write, { action: "review" }>, "requestId">,
    ) => {
      const fingerprint = JSON.stringify(payload);
      if (retry.current?.token === token && retry.current.payload === fingerprint)
        return retry.current.requestId;
      const requestId = crypto.randomUUID();
      retry.current = { token, payload: fingerprint, requestId };
      return requestId;
    };
    if (itemId) {
      const decision = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
      if (decision !== "verified" && decision !== "returned") return;
      const payload = {
        ...scope,
        action: "review" as const,
        itemId,
        decision,
        reason: get("reason"),
      } as const;
      void load({ ...payload, requestId: requestIdFor(payload) }, form);
    } else {
      const payload = {
        ...scope,
        action: "submit" as const,
        name: get("name"),
        category: get("category"),
        contact: get("contact"),
      };
      void load({ ...payload, requestId: requestIdFor(payload) }, form);
    }
  }
  return (
    <section data-testid="supplier-register" className="mx-auto grid max-w-6xl min-w-0 gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <h1 className="flex items-center gap-3 text-2xl font-semibold">
            <Truck className="shrink-0 text-primary" />
            {m.heading}
          </h1>
          <p className="text-sm text-muted-foreground">{m.note}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={toggleLocale} aria-label={topbar.switchLanguage}>
            {topbar.languageShort}
          </Button>
          {token && (
            <Button variant="outline" disabled={busy} onClick={() => void logout()}>
              <LogOut />
              {m.signOut}
            </Button>
          )}
        </div>
      </header>
      {(busy || notice) && (
        <p role="status" className="rounded-lg border bg-muted/40 p-3 text-sm">
          {busy ? m.working : notice && m[notice]}
        </p>
      )}
      {!token ? (
        <form className={panel + " grid max-w-md gap-4"} onSubmit={login}>
          <label className={label}>
            {m.email}
            <Input
              required
              type="email"
              name="email"
              autoComplete="username"
              dir="ltr"
              maxLength={254}
            />
          </label>
          <label className={label}>
            {m.password}
            <Input
              required
              type="password"
              name="password"
              autoComplete="current-password"
              dir="ltr"
            />
          </label>
          <Button type="submit" disabled={busy}>
            {m.signIn}
          </Button>
        </form>
      ) : (
        <div className={panel + " flex flex-wrap items-end gap-3"}>
          {choices?.length ? (
            <>
              <label className={label + " flex-1 basis-72"}>
                <span className="flex items-center gap-2">
                  <Building2 size={16} />
                  {m.hotel}
                </span>
                <select
                  value={hotel}
                  className="h-10 w-full min-w-0 rounded-md border bg-background px-3"
                  disabled={busy}
                  onChange={(e) => {
                    setHotel(e.target.value);
                    setData(null);
                    setSearch("");
                    setNotice(null);
                  }}
                >
                  {choices.map((c) => (
                    <option key={c.property_id} value={c.property_id}>
                      {c.property_name} ({c.property_code}) · {c.company_name}
                    </option>
                  ))}
                </select>
              </label>
              {choice && (
                <p className="order-last w-full break-words text-sm text-muted-foreground">
                  <bdi>{choice.company_name}</bdi> · <bdi>{choice.property_name}</bdi> ·{" "}
                  <bdi>{choice.property_code}</bdi>
                </p>
              )}
              <Button disabled={busy || !scope} onClick={() => void load()}>
                {register ? m.refresh : m.load}
              </Button>
            </>
          ) : (
            <p>{choices ? m.noHotel : !notice && m.working}</p>
          )}
        </div>
      )}
      {register && (
        <div
          key={register.propertyId}
          className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)]"
        >
          <form className={panel + " grid min-w-0 gap-4"} onSubmit={(e) => submit(e)}>
            <h2 className="text-lg font-semibold">{m.newEntry}</h2>
            {(["name", "category", "contact"] as const).map((k) => (
              <label className={label} key={k}>
                {m[k]}
                <Input
                  required
                  dir="auto"
                  name={k}
                  maxLength={k === "name" ? 160 : k === "contact" ? 200 : 100}
                  disabled={busy}
                />
              </label>
            ))}
            <Button disabled={busy}>{m.submit}</Button>
            <p className="text-sm text-muted-foreground">{m.independent}</p>
          </form>
          <div className="grid min-w-0 gap-3">
            <label className="relative min-w-0">
              <Search className="absolute start-3 top-2.5 text-muted-foreground" size={17} />
              <Input
                aria-label={m.search}
                placeholder={m.search}
                className="ps-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <p className="text-sm text-muted-foreground">
              {m.count}{" "}
              <bdi>
                {rows.length} / {register.count}
              </bdi>{" "}
              {register.count > 100 && m.limit}
            </p>
            {!rows.length && <p className={panel}>{m.empty}</p>}
            {rows.map((row) => (
              <article
                className={panel + " min-w-0 space-y-3 [overflow-wrap:anywhere]"}
                key={row.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold">
                      <bdi>{row.business_name}</bdi>
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      <bdi>{row.category}</bdi> · <bdi>{row.contact}</bdi>
                    </p>
                  </div>
                  <span
                    className={
                      "rounded-full px-3 py-1 text-xs font-medium " +
                      (row.status === "verified"
                        ? "bg-emerald-100 text-emerald-900"
                        : row.status === "pending"
                          ? "bg-amber-100 text-amber-950"
                          : "bg-rose-100 text-rose-900")
                    }
                  >
                    {m[row.status]}
                  </span>
                </div>
                <time dateTime={row.submitted_at} className="block text-xs text-muted-foreground">
                  {new Date(row.submitted_at).toLocaleString(locale, {
                    calendar: "gregory",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
                {row.review_reason && (
                  <p className="border-s-2 ps-3 text-sm">
                    {m.reason} · <bdi>{row.review_reason}</bdi>
                  </p>
                )}
                {row.can_review && (
                  <form onSubmit={(e) => submit(e, row.id)} className="grid gap-3 border-t pt-3">
                    <label className={label}>
                      {m.reason}
                      <Input dir="auto" name="reason" required maxLength={500} disabled={busy} />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" value="returned" variant="outline" disabled={busy}>
                        {m.sendBack}
                      </Button>
                      <Button type="submit" value="verified" disabled={busy}>
                        {m.verify}
                      </Button>
                    </div>
                  </form>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
      <Link to="/access" className="w-fit font-medium underline underline-offset-4">
        {workspacePortal.portal}
      </Link>
      <Link
        to="/procurement"
        search={{}}
        className="w-fit text-sm text-muted-foreground underline underline-offset-4"
      >
        {m.back}
      </Link>
    </section>
  );
}
