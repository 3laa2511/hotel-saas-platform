import { createFileRoute } from "@tanstack/react-router";

import { PropertyOperationsPage } from "@/components/property/property-operations-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/settings")({
  head: () => moduleHead("settings"),
  component: () => <PropertyOperationsPage moduleKey="settings" />,
});
