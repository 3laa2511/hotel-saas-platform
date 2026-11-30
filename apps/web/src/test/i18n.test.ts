import { describe, expect, it } from "vitest";

import { ar } from "@/i18n/messages.ar";
import { en } from "@/i18n/messages.en";

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, `${prefix}.${key}`));
}

describe("translations", () => {
  it("has the same keys in Arabic and English", () => {
    expect(keys(en).sort()).toEqual(keys(ar).sort());
  });
});