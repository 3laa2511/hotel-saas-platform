import { z } from "zod";

export const operationsCommand = z.strictObject({
  action: z.literal("operationsAccess"),
  companyId: z.string().uuid(),
  propertyId: z.string().uuid(),
});

export const operationsCapabilities = z.strictObject({
  companyId: z.string().uuid(),
  propertyId: z.string().uuid(),
  cleaning: z.boolean(),
  cleaningManager: z.boolean(),
  maintenanceManager: z.boolean(),
  technician: z.boolean(),
  frontDesk: z.boolean(),
  groups: z.boolean().optional(),
  receivables: z.boolean().optional(),
  offers: z.boolean().optional(),
  workforceManager: z.boolean(),
  workforceSelf: z.boolean(),
}).refine((value) => !value.cleaningManager || value.cleaning);

export type OperationsCapabilities = z.infer<typeof operationsCapabilities>;
