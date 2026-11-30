import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/folios")({
  head: () => moduleHead("folios"),
  component: FoliosPage,
});

function FoliosPage() {
  return <ModulePage moduleKey="folios" />;
}