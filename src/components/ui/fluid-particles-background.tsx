"use client";

import "@/deferred-ui.css";
import React, { useEffect, useMemo, useRef } from "react";
import { isReducedMotionPreferred, isSoftwareWebGLRenderer } from "@/lib/motionEnv";
import { cn } from "@/lib/utils";

interface FluidParticlesBackgroundProps {
  children?: React.ReactNode;
  particleCount?: number;
  noiseIntensity?: number;
  particleSize?: { min: number; max: number };
  theme?: "dark" | "light";
  className?: string;
}

function createNoise() {
  const permutation = [
    151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140,
    36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148, 247, 120,
    234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177, 33,
    88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165, 71,
    134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211, 133,
    230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25, 63, 161,
    1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130,
    116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64, 52, 217, 226, 250,
    124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206, 59, 227,
    47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213, 119, 248, 152, 2, 44,
    154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129, 22, 39, 253, 19, 98,
    108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246, 97, 228, 251, 34,
    242, 193, 238, 210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235, 249, 14,
    239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184, 84, 204, 176, 115, 121,
    50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114, 67, 29, 24, 72, 243,
    141, 128, 195, 78, 66, 215, 61, 156, 180,
  ];

  const p = new Array(512);
  for (let i = 0; i < 256; i++) p[256 + i] = p[i] = permutation[i];

  function fade(t: number) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  function lerp(t: number, a: number, b: number) {
    return a + t * (b - a);
  }
  function grad(hash: number, x: number, y: number, z: number) {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  return {
    simplex3: (x: number, y: number, z: number) => {
      const X = Math.floor(x) & 255;
      const Y = Math.floor(y) & 255;
      const Z = Math.floor(z) & 255;

      x -= Math.floor(x);
      y -= Math.floor(y);
      z -= Math.floor(z);

      const u = fade(x);
      const v = fade(y);
      const w = fade(z);

      const A = p[X] + Y;
      const AA = p[A] + Z;
      const AB = p[A + 1] + Z;
      const B = p[X + 1] + Y;
      const BA = p[B] + Z;
      const BB = p[B + 1] + Z;

      return lerp(
        w,
        lerp(
          v,
          lerp(u, grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z)),
          lerp(u, grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z))
        ),
        lerp(
          v,
          lerp(u, grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1)),
          lerp(u, grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1))
        )
      );
    },
  };
}

interface Particle {
  x: number;
  y: number;
  size: number;
  velocity: { x: number; y: number };
  life: number;
  maxLife: number;
  variant: number;
  hueJitter: number;
}

