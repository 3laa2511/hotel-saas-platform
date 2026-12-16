import { z } from "zod";

const uuid = z.string().uuid();
const instant = z.string().datetime({ offset: true });
const label = z.string().max(160).nullable();
export const ordinaryStaffRole = z.enum([
  "frontDesk",
  "housekeeping",
  "foodBeverageStaff",
  "guestRelations",
]);

export const issuedInvite = z.object({
  invitationId: uuid,
  token: z.string().regex(/^[0-9a-f]{64}$/),
  expiresAt: instant,
});

// The same contract is parsed on both sides. Never pass an invitation secret
// through the catalog; only the issue response may carry a one-time code.
export const accessCatalogResponse = z
  .object({
    timeZone: z.string().min(1).max(100).optional(),
    departments: z
      .array(
        z.object({
          id: uuid,
          name: z.string().max(200),
          code: z.string().max(50),
          role: ordinaryStaffRole,
        }),
      )
      .max(100),
    invites: z
      .array(
        z.object({
          id: uuid,
          department_id: uuid,
          recipient_email: z.string().max(254),
          assigned_role: ordinaryStaffRole,
          issued_at: instant,
          expires_at: instant,
          status: z.enum(["pending", "accepted", "revoked", "expired"]),
        }),
      )
      .max(100),
    grants: z
      .array(
        z.object({
          user_id: uuid,
          department_id: uuid,
          role: ordinaryStaffRole,
          display_name: label,
          revoked_at: instant.nullable(),
          starts_at: instant.optional(),
          ends_at: instant.nullable().optional(),
        }),
      )
      .max(200),
    transfers: z
      .array(
        z
          .object({
            request_id: uuid,
            worker_id: uuid,
            worker_name: label.optional(),
            source_department: uuid,
            source_role: ordinaryStaffRole,
            target_department: uuid,
            target_role: ordinaryStaffRole,
            actor_id: uuid,
            actor_name: label.optional(),
            reason: z.string().trim().min(1).max(500),
            occurred_at: instant,
            access_ends_at: instant.nullable().optional(),
          })
          .refine(
            (row) =>
              row.source_department !== row.target_department && row.worker_id !== row.actor_id,
          ),
      )
      .max(100)
      .optional(),
  })
  .refine(
    ({ departments, grants, invites, transfers = [] }) =>
      new Set(departments.map((row) => row.id)).size === departments.length &&
      new Set(grants.map((row) => [row.user_id, row.department_id, row.role].join(":"))).size ===
        grants.length &&
      new Set(invites.map((row) => row.id)).size === invites.length &&
      new Set(transfers.map((row) => row.request_id)).size === transfers.length,
  );
export type AccessCatalog = z.infer<typeof accessCatalogResponse>;
export type StaffGrant = AccessCatalog["grants"][number];
