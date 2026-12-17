import { receiptCommand, receiptAck, checkedReport, type ReceiptCommand, type ReceiptWrite } from "@/lib/goods-receipt";

async function call(token: string, cmd: ReceiptCommand) {
  const response = await fetch("/api/procurement/receipts", {
    method: "POST",
    headers: {"Content-Type": "application/json", Authorization: "Bearer " + token},
    body: JSON.stringify(receiptCommand.parse(cmd)),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw Error(String(response.status));
  return response.json();
}
export async function loadReceiptReport(token: string, cmd: Extract<ReceiptCommand, {action: "report"}>) {
  return checkedReport(await call(token, cmd), cmd);
}
export async function writeReceipt(token: string, cmd: ReceiptWrite) {
  const result = receiptAck.parse(await call(token, cmd));
  if (result.id !== cmd.requestId) throw Error("receipt");
  return result;
}
