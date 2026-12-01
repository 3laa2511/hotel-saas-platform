/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createPropertyStructureFixture, type BuildingRecord, type AccommodationCategory, type PhysicalUnit } from "@/fixtures/property-structure";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";

export interface PropertyAccommodationStructure {
  propertyId: string;
  profile: ReturnType<typeof createPropertyStructureFixture>["profile"];
  buildings: BuildingRecord[];
  categories: AccommodationCategory[];
  units: PhysicalUnit[];
  updatedAt: string | null;
}
interface AccommodationContextValue {
  structures: PropertyAccommodationStructure[];
  setStructures: Dispatch<SetStateAction<PropertyAccommodationStructure[]>>;
  getStructure: (propertyId: string) => PropertyAccommodationStructure | undefined;
  updateStructure: (propertyId: string, update: (current: PropertyAccommodationStructure) => PropertyAccommodationStructure) => void;
}
const Context = createContext<AccommodationContextValue | null>(null);

/** Shared property-scoped preview source. It is deliberately in-memory and is not a persistence layer. */
export function PropertyAccommodationPreviewProvider({ children }: { children: ReactNode }) {
  const [structures, setStructures] = useState<PropertyAccommodationStructure[]>(() => [{
    propertyId: DEMO_PILOT_PROPERTY_ID,
    ...createPropertyStructureFixture(),
    updatedAt: null,
  }]);
  const value = useMemo<AccommodationContextValue>(() => ({
    structures,
    setStructures,
    getStructure: (propertyId) => structures.find((item) => item.propertyId === propertyId),
    updateStructure: (propertyId, update) => setStructures((current) => current.map((item) =>
      item.propertyId === propertyId ? { ...update(item), updatedAt: new Date().toISOString() } : item)),
  }), [structures]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function usePropertyAccommodation() {
  const context = useContext(Context);
  if (!context) throw new Error("usePropertyAccommodation must be used inside PropertyAccommodationPreviewProvider");
  return context;
}
