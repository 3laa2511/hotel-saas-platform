import { createFileRoute } from "@tanstack/react-router";
import { moduleHead } from "@/config/head";
import { LiveFinanceRoute } from "@/components/property/live-finance-route";
export const Route = createFileRoute("/folios")({
  head: () => moduleHead("folios"),
  validateSearch: (search: Record<string, unknown>): { folioId?: string | undefined } => ({
    folioId: typeof search["folioId"] === "string" ? search["folioId"] : undefined,
  }),
  component: FolioPage,
});

function FolioPage() {
  const { folioId } = Route.useSearch();
  return <LiveFinanceRoute view="folios" key={folioId} folioId={folioId} />;
}
