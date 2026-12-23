import { FundingPage } from "@/components/property/funding-page";
import { RequisitionDraftPage } from "@/components/property/requisition-draft-page";
import { createFileRoute } from "@tanstack/react-router";
import { SupplierIntakePage } from "@/components/property/supplier-intake-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/procurement")({
  head: () => moduleHead("procurement"),
  validateSearch: (
    raw: Record<string, unknown>,
  ): { register?: "live" | "requisitions" | "budgets" } =>
    raw["register"] === "budgets"
      ? { register: "budgets" }
      : raw["register"] === "live"
        ? { register: "live" }
        : raw["register"] === "requisitions"
          ? { register: "requisitions" }
          : {},
  component: Procurement,
});

function Procurement() {
  const search = Route.useSearch();
  if (search.register === "budgets") return <FundingPage />;
  if (search.register === "requisitions") return <RequisitionDraftPage />;
  return <SupplierIntakePage />;
}
