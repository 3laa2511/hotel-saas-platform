import { createFileRoute } from "@tanstack/react-router";
import { handleStaffBookingRequest } from "@/server/identity.server";

export const Route = createFileRoute("/api/staff/booking-updates")({
  server: { handlers: { POST: ({ request }) => handleStaffBookingRequest(request) } },
});
