import { createFileRoute } from "@tanstack/react-router";
import { handleWorkspace, methodNotAllowed } from "@/server/identity.server";

export const Route = createFileRoute("/api/workspace")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleWorkspace(request),
    },
  },
});
