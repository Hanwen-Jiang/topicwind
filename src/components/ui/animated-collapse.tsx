"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export interface AnimatedCollapseProps {
  open: boolean;
  children: ReactNode;
  /** Keep DOM mounted while collapsed (recommended for filter forms preserving focus/state) */
  keepMounted?: boolean;
  /** Transition duration in ms */
  durationMs?: number;
  className?: string;
  innerClassName?: string;
}

/**
 * Smooth grid-template-rows (0fr <-> 1fr) + opacity disclosure container.
 * Uses overflow: hidden during motion and flips to overflow: visible once settled
 * so dropdowns, popovers, and focus rings inside are never clipped.
 */
export function AnimatedCollapse({
  open,
  children,
  keepMounted = false,
  durationMs = 300,
  className = "",
  innerClassName = "",
}: AnimatedCollapseProps) {
  const [mounted, setMounted] = useState<boolean>(keepMounted || open);
  const [expandedVisual, setExpandedVisual] = useState<boolean>(open);
  const [settledOpen, setSettledOpen] = useState<boolean>(open);
  const wasOpenRef = useRef<boolean>(open);

  const cachedChildrenRef = useRef<ReactNode>(open ? children : null);
  if (open && children != null && children !== false) {
    cachedChildrenRef.current = children;
  }

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let settleTimer = 0;
    let unmountTimer = 0;

    if (!open) {
      if (!wasOpenRef.current) {
        return;
      }
      wasOpenRef.current = false;
      const reduced =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setSettledOpen(false);
      setExpandedVisual(false);
      if (!keepMounted) {
        if (reduced) {
          setMounted(false);
        } else {
          unmountTimer = window.setTimeout(() => {
            setMounted(false);
          }, durationMs + 32);
        }
      }
      return () => {
        if (unmountTimer) clearTimeout(unmountTimer);
      };
    }

    wasOpenRef.current = true;
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setMounted(true);
    if (reduced) {
      setExpandedVisual(true);
      setSettledOpen(true);
    } else {
      setSettledOpen(false);
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setExpandedVisual(true);
        });
      });
      settleTimer = window.setTimeout(() => {
        setSettledOpen(true);
      }, durationMs);
    }

    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (settleTimer) clearTimeout(settleTimer);
      if (unmountTimer) clearTimeout(unmountTimer);
    };
  }, [open, keepMounted, durationMs]);

  const shouldRender = keepMounted || open || mounted;
  if (!shouldRender) return null;

  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const displayChildren = open ? children : cachedChildrenRef.current ?? children;
  const isSettledOpen = open && settledOpen;
  const isInteractive = open;

  return (
    <div
      aria-hidden={!isInteractive || undefined}
      inert={!isInteractive ? true : undefined}
      className={`${!isInteractive ? "pointer-events-none select-none " : ""}${className}`.trim()}
      style={{
        display: "grid",
        gridTemplateRows: expandedVisual ? "1fr" : "0fr",
        opacity: expandedVisual ? 1 : 0,
        transform: isSettledOpen
          ? undefined
          : expandedVisual
            ? "translateY(0)"
            : "translateY(-4px)",
        transition: prefersReduced
          ? undefined
          : `grid-template-rows ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.round(durationMs * 0.8)}ms ease, transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
      }}
    >
      <div
        className={innerClassName}
        style={{
          minHeight: 0,
          overflow: isSettledOpen ? "visible" : "hidden",
        }}
      >
        {displayChildren}
      </div>
    </div>
  );
}
