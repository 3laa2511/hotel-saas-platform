import { useRef, useState, type FormEvent } from "react";
import { ArrowRightLeft, History, Mail, RefreshCw, Search, Users } from "lucide-react";
import { z } from "zod";
import { MESSAGES } from "@/i18n/config";
import { formattingConfig } from "@/config/formatting";
import {
  accessCatalogResponse,
  issuedInvite,
  type AccessCatalog,
  type StaffGrant,
} from "@/lib/staff-access";

type Props = {
  scope: { companyId: string; propertyId: string };
  token: string;
  ar: boolean;
  onExpired: () => void;
};
type Panel = "grants" | "invites" | "history";
type Change = "transfer" | "depart" | "revoke";
type Notice =
  "saved" | "savedStale" | "unknown" | "unavailable" | "conflict" | "forbidden" | "required";
const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50";
const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50";
const field = "min-h-11 w-full min-w-0 rounded-lg border bg-background p-2 text-sm";
const grantKey = (x: StaffGrant) => [x.user_id, x.department_id, x.role, x.starts_at].join(":");
class AccessError extends Error {
  constructor(readonly status: number) {
    super();
  }
}

function propertyClock(locale: string, timeZone = "UTC") {
  const options = {
    calendar: formattingConfig.calendar,
    numberingSystem: formattingConfig.numberingSystem,
    dateStyle: "medium",
    timeStyle: "short",
  } as const;
  try {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone });
  } catch {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  }
}

