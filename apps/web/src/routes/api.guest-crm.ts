import { createFileRoute } from "@tanstack/react-router";
import { handleGuestCrmRequest, methodNotAllowed } from "@/server/identity.server";

export const Route = createFileRoute("/api/guest-crm")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleGuestCrmRequest(request),
    },
  },
});
