import { createFileRoute } from "@tanstack/react-router";
import { StockMovementPage } from "@/components/property/stock-movement-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/inventory-movements")({
  head: () => moduleHead("inventory"),
  component: StockMovementPage,
});