export function StaffAccessConsole({ scope, token, ar, onExpired }: Props) {
  const locale = ar ? "ar" : "en";
  const m = MESSAGES[locale].staffAccess;
  const [data, setData] = useState<AccessCatalog | null>(null);
  const [issued, setIssued] = useState<z.infer<typeof issuedInvite> | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [panel, setPanel] = useState<Panel>("grants");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("active");
  const [edit, setEdit] = useState<{ key: string; change: Change } | null>(null);
  const [destination, setDestination] = useState("");
  const retry = useRef<{ payload: string; requestId: string } | null>(null);
  const clock = propertyClock(locale, data?.timeZone);
  const time = (value: string) => (
    <time dateTime={value} dir="auto">
      {clock.format(new Date(value))}
    </time>
  );
  const expiry = (value: string | null | undefined) =>
    value === undefined ? null : (
      <p className="text-xs text-muted-foreground">
        {m.expiry} · {value ? time(value) : m.noExpiry}
      </p>
    );
  const department = (id: string) => data?.departments.find((x) => x.id === id);
  const title = (id: string, role: StaffGrant["role"]) =>
    [department(id)?.name, m[role]].filter(Boolean).join(" · ");
  const matches = (...values: (string | null | undefined)[]) =>
    values.some((value) => value?.toLowerCase().includes(query.trim().toLowerCase()));

  async function call(body: object) {
    const r = await fetch("/api/reservation/workforce", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ ...scope, ...body }),
      cache: "no-store",
      redirect: "error",
    });
    if (r.status === 401) onExpired();
    if (!r.ok) throw new AccessError(r.status);
    return r.json() as Promise<unknown>;
  }

  function closeEdit() {
    setEdit(null);
    setDestination("");
  }
  function selectPanel(next: Panel) {
    setPanel(next);
    setQuery("");
    closeEdit();
    setNotice(null);
    if (next !== "invites") setIssued(null);
  }
  async function refresh(change?: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    let saved = false;
    try {
      if (change) {
        await change();
        saved = true;
        retry.current = null;
      }
      closeEdit();
      const catalog = accessCatalogResponse.parse(await call({ action: "accessCatalog" }));
      setData(catalog);
      setIssued((current) =>
        current &&
        catalog.invites.some((inv) => inv.id === current.invitationId && inv.status !== "pending")
          ? null
          : current,
      );
      if (saved) setNotice("saved");
    } catch (error) {
      if (error instanceof AccessError && [401, 403].includes(error.status)) {
        setIssued(null);
        setData(null);
        closeEdit();
        setNotice("forbidden");
      } else if (saved || !change) {
        // Do not let a stale snapshot drive the next change, or repeat a confirmed write.
        setData(null);
        setNotice(saved ? "savedStale" : "unavailable");
      } else {
        setNotice(error instanceof AccessError && error.status === 409 ? "conflict" : "unknown");
      }
    } finally {
      setBusy(false);
    }
  }

  function issue(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    const d = department(String(f.get("department"))),
      email = String(f.get("email") ?? "").trim();
    if (!d || !email || issued) return;
    void refresh(async () => {
      const result = issuedInvite.parse(
        await call({ action: "inviteIssue", departmentId: d.id, role: d.role, email }),
      );
      setIssued(result);
      form.reset();
    });
  }
  function revokeInvite(id: string) {
    void refresh(async () => {
      z.object({ ok: z.literal(true) }).parse(
        await call({ action: "inviteRevoke", invitationId: id }),
      );
      setIssued((current) => (current?.invitationId === id ? null : current));
    });
  }

  function submit(e: FormEvent<HTMLFormElement>, grant: StaffGrant, change: Change) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      reason = String(f.get("reason") ?? "").trim();
    if (!reason) {
      setNotice("required");
      return;
    }
    if (f.get("confirm") !== "on" || grant.revoked_at) return;
    const workerId = grant.user_id;
    const target = department(destination);
    if (change === "transfer" && (!target || target.id === grant.department_id || !grant.starts_at))
      return;
    const body =
      change === "transfer"
        ? {
            action: "staffTransfer",
            workerId,
            sourceDepartmentId: grant.department_id,
            sourceRole: grant.role,
            expectedStart: grant.starts_at,
            targetDepartmentId: target?.id,
            targetRole: target?.role,
            reason,
          }
        : change === "revoke"
          ? {
              action: "grantRevoke",
              departmentId: grant.department_id,
              workerId,
              role: grant.role,
              reason,
            }
          : { action: "staffDepart", workerId, reason };
    void refresh(async () => {
      const payload = JSON.stringify(body);
      if (retry.current?.payload !== payload)
        retry.current = { payload, requestId: crypto.randomUUID() };
      const result = await call({ ...body, requestId: retry.current.requestId });
      z.object({ id: z.literal(workerId) }).parse(result);
    });
  }

  const grants = data?.grants ?? [];
  const activeByWorker = new Map<string, StaffGrant[]>();
  for (const g of grants)
    if (!g.revoked_at) {
      const items = activeByWorker.get(g.user_id) ?? [];
      items.push(g);
      activeByWorker.set(g.user_id, items);
    }
  const visible = grants.filter(
    (g) =>
      (filter === "all" || filter === (g.revoked_at ? "revoked" : "active")) &&
      matches(g.display_name, g.user_id, title(g.department_id, g.role)),
  );
  const history = (data?.transfers ?? []).filter((t) =>
    matches(
      t.worker_name,
      t.worker_id,
      title(t.source_department, t.source_role),
      title(t.target_department, t.target_role),
    ),
  );
  const panels = [
    ["grants", Users, grants.length],
    ["invites", Mail, data?.invites.length ?? 0],
    ["history", History, data?.transfers?.length ?? 0],
  ] as const;

  function grantRow(g: StaffGrant) {
    const key = grantKey(g);
    const active = activeByWorker.get(g.user_id) ?? [];
    const targets = data?.departments.filter((d) => d.id !== g.department_id) ?? [];
    const canTransfer = g.starts_at && active.length === 1 && targets.length > 0;
    const change = edit?.key === key ? edit.change : null;
    function start(next: Change) {
      setEdit({ key, change: next });
      setDestination("");
      setNotice(null);
    }
    return (
      <article key={key} className="min-w-0 space-y-3 rounded-xl border bg-background p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h5 className="break-all font-medium">
              <bdi>{g.display_name ?? g.user_id}</bdi>
            </h5>
            {g.display_name && (
              <p className="break-all text-xs text-muted-foreground">
                <bdi>{g.user_id}</bdi>
              </p>
            )}
            <p className="break-words text-sm">{title(g.department_id, g.role)}</p>
            {expiry(g.ends_at)}
          </div>
          <span
            className={
              "rounded-full px-3 py-1 text-xs font-medium " +
              (g.revoked_at ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary")
            }
          >
            {g.revoked_at ? m.revoked : m.active}
          </span>
        </div>
        {!g.revoked_at && !change && (
          <div className="flex flex-wrap gap-2">
            {canTransfer && (
              <button className={button} onClick={() => start("transfer")}>
                <ArrowRightLeft size={16} />
                {m.transfer}
              </button>
            )}
            <button className={button} onClick={() => start("revoke")}>
              {m.revoke}
            </button>
            {active[0] === g && (
              <button className={button + " text-destructive"} onClick={() => start("depart")}>
                {m.depart}
              </button>
            )}
          </div>
        )}
        {change && (
          <form
            key={change}
            className="grid gap-3 border-t pt-3 text-sm"
            onSubmit={(e) => submit(e, g, change)}
          >
            <h5 className="font-medium">{m[change]}</h5>
            {change === "depart" && <p>{m.departureHint}</p>}
            {change === "transfer" && (
              <>
                <p>{m.transferHint}</p>
                <label>
                  {m.destination}
                  <select
                    name="destination"
                    className={field}
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  >
                    <option value="" disabled>
                      —
                    </option>
                    {targets.map((d) => (
                      <option key={d.id} value={d.id}>
                        {title(d.id, d.role)}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label>
              {change === "transfer" ? m.transferReason : m.reason}
              <input name="reason" className={field} required maxLength={500} />
            </label>
            <label className="flex min-h-11 items-center gap-2">
              <input
                key={destination}
                name="confirm"
                type="checkbox"
                className="size-4 shrink-0"
                required
              />
              {change === "transfer"
                ? m.confirmTransfer
                : change === "depart"
                  ? m.confirmDepart
                  : m.confirmRevoke}
            </label>
            <div className="flex flex-wrap gap-2">
              <button className={primary} type="submit">
                {m.save}
              </button>
              <button type="button" className={button} onClick={closeEdit}>
                {m.cancel}
              </button>
            </div>
          </form>
        )}
      </article>
    );
  }

  return (
    <section className="min-w-0 space-y-4 rounded-xl border bg-card p-4" aria-busy={busy}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{m.heading}</h3>
        <button className={button} disabled={busy} onClick={() => void refresh()}>
          <RefreshCw size={15} aria-hidden />
          {busy ? m.busy : data ? m.refresh : m.load}
        </button>
      </header>
      <p className="text-sm text-muted-foreground">{m.description}</p>
      {notice && (
        <p role="status" className="rounded-lg border bg-muted p-3 text-sm">
          {m[notice]}
        </p>
      )}
      {issued && (
        <div className="space-y-2 rounded-lg border p-3 text-sm">
          <p>{m.share}</p>
          <p dir="ltr" className="break-all font-mono select-all">
            {issued.invitationId}
          </p>
          <p dir="ltr" className="break-all font-mono select-all">
            {issued.token}
          </p>
          <p>
            {m.inviteExpiry} · {time(issued.expiresAt)} ·{" "}
            <bdi>{clock.resolvedOptions().timeZone}</bdi>
          </p>
          <button className={button} onClick={() => setIssued(null)}>
            {m.hide}
          </button>
        </div>
      )}
      {data && (
        <fieldset className="min-w-0 space-y-4" disabled={busy}>
          <div className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
            {panels.map(([id, Icon, count]) => (
              <button
                key={id}
                aria-pressed={panel === id}
                className="inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-lg px-2 py-2 text-sm aria-pressed:bg-card aria-pressed:font-medium aria-pressed:shadow-sm"
                onClick={() => selectPanel(id)}
              >
                <Icon size={16} aria-hidden />
                {m[id]}
                <span className="text-xs tabular-nums">{count}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {m.timeZone} · <bdi>{clock.resolvedOptions().timeZone}</bdi>
          </p>
          {panel !== "invites" && (
            <div className="flex flex-wrap gap-2">
              <label className="relative min-w-0 flex-1 basis-56">
                <Search
                  className="absolute start-3 top-3.5 text-muted-foreground"
                  size={16}
                  aria-hidden
                />
                <input
                  type="search"
                  aria-label={m.search}
                  placeholder={m.search}
                  className={field + " ps-9"}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    closeEdit();
                  }}
                />
              </label>
              {panel === "grants" && (
                <select
                  className={field + " sm:max-w-40"}
                  aria-label={m.filter}
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    closeEdit();
                  }}
                >
                  <option value="active">{m.active}</option>
                  <option value="revoked">{m.revoked}</option>
                  <option value="all">{m.all}</option>
                </select>
              )}
            </div>
          )}
          {panel === "grants" && (visible.length ? visible.map(grantRow) : <p>{m.noResults}</p>)}
          {panel === "history" &&
            (!history.length ? (
              <p>{query ? m.noResults : m.noHistory}</p>
            ) : (
              history.map((t) => (
                <article
                  key={t.request_id}
                  className="space-y-3 rounded-xl border bg-background p-4 text-sm [overflow-wrap:anywhere]"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <h5 className="font-semibold">
                      <bdi>
                        {t.worker_name ??
                          grants.find((g) => g.user_id === t.worker_id)?.display_name ??
                          t.worker_id}
                      </bdi>
                    </h5>
                    <p className="text-xs text-muted-foreground">
                      {m.when} · {time(t.occurred_at)}
                    </p>
                  </div>
                  <dl className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-lg bg-muted p-3">
                      <dt className="mb-1 text-xs">{m.from}</dt>
                      <dd>{title(t.source_department, t.source_role)}</dd>
                    </div>
                    <div className="rounded-lg bg-primary/10 p-3">
                      <dt className="mb-1 text-xs">{m.to}</dt>
                      <dd>{title(t.target_department, t.target_role)}</dd>
                    </div>
                  </dl>
                  <p>
                    {m.transferReason} · <bdi>{t.reason}</bdi>
                  </p>
                  <p>
                    {m.actor} · <bdi>{t.actor_name ?? t.actor_id}</bdi>
                  </p>
                  {expiry(t.access_ends_at)}
                </article>
              ))
            ))}
          {panel === "invites" && (
            <>
              <form className="grid min-w-0 gap-3 text-sm" onSubmit={issue}>
                <p>{m.inviteHint}</p>
                <label>
                  {m.department}
                  <select className={field} name="department" required defaultValue="">
                    <option value="" disabled>
                      —
                    </option>
                    {data.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {title(d.id, d.role)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {m.email}
                  <input className={field} name="email" type="email" required maxLength={254} />
                </label>
                <button
                  className={primary}
                  type="submit"
                  disabled={!!issued || !data.departments.length}
                >
                  {m.issue}
                </button>
              </form>
              <h4 className="font-medium">{m.recent}</h4>
              {!data.invites.length && <p>{m.noResults}</p>}
              {data.invites.map((x) => (
                <article
                  className="space-y-2 border-t pt-3 text-sm [overflow-wrap:anywhere]"
                  key={x.id}
                >
                  <p>
                    <bdi>{x.recipient_email}</bdi> · {m[x.status]}
                  </p>
                  <p>{title(x.department_id, x.assigned_role)}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.inviteExpiry} · {time(x.expires_at)}
                  </p>
                  {x.status === "pending" && (
                    <button className={button} onClick={() => revokeInvite(x.id)}>
                      {m.revokeInvite}
                    </button>
                  )}
                </article>
              ))}
            </>
          )}
          {(grants.length === 200 ||
            data.invites.length === 100 ||
            data.transfers?.length === 100) && (
            <p className="text-xs text-muted-foreground">{m.limited}</p>
          )}
        </fieldset>
      )}
    </section>
  );
}
