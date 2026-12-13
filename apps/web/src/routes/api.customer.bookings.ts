import { createFileRoute } from "@tanstack/react-router";
import { handleCustomerBookingRequest } from "@/server/identity.server";

export const Route = createFileRoute("/api/customer/bookings")({
  server: { handlers: { POST: ({ request }) => handleCustomerBookingRequest(request) } },
});
