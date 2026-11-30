import { createFileRoute } from "@tanstack/react-router";

import { FrontDeskWorkflowPage } from "@/components/property/front-desk-workflow-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/front-desk")({
  head: () => moduleHead("frontDesk"),
  component: FrontDeskWorkflowPage,
});
