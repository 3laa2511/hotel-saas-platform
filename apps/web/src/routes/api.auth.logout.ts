import { portalLogout } from "@/server/portal-session.server";
import { createFileRoute } from "@tanstack/react-router";
import { methodNotAllowed } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/logout")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => portalLogout(request),
    },
  },
});
