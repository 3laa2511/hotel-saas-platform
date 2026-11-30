import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/housekeeping")({
  head: () => moduleHead("housekeeping"),
  component: HousekeepingPage,
});

function HousekeepingPage() {
  return <ModulePage moduleKey="housekeeping" />;
}