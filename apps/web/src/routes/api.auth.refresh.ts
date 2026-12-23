import { portalExchange } from "@/server/portal-session.server";
import { createFileRoute } from "@tanstack/react-router";
import { methodNotAllowed } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/refresh")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => portalExchange(request, "refresh_token"),
    },
  },
});
