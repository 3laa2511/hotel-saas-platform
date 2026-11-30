import { DirectionProvider } from "@radix-ui/react-direction";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  DEFAULT_LOCALE,
  DIRECTIONS,
  LOCALE_STORAGE_KEY,
  MESSAGES,
  THEME_STORAGE_KEY,
  isLocale,
} from "@/i18n/config";
import type { Messages } from "@/i18n/messages.ar";
import { createFormatters, type Formatters } from "@/lib/format";
import type { Direction, Locale, LocalizedText } from "@/types";

export type Theme = "light" | "dark";

interface PreferencesContextValue {
  locale: Locale;
  dir: Direction;
  /** Typed message catalogue for the active language: `t.nav.modules.rooms`. */
  t: Messages;
  /** Picks the active language from bilingual content. */
  pick: (text: LocalizedText) => string;
  format: Formatters;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  theme: Theme;
  toggleTheme: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/**
 * Language, direction and theme. The server always renders the defaults (Arabic, RTL, light);
 * saved choices are applied after hydration here and before paint by i18n/boot-script.ts.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const savedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(savedLocale)) setLocaleState(savedLocale);
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = DIRECTIONS[locale];
    root.removeAttribute("data-locale-pending");
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      locale,
      dir: DIRECTIONS[locale],
      t: MESSAGES[locale],
      pick: (text) => text[locale],
      format: createFormatters(locale),
      setLocale,
      toggleLocale: () => setLocale(locale === "ar" ? "en" : "ar"),
      theme,
      toggleTheme,
    }),
    [locale, theme, setLocale, toggleTheme],
  );

  return (
    <PreferencesContext.Provider value={value}>
      <DirectionProvider dir={value.dir}>{children}</DirectionProvider>
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences must be used inside PreferencesProvider");
  return context;
}