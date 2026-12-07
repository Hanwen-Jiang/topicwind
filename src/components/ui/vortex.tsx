"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const EXPRESSIONS = [
  "sin(r*8 - t) * exp(-r*2) * cos(th/2) + sin(th*4 + t)",
  "sin(x*cos(t) - y*sin(t))*8 * (1-max(abs(x), abs(y)))",
  "sin(hypot(x,y)*8 - t) * (1-r) + cos(atan2(y,x)*4 + t)",
  "sin(r*15 - t*2) * cos(th*8 + noise(r+t)*5) * exp(-r)",
  "sin(th*2 + r*sin(t*2)) * exp(-r*1.5) * cos(t)",
  "sin(hypot(x,y)*10) * cos(atan2(y,x)*6 + t) * (1-r)",
];

const COLOR_THEMES = [
  { dark: 174, light: 174 }, // Wind Teal
  { dark: 226, light: 220 }, // Scholarly Indigo
  { dark: 196, light: 196 }, // Cyan Observatory
  { dark: 38, light: 36 }, // Warm Amber
];

interface VortexCanvasProps {
  className?: string;
  theme?: "dark" | "light";
}

export function VortexCanvas({ className = "", theme = "dark" }: VortexCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [exprIdx, setExprIdx] = useState(0);
  const [themeIdx, setThemeIdx] = useState(0);

  const currentExpression = EXPRESSIONS[exprIdx];
  const currentColorTheme = COLOR_THEMES[themeIdx];

  const noiseFn = useMemo(() => {
    const permutation = Array.from({ length: 256 }, (_, i) => i).sort(
      () => Math.random() - 0.5
    );
    const p = new Array(512);
    for (let i = 0; i < 256; i++) p[i] = p[i + 256] = permutation[i];
    const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
    const lerp = (t: number, a: number, b: number) => a + t * (b - a);
    const grad = (hash: number, x: number) => {
      const h = hash & 15;
      const g = 1 + (h & 7);
      return ((h & 8) === 0 ? g : -g) * x;
    };
    return (v: number) => {
      const scaled = v * 2.0;
      const X = Math.floor(scaled) & 255;
      const x = scaled - Math.floor(scaled);
      const u = fade(x);
      return lerp(u, grad(p[p[X] & 255], x), grad(p[p[X + 1] & 255], x - 1));
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = Math.max(220, Math.round(container.clientWidth));
    let height = Math.max(180, Math.round(container.clientHeight));

    const updateSize = () => {
      width = Math.max(220, Math.round(container.clientWidth));
      height = Math.max(180, Math.round(container.clientHeight));
      canvas.width = width;
      canvas.height = height;
    };
    updateSize();

    let compiled: (params: {
      t: number;
      r: number;
      th: number;
      x: number;
      y: number;
      noise: (v: number) => number;
    }) => number;

    try {
      compiled = new Function(
        "params",
        `const {sin, cos, tan, abs, sqrt, exp, hypot, atan2, max, min, round, ceil, floor} = Math;
         const {t, r, th, x, y, noise} = params;
         return (${currentExpression});`
      ) as typeof compiled;
      compiled({ t: 0, r: 0, th: 0, x: 0, y: 0, noise: noiseFn });
    } catch {
      compiled = () => 0;
    }

    let frameId = 0;
    let inView = true;
    const startTime = Date.now();
    const isDark = theme === "dark";

    const draw = () => {
      if (!inView) {
        frameId = 0;
        return;
      }
      const t = (Date.now() - startTime) / 1000;
      ctx.clearRect(0, 0, width, height);

      const baseHue = isDark ? currentColorTheme.dark : currentColorTheme.light;
      const fieldSize = Math.min(width, height) * 0.92;
      const half = fieldSize / 2;
      const cx = width / 2;
      const cy = height / 2;
      const step = 4;

      for (let px = -half; px < half; px += step) {
        for (let py = -half; py < half; py += step) {
          const x = px / half;
          const y = py / half;
          const r = Math.sqrt(x * x + y * y);
          const th = Math.atan2(y, x);
          let val = 0;
          try {
            val = Math.max(-1, Math.min(1, compiled({ t, r, th, x, y, noise: noiseFn })));
          } catch {
            val = 0;
          }
          const intensity = Math.abs(val);
          if (intensity < 0.08) continue;

          const hue = (baseHue + t * 12 + r * 35) % 360;
          const light = isDark ? 42 + intensity * 34 : 36 + intensity * 26;
          const sat = isDark ? 72 + intensity * 18 : 65 + intensity * 20;
          const alpha = isDark ? intensity * 0.72 : intensity * 0.65;

          ctx.fillStyle =
            val > 0
              ? `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`
              : `hsla(${(hue + 170) % 360}, ${sat}%, ${light}%, ${alpha})`;
          ctx.fillRect(cx + px, cy + py, step, step);
        }
      }
      frameId = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    const io = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      if (inView && frameId === 0) frameId = requestAnimationFrame(draw);
    });
    io.observe(container);

    frameId = requestAnimationFrame(draw);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      ro.disconnect();
      io.disconnect();
    };
  }, [currentExpression, currentColorTheme, theme, noiseFn]);

  return (
    <div
      ref={containerRef}
      onClick={() => {
        setExprIdx((prev) => (prev + 1) % EXPRESSIONS.length);
        setThemeIdx((prev) => (prev + 1) % COLOR_THEMES.length);
      }}
      title="点击切换数学波动方程"
      className={`relative h-full w-full cursor-pointer overflow-hidden ${
        theme === "dark" ? "bg-[#050B14]" : "bg-[#F3F2EC]"
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div
        className={`pointer-events-none absolute inset-x-3 bottom-8 truncate rounded-md px-2 py-1 text-center font-mono text-[10px] backdrop-blur-xs ${
          theme === "dark"
            ? "bg-slate-950/65 text-teal-200/85"
            : "bg-white/75 text-slate-700"
        }`}
      >
        f(r,θ,t) = {currentExpression}
      </div>
    </div>
  );
}

export const VortexPage = VortexCanvas;
