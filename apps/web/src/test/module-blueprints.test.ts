import { describe, expect, it } from "vitest";
import { MODULES } from "@/config/navigation";
import { MODULE_BLUEPRINTS, MODULE_RELATIONSHIPS, PLANNED_MODULE_KEYS } from "@/config/module-blueprints";

describe("planned module frontend blueprints", () => {
  it("provides a blueprint for every module still marked planned", () => {
    const planned = MODULES.filter((module) => module.status === "planned").map((module) => module.key).sort();
    expect([...PLANNED_MODULE_KEYS].sort()).toEqual(planned);
  });
  it("defines bilingual purpose, work areas, workflows, records and dependencies for every blueprint", () => {
    for (const key of PLANNED_MODULE_KEYS) {
      const blueprint = MODULE_BLUEPRINTS[key];
      expect(blueprint).toBeDefined();
      expect(blueprint?.purpose.ar.length).toBeGreaterThan(0);
      expect(blueprint?.purpose.en.length).toBeGreaterThan(0);
      for (const section of [blueprint?.workAreas, blueprint?.workflow, blueprint?.records, blueprint?.dependencies]) {
        expect(section?.length).toBeGreaterThanOrEqual(3);
        for (const entry of section ?? []) {
          expect(entry.ar.length).toBeGreaterThan(0);
          expect(entry.en.length).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("module relationship map", () => {
  it("links each planned module to valid modules in the shared navigation catalogue", () => {
    const keys = new Set(MODULES.map((module) => module.key));
    for (const key of PLANNED_MODULE_KEYS) {
      expect(MODULE_RELATIONSHIPS[key]?.length).toBeGreaterThan(0);
      for (const relatedKey of MODULE_RELATIONSHIPS[key] ?? []) expect(keys.has(relatedKey)).toBe(true);
    }
  });
});
