import { createFileRoute } from "@tanstack/react-router";
import { GoodsReceiptPage } from "@/components/property/goods-receipt-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/procurement-receipts")({
  head: () => moduleHead("procurement"),
  component: GoodsReceiptPage,
});
