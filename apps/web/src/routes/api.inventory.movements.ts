import { createFileRoute } from "@tanstack/react-router";
import { handleStockMovement, methodNotAllowed } from "@/server/identity.server";

export const Route = createFileRoute("/api/inventory/movements")({
  server: { handlers: { ANY: () => methodNotAllowed("POST"), POST: ({ request }) => handleStockMovement(request) } },
});
