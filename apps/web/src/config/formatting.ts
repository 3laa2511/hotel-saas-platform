/**
 * Display formatting, kept in one place so it can later be driven by company or property settings.
 * No currency and no jurisdiction is assumed: `currency: null` renders money as a plain amount.
 */
export interface FormattingConfig {
  /** Digits used in both languages. "latn" keeps room IDs and amounts identical in Arabic and English. */
  numberingSystem: "latn" | "arab";
  /** ISO 4217 code, or null while the company currency is not configured. */
  currency: string | null;
  moneyFractionDigits: number;
  calendar: "gregory";
}

export const formattingConfig: FormattingConfig = {
  numberingSystem: "latn",
  currency: null,
  moneyFractionDigits: 2,
  calendar: "gregory",
};