import {inboxRows} from "@/lib/operations-inbox";
import {setupCommand,setupOptions,setupReceipt} from "@/lib/platform-setup";
import {portalHeaders,startTab,forgetTab} from "./portal-session";
import { requirementCommand,checkRequirementReply,type RequirementCommand } from "@/lib/supplier-commercial";
import { commercialCommand, validateCommercial, type CommercialCommand } from "@/lib/supplier-commercial";
import { z } from "zod";
import {
  workspaceCommand,
  directorySchema,
  pageSchema,
  validateHistory,
  type PageFilter,
  type WorkspaceCommand,
  type Hotel,
} from "@/lib/live-workspace";

export class WorkspaceError extends Error {
  constructor(
    readonly code:
      "denied" | "expired" | "invalid" | "conflict" | "rate" | "failed" | "loginFailed",
  ) {
    super(code);
  }
}
async function post(path: string, body: unknown, token?: string, signal?: AbortSignal, headers:Record<string,string>={}) {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers: { ...headers,
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    cache: "no-store",
    redirect: "error",
    body: JSON.stringify(body),
    signal: signal ?? null,
  });
  if (!response.ok) {
    if (path === "auth/logout" && response.status === 401) return;
    if (response.status === 429) throw new WorkspaceError("rate");
    if (path === "auth/login")
      throw new WorkspaceError(response.status === 401 ? "loginFailed" : "failed");
    throw new WorkspaceError(
      response.status === 401
        ? "expired"
        : response.status === 403
          ? "denied"
          : response.status === 409
            ? "conflict"
            : response.status === 400
              ? "invalid"
              : "failed",
    );
  }
  if (response.status !== 204) return response.json();
}
export const endSession = (token: string, headers=portalHeaders()) => {forgetTab(); return post("auth/logout", {}, token,undefined,headers)};
export const directory = async (token: string, signal?: AbortSignal) =>
  directorySchema.parse(await post("workspace", { action: "directory" }, token, signal));
export async function authenticate(email: string, password: string, branch?: string, portal?:"platform"|"management"|"staff") {
  const { accessToken } = z
    .object({ accessToken: z.string().min(1).max(8192) })
    .parse(await post("auth/login", { email, password, branch, portal },undefined,undefined,startTab()).catch(e=>{forgetTab();throw e}));
  try {
    return { token: accessToken, access: await directory(accessToken) };
  } catch (error) {
    await endSession(accessToken).catch(() => undefined);
    throw error;
  }
}
export const selection = (hotel: Pick<Hotel, "property_id" | "company_id">) => ({
  companyId: hotel.company_id,
  propertyId: hotel.property_id,
});
export async function getCatalog(
  token: string,
  hotel: Pick<Hotel, "property_id" | "company_id">,
  signal?: AbortSignal,
  filter: PageFilter = { listing: 0, waiting: 0, term: "" },
) {
  const scope = selection(hotel);
  const data = pageSchema.parse(
    await post("workspace", { ...scope, action: "page", ...filter }, token, signal),
  );
  if (
    data.companyId !== scope.companyId ||
    data.propertyId !== scope.propertyId ||
    data.listing !== filter.listing ||
    data.waiting !== filter.waiting
  )
    throw new WorkspaceError("denied");
  return data;
}
export async function olderDecisions(
  token: string,
  hotel: Hotel,
  itemId: string,
  before: number,
  signal: AbortSignal,
) {
  const query = { action: "history" as const, ...selection(hotel), itemId, before };
  return validateHistory(await post("workspace", query, token, signal), query).history;
}
export type Decision = Exclude<
  WorkspaceCommand,
  { action: "catalog" | "directory" | "history" | "page" }
>;
export async function decide(token: string, input: Decision) {
  const payload = workspaceCommand.safeParse(input);
  if (!payload.success) throw new WorkspaceError("invalid");
  const receipt = z
    .strictObject({ id: z.string().uuid() })
    .parse(await post("workspace", payload.data, token));
  if (input.action !== "qualify" && input.action !== "linkDuplicate" && receipt.id !== input.itemId) throw new WorkspaceError("failed");
  return receipt.id;
}

export async function supplierCommercial(token: string, input: CommercialCommand, signal?: AbortSignal) {
  const parsed = commercialCommand.safeParse(input);
  if (!parsed.success) throw new WorkspaceError("invalid");
  return validateCommercial(await post("workspace", parsed.data, token, signal), parsed.data);
}

export async function supplierRequirements(token:string,input:RequirementCommand,signal?:AbortSignal){
 const cmd=requirementCommand.parse(input);
 return checkRequirementReply(await post("workspace",cmd,token,signal),cmd);
}

import { platformCommand, platformList, platformSaved } from "@/lib/platform-directory";
export async function readPortfolio(token:string){
 return platformList.parse(await post("workspace",{action:"platformList"},token));
}
export async function savePortfolio(token:string,input:unknown){
 const command=platformCommand.parse(input);
 return platformSaved.parse(await post("workspace",command,token));
}

export function roomDesk(token:string,scope:{companyId:string;propertyId:string},command:object):Promise<unknown>{
 return post("workspace",{action:"roomDesk",companyId:scope.companyId,propertyId:scope.propertyId,command},token);
}

export async function ownCompanies(token:string,signal:AbortSignal){
 return setupOptions.parse(await post("workspace",{action:"setupOptions"},token,signal)).companies;
}
export async function createWorkspace(token:string,fields:unknown){
 return setupReceipt.parse(await post("workspace",setupCommand.parse(fields),token));
}

export async function operationsInbox(token:string,offset:number,closed:boolean,signal:AbortSignal){
 return inboxRows.parse(await post("workspace",{action:"operationsInbox",offset,closed},token,signal));
}

export function bookingCashier(token:string,scope:{companyId:string;propertyId:string},command:object){
 return post("workspace",{action:"bookingCashier",companyId:scope.companyId,propertyId:scope.propertyId,command},token);
}

export async function readDemand(token:string){
 return z.object({total:z.number(),kinds:z.record(z.string(),z.number()),hotels:z.array(z.object({label:z.string(),n:z.number()}))}).parse(await post("workspace",{action:"liveDemand"},token));
}
