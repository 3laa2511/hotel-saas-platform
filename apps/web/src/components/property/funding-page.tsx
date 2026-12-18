import { Link } from "@tanstack/react-router";
import { useEffect, useState, useRef, type FormEvent } from "react";
import { WalletCards, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/providers/preferences-provider";
import { useWorkforceSession } from "@/providers/workforce-session-provider";
import { parseRequisitionPrice, requisitionPriceText } from "@/lib/requisition-draft";
import {
  fundingCommand,
  type FundingCenter,
  type FundingRegister,
  type FundingScope,
  type FundingWrite,
} from "@/lib/requisition-funding";
import { requestFunding } from "@/services/requisition-funding";

const panel =
  "min-w-0 space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-6 [overflow-wrap:anywhere]";
const field = "grid min-w-0 content-start gap-1.5 text-sm font-medium";
const control = "min-w-0 w-full rounded-lg border bg-background p-2 text-sm";
export function FundingLink({ token, className }: { token: string; className: string }) {
  const {
    t: { funding: m },
  } = usePreferences();
  const [visible, show] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    show(false);
    void requestFunding(token, { action: "scopes" }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && "scopes" in res) show(res.scopes.length > 0);
      })
      .catch(() => {
        if (!controller.signal.aborted) show(false);
      });
    return () => controller.abort();
  }, [token]);
  return visible ? (
    <Link className={className} to="/procurement" search={{ register: "budgets" }}>
      <WalletCards size={18} className="shrink-0 text-primary" />
      {m.title}
    </Link>
  ) : null;
}

