import { createFileRoute } from "@tanstack/react-router";
import { PortalHome } from "@/components/property/portal-home";
export const Route = createFileRoute("/platform/login")({
  component: () => <PortalHome entry="platform" />,
});
