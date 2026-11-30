import { createFileRoute } from "@tanstack/react-router";

import { PropertySetupPage } from "@/components/property/property-setup-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/settings")({
  head: () => moduleHead("settings"),
  component: PropertySetupPage,
});
