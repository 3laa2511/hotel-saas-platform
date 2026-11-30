import { createFileRoute } from "@tanstack/react-router";

import { PropertyOperationsPage } from "@/components/property/property-operations-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/reservations")({
  head: () => moduleHead("reservations"),
  component: () => <PropertyOperationsPage moduleKey="reservations" />,
});
