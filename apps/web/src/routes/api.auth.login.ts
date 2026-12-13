import { createFileRoute } from "@tanstack/react-router";
import { handleTokenExchange } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/login")({
  server: {
    handlers: {
      POST: ({ request }) => handleTokenExchange(request, "password"),
    },
  },
});
