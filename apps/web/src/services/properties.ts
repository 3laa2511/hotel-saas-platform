import { queryOptions } from "@tanstack/react-query";

import { DEMO_PILOT_PROPERTY_ID, demoProperties } from "@/fixtures/properties";
import type { Property } from "@/types";

export const DEFAULT_PROPERTY_ID = DEMO_PILOT_PROPERTY_ID;

export async function listProperties(): Promise<Property[]> {
  return demoProperties;
}

export const propertiesQueryOptions = () =>
  queryOptions({ queryKey: ["properties"], queryFn: listProperties, staleTime: Infinity });

export { hasOperationalPreview } from "@/fixtures/properties";
