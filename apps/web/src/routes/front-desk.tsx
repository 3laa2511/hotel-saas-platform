import { createFileRoute } from "@tanstack/react-router";

import { PropertyOperationsPage } from "@/components/property/property-operations-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/front-desk")({
  head: () => moduleHead("frontDesk"),
  component: () => <PropertyOperationsPage moduleKey="frontDesk" />,
});
