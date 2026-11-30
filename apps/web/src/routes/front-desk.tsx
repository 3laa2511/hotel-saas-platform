import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/front-desk")({
  head: () => moduleHead("frontDesk"),
  component: FrontDeskPage,
});

function FrontDeskPage() {
  return <ModulePage moduleKey="frontDesk" />;
}