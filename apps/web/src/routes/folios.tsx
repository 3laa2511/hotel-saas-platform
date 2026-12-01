import { createFileRoute } from "@tanstack/react-router";

import { FolioCashieringPage } from "@/components/property/folio-cashiering-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/folios")({
  head: () => moduleHead("folios"),
  validateSearch: (search: Record<string, unknown>) => ({ folioId: typeof search["folioId"] === "string" ? search["folioId"] : undefined }),
  component: FoliosRoute,
});

function FoliosRoute() {
  const { folioId } = Route.useSearch();
  return <FolioCashieringPage initialFolioId={folioId} />;
}
