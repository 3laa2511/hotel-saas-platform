/** Supported interface languages. Arabic is the default. */
export type Locale = "ar" | "en";
export type Direction = "rtl" | "ltr";

/** Content that arrives in both languages (names, titles). The API is expected to return the same shape. */
export interface LocalizedText {
  ar: string;
  en: string;
}

export type IsoDate = string; // "2026-03-14"
export type ClockTime = string; // "14:30", property-local, 24h