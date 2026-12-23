import { createFileRoute } from "@tanstack/react-router";
import { PortalHome } from "@/components/property/portal-home";
export const Route = createFileRoute("/management/login")({
  component: () => <PortalHome entry="management" />,
});
