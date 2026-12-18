import { z } from "zod";

const id = z.string().uuid();
const clean = (max: number, min = 1) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((s) => !Array.from(s).some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127));
export const documentKinds = ["contract", "licence", "insurance", "certificate", "other"] as const;
export const commercialProfile = z.strictObject({
  country: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
  policyId: id.optional(),
  registration: clean(160),
  tax: clean(160, 0),
  address: clean(500),
  email: clean(160).pipe(z.email()),
  phone: clean(160),
  terms: clean(500),
  currency: z.string().regex(/^[A-Z]{3}$/),
  documents: z
    .array(
      z.strictObject({
        kind: z.enum(documentKinds),
        reference: clean(160).refine(
          (s) => !s.includes("/") && !s.includes("\\") && !/^[a-z][a-z0-9+.-]*:/i.test(s),
        ),
        expires: z.iso.date(),
      }),
    )
    .min(1)
    .max(10),
});
const scope = { companyId: id, propertyId: id, itemId: id };
const mutation = {
  ...scope,
  requestId: id,
  version: z.number().int().min(0).max(2147483646),
  reason: clean(500),
};
export const commercialCommand = z.discriminatedUnion("action", [
  z.strictObject({ ...scope, action: z.literal("commercialRead") }),
  z.strictObject({
    ...mutation,
    action: z.literal("commercialSubmit"),
    profile: commercialProfile.required({ country: true, policyId: true }),
  }),
  z.strictObject({ ...mutation, action: z.literal("commercialApprove") }),
  z.strictObject({ ...mutation, action: z.literal("commercialReturn") }),
]);
export const commercialResult = z
  .strictObject({
    ...scope,
    version: z.number().int().nonnegative(),
    status: z.enum(["missing", "pending", "approved", "returned"]),
    eligible: z.boolean(),
    canReview: z.boolean(),
    profile: commercialProfile.nullable(),
    history: z
      .array(
        z.strictObject({
          version: z.number().int().positive(),
          operation: z.enum(["submit", "approve", "return"]),
          actor_id: id,
          reason: clean(500),
          occurred_at: z.string().datetime({ offset: true }),
          payload: commercialProfile.nullable(),
        }),
      )
      .max(20),
  })
  .refine(
    (v) =>
      (v.status === "missing"
        ? v.version === 0 && v.profile === null
        : v.version > 0 && v.profile !== null) &&
      (!v.eligible || v.status === "approved") &&
      (!v.canReview || v.status === "pending") &&
      v.history.length === Math.min(v.version, 20) &&
      v.history.every((event, i) => event.version === v.version - i),
  );
export type CommercialCommand = z.infer<typeof commercialCommand>;
export type CommercialResult = z.infer<typeof commercialResult>;
export type CommercialProfile = z.infer<typeof commercialProfile>;

export function validateCommercial(raw: unknown, command: CommercialCommand) {
  const result = commercialResult.parse(raw);
  if (
    result.companyId !== command.companyId ||
    result.propertyId !== command.propertyId ||
    result.itemId !== command.itemId
  )
    throw Error("commercial_scope");
  return result;
}

const policyScope = { companyId: id, propertyId: id };
const policyChange = { ...policyScope, requestId: id, reason: clean(500) };
const country = z.string().regex(/^[A-Z]{2}$/);
export const requirements = z.strictObject({
  country,
  taxRequired: z.boolean(),
  documents: z
    .array(z.enum(documentKinds))
    .min(1)
    .max(5)
    .refine((xs) => new Set(xs).size === xs.length),
});
export const requirementCommand = z.discriminatedUnion("action", [
  z.strictObject({ ...policyScope, action: z.literal("requirementsList") }),
  z.strictObject({
    ...policyChange,
    action: z.literal("requirementsPropose"),
    policyId: id.nullable(),
    rules: requirements,
  }),
  z.strictObject({
    ...policyChange,
    action: z.enum(["requirementsApprove", "requirementsReject"]),
    policyId: id,
  }),
]);
export type RequirementCommand = z.infer<typeof requirementCommand>;
export const requirementList = z.strictObject({
  ...policyScope,
  items: z
    .array(
      z
        .strictObject({
          id,
          country,
          version: z.number().int().positive(),
          status: z.enum(["active", "pending"]),
          rules: requirements,
          proposal_reason: clean(500),
          decision_reason: clean(500).nullable(),
          proposed_at: z.string().datetime({ offset: true }),
          decided_at: z.string().datetime({ offset: true }).nullable(),
          can_review: z.boolean(),
        })
        .refine(
          (x) =>
            x.rules.country === x.country &&
            (x.status === "pending"
              ? !x.decided_at && !x.decision_reason
              : !!x.decided_at && !!x.decision_reason && !x.can_review),
        ),
    )
    .max(1352)
    .refine(
      (xs) =>
        new Set(xs.map((x) => x.country + x.status)).size === xs.length &&
        new Set(xs.map((x) => x.id)).size === xs.length,
    ),
});
export type SupplierRequirement = z.infer<typeof requirementList>["items"][number];
export function checkRequirementReply(raw: unknown, cmd: RequirementCommand) {
  if (cmd.action === "requirementsList") {
    const response = requirementList.parse(raw);
    if (response.companyId !== cmd.companyId || response.propertyId !== cmd.propertyId)
      throw Error("scope");
    return response;
  }
  const receipt = z.strictObject({ id, requestId: id }).parse(raw);
  if (
    receipt.requestId !== cmd.requestId ||
    (cmd.action !== "requirementsPropose" && receipt.id !== cmd.policyId)
  )
    throw Error("receipt");
  return receipt;
}
