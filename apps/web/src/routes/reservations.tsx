import { createFileRoute } from "@tanstack/react-router";

import { StaffBookingUpdates } from "@/components/property/staff-booking-updates";
import { ReservationBookingPage } from "@/components/property/reservation-booking-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/reservations")({
  head: () => moduleHead("reservations"),
  component: ReservationsWithUpdates,
});

function ReservationsWithUpdates() {
  return <><StaffBookingUpdates /><ReservationBookingPage /></>;
}
