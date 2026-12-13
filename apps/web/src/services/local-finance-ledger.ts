import { buildJournalEntryDraft, postJournalEntry, isChartAccountPostingEligible, type JournalEntry, type ChartAccountPreview } from "@/services/accounting-ledger";
import { canReviewFolioPayment } from "@/services/folio-payment-controls";
import { getCurrencyMetadata } from "@/services/money";
import type { Role } from "@/types";
import type { PropertyStaffMember } from "@/services/staff";
export type LocalPeriod = { month: string; propertyId: string; currency: string; status: "open" | "closed"; events: { action: "open" | "close" | "reopen"; actorId: string; at: string; reason: string }[] };
export type FinanceContext = { propertyId: string; currency: string; role: Role; actorId: string; staff: readonly PropertyStaffMember[]; at: string };
export function financeActorAllowed(c: FinanceContext) {
  if (!canReviewFolioPayment(c.role) || !c.propertyId.trim() || !c.actorId.trim() || !getCurrencyMetadata(c.currency) || !Number.isFinite(Date.parse(c.at))) return false;
  const propertyStaff = c.staff.filter(row => row.propertyId === c.propertyId);
  const matches = propertyStaff.filter(row => row.employeeId === c.actorId);
  const actor = matches[0];
  return matches.length === 1 && !!actor && !!actor.accountId.trim() && actor.accountStatus === "active" && actor.employmentStatus === "active" && propertyStaff.filter(row => row.accountId === actor.accountId).length === 1;
}
/** Preview policy: front-office managers may review journals, not maintain the chart or period locks. */
export const financeAdministrationAllowed = (c: FinanceContext) => financeActorAllowed(c) && (c.role === "propertyManager" || c.role === "financeDirector");
function validPeriodHistory(period: LocalPeriod) {
  if (!period.events.length) return false;
  let previousTime = -Infinity, previousActor = "";
  for (const [i,event] of period.events.entries()) {
    const expected = i === 0 ? "open" : i % 2 === 1 ? "close" : "reopen";
    const time = Date.parse(event.at);
    if (event.action !== expected || !event.actorId.trim() || event.actorId === previousActor || !event.reason.trim() || !Number.isFinite(time) || time < previousTime) return false;
    previousTime = time; previousActor = event.actorId;
  }
  return period.status === (period.events.length % 2 === 1 ? "open" : "closed");
}
export function isLocalPeriodOpen(periods: readonly LocalPeriod[], propertyId: string, currency: string, date: string) {
  const matching = periods.filter((row) => row.propertyId === propertyId && row.currency === currency && row.month === date.slice(0, 7));
  return matching.length === 1 && matching[0]!.status === "open" && (!matching[0]!.events.length || validPeriodHistory(matching[0]!));
}
export function changeLocalPeriod(c: FinanceContext & { periods: readonly LocalPeriod[]; entries: readonly JournalEntry[]; month: string; action: "open" | "close" | "reopen"; reason: string }): LocalPeriod[] | null {
  if (!financeAdministrationAllowed(c) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(c.month) || !c.reason.trim()) return null;
  const found = c.periods.filter((row) => row.month === c.month && row.propertyId === c.propertyId && row.currency === c.currency);
  if (found.length > 1) return null;
  const old = found[0], last = old?.events.at(-1);
  if (old && !validPeriodHistory(old)) return null;
  if (c.action === "open" ? !!old : !old || !last || last.actorId === c.actorId || Date.parse(c.at) < Date.parse(last.at) || (c.action === "close" ? old.status !== "open" : old.status !== "closed")) return null;
  if (c.action === "close" && c.entries.some((e) => e.propertyId === c.propertyId && e.currency === c.currency && e.entryDate.slice(0, 7) === c.month && (e.status === "draft" || e.status === "posted" && (!validPostedJournal(e) || Date.parse(e.postedAt!) > Date.parse(c.at))))) return null;
  const next: LocalPeriod = { month: c.month, propertyId: c.propertyId, currency: c.currency, status: c.action === "close" ? "closed" : "open", events: [...(old?.events ?? []), { action: c.action, actorId: c.actorId, at: c.at, reason: c.reason.trim() }] };
  return old ? c.periods.map((row) => row === old ? next : row) : [...c.periods, next];
}
const scopedChart = (accounts: readonly ChartAccountPreview[], propertyId: string) => accounts.filter(a => a.scope === "company" || (a.scope === "property" && a.propertyId === propertyId));
function validPostedJournal(entry: JournalEntry) {
  const rebuilt = buildJournalEntryDraft({ ...entry, periodOpen: true });
  return entry.status === "posted" && typeof rebuilt !== "string" && rebuilt.debitTotalPiasters === entry.debitTotalPiasters && rebuilt.creditTotalPiasters === entry.creditTotalPiasters && !!entry.postedBy?.trim() && entry.postedBy.trim() !== entry.createdBy.trim() && Number.isFinite(Date.parse(entry.postedAt ?? "")) && Date.parse(entry.postedAt ?? "") >= Date.parse(entry.createdAt);
}
/** A reversal must be an exact inverse of a still-present, independently posted source. */
function validReversal(entry: JournalEntry, entries: readonly JournalEntry[]) {
  const reference = entry.sourceReference.trim().toLowerCase();
  if (!entry.reversedEntryId) return !reference.startsWith("reversal:");
  if (entry.id === entry.reversedEntryId || reference !== ("reversal:" + entry.reversedEntryId).toLowerCase()) return false;
  const scope = entries.filter(e => e.propertyId === entry.propertyId && e.currency === entry.currency);
  const matches = scope.filter(e => e.id === entry.reversedEntryId);
  const original = matches[0];
  if (matches.length !== 1 || !original || !validPostedJournal(original) || entry.entryDate < original.entryDate || Date.parse(entry.createdAt) < Date.parse(original.postedAt!) || !entry.events[0]?.reason?.trim()) return false;
  if (scope.some(e => e !== entry && e.reversedEntryId === original.id)) return false;
  const signature = (accountId:string,debit:number,credit:number) => JSON.stringify([accountId,debit,credit]);
  const expected = original.lines.map(l => signature(l.accountId,l.creditPiasters,l.debitPiasters)).sort();
  const actual = entry.lines.map(l => signature(l.accountId,l.debitPiasters,l.creditPiasters)).sort();
  return expected.length === actual.length && expected.every((v,i) => v === actual[i]);
}
export function postControlledJournal(c: FinanceContext & { entry: JournalEntry; entries: readonly JournalEntry[]; accounts: readonly ChartAccountPreview[]; periods: readonly LocalPeriod[] }): JournalEntry | null {
  const e = c.entry;
  const chart = scopedChart(c.accounts, c.propertyId);
  if (new Set(chart.map(a => a.id)).size !== chart.length || !Number.isFinite(Date.parse(e.createdAt)) || Date.parse(c.at) < Date.parse(e.createdAt)) return null;
  if (!financeActorAllowed(c) || e.propertyId !== c.propertyId || e.currency !== c.currency || e.status !== "draft" || !isLocalPeriodOpen(c.periods, c.propertyId, c.currency, e.entryDate) || e.lines.some((line) => !chart.some((account) => account.id === line.accountId && isChartAccountPostingEligible(account, e.entryDate, c.propertyId)))) return null;
  const current = c.entries.filter((row) => row.id === e.id && row.propertyId === c.propertyId && row.currency === c.currency);
  if (current.length !== 1 || current[0] !== e || !validReversal(e,c.entries)) return null;
  const rebuilt = buildJournalEntryDraft({ ...e, periodOpen: true, existingEntries: c.entries.filter((row) => row !== e) });
  if (typeof rebuilt === "string" || rebuilt.debitTotalPiasters !== e.debitTotalPiasters || rebuilt.creditTotalPiasters !== e.creditTotalPiasters) return null;
  const posted = postJournalEntry({ entry: e, periodOpen: true, approverId: c.actorId, postedAt: c.at });
  return typeof posted === "string" ? null : posted;
}
export function buildLocalTrialBalance(input: { propertyId: string; currency: string; month: string; accounts: readonly ChartAccountPreview[]; entries: readonly JournalEntry[] }) {
  if (!input.propertyId.trim() || !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.month) || !getCurrencyMetadata(input.currency)) return null;
  const chart = scopedChart(input.accounts, input.propertyId);
  if (new Set(chart.map(a => a.id)).size !== chart.length) return null;
  const rows = new Map<string, { accountId: string; code: string; name: string; debit: number; credit: number; balance: number }>();
  let totalDebit = 0, totalCredit = 0;
  const posted = input.entries.filter((e) => e.propertyId === input.propertyId && e.currency === input.currency && e.entryDate.slice(0, 7) === input.month && e.status === "posted");
  if (new Set(posted.map((e) => e.id)).size !== posted.length || new Set(posted.map(e => e.sourceReference.trim().toLowerCase())).size !== posted.length) return null;
  for (const e of posted) {
    if (!validPostedJournal(e)) return null;
    let d = 0, c = 0;
    for (const line of e.lines) {
      const account = chart.find((a) => a.id === line.accountId);
      if (!account || !Number.isSafeInteger(line.debitPiasters) || !Number.isSafeInteger(line.creditPiasters) || line.debitPiasters < 0 || line.creditPiasters < 0 || (line.debitPiasters > 0) === (line.creditPiasters > 0)) return null;
      d += line.debitPiasters; c += line.creditPiasters;
      const row = rows.get(account.id) ?? { accountId: account.id, code: account.code, name: account.name, debit: 0, credit: 0, balance: 0 };
      row.debit += line.debitPiasters; row.credit += line.creditPiasters; row.balance = row.debit - row.credit;
      if (![d,c,row.debit,row.credit,row.balance].every(Number.isSafeInteger)) return null;
      rows.set(account.id,row);
    }
    if (d !== c || d !== e.debitTotalPiasters || c !== e.creditTotalPiasters || d <= 0) return null;
    totalDebit += d; totalCredit += c;
    if (![totalDebit,totalCredit].every(Number.isSafeInteger)) return null;
  }
  return { rows: [...rows.values()].sort((a,b) => a.code.localeCompare(b.code)), totalDebit, totalCredit, postedCount: posted.length };
}

