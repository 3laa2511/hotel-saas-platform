export interface JournalLineDraft {
  id: string;
  accountId: string;
  memo: string;
  debitPiasters: number;
  creditPiasters: number;
}
export interface JournalEntry {
  id: string;
  propertyId: string;
  entryDate: string;
  currency: string;
  description: string;
  sourceReference: string;
  status: "draft" | "posted" | "reversed";
  lines: JournalLineDraft[];
  debitTotalPiasters: number;
  creditTotalPiasters: number;
  createdBy: string;
  createdAt: string;
  postedBy?: string;
  postedAt?: string;
  reversedEntryId?: string;
  events: { id: string; action: string; actorId: string; at: string; reason?: string }[];
}
export type JournalDraftError =
  | "property_required" | "entry_date_invalid" | "currency_invalid" | "description_required"
  | "source_reference_required" | "source_reference_duplicate" | "entry_id_duplicate" | "actor_required"
  | "period_closed" | "too_few_lines" | "duplicate_line_id" | "account_required"
  | "line_amount_invalid" | "line_side_invalid" | "journal_out_of_range" | "journal_unbalanced";

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(value + "T00:00:00.000Z");
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

/** Creates a balanced journal draft only; it never posts to an accounting ledger. */
export function buildJournalEntryDraft(input: {
  id: string;
  propertyId: string;
  entryDate: string;
  currency: string;
  description: string;
  sourceReference: string;
  createdBy: string;
  createdAt: string;
  periodOpen: boolean;
  lines: readonly JournalLineDraft[];
  existingEntries?: readonly JournalEntry[];
}): JournalEntry | JournalDraftError {
  if (!input.id.trim()) return "entry_id_duplicate";
  if ((input.existingEntries ?? []).some((entry) => entry.propertyId === input.propertyId && entry.id === input.id)) return "entry_id_duplicate";
  if (!input.propertyId.trim()) return "property_required";
  if (!validDate(input.entryDate)) return "entry_date_invalid";
  if (!/^[A-Z]{3}$/.test(input.currency)) return "currency_invalid";
  if (!input.description.trim()) return "description_required";
  if (!input.sourceReference.trim()) return "source_reference_required";
  if (!input.createdBy.trim() || !Number.isFinite(Date.parse(input.createdAt))) return "actor_required";
  if (!input.periodOpen) return "period_closed";
  if ((input.existingEntries ?? []).some((entry) =>
    entry.propertyId === input.propertyId && entry.sourceReference.trim().toLocaleLowerCase() === input.sourceReference.trim().toLocaleLowerCase()
  )) return "source_reference_duplicate";
  if (input.lines.length < 2) return "too_few_lines";
  const ids = input.lines.map((line) => line.id.trim());
  if (ids.some((id) => !id) || new Set(ids).size !== ids.length) return "duplicate_line_id";
  let debitTotalPiasters = 0;
  let creditTotalPiasters = 0;
  for (const line of input.lines) {
    if (!line.accountId.trim()) return "account_required";
    if (!Number.isSafeInteger(line.debitPiasters) || !Number.isSafeInteger(line.creditPiasters)
      || line.debitPiasters < 0 || line.creditPiasters < 0) return "line_amount_invalid";
    const hasDebit = line.debitPiasters > 0;
    const hasCredit = line.creditPiasters > 0;
    if (hasDebit === hasCredit) return "line_side_invalid";
    debitTotalPiasters += line.debitPiasters;
    creditTotalPiasters += line.creditPiasters;
    if (!Number.isSafeInteger(debitTotalPiasters) || !Number.isSafeInteger(creditTotalPiasters)) return "journal_out_of_range";
  }
  if (debitTotalPiasters <= 0 || creditTotalPiasters <= 0 || debitTotalPiasters !== creditTotalPiasters) return "journal_unbalanced";
  return {
    id: input.id,
    propertyId: input.propertyId,
    entryDate: input.entryDate,
    currency: input.currency,
    description: input.description.trim(),
    sourceReference: input.sourceReference.trim(),
    status: "draft",
    lines: input.lines.map((line) => ({ ...line, accountId: line.accountId.trim(), memo: line.memo.trim() })),
    debitTotalPiasters,
    creditTotalPiasters,
    createdBy: input.createdBy.trim(),
    createdAt: input.createdAt,
    events: [{ id: input.id + "-E1", action: "Balanced journal draft created", actorId: input.createdBy.trim(), at: input.createdAt }],
  };
}

/** Posting requires an open period and a distinct approver; the draft itself remains unchanged. */
export function canPostJournalEntry(input: {
  entry: JournalEntry;
  periodOpen: boolean;
  approverId: string;
}): boolean {
  return input.entry.status === "draft" && input.periodOpen && Boolean(input.approverId.trim())
    && input.approverId.trim() !== input.entry.createdBy
    && input.entry.debitTotalPiasters > 0
    && input.entry.debitTotalPiasters === input.entry.creditTotalPiasters
    && input.entry.lines.length >= 2;
}

/** Returns a posted copy only after the independent approval gate has passed. */
export function postJournalEntry(input: {
  entry: JournalEntry;
  periodOpen: boolean;
  approverId: string;
  postedAt: string;
}): JournalEntry | "posting_not_allowed" | "posting_timestamp_invalid" {
  if (!canPostJournalEntry(input)) return "posting_not_allowed";
  if (!Number.isFinite(Date.parse(input.postedAt))) return "posting_timestamp_invalid";
  return {
    ...input.entry,
    status: "posted",
    postedBy: input.approverId.trim(),
    postedAt: input.postedAt,
    events: [...input.entry.events, {
      id: input.entry.id + "-E" + (input.entry.events.length + 1),
      action: "Journal entry posted after independent approval",
      actorId: input.approverId.trim(),
      at: input.postedAt,
    }],
  };
}

