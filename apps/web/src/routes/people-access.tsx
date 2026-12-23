import { createFileRoute } from "@tanstack/react-router";
import { LiveWorkforcePage } from "@/components/property/live-workforce-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/people-access")({
  head: () => moduleHead("peopleAccess"),
  validateSearch: (): { section?: "hr-development"; hrTab?: "documents" } => ({}),
  component: () => <LiveWorkforcePage section="people" />,
});
