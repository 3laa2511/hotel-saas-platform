import { livePages } from "./src/config/operational-pages";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    {
      name: "hotel-operational-pages",
      enforce: "pre",
      load(id) {
        const file = id.split("?")[0]!.replaceAll("\\", "/");
        const route = /\/src\/routes\/([^/]+)\.tsx$/.exec(file)?.[1];
        if (!route || route === "__root" || route.startsWith("api.")) return;
        const path = route === "index" ? "/" : "/" + route.replaceAll(".", "/");
        if (livePages.has(path)) return;
        // Retired routes retain their links without loading their fixture-backed modules.
        return `import {createFileRoute, redirect} from "@tanstack/react-router";
          export const Route = createFileRoute(${JSON.stringify(path)})({
            beforeLoad: () => { throw redirect({to:"/access",replace:true}) }
          });`;
      },
      generateBundle(_, bundle) {
        for (const file of Object.values(bundle)) {
          if (file.type !== "chunk") continue;
          for (const id of Object.keys(file.modules)) {
            const source = id.split("?")[0]!.replaceAll("\\", "/");
            const provider = /\/src\/providers\/([^/]+)\.[cm]?[jt]sx?$/.exec(source)?.[1];
            // Only the live session and appearance providers belong in the operational build.
            // This also blocks older mock providers whose filenames omit "preview".
            if (
              source.includes("/src/fixtures/") ||
              (provider &&
                !["preferences-provider", "workforce-session-provider"].includes(provider))
            )
              this.error("Test-only module in application bundle: " + id);
          }
        }
      },
    },
    tanstackStart({
      // Keep the existing SSR error wrapper as the TanStack Start server entry.
      server: { entry: "server" },
    }),
    // Nitro detects the Vercel environment and builds the Vercel Functions output.
    nitro(),
    react(),
    tailwindcss(),
  ],
  resolve: {
    // Vite 8 supports tsconfig path aliases natively.
    tsconfigPaths: true,
  },
});
