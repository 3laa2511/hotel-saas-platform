import { supplyCommand, validateSupply, type SupplyCommand } from "@/lib/supply-chain";

export async function requestSupply(token: string, command: SupplyCommand) {
  const parsed = supplyCommand.parse(command);
  const response = await fetch("/api/inventory/supply-chain", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(parsed),
  });
  if (!response.ok) throw Error(String(response.status));
  return validateSupply(await response.json(), parsed);
}
