import { createFileRoute } from "@tanstack/react-router";

import { CashierShiftPage } from "@/components/property/cashier-shift-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/cashier-shift")({
  head: () => moduleHead("folios"),
  component: CashierShiftPage,
});
