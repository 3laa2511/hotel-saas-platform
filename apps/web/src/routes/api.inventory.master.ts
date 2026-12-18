import { createFileRoute } from "@tanstack/react-router";
import { handleStockMaster, methodNotAllowed } from "@/server/identity.server";
export const Route = createFileRoute("/api/inventory/master")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleStockMaster(request),
    },
  },
});
