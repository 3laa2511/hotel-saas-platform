import { queryOptions } from "@tanstack/react-query";

import { DEMO_PILOT_PROPERTY_ID, demoProperties } from "@/fixtures/properties";
import type { Property } from "@/types";

/** The property the shell opens on until the backend supplies the user's default. */
export const DEFAULT_PROPERTY_ID = DEMO_PILOT_PROPERTY_ID;

/** TODO(backend): replace with the properties the signed-in user may operate. */
export async function listProperties(): Promise<Property[]> {
  return demoProperties;
}

export const propertiesQueryOptions = () =>
  queryOptions({ queryKey: ["properties"], queryFn: listProperties, staleTime: Infinity });