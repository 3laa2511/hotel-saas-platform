import { describe, expect, it } from "vitest";

import { ACCOMMODATION_TYPES, createSamplePortfolio, PROPERTY_SETUP_ITEMS } from "@/fixtures/property-portfolio";
import { DEMO_PILOT_PROPERTY_ID, demoProperties, hasOperationalPreview } from "@/fixtures/properties";
import { getDashboardSnapshot } from "@/services/dashboard";
import { createGuestServiceFixture } from "@/fixtures/guest-services";
import { createGuestComplaintFixture } from "@/fixtures/guest-complaints";

describe("multi-property portfolio fixtures", () => {
  it("supports multiple accommodation categories without city or portfolio-count assumptions", () => {
    expect(ACCOMMODATION_TYPES.map((item) => item.value)).toContain("servicedApartments");
    expect(ACCOMMODATION_TYPES.map((item) => item.value)).toContain("touristUnits");
    expect(createSamplePortfolio().length).toBeGreaterThan(1);
  });
  it("uses one canonical pilot property ID across operational preview fixtures", () => {
    expect(createSamplePortfolio()[0]?.id).toBe(DEMO_PILOT_PROPERTY_ID);
    expect(hasOperationalPreview(DEMO_PILOT_PROPERTY_ID)).toBe(true);
    expect(hasOperationalPreview("PROP-002")).toBe(false);
  });
  it("registers the sample portfolio in the property selector without hard-coded portfolio size", () => {
    expect(demoProperties.map((property) => property.id)).toEqual(createSamplePortfolio().map((property) => property.id));
    expect(demoProperties.find((property) => property.id === DEMO_PILOT_PROPERTY_ID)?.isPilot).toBe(true);
  });
  it("does not leak pilot operations, guest requests or complaints into another property", async () => {
    const dashboard = await getDashboardSnapshot("PROP-002");
    expect(dashboard.kpis.totalRooms).toBe(0);
    expect(dashboard.movements).toHaveLength(0);
    expect(createGuestServiceFixture("PROP-002")).toHaveLength(0);
    expect(createGuestComplaintFixture("PROP-002")).toHaveLength(0);
  });
  it("exposes each portfolio property master configuration to workspace records", () => {
    const portfolio = createSamplePortfolio();
    for (const item of portfolio) {
      const workspaceProperty = demoProperties.find((property) => property.id === item.id);
      expect(workspaceProperty?.currency).toBe(item.currency);
      expect(workspaceProperty?.timeZone).toBe(item.timeZone);
      expect(workspaceProperty?.accommodationType).toBe(item.accommodationType);
      expect(workspaceProperty?.status).toBe(item.status);
    }
  });
  it("keeps property identity, status, configuration and readiness separate per record", () => {
    const properties = createSamplePortfolio();
    expect(new Set(properties.map((item) => item.code)).size).toBe(properties.length);
    expect(properties.map((item) => item.status)).toEqual(["active", "configuring", "draft"]);
    expect(properties[0]?.setup.operations).toBe(true);
    expect(properties[1]?.setup.operations).toBe(false);
  });
  it("provides independently configurable setup gates for each property", () => {
    const properties = createSamplePortfolio();
    expect(PROPERTY_SETUP_ITEMS).toHaveLength(11);
    properties[1]!.setup.operations = true;
    expect(properties[0]?.setup.operations).toBe(true);
    expect(properties[2]?.setup.operations).toBe(false);
  });
});
