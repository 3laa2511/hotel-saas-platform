import { FundingPage } from "@/components/property/funding-page";
import { RequisitionDraftPage } from "@/components/property/requisition-draft-page";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ProcurementPage } from "@/components/property/procurement-page";
import { SupplierIntakePage } from "@/components/property/supplier-intake-page";
import { moduleHead } from "@/config/head";
import { usePreferences } from "@/providers/preferences-provider";
import { Truck } from "lucide-react";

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
  const { t } = usePreferences();
  const search = Route.useSearch();
  if (search.register === "budgets") return <FundingPage />;
  if (search.register === "requisitions") return <RequisitionDraftPage />;
  return search.register === "live" ? (
    <SupplierIntakePage />
  ) : (
    <>
      <Link
        className="mb-4 inline-flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm font-medium text-primary hover:bg-accent"
        to="/procurement"
        search={{ register: "live" }}
      >
        <Truck size={18} />
        {t.suppliers.launch}
      </Link>
      <Link
        className="mb-4 inline-flex rounded-lg border bg-card px-4 py-3 text-sm font-medium"
        to="/procurement"
        search={{ register: "requisitions" }}
      >
        {t.purchasing.title}
      </Link>
      <ProcurementPage />
    </>
  );
}
