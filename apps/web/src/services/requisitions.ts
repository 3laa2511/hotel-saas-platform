import { requisitionCommand, type RequisitionCommand } from "@/lib/requisition-draft";

export async function requestRequisition(
  token: string,
  input: RequisitionCommand,
  signal?: AbortSignal,
): Promise<unknown> {
  const cmd = requisitionCommand.parse(input);
  const res = await fetch("/api/procurement/requisitions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(cmd),
    cache: "no-store",
    redirect: "error",
    signal: signal ?? null,
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
