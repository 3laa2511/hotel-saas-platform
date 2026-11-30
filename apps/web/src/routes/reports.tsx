import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/reports")({
  head: () => moduleHead("reports"),
  component: ReportsPage,
});

function ReportsPage() {
  return <ModulePage moduleKey="reports" />;
}