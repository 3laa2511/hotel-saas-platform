import { createFileRoute } from "@tanstack/react-router";

import { FolioCashieringPage } from "@/components/property/folio-cashiering-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/folios")({
  head: () => moduleHead("folios"),
  component: FolioCashieringPage,
});
