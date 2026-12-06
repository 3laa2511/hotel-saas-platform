export type IntegrationCategory = "payment" | "email_sms" | "pos" | "door_access" | "channel_manager" | "accounting" | "identity" | "ai_provider";
export type IntegrationScope = "company" | "property";
export interface IntegrationDraft {
  id: string; category: IntegrationCategory; providerName: string; scope: IntegrationScope;
  propertyId?: string; endpointUrl: string; owner: string; status: "draft_not_connected"; createdAt: string;
}
export type IntegrationDraftError = "provider_required" | "owner_required" | "endpoint_invalid" | "property_scope_required" | "duplicate_integration" | "timestamp_invalid";
export function buildIntegrationDraft(input: {
  id: string; category: IntegrationCategory; providerName: string; scope: IntegrationScope;
  propertyId?: string; endpointUrl: string; owner: string; createdAt: string;
  existing?: readonly IntegrationDraft[];
}): IntegrationDraft | IntegrationDraftError {
  if (!input.providerName.trim()) return "provider_required";
  if (!input.owner.trim()) return "owner_required";
  if (input.scope === "property" && !input.propertyId?.trim()) return "property_scope_required";
  let url: URL;
  try { url = new URL(input.endpointUrl); } catch { return "endpoint_invalid"; }
  if (url.protocol !== "https:" || url.username || url.password || !url.hostname || url.search || url.hash) return "endpoint_invalid";
  if (!Number.isFinite(Date.parse(input.createdAt))) return "timestamp_invalid";
  const scopeKey = input.scope === "property" ? input.propertyId : "company";
  if ((input.existing ?? []).some((item) => item.category === input.category && item.providerName.trim().toLocaleLowerCase() === input.providerName.trim().toLocaleLowerCase()
    && (item.scope === "property" ? item.propertyId : "company") === scopeKey)) return "duplicate_integration";
  return {
    id: input.id, category: input.category, providerName: input.providerName.trim(), scope: input.scope,
    ...(input.scope === "property" && input.propertyId ? { propertyId: input.propertyId } : {}),
    endpointUrl: url.toString(), owner: input.owner.trim(), status: "draft_not_connected", createdAt: input.createdAt,
  };
}
