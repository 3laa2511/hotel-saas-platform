import type { ModuleKey } from "@/types";
export type ApprovalSource = "rate" | "procurement" | "payment" | "credit" | "journal" | "leave" | "swap" | "cashier" | "stock";
export interface ApprovalInboxCandidate { source:ApprovalSource; id:string; propertyId:string; module:ModuleKey; label:string; actorId?:string; status:string; }
const pending:Record<ApprovalSource,readonly string[]>={rate:["pendingApproval"],procurement:["pending_approval","matched"],payment:["pending_confirmation"],credit:["pending_review"],journal:["draft"],leave:["submitted","underReview"],swap:["pending_manager"],cashier:["awaiting_signoff"],stock:["pending_approval","submitted"]};
/** A read-only worklist, not a new approval authority. Every action remains guarded by its owning module. */
export function buildApprovalInbox(input:{propertyId:string; allowedModules:readonly ModuleKey[]; candidates:readonly ApprovalInboxCandidate[]; actorId:string}) {
 const seen=new Set<string>();
 return input.candidates.filter(row=>{const key=row.source+":"+row.id; if(!input.propertyId||row.propertyId!==input.propertyId||!row.id.trim()||!input.allowedModules.includes(row.module)||!pending[row.source].includes(row.status)||seen.has(key))return false;seen.add(key);return true;}).map(row=>({...row,ownRequest:!!input.actorId&&input.actorId===row.actorId})).sort((a,b)=>a.source.localeCompare(b.source)||a.id.localeCompare(b.id));
}
