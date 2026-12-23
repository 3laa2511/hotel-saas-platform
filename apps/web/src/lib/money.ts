export interface CurrencyMetadata {
  code: string;
  minorUnitExponent: number;
}
export const SUPPORTED_CURRENCIES: Readonly<Record<string, CurrencyMetadata>> = {
  EGP: { code: "EGP", minorUnitExponent: 2 },
  USD: { code: "USD", minorUnitExponent: 2 },
  EUR: { code: "EUR", minorUnitExponent: 2 },
  GBP: { code: "GBP", minorUnitExponent: 2 },
  SAR: { code: "SAR", minorUnitExponent: 2 },
  AED: { code: "AED", minorUnitExponent: 2 },
  JPY: { code: "JPY", minorUnitExponent: 0 },
  KWD: { code: "KWD", minorUnitExponent: 3 },
  BHD: { code: "BHD", minorUnitExponent: 3 },
};
export function getCurrencyMetadata(currency: string | null | undefined): CurrencyMetadata | null {
  if (!currency) return null;
  return SUPPORTED_CURRENCIES[currency.toUpperCase()] ?? null;
}
export function parseMoneyToMinorUnits(value: string, currency: string): number | null {
  const metadata = getCurrencyMetadata(currency);
  if (!metadata) return null;
  const normalized = value.trim();
  const fraction =
    metadata.minorUnitExponent === 0 ? "" : `(?:\\.\\d{1,${metadata.minorUnitExponent}})?`;
  if (!new RegExp(`^\\d+${fraction}$`).test(normalized)) return null;
  const [major, decimal = ""] = normalized.split(".");
  const scale = 10 ** metadata.minorUnitExponent;
  const amount =
    Number(major) * scale +
    Number(
      (decimal + "0".repeat(metadata.minorUnitExponent)).slice(0, metadata.minorUnitExponent) || 0,
    );
  return Number.isSafeInteger(amount) ? amount : null;
}
export function formatMinorUnits(
  amount: number,
  currency: string,
  locale: "ar" | "en" = "en",
): string {
  const metadata = getCurrencyMetadata(currency);
  if (!metadata || !Number.isSafeInteger(amount)) return "—";
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en", {
    style: "currency",
    currency: metadata.code,
    minimumFractionDigits: metadata.minorUnitExponent,
    maximumFractionDigits: metadata.minorUnitExponent,
  }).format(amount / 10 ** metadata.minorUnitExponent);
}
export function formatMinorUnitsAsInput(amount: number, currency: string): string {
  const metadata = getCurrencyMetadata(currency);
  if (!metadata || !Number.isSafeInteger(amount)) return "";
  return (amount / 10 ** metadata.minorUnitExponent).toFixed(metadata.minorUnitExponent);
}

/** Format a monetary amount expressed in major currency units. */
export function formatMajorUnits(
  amount: number,
  currency: string,
  locale: "ar" | "en" = "en",
): string {
  const metadata = getCurrencyMetadata(currency);
  if (!metadata || !Number.isFinite(amount)) return "—";
  const minorUnits = Math.round(amount * 10 ** metadata.minorUnitExponent);
  if (!Number.isSafeInteger(minorUnits)) return "—";
  return formatMinorUnits(minorUnits, currency, locale);
}
