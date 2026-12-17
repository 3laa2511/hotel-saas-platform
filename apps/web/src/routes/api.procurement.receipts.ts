import { createFileRoute } from "@tanstack/react-router";
import { handleGoodsReceipt, methodNotAllowed } from "@/server/identity.server";

export const Route = createFileRoute("/api/procurement/receipts")({
  server: {
    handlers: {
      ANY: () => methodNotAllowed("POST"),
      POST: ({ request }) => handleGoodsReceipt(request),
    },
  },
});
