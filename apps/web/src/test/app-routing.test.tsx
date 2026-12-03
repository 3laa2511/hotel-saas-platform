import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { MODULES } from "@/config/navigation";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches the company and property lifecycle route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/company-lifecycle");
    expect(matches.at(-1)?.routeId).toBe("/company-lifecycle");
  });

  it("matches the housekeeping operations route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/housekeeping-operations");
    expect(matches.at(-1)?.routeId).toBe("/housekeeping-operations");
  });

  it("matches the stay operations route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/stay-operations");
    expect(matches.at(-1)?.routeId).toBe("/stay-operations");
  });

  it("matches the accommodation setup route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/accommodation-setup");
    expect(matches.at(-1)?.routeId).toBe("/accommodation-setup");
  });

  it("matches the people and access route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/people-access");
    expect(matches.at(-1)?.routeId).toBe("/people-access");
  });

  it("matches the organization structure route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/organization-structure");
    expect(matches.at(-1)?.routeId).toBe("/organization-structure");
  });

  it("matches the property portfolio route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/property-portfolio");
    expect(matches.at(-1)?.routeId).toBe("/property-portfolio");
  });

  it("matches the platform control plane route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/platform-control");
    expect(matches.at(-1)?.routeId).toBe("/platform-control");
  });

  it("resolves every navigable module destination to its registered route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const navigableModules = MODULES.filter((module) => module.to);

    expect(navigableModules.length).toBeGreaterThan(0);
    for (const module of navigableModules) {
      const matches = router.matchRoutes(module.to!);
      expect(matches.at(-1)?.routeId, `${module.key} -> ${module.to}`).toBe(module.to);
    }
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});