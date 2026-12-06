import { describe, expect, it } from "vitest";
import {
  buildJournalEntryDraft,
  buildJournalReversalDraft,
  canPostJournalEntry,
  postJournalEntry,
  type JournalEntry,
} from "@/services/accounting-ledger";

const lines = [
  { id: "L1", accountId: "cash-account", memo: "Cash received", debitPiasters: 15000, creditPiasters: 0 },
  { id: "L2", accountId: "guest-revenue-account", memo: "Revenue recognized", debitPiasters: 0, creditPiasters: 15000 },
];
const base = {
  id: "JE-001", propertyId: "PROP-1", entryDate: "2026-12-06", currency: "EGP",
  description: "Sample journal", sourceReference: "folio-payment:PAY-001",
  createdBy: "FIN-1", createdAt: "2026-12-06T10:00:00.000Z", periodOpen: true, lines,
};

describe("double-entry journal preview", () => {
  it("builds a balanced draft without posting it", () => {
    const result = buildJournalEntryDraft(base);
    expect(result).toMatchObject({
      id: "JE-001", status: "draft", debitTotalPiasters: 15000,
      creditTotalPiasters: 15000, currency: "EGP",
    });
  });
  it("rejects an unbalanced journal and a line with both debit and credit", () => {
    expect(buildJournalEntryDraft({ ...base, lines: [lines[0]!, { ...lines[1]!, creditPiasters: 14000 }] })).toBe("journal_unbalanced");
    expect(buildJournalEntryDraft({ ...base, lines: [{ ...lines[0]!, creditPiasters: 1 }, lines[1]!] })).toBe("line_side_invalid");
  });
  it("rejects missing accounts, duplicate line IDs and invalid minor-unit amounts", () => {
    expect(buildJournalEntryDraft({ ...base, lines: [lines[0]!, { ...lines[1]!, accountId: " " }] })).toBe("account_required");
    expect(buildJournalEntryDraft({ ...base, lines: [lines[0]!, { ...lines[1]!, id: "L1" }] })).toBe("duplicate_line_id");
    expect(buildJournalEntryDraft({ ...base, lines: [lines[0]!, { ...lines[1]!, creditPiasters: 1.5 }] })).toBe("line_amount_invalid");
  });
  it("rejects invalid dates, currencies, closed periods and duplicate source references", () => {
    expect(buildJournalEntryDraft({ ...base, entryDate: "2026-02-30" })).toBe("entry_date_invalid");
    expect(buildJournalEntryDraft({ ...base, currency: "EGP1" })).toBe("currency_invalid");
    expect(buildJournalEntryDraft({ ...base, periodOpen: false })).toBe("period_closed");
    const existing = buildJournalEntryDraft(base) as JournalEntry;
    expect(buildJournalEntryDraft({ ...base, id: "JE-002", existingEntries: [existing] })).toBe("source_reference_duplicate");
  });
  it("rejects totals outside safe integer minor-unit range", () => {
    expect(buildJournalEntryDraft({
      ...base,
      lines: [
        { id: "L1", accountId: "A", memo: "", debitPiasters: Number.MAX_SAFE_INTEGER, creditPiasters: 0 },
        { id: "L2", accountId: "B", memo: "", debitPiasters: 0, creditPiasters: Number.MAX_SAFE_INTEGER },
        { id: "L3", accountId: "C", memo: "", debitPiasters: 1, creditPiasters: 0 },
      ],
    })).toBe("journal_out_of_range");
  });
  it("requires an open period and a different approver before posting", () => {
    const draft = buildJournalEntryDraft(base) as JournalEntry;
    expect(canPostJournalEntry({ entry: draft, periodOpen: true, approverId: "FIN-1" })).toBe(false);
    expect(canPostJournalEntry({ entry: draft, periodOpen: false, approverId: "FIN-2" })).toBe(false);
    expect(canPostJournalEntry({ entry: draft, periodOpen: true, approverId: "FIN-2" })).toBe(true);
    expect(postJournalEntry({ entry: draft, periodOpen: true, approverId: "FIN-2", postedAt: "invalid" })).toBe("posting_timestamp_invalid");
    expect(postJournalEntry({ entry: draft, periodOpen: true, approverId: "FIN-2", postedAt: "2026-12-06T11:00:00.000Z" })).toMatchObject({ status: "posted", postedBy: "FIN-2" });
    expect(draft.status).toBe("draft");
  });
  it("creates a separate reversing draft and preserves the original posted entry", () => {
    const draft = buildJournalEntryDraft(base) as JournalEntry;
    const posted = postJournalEntry({ entry: draft, periodOpen: true, approverId: "FIN-2", postedAt: "2026-12-06T11:00:00.000Z" }) as JournalEntry;
    const reversal = buildJournalReversalDraft({
      original: posted, id: "JE-REV-001", createdBy: "FIN-3", createdAt: "2026-12-06T12:00:00.000Z",
      reason: "Correct source allocation", reversalDate: "2026-12-07", periodOpen: true,
    });
    expect(reversal).toMatchObject({
      status: "draft", entryDate: "2026-12-07", reversedEntryId: "JE-001", debitTotalPiasters: 15000,
      creditTotalPiasters: 15000,
      lines: [
        { debitPiasters: 0, creditPiasters: 15000 },
        { debitPiasters: 15000, creditPiasters: 0 },
      ],
    });
    expect(posted.status).toBe("posted");
    expect(buildJournalReversalDraft({ original: draft, id: "JE-REV-002", createdBy: "FIN-3", createdAt: "2026-12-06T12:00:00.000Z", reason: "Bad draft", reversalDate: "2026-12-07", periodOpen: true })).toBe("original_not_posted");
  });
});
