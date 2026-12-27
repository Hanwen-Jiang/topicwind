import { useEffect } from "react";

// Remove the white boot surface once, after the requested view has committed.
// Later in-app queries keep the current page and its ordinary loading feedback.
export function useFirstPaint(ready: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    if (!ready || !root.hasAttribute("data-tw-loading")) return;

    let frame = 0;
    let cancelled = false;
    frame = requestAnimationFrame(async () => {
      // One layout pass starts the fonts used by the actual route.
      await document.fonts?.ready;
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        root.removeAttribute("data-tw-loading");
        document.querySelector('meta[name="theme-color"]')?.setAttribute(
          "content", root.classList.contains("dark") ? "#000000" : "#ffffff"
        );
        if (location.hash === "#section-atlas" || new URLSearchParams(location.search).has("atlas")) {
          document.getElementById("section-atlas")?.scrollIntoView({ block: "start" });
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [ready]);
}
