import { createFileRoute } from "@tanstack/react-router";
import { handleSupplierIntake, methodNotAllowed } from "@/server/identity.server";

export const Route = createFileRoute("/api/procurement/suppliers")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleSupplierIntake(request),
    },
  },
});
