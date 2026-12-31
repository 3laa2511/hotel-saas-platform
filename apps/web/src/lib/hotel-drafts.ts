import { z } from "zod";
import { tabId } from "@/services/portal-session";
import type { DistributionDraft } from "./smart-hotel-builder";
import { floorDraftEntry } from "./floor-draft-contract";
const saved = z.record(z.string(), z.record(z.string(), floorDraftEntry));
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

export function renameSavedFloor(
  key: string | undefined,
  buildingId: string,
  oldFloor: string,
  newFloor: string,
) {
  const drafts = readHotelDraft(key);
  const oldKey = JSON.stringify([buildingId, oldFloor]),
    newKey = JSON.stringify([buildingId, newFloor]);
  if (!drafts[oldKey] || drafts[newKey]) return;
  drafts[newKey] = drafts[oldKey];
  delete drafts[oldKey];
  writeHotelDraft(key, drafts);
}
