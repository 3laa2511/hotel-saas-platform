import { createFileRoute } from "@tanstack/react-router";
import { methodNotAllowed, handleLogoutRequest } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/logout")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleLogoutRequest(request),
    },
  },
});
