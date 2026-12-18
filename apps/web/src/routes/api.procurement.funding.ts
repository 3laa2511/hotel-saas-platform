import { createFileRoute } from "@tanstack/react-router";
import { handleRequisitionFunding, methodNotAllowed } from "@/server/identity.server";
export const Route = createFileRoute("/api/procurement/funding")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleRequisitionFunding(request),
    },
  },
});
