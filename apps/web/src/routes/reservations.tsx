import { createFileRoute } from "@tanstack/react-router";

import { ReservationBookingPage } from "@/components/property/reservation-booking-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/reservations")({
  head: () => moduleHead("reservations"),
  component: ReservationBookingPage,
});
