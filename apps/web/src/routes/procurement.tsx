import { createFileRoute, Link } from "@tanstack/react-router";
import { ProcurementPage } from "@/components/property/procurement-page";
import { SupplierIntakePage } from "@/components/property/supplier-intake-page";
import { moduleHead } from "@/config/head";
import { usePreferences } from "@/providers/preferences-provider";
import { Truck } from "lucide-react";

export const Route = createFileRoute("/procurement")({
  head: () => moduleHead("procurement"),
  validateSearch: (raw: Record<string, unknown>): { register?: "live" } =>
    raw["register"] === "live" ? { register: "live" } : {},
  component: Procurement,
});

function Procurement() {
  const { t } = usePreferences();
  return Route.useSearch().register === "live" ? (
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
      <ProcurementPage />
    </>
  );
}
