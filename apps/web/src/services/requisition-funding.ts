import { fundingCommand, validateFunding, type FundingCommand } from "@/lib/requisition-funding";
export async function requestFunding(token: string, input: FundingCommand, signal?: AbortSignal) {
  const cmd = fundingCommand.parse(input);
  const res = await fetch("/api/procurement/funding", {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: signal ?? null,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  if (!res.ok) throw Error(String(res.status));
  return validateFunding(await res.json(), cmd);
}
