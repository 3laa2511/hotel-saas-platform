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
    profile: commercialProfile,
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
