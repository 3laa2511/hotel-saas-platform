import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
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
