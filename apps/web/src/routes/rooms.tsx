import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/rooms")({
  head: () => moduleHead("rooms"),
  component: RoomsPage,
});

function RoomsPage() {
  return <ModulePage moduleKey="rooms" />;
}