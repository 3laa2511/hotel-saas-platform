import { createFileRoute } from "@tanstack/react-router";
import { LiveWorkforcePage } from "@/components/property/live-workforce-page";
export const Route = createFileRoute("/staff/login")({
  component: () => <LiveWorkforcePage section="operations" />,
});
