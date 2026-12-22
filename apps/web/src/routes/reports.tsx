import { createFileRoute } from "@tanstack/react-router";
import { moduleHead } from "@/config/head";
import { LiveFinanceRoute } from "@/components/property/live-finance-route";
export const Route = createFileRoute("/reports")({
  head: () => moduleHead("reports"),
  component: () => <LiveFinanceRoute reports/>,
});
