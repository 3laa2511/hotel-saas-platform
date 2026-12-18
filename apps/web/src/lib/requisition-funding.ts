import { z } from "zod";
const id = z.string().uuid(),
  day = z.iso.date(),
  instant = z.string().datetime({ offset: true });
const label = (size: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(size)
    .refine((value) => ![...value].some((x) => x.charCodeAt(0) < 32 || x.charCodeAt(0) === 127));
const currency = z.string().regex(/^[A-Z]{3}$/);
const amount = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const version = z.number().int().nonnegative().max(2147483646);
const scope = { companyId: id, propertyId: id, departmentId: id };
const write = { ...scope, requestId: id, reason: label(500) };
export const fundingTerms = z
  .strictObject({
    name: label(160),
    currency,
    validFrom: day,
    validUntil: day,
    ceilingMinor: amount,
    perRequestMinor: amount,
    reviewerId: id,
  })
  .refine((v) => v.validFrom <= v.validUntil && v.perRequestMinor <= v.ceilingMinor);
export const fundingCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("scopes") }),
  z.strictObject({ ...scope, action: z.literal("register") }),
  z
    .strictObject({
      ...write,
      action: z.literal("propose"),
      centerId: id.nullable(),
      version,
      terms: fundingTerms,
    })
    .refine((x) => (x.version === 0) === (x.centerId === null)),
  z.strictObject({ ...write, action: z.literal("suspend"), centerId: id, version: version.min(1) }),
  z.strictObject({ ...write, action: z.enum(["approve", "reject"]), proposalId: id }),
]);
const terms = {
  cost_center_id: id,
  name: label(160),
  currency,
  valid_from: day,
  valid_until: day,
  ceiling_minor: amount,
  per_request_minor: amount,
  reviewer_id: id,
};
export const fundingScopes = z.strictObject({
  scopes: z
    .array(
      z
        .strictObject({
          company_id: id,
          property_id: id,
          department_id: id,
          company_name: label(200),
          property_name: label(200),
          department_name: label(200),
          currency,
          can_propose: z.boolean(),
          can_review: z.boolean(),
        })
        .refine((x) => x.can_propose || x.can_review),
    )
    .max(500)
    .refine((xs) => new Set(xs.map((x) => x.department_id)).size === xs.length),
});
export const fundingRegister = z
  .strictObject({
    ...scope,
    currency,
    reviewers: z
      .array(z.strictObject({ worker_id: id, display_name: label(160).nullable() }))
      .max(500),
    centers: z
      .array(
        z
          .strictObject({
            ...terms,
            policy_version: version.min(1),
            committed_minor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
            suspended: z.boolean(),
          })
          .refine((x) => x.committed_minor <= x.ceiling_minor),
      )
      .max(200),
    proposals: z
      .array(
        z
          .strictObject({
            ...terms,
            id,
            action: z.enum(["set", "suspend"]),
            expected: version,
            status: z.enum(["pending", "approved", "rejected"]),
            reason: label(500),
            decision_reason: label(500).nullable(),
            proposed_at: instant,
            decided_at: instant.nullable(),
            can_review: z.boolean(),
          })
          .refine((x) =>
            x.status === "pending"
              ? !x.decided_at && !x.decision_reason
              : !!x.decided_at && !!x.decision_reason && !x.can_review,
          ),
      )
      .max(200),
  })
  .refine(
    (v) =>
      [...v.centers, ...v.proposals].every(
        (x) =>
          x.currency === v.currency &&
          x.valid_from <= x.valid_until &&
          x.per_request_minor <= x.ceiling_minor,
      ) &&
      new Set(v.centers.map((x) => x.cost_center_id)).size === v.centers.length &&
      new Set(v.proposals.map((x) => x.id)).size === v.proposals.length &&
      new Set(v.reviewers.map((x) => x.worker_id)).size === v.reviewers.length,
  );
const receipt = z.strictObject({ id, requestId: id });
export type FundingCommand = z.infer<typeof fundingCommand>;
export type FundingScope = z.infer<typeof fundingScopes>["scopes"][number];
export type FundingRegister = z.infer<typeof fundingRegister>;
export type FundingCenter = FundingRegister["centers"][number];
export type FundingWrite = Exclude<FundingCommand, { action: "scopes" | "register" }>;
export function validateFunding(raw: unknown, cmd: FundingCommand) {
  if (cmd.action === "scopes") return fundingScopes.parse(raw);
  if (cmd.action === "register") {
    const v = fundingRegister.parse(raw);
    if (
      v.companyId !== cmd.companyId ||
      v.propertyId !== cmd.propertyId ||
      v.departmentId !== cmd.departmentId
    )
      throw Error("funding_scope");
    return v;
  }
  const v = receipt.parse(raw);
  if (v.requestId !== cmd.requestId || ("proposalId" in cmd && v.id !== cmd.proposalId))
    throw Error("funding_receipt");
  return v;
}
