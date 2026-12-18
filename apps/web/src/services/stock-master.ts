import { z } from "zod";
import { stockCommand, stockPage, type StockCommand } from "@/lib/stock-master";
export async function requestStock(token: string, input: StockCommand, signal?: AbortSignal) {
  const d = stockCommand.parse(input);
  const res = await fetch("/api/inventory/master", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    cache: "no-store",
    redirect: "error",
    body: JSON.stringify(d),
    signal: signal ?? null,
  });
  if (!res.ok) throw new Error(String(res.status));
  const body: unknown = await res.json();
  if (d.action === "read") {
    const page = stockPage.parse(body);
    if (
      page.companyId !== d.companyId ||
      page.propertyId !== d.propertyId ||
      page.kind !== d.kind ||
      page.page !== d.page
    )
      throw new Error("scope");
    return page;
  }
  const receipt = z.strictObject({ id: z.string().uuid() }).parse(body);
  if (receipt.id !== d.requestId) throw new Error("receipt");
  return receipt;
}
