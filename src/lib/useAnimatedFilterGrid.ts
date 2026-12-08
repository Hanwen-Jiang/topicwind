import { useEffect, useLayoutEffect, useRef } from "react";

interface RectSnapshot {
  left: number;
  top: number;
}

export interface AnimatedFilterGridOptions {
  durationMs?: number;
  animateHeight?: boolean;
}

/**
 * Lightweight FLIP + container-height WAAPI hook for filtered/sorted grids and lists.
 * - Zero forced reflow on initial mount: captures baseline rects lazily on first user interaction.
 * - Existing surviving items glide smoothly between old and new grid positions.
 * - Newly revealed items fade & lift in with a gentle cap-limited stagger.
 * - Rapid mid-flight filter changes read live visual rects before canceling so motion never jumps.
 */
export function useAnimatedFilterGrid<T extends HTMLElement = HTMLDivElement>(
  filterKey: string | number,
  options: AnimatedFilterGridOptions = {}
) {
  const { durationMs = 280, animateHeight = true } = options;
  const containerRef = useRef<T | null>(null);
  const hasMountedRef = useRef(false);
  const prevRectsRef = useRef<Map<string, RectSnapshot>>(new Map());
  const prevHeightRef = useRef<number | null>(null);
  const activeItemAnimsRef = useRef<Map<HTMLElement, Animation>>(new Map());
  const activeHeightAnimRef = useRef<Animation | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    let done = false;
    const captureOnce = () => {
      if (done) return;
      done = true;
      window.removeEventListener("pointerdown", captureOnce, true);
      window.removeEventListener("keydown", captureOnce, true);
      const el = containerRef.current;
      if (!el || prevRectsRef.current.size > 0) return;
      const hostBox = el.getBoundingClientRect();
      const map = new Map<string, RectSnapshot>();
      const tagged = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-flip-id]"));
      const nodes =
        tagged.length > 0
          ? tagged.map((node, idx) => ({ id: node.dataset.flipId || `item-${idx}`, node }))
          : Array.from(el.children)
              .filter((child): child is HTMLElement => child instanceof HTMLElement)
              .map((node, idx) => ({
                id: node.getAttribute("data-flip-id") || `child-${idx}`,
                node,
              }));
      for (const { id, node } of nodes) {
        const rect = node.getBoundingClientRect();
        map.set(id, { left: rect.left - hostBox.left, top: rect.top - hostBox.top });
      }
      prevRectsRef.current = map;
      prevHeightRef.current = hostBox.height;
    };
    window.addEventListener("pointerdown", captureOnce, { capture: true, passive: true });
    window.addEventListener("keydown", captureOnce, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", captureOnce, true);
      window.removeEventListener("keydown", captureOnce, true);
    };
  }, []);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const getChildren = (): Array<{ id: string; node: HTMLElement }> => {
      const tagged = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-flip-id]"));
      if (tagged.length > 0) {
        return tagged.map((node, idx) => ({
          id: node.dataset.flipId || `item-${idx}`,
          node,
        }));
      }
      return Array.from(el.children)
        .filter((child): child is HTMLElement => child instanceof HTMLElement)
        .map((node, idx) => ({
          id: node.getAttribute("data-flip-id") || `child-${idx}`,
          node,
        }));
    };

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const measureSnapshot = () => {
      const hostBox = el.getBoundingClientRect();
      const map = new Map<string, RectSnapshot>();
      for (const { id, node } of getChildren()) {
        const rect = node.getBoundingClientRect();
        map.set(id, {
          left: rect.left - hostBox.left,
          top: rect.top - hostBox.top,
        });
      }
      prevRectsRef.current = map;
      prevHeightRef.current = hostBox.height;
    };

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (prevRectsRef.current.size === 0) {
        return;
      }
    }

    if (prevRectsRef.current.size === 0) {
      measureSnapshot();
      return;
    }

    if (reducedMotion || typeof el.animate !== "function") {
      for (const anim of activeItemAnimsRef.current.values()) anim.cancel();
      activeItemAnimsRef.current.clear();
      activeHeightAnimRef.current?.cancel();
      activeHeightAnimRef.current = null;
      measureSnapshot();
      return;
    }

    const items = getChildren();
    const withAnimOffsets = new Map<HTMLElement, { left: number; top: number }>();

    // Read visual position of any mid-flight animated element before canceling it
    for (const [node, anim] of activeItemAnimsRef.current.entries()) {
      withAnimOffsets.set(node, {
        left: node.getBoundingClientRect().left,
        top: node.getBoundingClientRect().top,
      });
      anim.cancel();
    }
    activeItemAnimsRef.current.clear();

    let livePrevHeight = prevHeightRef.current;
    if (activeHeightAnimRef.current) {
      livePrevHeight = el.getBoundingClientRect().height;
      activeHeightAnimRef.current.cancel();
      activeHeightAnimRef.current = null;
    }

    const hostCleanBox = el.getBoundingClientRect();
    const nextHeight = hostCleanBox.height;

    if (
      animateHeight &&
      livePrevHeight !== null &&
      Math.abs(livePrevHeight - nextHeight) > 2
    ) {
      const hAnim = el.animate(
        [
          { height: `${livePrevHeight}px`, overflow: "clip" },
          { height: `${nextHeight}px`, overflow: "clip" },
        ],
        {
          duration: durationMs,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        }
      );
      activeHeightAnimRef.current = hAnim;
      hAnim.onfinish = () => {
        if (activeHeightAnimRef.current === hAnim) {
          activeHeightAnimRef.current = null;
        }
      };
    }

    const nextRects = new Map<string, RectSnapshot>();
    let enterIndex = 0;

    for (const { id, node } of items) {
      const cleanRect = node.getBoundingClientRect();
      const relLeft = cleanRect.left - hostCleanBox.left;
      const relTop = cleanRect.top - hostCleanBox.top;
      nextRects.set(id, { left: relLeft, top: relTop });

      const prevSnap = prevRectsRef.current.get(id);
      if (prevSnap) {
        const mid = withAnimOffsets.get(node);
        const midDeltaX = mid ? mid.left - cleanRect.left : 0;
        const midDeltaY = mid ? mid.top - cleanRect.top : 0;
        const dx = prevSnap.left - relLeft + midDeltaX;
        const dy = prevSnap.top - relTop + midDeltaY;
        if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
          const anim = node.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: "translate3d(0, 0, 0)" },
            ],
            {
              duration: durationMs,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            }
          );
          activeItemAnimsRef.current.set(node, anim);
          anim.onfinish = () => {
            if (activeItemAnimsRef.current.get(node) === anim) {
              activeItemAnimsRef.current.delete(node);
            }
          };
        }
      } else {
        const delay = Math.min(enterIndex * 18, 144);
        enterIndex += 1;
        const anim = node.animate(
          [
            { opacity: 0, transform: "translate3d(0, 8px, 0) scale(0.985)" },
            { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
          ],
          {
            duration: Math.round(durationMs * 0.9),
            delay,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "backwards",
          }
        );
        activeItemAnimsRef.current.set(node, anim);
        anim.onfinish = () => {
          if (activeItemAnimsRef.current.get(node) === anim) {
            activeItemAnimsRef.current.delete(node);
          }
        };
      }
    }

    prevRectsRef.current = nextRects;
    prevHeightRef.current = nextHeight;
  }, [filterKey, durationMs, animateHeight]);

  return containerRef;
}
