import type { Direction, Locale } from "@/types";

import { ar, type Messages } from "./messages.ar";
import { en } from "./messages.en";

export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALES: readonly Locale[] = ["ar", "en"];
export const LOCALE_STORAGE_KEY = "hotel-ops.locale";
export const THEME_STORAGE_KEY = "hotel-ops.theme";

export const MESSAGES: Record<Locale, Messages> = { ar, en };
export const DIRECTIONS: Record<Locale, Direction> = { ar: "rtl", en: "ltr" };

export function isLocale(value: unknown): value is Locale {
  return value === "ar" || value === "en";
}