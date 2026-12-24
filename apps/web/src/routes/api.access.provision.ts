import { createFileRoute } from "@tanstack/react-router";
import { handleProvisionRequest } from "@/server/provision.server";

export const Route = createFileRoute("/api/access/provision")({
  server: {
    handlers: {
      ANY: () => new Response(null, { status: 405, headers: { Allow: "POST" } }),
      POST: ({ request }) => handleProvisionRequest(request),
    },
  },
});
