import { createPropertyStructureFixture } from "@/fixtures/property-structure";
import { createSamplePortfolio } from "@/fixtures/property-portfolio";
import { DEMO_PILOT_PROPERTY_ID } from "@/fixtures/properties";

type PublicBookingKind = "hotel" | "resort" | "apartment" | "boutique";

const kindMap: Record<string, PublicBookingKind> = {
  hotel: "hotel",
  resort: "resort",
  servicedApartments: "apartment",
  touristUnits: "resort",
  guesthouse: "boutique",
  other: "hotel",
};

/**
 * Frontend preview catalogue. Public booking only exposes active properties
 * with an explicitly configured sample inventory; it is not a live directory.
 */
export function listBookableProperties() {
  const portfolio = createSamplePortfolio();
  const catalog = getBookingCatalog(DEMO_PILOT_PROPERTY_ID);
  if (!catalog) return [];

  return portfolio
    .filter((property) => property.status === "active" && property.id === DEMO_PILOT_PROPERTY_ID)
    .map((property) => ({
      id: property.id,
      name: property.name,
      city: property.city,
      kind: kindMap[property.accommodationType] ?? "hotel",
      desc: {
        ar: "منشأة تجريبية ضمن محفظة الشركة — بيانات توضيحية",
        en: "Sample property in the operating company portfolio — illustrative data",
      },
      rooms: catalog.roomTypes.map((room) => ({
        id: room.id,
        ar: room.name.ar,
        en: room.name.en,
        cap: room.maxOccupancy,
        baseOccupancy: room.baseOccupancy,
        size: "—",
      })),
      amenities: [...new Set(catalog.roomTypes.flatMap((room) => room.amenities))],
    }));
}

/** Returns the same property structure used by room operations and inventory screens. */
export function getBookingCatalog(propertyId: string) {
  if (propertyId !== DEMO_PILOT_PROPERTY_ID) return null;

  const structure = createPropertyStructureFixture();
  const roomTypes = structure.categories.map((category) => ({
    id: category.id,
    name: category.name,
    baseOccupancy: category.baseCapacity,
    maxOccupancy: category.maxCapacity,
    beds: { ar: category.bedConfiguration, en: category.bedConfiguration },
    amenities: [...category.amenities],
    sampleCount: structure.units.filter((unit) => unit.categoryId === category.id).length,
  })).filter((category) => category.sampleCount > 0);

  return {
    property: structure.profile,
    buildings: structure.buildings,
    roomTypes,
    units: structure.units,
  };
}
