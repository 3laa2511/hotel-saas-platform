import { createFileRoute } from "@tanstack/react-router";
import { handleSupplyChain, methodNotAllowed } from "@/server/identity.server";
export const Route = createFileRoute("/api/inventory/supply-chain")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleSupplyChain(request),
    },
  },
});
