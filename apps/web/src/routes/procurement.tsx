import { createFileRoute } from "@tanstack/react-router";
import { ProcurementPage } from "@/components/property/procurement-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/procurement")({
  head: () => moduleHead("procurement"),
  component: ProcurementPage,
});
