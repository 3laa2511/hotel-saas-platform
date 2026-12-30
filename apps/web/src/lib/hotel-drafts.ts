import { z } from "zod";
import { tabId } from "@/services/portal-session";
import type { DistributionDraft } from "./smart-hotel-builder";
const draft = z.strictObject({
  typeId: z.string().uuid(),
  raw: z.string().max(32000),
  capacity: z.number().int().min(0).max(1000),
  beds: z.number().int().min(0).max(1000),
  kind: z.enum(["room", "suite", "apartment", "chalet"]),
  wing: z.string().max(64),
  amenities: z.string().max(500),
});
const saved = z.record(z.string(), z.record(z.string(), draft));
export type FloorDrafts = Record<string, Record<string, DistributionDraft>>;
export const draftPrefix = "hotel.builder.draft.";
export function hotelDraftKey(scope: {
  companyId: string;
  propertyId: string;
}): string | undefined {
  const tab = tabId();
  return tab ? draftPrefix + tab + "." + scope.companyId + "." + scope.propertyId : undefined;
}
export function readHotelDraft(key?: string): FloorDrafts {
  if (!key) return {};
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw || raw.length > 100000) return {};
    const value = saved.safeParse(JSON.parse(raw));
    return value.success ? value.data : {};
  } catch {
    return {};
  }
}
export function writeHotelDraft(key: string | undefined, value: FloorDrafts): boolean {
  if (!key) return false;
  try {
    const raw = JSON.stringify(value);
    if (raw.length > 100000) return false;
    sessionStorage.setItem(key, raw);
    return true;
  } catch {
    return false;
  }
}
export function clearSavedFloor(key: string | undefined, buildingId: string, floor: string) {
  if (!key) return;
  const drafts = readHotelDraft(key);
  delete drafts[JSON.stringify([buildingId, floor])];
  writeHotelDraft(key, drafts);
}
