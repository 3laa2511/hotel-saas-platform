import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/maintenance")({
  head: () => moduleHead("maintenance"),
  component: MaintenancePage,
});

function MaintenancePage() {
  return <ModulePage moduleKey="maintenance" />;
}