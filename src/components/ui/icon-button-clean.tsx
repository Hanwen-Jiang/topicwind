// components/ui/icon-button-clean.tsx
"use client";

import { createElement, type ComponentPropsWithRef, type ReactNode } from "react";

export type HugeIcon = readonly (readonly [string, { readonly [key: string]: string | number }])[];

export type IconButtonProps = Omit<ComponentPropsWithRef<"button">, "children"> & {
  icon: ReactNode | HugeIcon;
  label: string;
  variant?: "ghost" | "secondary" | "primary";
  size?: "sm" | "md";
  pressed?: boolean;
};

export function IconButton({
  icon,
  label,
  variant = "ghost",
  size = "md",
  pressed,
  title,
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  const tone = VARIANTS.includes(variant) ? variant : "ghost";
  const scale = size === "sm" ? "sm" : "md";

  return (
    <>
      <style href="ui-icon-button-clean" precedence="default">
        {css}
      </style>
      <button
        type={type}
        className={["ui-icbc", className].filter(Boolean).join(" ")}
        data-variant={tone}
        data-size={scale}
        aria-label={label}
        title={title ?? label}
        aria-pressed={pressed}
        {...rest}
      >
        <span className="ui-icbc__icon" aria-hidden="true">
          <Glyph icon={icon} />
        </span>
      </button>
    </>
  );
}

const VARIANTS = ["ghost", "secondary", "primary"];

const isHugeIcon = (icon: unknown): icon is HugeIcon =>
  Array.isArray(icon) && icon.length > 0 && icon.every((part) => Array.isArray(part) && typeof part[0] === "string");

function Glyph({ icon }: { icon: ReactNode | HugeIcon }) {
  if (!isHugeIcon(icon)) return <>{icon}</>;
  return (
    <svg viewBox="0 0 24 24" fill="none" focusable="false">
      {icon.map(([tag, { key, ...attrs }], i) =>
        createElement(tag, { ...attrs, key: String(key ?? i), ...("strokeWidth" in attrs ? { strokeWidth: STROKE } : null) }),
      )}
    </svg>
  );
}
const STROKE = 1.9;

const css = /* css */ `
.ui-icbc {
  --ui-icbc-icon: var(--aui-muted, rgba(0, 0, 0, 0.45));
  --ui-icbc-ink: var(--aui-ink, rgba(0, 0, 0, 0.88));
  --ui-icbc-wash: rgba(0, 0, 0, 0.04);
  --ui-icbc-pressed: var(--aui-subtle, rgba(0, 0, 0, 0.06));
  --ui-icbc-surface: var(--aui-surface, #ffffff);
  --ui-icbc-shadow: 0 0 0 0.5px var(--aui-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-icbc-shadow-hover: 0 0 0 0.5px var(--aui-border-strong, rgba(0, 0, 0, 0.1)), 0 2px 6px -1px rgba(0, 0, 0, 0.08), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-icbc-line: var(--aui-border, rgba(0, 0, 0, 0.06));
  --ui-icbc-solid: var(--aui-primary, rgba(0, 0, 0, 0.88));
  --ui-icbc-solid-hover: rgba(0, 0, 0, 0.8);
  --ui-icbc-on-solid: var(--aui-on-primary, #fcfcfc);
  --ui-icbc-focus: var(--aui-focus, rgba(0, 96, 226, 0.7));
  --ui-icbc-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --size: 28px;
  --icon: 15px;
  --radius: var(--aui-radius, 6px);

  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  box-sizing: border-box;
  width: var(--size);
  height: var(--size);
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--ui-icbc-icon);
  font: inherit;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease, transform 160ms var(--ui-icbc-ease), opacity 140ms ease;
}
.ui-icbc[data-size="sm"] { --size: 24px; --icon: 14px; }
.ui-icbc__icon { display: grid; place-items: center; width: var(--icon); height: var(--icon); pointer-events: none; }
.ui-icbc__icon > svg, .ui-icbc__icon > img { display: block; width: 100%; height: 100%; }

.ui-icbc[data-variant="ghost"]:hover:not(:disabled) { background: var(--ui-icbc-wash); color: var(--ui-icbc-ink); }
.ui-icbc[data-variant="ghost"][aria-pressed="true"] { background: var(--ui-icbc-pressed); color: var(--ui-icbc-ink); }

.ui-icbc[data-variant="secondary"] { background: var(--ui-icbc-surface); box-shadow: var(--ui-icbc-shadow); }
.ui-icbc[data-variant="secondary"]:hover:not(:disabled) { box-shadow: var(--ui-icbc-shadow-hover); color: var(--ui-icbc-ink); }
.ui-icbc[data-variant="secondary"][aria-pressed="true"] { background: var(--ui-icbc-pressed); box-shadow: inset 0 0 0 0.5px var(--ui-icbc-line); color: var(--ui-icbc-ink); }

.ui-icbc[data-variant="primary"] { background: var(--ui-icbc-solid); color: var(--ui-icbc-on-solid); }
.ui-icbc[data-variant="primary"]:hover:not(:disabled) { background: var(--ui-icbc-solid-hover); }

.ui-icbc:active:not(:disabled) { transform: scale(0.94); }
.ui-icbc:focus-visible { outline: 2px solid var(--ui-icbc-focus); outline-offset: 2px; }
.ui-icbc:disabled { opacity: 0.4; cursor: default; }

@media (pointer: coarse) {
  .ui-icbc::after { content: ""; position: absolute; inset: -4px; }
  .ui-icbc[data-size="sm"]::after { inset: -6px; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-icbc { transition-duration: 1ms; }
  .ui-icbc:active:not(:disabled) { transform: none; }
}

:where(.dark, [data-theme="dark"]) .ui-icbc {
  --ui-icbc-icon: var(--aui-muted, rgba(255, 255, 255, 0.45));
  --ui-icbc-ink: var(--aui-ink, rgba(255, 255, 255, 0.9));
  --ui-icbc-wash: rgba(255, 255, 255, 0.06);
  --ui-icbc-pressed: var(--aui-subtle, rgba(255, 255, 255, 0.09));
  --ui-icbc-surface: var(--aui-surface, #1b1b1e);
  --ui-icbc-shadow: 0 0 0 0.5px var(--aui-border, rgba(255, 255, 255, 0.1)), 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-icbc-shadow-hover: 0 0 0 0.5px var(--aui-border-strong, rgba(255, 255, 255, 0.16)), 0 2px 6px rgba(0, 0, 0, 0.4);
  --ui-icbc-line: var(--aui-border, rgba(255, 255, 255, 0.08));
  --ui-icbc-solid: var(--aui-primary, rgba(255, 255, 255, 0.9));
  --ui-icbc-solid-hover: rgba(255, 255, 255, 0.82);
  --ui-icbc-on-solid: var(--aui-on-primary, #161618);
  --ui-icbc-focus: var(--aui-focus, rgba(77, 141, 255, 0.8));
}
@supports (color: color-mix(in srgb, red 50%, transparent)) {
  .ui-icbc { --ui-icbc-solid-hover: color-mix(in srgb, var(--ui-icbc-solid) 91%, transparent); }
}
`;