/** A reversal is a new balanced draft; the original posted entry is never edited or deleted. */
export function buildJournalReversalDraft(input: {
  original: JournalEntry;
  id: string;
  createdBy: string;
  createdAt: string;
  reason: string;
  reversalDate: string;
  periodOpen: boolean;
  existingEntries?: readonly JournalEntry[];
}): JournalEntry | JournalDraftError | "original_not_posted" | "reversal_reason_required" {
  if (input.original.status !== "posted") return "original_not_posted";
  if (!input.reason.trim()) return "reversal_reason_required";
  const reversal = buildJournalEntryDraft({
    id: input.id,
    propertyId: input.original.propertyId,
    entryDate: input.reversalDate,
    currency: input.original.currency,
    description: "Reversal of " + input.original.id + ": " + input.reason.trim(),
    sourceReference: "reversal:" + input.original.id,
    createdBy: input.createdBy,
    createdAt: input.createdAt,
    periodOpen: input.periodOpen,
    ...(input.existingEntries ? { existingEntries: input.existingEntries } : {}),
    lines: input.original.lines.map((line, index) => ({
      ...line,
      id: input.id + "-L" + (index + 1),
      debitPiasters: line.creditPiasters,
      creditPiasters: line.debitPiasters,
    })),
  });
  if (typeof reversal === "string") return reversal;
  return {
    ...reversal,
    reversedEntryId: input.original.id,
    events: [{ ...reversal.events[0]!, reason: input.reason.trim() }],
  };
}

export type ChartAccountType = "asset" | "liability" | "equity" | "revenue" | "expense";
export type ChartAccountScope = "company" | "property";
export interface ChartAccountPreview {
  id: string;
  code: string;
  name: string;
  type: ChartAccountType;
  scope: ChartAccountScope;
  propertyId?: string;
  parentId?: string;
  activeFrom: string;
  activeTo?: string;
  status: "active" | "inactive";
  postingAllowed: boolean;
}
export type ChartAccountError = "account_id_required" | "account_code_required" | "account_name_required" | "account_type_invalid" | "account_scope_invalid" | "account_property_required" | "account_company_scope_invalid" | "account_code_duplicate" | "account_date_invalid" | "account_period_invalid" | "account_parent_not_found" | "account_parent_type_mismatch" | "account_parent_scope_mismatch" | "account_parent_period_mismatch" | "account_parent_must_not_post" | "account_parent_has_postings" | "account_parent_inactive";

/** Creates a chart-account preview record; it does not change a statutory or server-owned chart. */
export function createChartAccountPreview(input: { account: ChartAccountPreview; existing: readonly ChartAccountPreview[]; existingEntries?: readonly JournalEntry[] }): ChartAccountPreview | ChartAccountError {
  const account = input.account;
  if (!account.id.trim()) return "account_id_required";
  if (input.existing.some((item) => item.id === account.id)) return "account_id_required";
  if (!account.code.trim()) return "account_code_required";
  if (!account.name.trim()) return "account_name_required";
  if (!["asset", "liability", "equity", "revenue", "expense"].includes(account.type)) return "account_type_invalid";
  if (account.scope !== "company" && account.scope !== "property") return "account_scope_invalid";
  if (account.scope === "property" && !account.propertyId?.trim()) return "account_property_required";
  if (account.scope === "company" && account.propertyId) return "account_company_scope_invalid";
  const normalizedCode = account.code.trim().toLocaleLowerCase();
  if (input.existing.some((item) => item.code.trim().toLocaleLowerCase() === normalizedCode && item.scope === account.scope && (account.scope === "company" || item.propertyId === account.propertyId))) return "account_code_duplicate";
  if (!validDate(account.activeFrom) || (account.activeTo && !validDate(account.activeTo))) return "account_date_invalid";
  if (account.activeTo && account.activeTo < account.activeFrom) return "account_period_invalid";
  if (account.status !== "active" && account.status !== "inactive") return "account_scope_invalid";
  if (account.parentId) {
    const parent = input.existing.find((item) => item.id === account.parentId);
    if (!parent) return "account_parent_not_found";
    if (parent.status !== "active") return "account_parent_inactive";
    if (parent.type !== account.type) return "account_parent_type_mismatch";
    if (parent.scope === "property" && (account.scope !== "property" || account.propertyId !== parent.propertyId)) return "account_parent_scope_mismatch";
    // A leaf child may post; the caller converts its parent to a non-posting header.
    if (parent.activeFrom > account.activeFrom || (parent.activeTo && (!account.activeTo || parent.activeTo < account.activeTo))) return "account_parent_period_mismatch";
    if ((input.existingEntries ?? []).some((entry) => entry.lines.some((line) => line.accountId === parent.id))) return "account_parent_has_postings";
  }
  return { ...account, code: account.code.trim(), name: account.name.trim() };
}

/** An account can be selected for a journal only when its scope, status and effective dates match. */
export function isChartAccountPostingEligible(account: ChartAccountPreview, entryDate: string, propertyId: string): boolean {
  if (account.status !== "active" || !account.postingAllowed || !validDate(entryDate)) return false;
  if (account.activeFrom > entryDate || (account.activeTo && account.activeTo < entryDate)) return false;
  return account.scope === "company" || (account.scope === "property" && account.propertyId === propertyId);
}
