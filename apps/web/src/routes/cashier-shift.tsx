import { createFileRoute } from "@tanstack/react-router";
import { moduleHead } from "@/config/head";
import { LiveFinanceRoute } from "@/components/property/live-finance-route";
export const Route = createFileRoute("/cashier-shift")({
  head: () => moduleHead("folios"),
  component: () => <LiveFinanceRoute view="shift"/>,
});
