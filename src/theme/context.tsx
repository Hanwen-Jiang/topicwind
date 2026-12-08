import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "topicwind_theme";

function detectInitialTheme(): { theme: ThemeMode; explicit: boolean } {
  if (typeof window === "undefined") {
    return { theme: "light", explicit: false };
  }
  const params = new URLSearchParams(window.location.search);
  const urlTheme = params.get("theme");
  if (urlTheme === "dark" || urlTheme === "light") {
    return { theme: urlTheme, explicit: true };
  }
  if (typeof document !== "undefined") {
    const domTheme = document.documentElement.dataset.theme;
    if (domTheme === "dark" || domTheme === "light") {
      return {
        theme: domTheme,
        explicit: document.documentElement.dataset.themeExplicit === "1",
      };
    }
  }
  const prefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  return { theme: prefersDark ? "dark" : "light", explicit: false };
}

function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document === "undefined") return;
  const isDark = theme === "dark";
  const root = document.documentElement;
  if (root.classList.contains("dark") !== isDark) {
    root.classList.toggle("dark", isDark);
  }
  if (root.dataset.theme !== theme) {
    root.dataset.theme = theme;
  }
  if (root.style.colorScheme !== theme) {
    root.style.colorScheme = theme;
  }
  const nextColor = isDark ? "#000000" : "#ffffff";
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme && metaTheme.getAttribute("content") !== nextColor) {
    metaTheme.setAttribute("content", nextColor);
  }
}

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => detectInitialTheme(), []);
  const [theme, setThemeState] = useState<ThemeMode>(initial.theme);
  const [explicit, setExplicit] = useState<boolean>(initial.explicit);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    if (explicit || typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === "dark" || saved === "light") {
          document.cookie = `tw_theme=${saved}; path=/; max-age=31536000; SameSite=Lax`;
          setExplicit(true);
          setThemeState(saved);
        }
      } catch {
        // ignore storage errors
      }
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [explicit]);

  useEffect(() => {
    if (explicit || typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => {
      setThemeState(e.matches ? "dark" : "light");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [explicit]);

  const persistUrlAndStorage = useCallback((next: ThemeMode) => {
    setExplicit(true);
    setThemeState(next);
    if (typeof document !== "undefined") {
      document.cookie = `tw_theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("theme")) {
        url.searchParams.set("theme", next);
        window.history.replaceState(null, "", url.toString());
      }
    } catch {
      // ignore URL errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    persistUrlAndStorage(theme === "dark" ? "light" : "dark");
  }, [theme, persistUrlAndStorage]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === "dark",
      setTheme: persistUrlAndStorage,
      toggleTheme,
    }),
    [theme, persistUrlAndStorage, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
