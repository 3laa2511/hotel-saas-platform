import { createFileRoute } from "@tanstack/react-router";
import { handleIdentityRequest } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/session")({
  server: {
    handlers: {
      GET: ({ request }) => handleIdentityRequest(request),
    },
  },
});
