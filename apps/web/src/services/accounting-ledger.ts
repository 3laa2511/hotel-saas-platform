/** Double-entry journal draft and approval rules; preview-only until the accounting API is approved. */
export {
  buildJournalEntryDraft,
  buildJournalReversalDraft,
  canPostJournalEntry,
  postJournalEntry,
  createChartAccountPreview,
  isChartAccountPostingEligible,
  type JournalDraftError,
  type JournalEntry,
  type ChartAccountPreview,
  type ChartAccountType,
  type ChartAccountScope,
  type ChartAccountError,
  type JournalLineDraft,
} from "@/fixtures/accounting-ledger";
