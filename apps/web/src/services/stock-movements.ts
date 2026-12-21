import { movementCommand, validateMovementResponse, movementPage, movementReceipt, type MovementCommand } from "@/lib/stock-movements";

async function call(token: string, command: MovementCommand) {
  const d = movementCommand.parse(command);
  const response = await fetch("/api/inventory/movements", {
    method: "POST", cache: "no-store", redirect: "error",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(d),
  });
  if (!response.ok) throw Error(String(response.status));
  return validateMovementResponse(await response.json(), d);
}
export async function readMovements(token: string, command: Extract<MovementCommand, {action: "read"}>) {
  return movementPage.parse(await call(token, command));
}
export async function writeMovement(token: string, command: Exclude<MovementCommand, {action: "read"}>) {
  return movementReceipt.parse(await call(token, command));
}
