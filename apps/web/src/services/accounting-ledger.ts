/** Double-entry journal draft and approval rules; preview-only until the accounting API is approved. */
export {
  buildJournalEntryDraft,
  buildJournalReversalDraft,
  canPostJournalEntry,
  postJournalEntry,
  type JournalDraftError,
  type JournalEntry,
  type JournalLineDraft,
} from "@/fixtures/accounting-ledger";
