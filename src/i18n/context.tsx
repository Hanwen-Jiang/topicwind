import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Locale = "zh" | "en";

const STORAGE_KEY = "topicwind_lang";

export function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "zh";
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  if (urlLang === "en" || urlLang === "zh") return urlLang;

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "zh") return saved;
  } catch {
    // Ignore storage access errors in private contexts
  }

  return /^zh/i.test(window.navigator.language || "") ? "zh" : "en";
}

interface I18nContextValue {
  lang: Locale;
  isEn: boolean;
  setLang: (next: Locale) => void;
  toggleLang: () => void;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "zh",
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Locale>(detectInitialLocale);

  const setLang = useCallback((next: Locale) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", next);
      window.history.replaceState({}, "", url.toString());
    } catch {
      // Ignore URL update failures
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "zh" ? "en" : "zh");
  }, [lang, setLang]);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title =
      lang === "zh"
        ? "TopicWind · 知风 — 跨学科顶会顶刊与科研风向趋势 (topicwind.com)"
        : "TopicWind — Academic Research & Flagship Venue Trend Radar (topicwind.com)";
  }, [lang]);

  return (
    <I18nContext.Provider value={{ lang, isEn: lang === "en", setLang, toggleLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
