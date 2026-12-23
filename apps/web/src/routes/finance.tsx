import { createFileRoute } from "@tanstack/react-router";
import { LiveFinanceRoute } from "@/components/property/live-finance-route";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/finance")({
  head: () => moduleHead("finance"),
  component: LiveFinanceRoute,
});
