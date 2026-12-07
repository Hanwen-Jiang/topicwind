"use client";

import { useEffect, useMemo, useRef } from "react";

const EXPRESSIONS = [
  "sin(r*8 - t) * exp(-r*2) * cos(th/2) + sin(th*4 + t)",
  "sin(x*cos(t) - y*sin(t))*8 * (1-max(abs(x), abs(y)))",
  "sin(hypot(x,y)*8 - t) * (1-r) + cos(atan2(y,x)*4 + t)",
];

interface VortexCanvasProps {
  className?: string;
  theme?: "dark" | "light";
  expressionIndex?: number;
  interactive?: boolean;
  showFormula?: boolean;
}

export function VortexCanvas({
  className = "",
  theme = "light",
  expressionIndex = 0,
  interactive = false,
  showFormula = false,
}: VortexCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentExpression = EXPRESSIONS[expressionIndex % EXPRESSIONS.length];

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

    let width = Math.max(180, Math.round(container.clientWidth));
    let height = Math.max(120, Math.round(container.clientHeight));

    const updateSize = () => {
      width = Math.max(180, Math.round(container.clientWidth));
      height = Math.max(120, Math.round(container.clientHeight));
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
      const t = ((Date.now() - startTime) / 1000) * 0.72;
      ctx.clearRect(0, 0, width, height);

      const fieldSize = Math.max(width, height) * 1.05;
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
          if (intensity < 0.09) continue;

          // Subtle dynamic polar chromatic waves anchored in Wind-Teal, Emerald, Mist-Cyan & Dawn-Amber
          if (val > 0) {
            const hue = (172 + Math.sin(t * 0.45 + r * 2.1) * 18).toFixed(1);
            const sat = isDark ? 50 : 45;
            const light = isDark ? 62 : 36;
            const alpha = (intensity * (isDark ? 0.48 : 0.36)).toFixed(3);
            ctx.fillStyle = `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`;
          } else {
            const warmMix = Math.cos(th * 2 + t * 0.32) > 0.35;
            const hue = warmMix
              ? (38 + Math.sin(t * 0.3 + r) * 6).toFixed(1)
              : (200 + Math.cos(t * 0.35 + r * 1.5) * 10).toFixed(1);
            const sat = warmMix ? (isDark ? 42 : 38) : isDark ? 28 : 24;
            const light = isDark ? 58 : 44;
            const alpha = (intensity * (isDark ? 0.26 : 0.21)).toFixed(3);
            ctx.fillStyle = `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`;
          }
          ctx.fillRect(cx + px, cy + py, step, step);
        }
      }
      frameId = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(() => requestAnimationFrame(updateSize));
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
  }, [currentExpression, theme, noiseFn]);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${interactive ? "" : "pointer-events-none"} ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      {showFormula && (
        <div
          className={`pointer-events-none absolute inset-x-3 bottom-2 truncate rounded-md px-2 py-1 text-center font-mono text-[10px] ${
            theme === "dark"
              ? "bg-neutral-950/70 text-neutral-300"
              : "bg-white/80 text-neutral-700"
          }`}
        >
          f(r,θ,t) = {currentExpression}
        </div>
      )}
    </div>
  );
}

export const VortexPage = VortexCanvas;
