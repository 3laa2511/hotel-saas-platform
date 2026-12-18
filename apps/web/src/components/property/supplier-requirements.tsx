import { useState, useRef, useEffect, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import {
  documentKinds,
  requirements,
  type SupplierRequirement,
  type RequirementCommand,
} from "@/lib/supplier-commercial";
import { WorkspaceError, supplierRequirements } from "@/services/live-workspace";

type Write = Exclude<RequirementCommand, { action: "requirementsList" }>;
const label = "grid min-w-0 gap-1 text-sm font-medium";
export function SupplierRequirements({
  token,
  companyId,
  propertyId,
  items,
  onLoad,
  onExpire,
  onChanged,
}: {
  token: string;
  companyId: string;
  propertyId: string;
  items: SupplierRequirement[];
  onLoad: (v: SupplierRequirement[]) => void;
  onExpire: () => void;
  onChanged: () => void;
}) {
  const {
    t: { supplierRules: m, supplierCommerce: s, workspacePortal: w },
  } = usePreferences();
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  const [message, notify] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const retry = useRef<{ key: string; id: string } | null>(null);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  }, [onExpire]);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    onLoad([]);
    void supplierRequirements(
      token,
      { companyId, propertyId, action: "requirementsList" },
      controller.signal,
    )
      .then((response) => {
        if (!controller.signal.aborted && "items" in response) onLoad(response.items);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error instanceof WorkspaceError && error.code === "expired") expire.current();
        else notify(m.failed);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [companyId, propertyId, m.failed, onLoad, token, revision]);
  async function write(cmd: Write, form?: HTMLFormElement) {
    if (busy) return;
    const key = JSON.stringify({ ...cmd, requestId: null });
    if (retry.current?.key === key) cmd.requestId = retry.current.id;
    retry.current = { key, id: cmd.requestId };
    setBusy(true);
    notify("");
    try {
      await supplierRequirements(token, cmd);
      retry.current = null;
      form?.reset();
      setReasons({});
      notify(m.saved);
      refresh((n) => n + 1);
      onChanged();
    } catch (error) {
      if (error instanceof WorkspaceError && error.code === "expired") onExpire();
      else notify(m.failed);
      setBusy(false);
    }
  }
  function propose(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const parsed = requirements.safeParse({
      country: String(f.get("country")).trim().toUpperCase(),
      taxRequired: f.has("taxRequired"),
      documents: f.getAll("documents"),
    });
    const reason = String(f.get("reason") ?? "").trim();
    if (!parsed.success || !reason) {
      notify(m.invalid);
      return;
    }
    const target = items.find((x) => x.country === parsed.data.country && x.status === "active");
    if (items.some((x) => x.country === parsed.data.country && x.status === "pending")) {
      notify(m.pendingExists);
      return;
    }
    void write(
      {
        companyId,
        propertyId,
        action: "requirementsPropose",
        requestId: crypto.randomUUID(),
        reason,
        policyId: target?.id ?? null,
        rules: parsed.data,
      },
      e.currentTarget,
    );
  }
  return (
    <details
      className="min-w-0 space-y-3 rounded-xl border bg-card p-4"
      data-testid="supplier-requirements"
    >
      <summary className="cursor-pointer font-semibold">
        {m.title} · {items.length}
      </summary>
      <p className="text-sm text-muted-foreground">{m.note}</p>
      <Button
        disabled={busy}
        size="sm"
        variant="outline"
        onClick={() => {
          notify("");
          refresh((n) => n + 1);
        }}
      >
        {s.loadRefresh}
      </Button>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      {items.map((x) => (
        <div
          className="space-y-2 rounded-lg bg-muted/40 p-3 text-sm [overflow-wrap:anywhere]"
          key={x.id}
        >
          <p className="font-semibold">
            <bdi>{x.country}</bdi> · {w.version} {x.version} ·{" "}
            {x.status === "active" ? m.active : s.pendingReview}
          </p>
          <p>
            {x.rules.taxRequired ? m.tax : s.taxReferenceOptional} ·{" "}
            {x.rules.documents.map((k) => s[k]).join(" · ")}
          </p>
          <p>{x.proposal_reason}</p>
          {x.decision_reason && <p>{x.decision_reason}</p>}
          {x.can_review && (
            <>
              <label className={label}>
                {s.decisionReason}
                <Input
                  maxLength={500}
                  disabled={busy}
                  value={reasons[x.id] ?? ""}
                  onChange={(e) => setReasons({ ...reasons, [x.id]: e.target.value })}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                {(["requirementsApprove", "requirementsReject"] as const).map((action) => (
                  <Button
                    key={action}
                    disabled={busy || !reasons[x.id]?.trim()}
                    size="sm"
                    variant={action === "requirementsApprove" ? "default" : "outline"}
                    onClick={() =>
                      void write({
                        companyId,
                        propertyId,
                        requestId: crypto.randomUUID(),
                        policyId: x.id,
                        reason: reasons[x.id] ?? "",
                        action,
                      })
                    }
                  >
                    {action === "requirementsApprove" ? m.activate : m.reject}
                  </Button>
                ))}
              </div>
            </>
          )}
        </div>
      ))}
      <form onSubmit={propose}>
        <fieldset disabled={busy} className="grid min-w-0 gap-3 border-t pt-3 sm:grid-cols-2">
          <label className={label}>
            {m.countryCode}
            <Input
              dir="ltr"
              className="uppercase"
              name="country"
              required
              maxLength={2}
              pattern="[A-Za-z]{2}"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="taxRequired" />
            {m.tax}
          </label>
          <fieldset className="flex flex-wrap gap-3 text-sm sm:col-span-2">
            <legend className="mb-2 font-medium">{m.required}</legend>
            {documentKinds.map((k) => (
              <label key={k} className="flex items-center gap-2">
                <input type="checkbox" name="documents" value={k} />
                {s[k]}
              </label>
            ))}
          </fieldset>
          <label className={label}>
            {m.why}
            <Input dir="auto" maxLength={500} required name="reason" />
          </label>
          <Button type="submit" className="self-end justify-self-start">
            {m.propose}
          </Button>
        </fieldset>
      </form>
    </details>
  );
}
