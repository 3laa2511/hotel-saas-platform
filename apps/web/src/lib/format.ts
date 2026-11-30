import { formattingConfig, type FormattingConfig } from "@/config/formatting";
import type { IsoDate, Locale } from "@/types";

export interface Formatters {
  number: (value: number) => string;
  percent: (value: number, fractionDigits?: number) => string;
  signedPoints: (value: number) => string;
  money: (amount: number) => string;
  longDate: (date: IsoDate) => string;
  shortDay: (date: IsoDate) => string;
  dayOfMonth: (date: IsoDate) => string;
}

/** Dates in fixtures and API payloads are property-local calendar days, so they are formatted in UTC. */
function parseIsoDate(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function createFormatters(
  locale: Locale,
  config: FormattingConfig = formattingConfig,
): Formatters {
  const base = { numberingSystem: config.numberingSystem } as const;
  const dateBase = { ...base, calendar: config.calendar, timeZone: "UTC" } as const;

  const number = new Intl.NumberFormat(locale, base);
  const signed = new Intl.NumberFormat(locale, {
    ...base,
    signDisplay: "exceptZero",
    maximumFractionDigits: 1,
  });
  const amount = new Intl.NumberFormat(locale, {
    ...base,
    minimumFractionDigits: config.moneyFractionDigits,
    maximumFractionDigits: config.moneyFractionDigits,
  });
  const longDate = new Intl.DateTimeFormat(locale, {
    ...dateBase,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const shortDay = new Intl.DateTimeFormat(locale, {
    ...dateBase,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const dayOfMonth = new Intl.DateTimeFormat(locale, { ...dateBase, day: "numeric" });

  return {
    number: (value) => number.format(value),
    percent: (value, fractionDigits = 0) =>
      `${new Intl.NumberFormat(locale, {
        ...base,
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      }).format(value)}%`,
    signedPoints: (value) => signed.format(value),
    money: (value) =>
      config.currency ? `${amount.format(value)} ${config.currency}` : amount.format(value),
    longDate: (date) => longDate.format(parseIsoDate(date)),
    shortDay: (date) => shortDay.format(parseIsoDate(date)),
    dayOfMonth: (date) => dayOfMonth.format(parseIsoDate(date)),
  };
}