export const FluidParticlesBackground = ({
  children,
  particleCount = 260,
  noiseIntensity = 0.0035,
  particleSize = { min: 0.7, max: 2.0 },
  theme = "light",
  className,
}: FluidParticlesBackgroundProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const noise = useMemo(() => createNoise(), []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    if (isReducedMotionPreferred() || isSoftwareWebGLRenderer()) {
      return;
    }

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 800;
    let height = 360;
    canvas.width = width;
    canvas.height = height;

    const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * (particleSize.max - particleSize.min) + particleSize.min,
      velocity: { x: 0, y: 0 },
      life: Math.random() * 110,
      maxLife: 100 + Math.random() * 60,
      variant: i % 12,
      hueJitter: (Math.random() - 0.5) * 10,
    }));

    let rafId = 0;
    let inView = true;
    let visible = document.visibilityState === "visible";
    const isDark = theme === "dark";
    const reducedMotion = isReducedMotionPreferred();
    const staticOnly = reducedMotion || isSoftwareWebGLRenderer();
    const startTime = performance.now();
    let lastNow = startTime;
    let lastDrawNow = 0;
    let noiseTime = 0;

    const computeOpeningBoost = (elapsedSec: number): number => {
      if (staticOnly || elapsedSec >= 4.3) return 0;
      if (elapsedSec <= 0.45) return 1;
      const u = Math.min(1, (elapsedSec - 0.45) / 3.85);
      const inv = 1 - u;
      return inv * inv * (1 + 0.65 * u);
    };

    const drawStep = (dt: number, boost: number, advancePositions: boolean) => {
      noiseTime += dt * 0.12 * (1 + boost * 2.5);
      const velScale = 1 + boost * 1.9;

      if (advancePositions) {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      } else {
        ctx.clearRect(0, 0, width, height);
      }

      const t = noiseTime;
      for (const particle of particles) {
        if (advancePositions) {
          particle.life += 1 + boost * 0.85;
          if (particle.life > particle.maxLife) {
            particle.life = 0;
            particle.x = Math.random() * width;
            particle.y = Math.random() * height;
          }
        }

        const opacity = Math.sin((particle.life / particle.maxLife) * Math.PI) * 0.42;
        const n = noise.simplex3(particle.x * noiseIntensity, particle.y * noiseIntensity, t);
        const angle = n * Math.PI * 3.4;

        if (advancePositions) {
          particle.velocity.x = (Math.cos(angle) * 1.45 + 0.35) * velScale;
          particle.velocity.y = Math.sin(angle) * 1.25 * velScale;
          particle.x += particle.velocity.x;
          particle.y += particle.velocity.y;

          if (particle.x < 0) particle.x = width;
          if (particle.x > width) particle.x = 0;
          if (particle.y < 0) particle.y = height;
          if (particle.y > height) particle.y = 0;
        }

        const flowShift = Math.sin(t * 14 + n * Math.PI) * 10;
        const satBoost = Math.round(boost * 28);
        const alphaBoost = 1 + boost * 0.45;
        if (particle.variant < 5) {
          ctx.fillStyle = isDark
            ? `rgba(226, 232, 240, ${(opacity * 0.44).toFixed(3)})`
            : `rgba(100, 116, 139, ${(opacity * 0.34).toFixed(3)})`;
        } else if (particle.variant < 9) {
          const hue = (169 + flowShift + particle.hueJitter).toFixed(1);
          const sat = (isDark ? 58 : 52) + satBoost;
          const light = isDark ? 62 : Math.round(37 + boost * 4);
          const alpha = Math.min(0.95, opacity * (isDark ? 0.78 : 0.68) * alphaBoost).toFixed(3);
          ctx.fillStyle = `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`;
        } else if (particle.variant === 9 || particle.variant === 10) {
          const hue = (196 + flowShift + particle.hueJitter).toFixed(1);
          const sat = (isDark ? 56 : 50) + satBoost;
          const light = isDark ? 65 : Math.round(40 + boost * 4);
          const alpha = Math.min(0.95, opacity * (isDark ? 0.72 : 0.62) * alphaBoost).toFixed(3);
          ctx.fillStyle = `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`;
        } else {
          const hue = (38 + flowShift * 0.6).toFixed(1);
          const sat = (isDark ? 60 : 54) + satBoost;
          const light = isDark ? 66 : Math.round(44 + boost * 4);
          const alpha = Math.min(0.95, opacity * (isDark ? 0.66 : 0.56) * alphaBoost).toFixed(3);
          ctx.fillStyle = `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`;
        }

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const animate = (now: number = performance.now()) => {
      if (!inView || !visible || staticOnly) {
        rafId = 0;
        return;
      }
      const elapsedSec = (now - startTime) / 1000;
      const minIntervalMs = elapsedSec < 4.5 ? 22 : 50;
      if (lastDrawNow > 0 && now - lastDrawNow < minIntervalMs) {
        rafId = requestAnimationFrame(animate);
        return;
      }
      lastDrawNow = now;
      const dt = Math.min(0.08, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      const boost = computeOpeningBoost(elapsedSec);
      drawStep(dt, boost, true);
      rafId = requestAnimationFrame(animate);
    };

    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      const w = Math.max(240, Math.round(cr.width));
      const h = Math.max(160, Math.round(cr.height));
      if (w !== width || h !== height) {
        width = w;
        height = h;
        canvas.width = width;
        canvas.height = height;
        if (staticOnly) {
          drawStep(0, 0, false);
        }
      }
    });
    ro.observe(container);

    const io = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      if (!staticOnly && inView && visible && rafId === 0) {
        lastNow = performance.now();
        lastDrawNow = 0;
        rafId = requestAnimationFrame(animate);
      } else if (!inView && rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    io.observe(container);

    const onVisibilityChange = () => {
      visible = document.visibilityState === "visible";
      if (!staticOnly && visible && inView && rafId === 0) {
        lastNow = performance.now();
        lastDrawNow = 0;
        rafId = requestAnimationFrame(animate);
      } else if (!visible && rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (staticOnly) {
      drawStep(0, 0, false);
    } else {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [particleCount, noiseIntensity, particleSize.min, particleSize.max, theme, noise]);

  const hasCustomBg = Boolean(className && /\bbg-/.test(className));

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative h-full w-full overflow-hidden",
        !hasCustomBg && (theme === "dark" ? "bg-[#0A0A0A]" : "bg-white"),
        className
      )}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
      {children ? <div className="relative z-10 h-full w-full">{children}</div> : null}
    </div>
  );
};
