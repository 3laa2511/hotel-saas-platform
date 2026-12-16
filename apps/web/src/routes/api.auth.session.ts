import { createFileRoute } from "@tanstack/react-router";
import { methodNotAllowed, handleIdentityRequest } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/session")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("GET"),
      GET: ({ request }) => handleIdentityRequest(request),
    },
  },
});
