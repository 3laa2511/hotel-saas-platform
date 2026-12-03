import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/property/inventory-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/inventory")({
  head: () => moduleHead("inventory"),
  component: InventoryPage,
});
