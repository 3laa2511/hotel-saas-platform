import { createFileRoute } from "@tanstack/react-router";
import { handleTokenExchange } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/refresh")({
  server: {
    handlers: {
      POST: ({ request }) => handleTokenExchange(request, "refresh_token"),
    },
  },
});
