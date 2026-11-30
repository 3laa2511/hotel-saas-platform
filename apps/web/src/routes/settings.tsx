import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/settings")({
  head: () => moduleHead("settings"),
  component: SettingsPage,
});

function SettingsPage() {
  return <ModulePage moduleKey="settings" />;
}