export function FundingPage() {
  const {
    locale,
    t: { funding: m, purchasing: t },
    toggleLocale,
  } = usePreferences();
  const { token, setSession, setToken, setChoices, setManager, setSelected, setLanguageOverride } =
    useWorkforceSession();
  const [scopes, setScopes] = useState<FundingScope[] | null>(null);
  const [selected, select] = useState("");
  const [error, fail] = useState<"" | "expired" | "failed">("");
  const [revision, reload] = useState(0);
  const [busy, lock] = useState(false);
  const active = scopes?.find((x) => x.department_id === selected) ?? scopes?.[0];
  useEffect(() => {
    if (error !== "expired") return;
    setToken(null);
    setSession(null);
    setChoices(null);
    setManager(false);
    setSelected("");
    setLanguageOverride(null);
    setScopes(null);
  }, [error, setToken, setSession, setChoices, setManager, setSelected, setLanguageOverride]);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setScopes(null);
    fail("");
    void requestFunding(token, { action: "scopes" }, controller.signal)
      .then((v) => {
        if (!("scopes" in v)) throw Error("scope");
        if (!controller.signal.aborted) setScopes(v.scopes);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          fail(e instanceof Error && e.message === "401" ? "expired" : "failed");
      });
    return () => controller.abort();
  }, [token, revision]);
  return (
    <div
      className="mx-auto max-w-5xl space-y-5"
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-testid="funding-page"
    >
      <nav className="flex flex-wrap items-center justify-between gap-3">
        <Link
          className="text-sm font-medium text-primary underline underline-offset-4"
          to="/access"
        >
          {t.portal}
        </Link>
        <Button size="sm" variant="outline" onClick={toggleLocale}>
          {t.otherLanguage}
        </Button>
      </nav>
      <section className={panel}>
        <h1 className="flex items-center gap-3 text-2xl font-semibold">
          <WalletCards className="shrink-0 text-primary" />
          {m.title}
        </h1>
        <p className="text-sm text-muted-foreground">{token ? m.intro : t.login}</p>
        {error && <p role="alert">{error === "expired" ? t.expired : m.failed}</p>}
        {token && error === "failed" && (
          <Button onClick={() => reload((n) => n + 1)}>{t.refresh}</Button>
        )}
        {token &&
          !error &&
          (!scopes ? (
            <p role="status">{t.loading}</p>
          ) : !active ? (
            <p>{m.noAccess}</p>
          ) : (
            <label className={field}>
              {t.scope}
              <select
                className={control}
                disabled={busy}
                value={active.department_id}
                onChange={(e) => select(e.target.value)}
              >
                {scopes.map((x) => (
                  <option key={x.department_id} value={x.department_id}>
                    {[x.company_name, x.property_name, x.department_name, x.currency].join(" · ")}
                  </option>
                ))}
              </select>
            </label>
          ))}
        {scopes?.length === 500 && <p className="text-sm">{m.pageLimit}</p>}
      </section>
      {token && active && (
        <FundingDepartment
          key={active.department_id}
          scope={active}
          token={token}
          lock={lock}
          onExpire={() => fail("expired")}
        />
      )}
    </div>
  );
}
function FundingDepartment({
  scope,
  token,
  lock,
  onExpire,
}: {
  scope: FundingScope;
  token: string;
  lock: (v: boolean) => void;
  onExpire: () => void;
}) {
  const {
    locale,
    t: { funding: m, purchasing: t },
  } = usePreferences();
  const {
    company_id: companyId,
    property_id: propertyId,
    department_id: departmentId,
    currency,
  } = scope;
  const ids = { companyId, propertyId, departmentId };
  const [data, setData] = useState<FundingRegister | null>(null);
  const [revision, reload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState<"" | "invalid" | "conflict" | "failed" | "noAccess">("");
  const [saved, confirm] = useState(false);
  const [form, edit] = useState<{ center: FundingCenter | null; suspend: boolean } | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const retry = useRef<{ id: string; key: string } | null>(null);
  const inflight = useRef(false);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  }, [onExpire]);
  const fmt = new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en", {
    style: "currency",
    currency,
  });
  const digits = fmt.resolvedOptions().maximumFractionDigits ?? 2;
  const money = (minor: number) => fmt.format(minor / 10 ** digits);
  const reviewer = (id: string) =>
    data?.reviewers.find((x) => x.worker_id === id)?.display_name ??
    m.worker + " · " + id.slice(-8);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    fail("");
    void requestFunding(
      token,
      { action: "register", companyId, propertyId, departmentId },
      controller.signal,
    )
      .then((res) => {
        if (!("centers" in res) || res.currency !== currency) throw Error("scope");
        if (!controller.signal.aborted) setData(res);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e instanceof Error && e.message === "401") expire.current();
        else fail(e instanceof Error && e.message === "403" ? "noAccess" : "failed");
      });
    return () => controller.abort();
  }, [companyId, propertyId, departmentId, currency, token, revision]);
  async function write(cmd: FundingWrite) {
    if (inflight.current) return;
    if (!fundingCommand.safeParse(cmd).success) {
      fail("invalid");
      return;
    }
    const key = JSON.stringify({ ...cmd, requestId: null });
    if (retry.current?.key === key) cmd.requestId = retry.current.id;
    retry.current = { key, id: cmd.requestId };
    inflight.current = true;
    fail("");
    confirm(false);
    setBusy(true);
    lock(true);
    try {
      await requestFunding(token, cmd);
      retry.current = null;
      edit(null);
      setReasons({});
      confirm(true);
      reload((n) => n + 1);
    } catch (e) {
      if (e instanceof Error && e.message === "401") expire.current();
      else if (e instanceof Error && e.message === "403") {
        setData(null);
        edit(null);
        fail("noAccess");
      } else fail(e instanceof Error && e.message === "409" ? "conflict" : "failed");
    } finally {
      inflight.current = false;
      setBusy(false);
      lock(false);
    }
  }
  function propose(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form) return;
    const f = new FormData(e.currentTarget);
    const get = (key: string) => String(f.get(key) ?? "").trim();
    const common = { ...ids, reason: get("reason"), requestId: crypto.randomUUID() };
    if (form.suspend && form.center) {
      void write({
        ...common,
        action: "suspend",
        centerId: form.center.cost_center_id,
        version: form.center.policy_version,
      });
      return;
    }
    const ceilingMinor = parseRequisitionPrice(get("ceiling"), digits),
      perRequestMinor = parseRequisitionPrice(get("per"), digits);
    if (!ceilingMinor || !perRequestMinor || ceilingMinor < (form.center?.committed_minor ?? 0)) {
      fail("invalid");
      return;
    }
    void write({
      ...common,
      action: "propose",
      centerId: form.center?.cost_center_id ?? null,
      version: form.center?.policy_version ?? 0,
      terms: {
        name: get("name"),
        currency,
        reviewerId: get("reviewer"),
        validFrom: get("start"),
        validUntil: get("end"),
        ceilingMinor,
        perRequestMinor,
      },
    });
  }
  const current = form?.center;
  const pending = data?.proposals.filter((x) => x.status === "pending") ?? [];
  const history = data?.proposals.filter((x) => x.status !== "pending") ?? [];
  function proposal(x: FundingRegister["proposals"][number]) {
    return (
      <article key={x.id} className="min-w-0 space-y-2 border-t pt-4 text-sm">
        <div className="flex flex-wrap justify-between gap-2">
          <strong>
            {x.name} ·{" "}
            {x.action === "suspend" ? m.pauseLabel : x.expected ? m.updateLabel : m.createLabel}
          </strong>
          <bdi>{new Date(x.proposed_at).toLocaleDateString(locale)}</bdi>
        </div>
        <p>
          {m.limit} <bdi>{money(x.ceiling_minor)}</bdi> · {m.per}{" "}
          <bdi>{money(x.per_request_minor)}</bdi>
        </p>
        <p>
          {reviewer(x.reviewer_id)} ·{" "}
          <bdi>
            {x.valid_from} – {x.valid_until}
          </bdi>
        </p>
        <p>{x.reason}</p>
        {x.status !== "pending" && (
          <p>
            {x.status === "approved" ? m.approved : m.rejected} · {x.decision_reason}
          </p>
        )}
        {x.can_review && scope.can_review && (
          <>
            <label className={field}>
              {t.reason}
              <input
                required
                maxLength={500}
                disabled={busy || !!form}
                className={control}
                value={reasons[x.id] ?? ""}
                onChange={(e) => setReasons({ ...reasons, [x.id]: e.target.value })}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {(["approve", "reject"] as const).map((action) => (
                <Button
                  key={action}
                  size="sm"
                  variant={action === "approve" ? "default" : "outline"}
                  disabled={busy || !!form || !reasons[x.id]?.trim()}
                  onClick={() =>
                    void write({
                      ...ids,
                      action,
                      proposalId: x.id,
                      requestId: crypto.randomUUID(),
                      reason: reasons[x.id] ?? "",
                    })
                  }
                >
                  {m[action]}
                </Button>
              ))}
            </div>
          </>
        )}
      </article>
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {scope.can_propose && (
          <Button
            disabled={busy || !!form || !data?.reviewers.length}
            onClick={() => {
              confirm(false);
              edit({ center: null, suspend: false });
            }}
          >
            <Plus />
            {m.new}
          </Button>
        )}
        <Button
          variant="outline"
          disabled={busy || !!form}
          onClick={() => {
            confirm(false);
            reload((n) => n + 1);
          }}
        >
          <RefreshCw />
          {t.refresh}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/50 p-4 text-sm">
          {m[error]}
        </p>
      ) : !data ? (
        <p role="status">{t.loading}</p>
      ) : saved ? (
        <p role="status">{m.saved}</p>
      ) : null}
      {data && (
        <>
          {scope.can_propose && !data.reviewers.length && <p>{m.noMember}</p>}
          {form && (
            <form className={panel} onSubmit={propose}>
              <h2 className="text-lg font-semibold">
                {form.suspend ? m.pauseLabel : current ? m.updateLabel : m.new}
                {current ? " · " + current.name : ""}
              </h2>
              <fieldset className="grid min-w-0 gap-4 sm:grid-cols-2" disabled={busy}>
                {form.suspend ? (
                  <p className="text-sm sm:col-span-2">{m.pauseInfo}</p>
                ) : (
                  <>
                    <label className={field}>
                      {t.center}
                      <input
                        className={control}
                        name="name"
                        defaultValue={current?.name ?? ""}
                        maxLength={160}
                        required
                      />
                    </label>
                    <label className={field}>
                      {m.person}
                      <select
                        required
                        name="reviewer"
                        className={control}
                        defaultValue={current?.reviewer_id ?? ""}
                      >
                        <option value="">{t.select}</option>
                        {data.reviewers.map((r) => (
                          <option key={r.worker_id} value={r.worker_id}>
                            {reviewer(r.worker_id)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={field}>
                      {m.start}
                      <input
                        className={control}
                        name="start"
                        type="date"
                        required
                        defaultValue={current?.valid_from ?? ""}
                      />
                    </label>
                    <label className={field}>
                      {m.end}
                      <input
                        className={control}
                        name="end"
                        type="date"
                        required
                        defaultValue={current?.valid_until ?? ""}
                      />
                    </label>
                    <label className={field}>
                      {m.limit} ({currency})
                      <input
                        name="ceiling"
                        className={control}
                        dir="ltr"
                        inputMode="decimal"
                        maxLength={32}
                        required
                        defaultValue={
                          current ? requisitionPriceText(current.ceiling_minor, digits) : ""
                        }
                      />
                    </label>
                    <label className={field}>
                      {m.per} ({currency})
                      <input
                        name="per"
                        className={control}
                        dir="ltr"
                        inputMode="decimal"
                        maxLength={32}
                        required
                        defaultValue={
                          current ? requisitionPriceText(current.per_request_minor, digits) : ""
                        }
                      />
                    </label>
                  </>
                )}
                <label className={field + " sm:col-span-2"}>
                  {m.why}
                  <input className={control} name="reason" required maxLength={500} />
                </label>
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <Button type="submit">{m.submit}</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      edit(null);
                      fail("");
                    }}
                  >
                    {t.close}
                  </Button>
                </div>
              </fieldset>
            </form>
          )}
          <div className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
            <section className={panel}>
              <h2 className="text-lg font-semibold">
                {m.current} · {data.centers.length}
              </h2>
              {!data.centers.length && <p className="text-sm text-muted-foreground">{m.empty}</p>}
              {data.centers.map((x) => {
                const blocked =
                  busy || !!form || pending.some((p) => p.cost_center_id === x.cost_center_id);
                return (
                  <article className="space-y-3 border-t pt-4 text-sm" key={x.cost_center_id}>
                    <p className="font-semibold">
                      {x.name} · {t.version} {x.policy_version}{" "}
                      {x.suspended ? " · " + m.suspended : ""}
                    </p>
                    <p>
                      {reviewer(x.reviewer_id)} ·{" "}
                      <bdi>
                        {x.valid_from} – {x.valid_until}
                      </bdi>
                    </p>
                    <dl className="grid grid-cols-2 gap-3 rounded-xl bg-muted/50 p-3">
                      {(
                        [
                          [m.limit, x.ceiling_minor],
                          [m.per, x.per_request_minor],
                          [m.held, x.committed_minor],
                          [m.remaining, x.ceiling_minor - x.committed_minor],
                        ] as const
                      ).map(([key, n]) => (
                        <div key={key}>
                          <dt className="text-muted-foreground">{key}</dt>
                          <dd className="font-semibold tabular-nums">
                            <bdi>{money(n)}</bdi>
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {scope.can_propose && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={blocked || !data.reviewers.length}
                          onClick={() => {
                            confirm(false);
                            edit({ center: x, suspend: false });
                          }}
                        >
                          {x.suspended ? m.resume : m.edit}
                        </Button>
                        {!x.suspended && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={blocked}
                            onClick={() => {
                              confirm(false);
                              edit({ center: x, suspend: true });
                            }}
                          >
                            {m.pause}
                          </Button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
            <section className={panel}>
              <h2 className="text-lg font-semibold">
                {m.pending} · {pending.length}
              </h2>
              {pending.length ? (
                pending.map(proposal)
              ) : (
                <p className="text-sm text-muted-foreground">{m.empty}</p>
              )}
            </section>
          </div>
          <details className={panel}>
            <summary className="cursor-pointer font-medium">
              {m.history} · {history.length}
            </summary>
            {history.map(proposal)}
          </details>
          {(data.centers.length === 200 ||
            data.proposals.length === 200 ||
            data.reviewers.length === 500) && <p className="text-sm">{m.pageLimit}</p>}
        </>
      )}
    </>
  );
}
