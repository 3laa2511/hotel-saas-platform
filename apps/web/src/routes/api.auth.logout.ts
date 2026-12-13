import { createFileRoute } from "@tanstack/react-router";
import { handleLogoutRequest } from "@/server/identity.server";

export const Route = createFileRoute("/api/auth/logout")({
  server: {
    handlers: {
      POST: ({ request }) => handleLogoutRequest(request),
    },
  },
});
