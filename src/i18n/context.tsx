import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Locale = "zh" | "en";

const STORAGE_KEY = "topicwind_lang";

export function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "zh";
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  if (urlLang === "en" || urlLang === "zh") return urlLang;

  if (typeof document !== "undefined") {
    if (document.documentElement.lang === "en") return "en";
  }

  return "zh";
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
    if (typeof document !== "undefined") {
      document.cookie = `tw_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures
    }
    try {
      const url = new URL(window.location.href);
      if (next === "en") {
        url.searchParams.set("lang", "en");
      } else {
        url.searchParams.delete("lang");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {
      // Ignore URL update failures
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "zh" ? "en" : "zh");
  }, [lang, setLang]);

  useEffect(() => {
    const nextHtmlLang = lang === "zh" ? "zh-CN" : "en";
    if (document.documentElement.lang !== nextHtmlLang) {
      document.documentElement.lang = nextHtmlLang;
    }
    try {
      const url = new URL(window.location.href);
      const urlLang = url.searchParams.get("lang");
      if (lang === "en" && urlLang !== "en") {
        url.searchParams.set("lang", "en");
        window.history.replaceState({}, "", url.toString());
      } else if (lang === "zh" && urlLang === "zh") {
        url.searchParams.delete("lang");
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // Ignore URL sync failures
    }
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
