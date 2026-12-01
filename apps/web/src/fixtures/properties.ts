import type { Property } from "@/types";
import { createSamplePortfolio } from "@/fixtures/property-portfolio";

export const DEMO_PILOT_PROPERTY_ID = "demo-pilot-property";

export function hasOperationalPreview(propertyId: string): boolean {
  return propertyId === DEMO_PILOT_PROPERTY_ID;
}

export const demoProperties: Property[] = createSamplePortfolio().map((item) => ({
  id: item.id,
  code: item.code,
  name: item.name,
  location: item.city,
  totalRooms: item.rooms,
  currency: item.currency,
  timeZone: item.timeZone,
  accommodationType: item.accommodationType,
  status: item.status,
  isPilot: item.id === DEMO_PILOT_PROPERTY_ID,
  isSample: true,
}));
