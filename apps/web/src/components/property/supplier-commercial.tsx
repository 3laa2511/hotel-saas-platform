import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePreferences } from "@/providers/preferences-provider";
import {
  documentKinds,
  type SupplierRequirement,
  type CommercialCommand,
  type CommercialResult,
  type CommercialProfile,
} from "@/lib/supplier-commercial";
import { supplierCommercial, selection, WorkspaceError } from "@/services/live-workspace";
import type { Hotel } from "@/lib/live-workspace";

const empty: CommercialProfile = {
  registration: "",
  tax: "",
  address: "",
  email: "",
  phone: "",
  terms: "",
  currency: "SAR",
  documents: [{ kind: "licence", reference: "", expires: "" }],
};
export function SupplierCommercial({
  token,
  hotel,
  itemId,
  onExpire,
  onChanged,
  rules,
}: {
  token: string;
  hotel: Hotel;
  itemId: string;
  onExpire: () => void;
  onChanged: () => void;
  rules: SupplierRequirement[];
}) {
  const {
    t: { supplierCommerce: m, supplierRules: r },
  } = usePreferences();

  const [result, setResult] = useState<CommercialResult | null>(null);
  const [draft, setDraft] = useState<CommercialProfile>(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const retry = useRef<{ signature: string; id: string } | null>(null);
  const scope = { ...selection(hotel), itemId };
  async function run(action: CommercialCommand["action"]) {
    if (busy || (action !== "commercialRead" && !result)) return;
    setBusy(true);
    setError("");
    try {
      let command: CommercialCommand;
      if (action === "commercialRead") command = { ...scope, action };
      else {
        const common = { ...scope, version: result!.version, reason: reason.trim() };
        const signature = JSON.stringify({
          ...common,
          action,
          ...(action === "commercialSubmit" ? { profile: draft } : {}),
        });
        if (retry.current?.signature !== signature)
          retry.current = { signature, id: crypto.randomUUID() };
        const args = { ...common, requestId: retry.current.id };
        if (action === "commercialSubmit") {
          if (!complete || !rule) throw new WorkspaceError("invalid");
          command = {
            ...args,
            action,
            profile: { ...draft, country: rule.country, policyId: rule.id },
          };
        } else command = { ...args, action };
      }
      const next = await supplierCommercial(token, command);
      setResult(next);
      setDraft(next.profile ?? empty);
      setReason("");
      retry.current = null;
      if (action !== "commercialRead") onChanged();
    } catch (e) {
      if (e instanceof WorkspaceError && e.code === "expired") onExpire();
      else {
        if (e instanceof WorkspaceError && e.code === "denied") setResult(null);
        setError(m.requestFailedRefreshBeforeChanging);
      }
    } finally {
      setBusy(false);
    }
  }
  const labels = {
    registration: m.commercialRegistration,
    tax: m.taxReferenceOptional,
    address: m.businessAddress,
    email: m.email,
    phone: m.phone,
    terms: m.paymentTerms,
    currency: m.currencyCode,
  };
  const statuses = {
    missing: m.missing,
    pending: m.pendingReview,
    approved: m.approved,
    returned: m.returned,
  };
  const kinds = {
    contract: m.contract,
    licence: m.licence,
    insurance: m.insurance,
    certificate: m.certificate,
    other: m.other,
  };
  const active = rules.filter((x) => x.status === "active");
  const rule = active.find((x) => x.id === draft.policyId && x.country === draft.country);
  const complete =
    !!rule &&
    (!rule.rules.taxRequired || !!draft.tax.trim()) &&
    rule.rules.documents.every((kind) => draft.documents.some((x) => x.kind === kind));
  const editable = result && result.status !== "pending";
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void run("commercialSubmit");
  }
  return (
    <section className="space-y-3 border-t pt-3 text-sm" data-testid="supplier-commercial">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-semibold">{m.commercialQualification}</h4>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => void run("commercialRead")}
        >
          {m.loadRefresh}
        </Button>
      </div>
      <p>{m.intakeVerificationAloneDoesNot}</p>
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <p role="status">
            {statuses[result.status]} ·{" "}
            {result.eligible ? m.eligibleForThisHotel : m.notEligibleForThisHotel}
          </p>
          <form className="space-y-3" onSubmit={submit}>
            <fieldset disabled={busy || !editable} className="grid min-w-0 gap-2 sm:grid-cols-2">
              <label className="grid min-w-0 gap-1 sm:col-span-2">
                {r.country}
                <select
                  className="rounded-lg border bg-background p-2"
                  required
                  value={rule?.id ?? ""}
                  onChange={(e) => {
                    const next = active.find((x) => x.id === e.target.value);
                    if (next) setDraft({ ...draft, country: next.country, policyId: next.id });
                  }}
                >
                  <option value="" disabled>
                    {r.choose}
                  </option>
                  {active.map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.country} · {x.version}
                    </option>
                  ))}
                </select>
              </label>
              <p className="sm:col-span-2">
                {!active.length
                  ? r.missing
                  : rule
                    ? r.required + " · " + rule.rules.documents.map((k) => kinds[k]).join(" · ")
                    : result.profile
                      ? r.stale
                      : r.choose}
              </p>
              {Object.entries(labels).map(([key, label]) => {
                const field = key as keyof typeof labels;
                return (
                  <label key={key} className="grid min-w-0 gap-1">
                    {field === "tax" && rule?.rules.taxRequired ? r.tax : label}
                    <Input
                      dir="auto"
                      required={field !== "tax" || !!rule?.rules.taxRequired}
                      type={field === "email" ? "email" : "text"}
                      maxLength={
                        field === "currency"
                          ? 3
                          : field === "address" || field === "terms"
                            ? 500
                            : 160
                      }
                      value={draft[field]}
                      onChange={(e) => setDraft((old) => ({ ...old, [field]: e.target.value }))}
                    />
                  </label>
                );
              })}
            </fieldset>
            <fieldset disabled={busy || !editable} className="space-y-2">
              <legend>{m.documentMetadataOnly}</legend>
              {draft.documents.map((doc, index) => (
                <div key={index} className="grid min-w-0 gap-2 rounded border p-2 sm:grid-cols-2">
                  <label className="grid gap-1">
                    {m.type}
                    <select
                      className="rounded border bg-background p-2"
                      value={doc.kind}
                      onChange={(e) =>
                        setDraft((old) => ({
                          ...old,
                          documents: old.documents.map((d, i) =>
                            i === index ? { ...d, kind: e.target.value as typeof doc.kind } : d,
                          ),
                        }))
                      }
                    >
                      {documentKinds.map((kind) => (
                        <option key={kind} value={kind}>
                          {kinds[kind]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1">
                    {m.referenceNotAUrl}
                    <Input
                      required
                      maxLength={160}
                      dir="auto"
                      value={doc.reference}
                      onChange={(e) =>
                        setDraft((old) => ({
                          ...old,
                          documents: old.documents.map((d, i) =>
                            i === index ? { ...d, reference: e.target.value } : d,
                          ),
                        }))
                      }
                    />
                  </label>
                  <label className="grid gap-1">
                    {m.expiry}
                    <Input
                      required
                      type="date"
                      value={doc.expires}
                      onChange={(e) =>
                        setDraft((old) => ({
                          ...old,
                          documents: old.documents.map((d, i) =>
                            i === index ? { ...d, expires: e.target.value } : d,
                          ),
                        }))
                      }
                    />
                  </label>
                  {editable && draft.documents.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setDraft((old) => ({
                          ...old,
                          documents: old.documents.filter((_, i) => i !== index),
                        }))
                      }
                    >
                      {m.remove}
                    </Button>
                  )}
                </div>
              ))}
              {editable && draft.documents.length < 10 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setDraft((old) => ({
                      ...old,
                      documents: [
                        ...old.documents,
                        { kind: "contract", reference: "", expires: "" },
                      ],
                    }))
                  }
                >
                  {m.addDocument}
                </Button>
              )}
            </fieldset>
            {(editable || result.canReview) && (
              <label className="grid gap-1">
                {m.decisionReason}
                <Input
                  required
                  dir="auto"
                  maxLength={500}
                  disabled={busy}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
            )}
            {editable && rule && !complete && <p>{r.incomplete}</p>}
            {editable && (
              <Button type="submit" disabled={busy || !reason.trim() || !complete}>
                {m.submitForIndependentReview}
              </Button>
            )}
            {result.canReview && (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={busy || !reason.trim() || !complete}
                  onClick={() => void run("commercialApprove")}
                >
                  {m.approve}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy || !reason.trim()}
                  onClick={() => void run("commercialReturn")}
                >
                  {m.return}
                </Button>
              </div>
            )}
          </form>
          <details>
            <summary>{m.latestCommercialAuditEvents}</summary>
            {result.history.map((event) => (
              <p key={event.version} className="break-all py-1">
                <bdi>
                  {event.version} ·{" "}
                  {event.operation === "submit"
                    ? m.submitted
                    : event.operation === "approve"
                      ? m.approvedLabel
                      : m.returnedLabel}{" "}
                  · {event.actor_id} · {event.occurred_at} · {event.reason}
                </bdi>
              </p>
            ))}
          </details>
        </>
      )}
    </section>
  );
}
