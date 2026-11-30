import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/reservations")({
  head: () => moduleHead("reservations"),
  component: ReservationsPage,
});

function ReservationsPage() {
  return <ModulePage moduleKey="reservations" />;
}