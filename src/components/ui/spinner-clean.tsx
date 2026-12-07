// components/ui/spinner-clean.tsx
"use client";

import type { ComponentPropsWithRef } from "react";

export type SpinnerProps = Omit<ComponentPropsWithRef<"svg">, "children" | "width" | "height" | "viewBox"> & {
  size?: number;
  label?: string;
};

export function Spinner({ size = 14, label, className, ...rest }: SpinnerProps) {
  return (
    <>
      <style href="ui-spinner-clean" precedence="default">
        {css}
      </style>
      <svg
        {...rest}
        className={["ui-spnc", className].filter(Boolean).join(" ")}
        viewBox="0 0 16 16"
        width={size}
        height={size}
        {...(label ? { role: "status", "aria-label": label } : { "aria-hidden": true })}
      >
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.8" />
        <path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </>
  );
}

const css = /* css */ `
.ui-spnc {
  --ui-spnc-speed: 800ms;
  display: inline-block;
  flex: none;
  vertical-align: middle;
  animation: ui-spnc-turn var(--ui-spnc-speed) linear infinite;
}
@keyframes ui-spnc-turn { to { rotate: 360deg; } }

@media (prefers-reduced-motion: reduce) {
  .ui-spnc { --ui-spnc-speed: 2400ms; }
}
`;