/** Posted movement detail for the same property, currency and period; no inferred opening balance. */
export function buildLocalLedgerDetail(input: { propertyId:string; currency:string; month:string; accounts:readonly ChartAccountPreview[]; entries:readonly JournalEntry[] }) {
 const report=buildLocalTrialBalance(input); if(!report) return null;
 const posted=input.entries.filter(e=>e.propertyId===input.propertyId && e.currency===input.currency && e.entryDate.slice(0,7)===input.month && e.status==="posted").sort((a,b)=>a.entryDate.localeCompare(b.entryDate)||a.id.localeCompare(b.id));
 const rows=posted.flatMap(e=>e.lines.map(line=>({entryId:e.id,date:e.entryDate,reference:e.sourceReference,description:e.description,accountId:line.accountId,lineId:line.id,debit:line.debitPiasters,credit:line.creditPiasters})));
 let revenue=0,expense=0;
 for(const row of report.rows){const a=scopedChart(input.accounts,input.propertyId).find(a=>a.id===row.accountId);if(a?.type==="revenue") revenue-=row.balance;if(a?.type==="expense") expense+=row.balance;if(!Number.isSafeInteger(revenue)||!Number.isSafeInteger(expense))return null;}
 const net=revenue-expense;if(!Number.isSafeInteger(net))return null;
 return {rows,revenue,expense,net};
}
