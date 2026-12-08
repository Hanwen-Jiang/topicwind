import "./index.css";
import type { BootHandoffState } from "./mountApp";

if (typeof window !== "undefined") {
  const sp = new URLSearchParams(window.location.search);
  const isDeepRoute =
    window.location.pathname !== "/" || sp.has("pack") || sp.has("q");
  const isDesktopFinePointer =
    window.innerWidth >= 768 &&
    !(
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches
    );

  let bootScheduled = false;
  let booted = false;
  const pending: BootHandoffState = {};

  const detachPreMountHandlers = () => {
    intentEvents.forEach((ev) => window.removeEventListener(ev, onFirstIntent));
    revealEvents.forEach((ev) => window.removeEventListener(ev, onFirstScroll));
    document.removeEventListener("click", onPreMountClick, true);
    document.removeEventListener("submit", onPreMountSubmit, true);
  };

  const triggerBoot = (patch?: BootHandoffState) => {
    if (patch) Object.assign(pending, patch);
    if (bootScheduled || booted) return;
    bootScheduled = true;
    void import("./mountApp").then(({ mountTopicWindApp }) => {
      booted = true;
      detachPreMountHandlers();
      mountTopicWindApp({ ...pending });
    });
  };

  const onFirstIntent = () => {
    triggerBoot({ fromInteraction: true });
  };

  const onFirstScroll = () => {
    triggerBoot({ fromInteraction: true, activateBelowFold: true });
  };

  const onPreMountClick = (e: MouseEvent) => {
    if (booted) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const actionEl = target.closest<HTMLElement>("[data-ssr-action]");
    if (actionEl) {
      const action = actionEl.dataset.ssrAction;
      if (action === "toggle-theme") {
        e.preventDefault();
        const root = document.documentElement;
        const nextDark = !root.classList.contains("dark");
        const nextTheme = nextDark ? "dark" : "light";
        root.classList.toggle("dark", nextDark);
        root.dataset.theme = nextTheme;
        root.dataset.themeExplicit = "1";
        root.style.colorScheme = nextTheme;
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", nextDark ? "#000000" : "#ffffff");
        document.cookie = `tw_theme=${nextTheme}; path=/; max-age=31536000; SameSite=Lax`;
        try {
          window.localStorage.setItem("topicwind_theme", nextTheme);
        } catch {
          // ignore
        }
        triggerBoot({ fromInteraction: true });
        return;
      }
      if (action === "open-pool") {
        e.preventDefault();
        triggerBoot({ fromInteraction: true, openPool: true });
        return;
      }
      if (action === "open-filters") {
        e.preventDefault();
        triggerBoot({ fromInteraction: true, openFilters: true });
        return;
      }
      if (action === "shortcuts") {
        e.preventDefault();
        triggerBoot({ fromInteraction: true, openShortcuts: true });
        return;
      }
    }

    const langEl = target.closest<HTMLAnchorElement>("[data-ssr-lang]");
    if (langEl) {
      e.preventDefault();
      const nextLang = langEl.dataset.ssrLang === "en" ? "en" : "zh";
      document.documentElement.lang = nextLang === "en" ? "en" : "zh-CN";
      document.cookie = `tw_lang=${nextLang}; path=/; max-age=31536000; SameSite=Lax`;
      try {
        window.localStorage.setItem("topicwind_lang", nextLang);
      } catch {
        // ignore
      }
      try {
        const url = new URL(window.location.href);
        if (nextLang === "en") {
          url.searchParams.set("lang", "en");
        } else {
          url.searchParams.delete("lang");
        }
        window.history.replaceState({}, "", url.toString());
      } catch {
        // ignore
      }
      triggerBoot({ fromInteraction: true });
      return;
    }

    const packEl = target.closest<HTMLAnchorElement>("[data-ssr-pack]");
    if (packEl) {
      const packId = packEl.dataset.ssrPack;
      if (packId) {
        e.preventDefault();
        triggerBoot({ fromInteraction: true, packId });
        return;
      }
    }

    const realmEl = target.closest<HTMLAnchorElement>("[data-ssr-realm]");
    if (realmEl) {
      const slug = realmEl.dataset.ssrRealm;
      if (slug) {
        e.preventDefault();
        try {
          const url = new URL(realmEl.href, window.location.origin);
          window.history.pushState({}, "", `${url.pathname}${url.search}`);
        } catch {
          // ignore
        }
        triggerBoot({ fromInteraction: true });
      }
    }
  };

  const onPreMountSubmit = (e: SubmitEvent) => {
    if (booted) return;
    const form = (e.target as HTMLElement | null)?.closest<HTMLFormElement>(
      "[data-ssr-search-form]"
    );
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector<HTMLInputElement>("[data-ssr-search-input]");
    const val = input?.value?.trim() || "";
    if (!val) {
      input?.focus();
      triggerBoot({ fromInteraction: true, focusSearch: true });
      return;
    }
    triggerBoot({ fromInteraction: true, submitSearch: true, searchDraft: val });
  };

  const intentEvents = [
    "touchstart",
    "touchmove",
    "pointerdown",
    "mousemove",
    "keydown",
    "focusin",
  ] as const;
  const revealEvents = ["scroll", "wheel"] as const;

  if (isDeepRoute || isDesktopFinePointer) {
    triggerBoot({ fromInteraction: false });
  } else {
    intentEvents.forEach((ev) =>
      window.addEventListener(ev, onFirstIntent, { once: true, passive: true })
    );
    revealEvents.forEach((ev) =>
      window.addEventListener(ev, onFirstScroll, { once: true, passive: true })
    );
    document.addEventListener("click", onPreMountClick, true);
    document.addEventListener("submit", onPreMountSubmit, true);
  }

  let fontsLoaded = false;
  const fontEvents = [
    "pointerdown",
    "mousemove",
    "touchstart",
    "keydown",
    "wheel",
    "scroll",
  ] as const;
  const FONT_URLS = [
    "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Newsreader:opsz,wght@6..72,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=optional",
    "https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600&display=optional&text=%E7%9F%A5%E9%A3%8E%E5%AD%A6%E6%9C%AF%E4%B9%8B%E5%AF%9F%E5%89%8D%E6%B2%BF%E6%BD%AE%EF%BC%8C",
  ];
  const cleanupFonts = () => {
    fontEvents.forEach((ev) => window.removeEventListener(ev, loadFontsOnIntent));
  };
  const loadFontsOnIntent = () => {
    if (fontsLoaded) return;
    fontsLoaded = true;
    cleanupFonts();
    let settled = 0;
    const onDone = () => {
      settled += 1;
      if (settled >= FONT_URLS.length) {
        if (document.fonts?.ready) {
          void document.fonts.ready.then(() =>
            document.documentElement.classList.add("tw-wf")
          );
        } else {
          document.documentElement.classList.add("tw-wf");
        }
      }
    };
    FONT_URLS.forEach((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.setAttribute("data-async-font", "");
      link.onload = onDone;
      link.onerror = onDone;
      document.head.appendChild(link);
    });
  };
  fontEvents.forEach((ev) =>
    window.addEventListener(ev, loadFontsOnIntent, { once: true, passive: true })
  );
}
