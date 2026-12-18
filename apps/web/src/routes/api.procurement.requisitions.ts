import { createFileRoute } from "@tanstack/react-router";
import { handleRequisitionDraft, methodNotAllowed } from "@/server/identity.server";
export const Route = createFileRoute("/api/procurement/requisitions")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleRequisitionDraft(request),
    },
  },
});
