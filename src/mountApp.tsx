import "@/deferred-ui.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { I18nProvider } from "./i18n/context";
import { ThemeProvider } from "./theme/context";

export interface BootHandoffState {
  fromInteraction?: boolean;
  openPool?: boolean;
  openTrends?: boolean;
  openFilters?: boolean;
  openShortcuts?: boolean;
  packId?: string;
  submitSearch?: boolean;
  searchDraft?: string;
  focusSearch?: boolean;
  activateBelowFold?: boolean;
}

let appMounted = false;

export function mountTopicWindApp(handoff: BootHandoffState = {}): void {
  if (appMounted || typeof document === "undefined") return;
  appMounted = true;

  const rootEl = document.getElementById("root");
  if (!rootEl) return;

  const ssrInput = rootEl.querySelector<HTMLInputElement>("[data-ssr-search-input]");
  const capturedDraft = handoff.searchDraft ?? ssrInput?.value ?? "";
  const capturedFocus =
    handoff.focusSearch ?? (Boolean(ssrInput) && document.activeElement === ssrInput);

  createRoot(rootEl).render(
    <StrictMode>
      <I18nProvider>
        <ThemeProvider>
          <App
            bootHandoff={{
              ...handoff,
              searchDraft: capturedDraft || undefined,
              focusSearch: capturedFocus,
            }}
          />
        </ThemeProvider>
      </I18nProvider>
    </StrictMode>
  );
}
