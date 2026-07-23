import { createContext, useState, useCallback, type ReactNode } from "react";
import type { Language, TranslationKey } from "@/lib/types";
import { en } from "@/i18n/en";
import { ms } from "@/i18n/ms";

const STORAGE_KEY = "banjir-language";
const DEFAULT_LANGUAGE: Language = "en";

const translations = { en, ms } as const;

export interface I18nContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

export const I18nContext = createContext<I18nContextValue | null>(null);

function getInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "ms") {
      return stored;
    }
  } catch {
    // localStorage may be unavailable
  }
  return DEFAULT_LANGUAGE;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // localStorage may be unavailable
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      const value = translations[language][key];
      if (value !== undefined) {
        return value;
      }
      // Fall back to English if key is missing in the active language
      return translations.en[key] ?? key;
    },
    [language]
  );

  return (
    <I18nContext value={{ language, setLanguage, t }}>
      {children}
    </I18nContext>
  );
}
