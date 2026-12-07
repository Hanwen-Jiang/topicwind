"use client";

import { useEffect, useRef } from "react";

interface EntropyProps {
  className?: string;
  size?: number;
  theme?: "dark" | "light";
  showCaptions?: boolean;
}

class Particle {
  x: number;
  y: number;
  size: number;
  order: boolean;
  velocity: { x: number; y: number };
  originalX: number;
  originalY: number;
  influence: number;
  neighbors: Particle[];
  phase: number;
  band: number;

  constructor(x: number, y: number, order: boolean) {
    this.x = x;
    this.y = y;
    this.originalX = x;
    this.originalY = y;
    this.size = 1.85;
    this.order = order;
    this.velocity = {
      x: (Math.random() - 0.5) * 1.8,
      y: (Math.random() - 0.5) * 1.8,
    };
    this.influence = 0;
    this.neighbors = [];
    this.phase = Math.random() * Math.PI * 2;
    this.band = Math.floor(Math.random() * 20);
  }

  update(width: number, height: number) {
    if (this.order) {
      const dx = this.originalX - this.x;
      const dy = this.originalY - this.y;
      const chaosInfluence = { x: 0, y: 0 };
      for (const neighbor of this.neighbors) {
        if (!neighbor.order) {
          const distance = Math.hypot(this.x - neighbor.x, this.y - neighbor.y);
          const strength = Math.max(0, 1 - distance / 96);
          chaosInfluence.x += neighbor.velocity.x * strength;
          chaosInfluence.y += neighbor.velocity.y * strength;
          this.influence = Math.max(this.influence, strength);
        }
      }
      this.x += dx * 0.05 * (1 - this.influence) + chaosInfluence.x * this.influence;
      this.y += dy * 0.05 * (1 - this.influence) + chaosInfluence.y * this.influence;
      this.influence *= 0.99;
    } else {
      this.velocity.x += (Math.random() - 0.5) * 0.45;
      this.velocity.y += (Math.random() - 0.5) * 0.45;
      this.velocity.x *= 0.95;
      this.velocity.y *= 0.95;
      this.x += this.velocity.x;
      this.y += this.velocity.y;

      if (this.x < width / 2 || this.x > width) this.velocity.x *= -1;
      if (this.y < 0 || this.y > height) this.velocity.y *= -1;
      this.x = Math.max(width / 2, Math.min(width, this.x));
      this.y = Math.max(0, Math.min(height, this.y));
    }
  }

  getColor(time: number, isDark: boolean, alpha: number): string {
    if (this.order) {
      const hue = (184 - this.influence * 12).toFixed(1);
      const sat = Math.round(10 + this.influence * 48);
      const light = isDark
        ? Math.round(86 - this.influence * 22)
        : Math.round(16 + this.influence * 22);
      return `hsla(${hue}, ${sat}%, ${light}%, ${alpha.toFixed(3)})`;
    }

    const wave = Math.sin(time * 0.02 + this.phase);
    let hue = 170 + wave * 12;
    let sat = isDark ? 56 : 50;
    let light = isDark ? 62 : 37;
    if (this.band >= 11 && this.band < 17) {
      hue = 195 + wave * 10;
      sat = isDark ? 54 : 48;
      light = isDark ? 65 : 40;
    } else if (this.band >= 17) {
      hue = 38 + wave * 7;
      sat = isDark ? 58 : 52;
      light = isDark ? 66 : 44;
    }
    return `hsla(${hue.toFixed(1)}, ${sat}%, ${light}%, ${alpha.toFixed(3)})`;
  }

  draw(ctx: CanvasRenderingContext2D, time: number, isDark: boolean) {
    const alpha = this.order ? 0.85 - this.influence * 0.42 : 0.88;
    ctx.fillStyle = this.getColor(time, isDark, alpha);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function Entropy({
  className = "",
  size,
  theme = "dark",
  showCaptions = false,
}: EntropyProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = size || Math.max(220, Math.round(container.clientWidth));
    let height = size || Math.max(120, Math.round(container.clientHeight));
    let particles: Particle[] = [];

    const buildParticles = (w: number, h: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.max(12, Math.min(28, Math.round(w / 20)));
      const rows = Math.max(7, Math.min(20, Math.round(h / 18)));
      const sx = w / cols;
      const sy = h / rows;

      particles = [];
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = sx * i + sx / 2;
          const y = sy * j + sy / 2;
          particles.push(new Particle(x, y, x < w / 2));
        }
      }
    };

    const updateNeighbors = () => {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const nb: Particle[] = [];
        for (let j = 0; j < particles.length; j++) {
          if (i === j) continue;
          const other = particles[j];
          if (Math.hypot(p.x - other.x, p.y - other.y) < 88) {
            nb.push(other);
          }
        }
        p.neighbors = nb;
      }
    };

    buildParticles(width, height);
    updateNeighbors();

    let time = 0;
    let animationId = 0;
    let inView = true;
    const isDark = theme === "dark";

    const dividerColor = isDark
      ? "rgba(45, 212, 191, 0.22)"
      : "rgba(13, 148, 136, 0.18)";
    const labelColor = isDark
      ? "rgba(255, 255, 255, 0.65)"
      : "rgba(23, 23, 23, 0.65)";

    const animate = () => {
      if (!inView) {
        animationId = 0;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      if (time % 32 === 0) updateNeighbors();

      for (const p of particles) {
        p.update(width, height);
        p.draw(ctx, time, isDark);
        for (const nb of p.neighbors) {
          const distance = Math.hypot(p.x - nb.x, p.y - nb.y);
          if (distance < 48) {
            const alpha = 0.24 * (1 - distance / 48);
            ctx.strokeStyle = p.getColor(time, isDark, alpha);
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(nb.x, nb.y);
            ctx.stroke();
          }
        }
      }

      ctx.strokeStyle = dividerColor;
      ctx.lineWidth = 0.75;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 8);
      ctx.lineTo(width / 2, height - 8);
      ctx.stroke();
      ctx.setLineDash([]);

      if (showCaptions) {
        ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = labelColor;
        ctx.textAlign = "left";
        ctx.fillText("ORDER · 经典共识", 12, 20);
        ctx.textAlign = "right";
        ctx.fillText("EMERGENCE · 前沿涌现", width - 12, 20);
      }

      time++;
      animationId = requestAnimationFrame(animate);
    };

    const ro = new ResizeObserver(() => {
      if (size) return;
      requestAnimationFrame(() => {
        const nextW = Math.max(200, Math.round(container.clientWidth));
        const nextH = Math.max(100, Math.round(container.clientHeight));
        if (Math.abs(nextW - width) > 8 || Math.abs(nextH - height) > 8) {
          width = nextW;
          height = nextH;
          buildParticles(width, height);
          updateNeighbors();
        }
      });
    });
    ro.observe(container);

    const io = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      if (inView && animationId === 0) {
        animationId = requestAnimationFrame(animate);
      }
    });
    io.observe(container);

    animationId = requestAnimationFrame(animate);

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      ro.disconnect();
      io.disconnect();
    };
  }, [size, theme, showCaptions]);

  const hasCustomBg = Boolean(className && /\bbg-/.test(className));

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${hasCustomBg ? "" : "bg-transparent"} ${className}`}
      style={size ? { width: size, height: size } : { width: "100%", height: "100%" }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
