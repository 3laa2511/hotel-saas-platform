import { describe, expect, it } from "vitest";
import { MODULES } from "@/config/navigation";
import { MODULE_BLUEPRINTS, PLANNED_MODULE_KEYS } from "@/config/module-blueprints";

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
