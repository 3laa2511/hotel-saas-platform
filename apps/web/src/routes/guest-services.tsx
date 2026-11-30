import { createFileRoute } from "@tanstack/react-router";

import { ModulePage } from "@/components/common/module-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/guest-services")({
  head: () => moduleHead("guestServices"),
  component: GuestServicesPage,
});

function GuestServicesPage() {
  return <ModulePage moduleKey="guestServices" />;
}