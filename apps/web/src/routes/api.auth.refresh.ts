import { createFileRoute } from "@tanstack/react-router";
import { methodNotAllowed, handleTokenExchange } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/refresh")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleTokenExchange(request, "refresh_token"),
    },
  },
});
