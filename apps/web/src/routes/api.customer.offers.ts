import { createFileRoute } from "@tanstack/react-router";
import { handleOfferRequest } from "@/server/identity.server";

export const Route = createFileRoute("/api/customer/offers")({
  server: { handlers: { POST: ({ request }) => handleOfferRequest(request) } },
});
