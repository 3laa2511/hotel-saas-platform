import { createFileRoute } from "@tanstack/react-router";

import { PropertyOperationsPage } from "@/components/property/property-operations-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/rooms")({
  head: () => moduleHead("rooms"),
  component: () => <PropertyOperationsPage moduleKey="rooms" />,
});
