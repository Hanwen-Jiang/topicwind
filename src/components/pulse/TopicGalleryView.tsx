import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Compass,
  Flame,
  Layers,
  Moon,
  Sparkles,
  Sprout,
  Sun,
  TrendingUp,
} from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Entropy } from "@/components/ui/entropy";
import { FluidParticlesBackground } from "@/components/ui/fluid-particles-background";
import { ShaderBackground } from "@/components/ui/grain-gradient-truchet";
import { SegmentedControl, type SegmentOption } from "@/components/ui/segmented-control";
import { TrendChart } from "@/components/ui/trend-chart";
import { VortexCanvas } from "@/components/ui/vortex";
import type { CuratedPackCardMeta, GalleryCategoryKey, VenuePoolMeta } from "../../types/lens";
import { formatCompact, formatPct, formatSignedPct } from "../../utils/format";

interface TopicGalleryViewProps {
  cards: CuratedPackCardMeta[];
  pools: VenuePoolMeta[];
  onSelectPack: (packId: string) => void;
  onSelectPoolPreset: (poolId: string) => void;
  onOpenLegacyCcfa: () => void;
}

type SortKey = "yoy" | "share" | "volume";
type VisualMode = "shader" | "entropy" | "fluid" | "vortex";

const VISUAL_MODES: { key: VisualMode; label: string; caption: string }[] = [
  { key: "shader", label: "流场 Shader", caption: "FIG.01 // OKLAB PAPER GRAIN WIND FIELD" },
  { key: "entropy", label: "涌现 Entropy", caption: "FIG.02 // ORDER VS EMERGENCE LATTICE" },
  { key: "fluid", label: "风迹 Fluid", caption: "FIG.03 // SIMPLEX 3D STREAMLINE FLOW" },
  { key: "vortex", label: "波场 Vortex", caption: "FIG.04 // POLAR RESONANCE · 点击换方程" },
];

const QUADRANT_BADGE: Record<string, { text: string; tone: BadgeTone }> = {
  breakout: { text: "强风爆发", tone: "danger" },
  emerging: { text: "早鸟萌芽", tone: "success" },
  mainstream: { text: "稳健主流", tone: "info" },
  cooling: { text: "增速放缓", tone: "neutral" },
};

const POOL_GROUPS: { key: VenuePoolMeta["group"]; title: string; badge: string }[] = [
  { key: "cs_venues", title: "计算机顶会与权威期刊", badge: "CS / AI / Sys" },
  { key: "cross_flagship", title: "跨学科旗舰顶刊", badge: "CNS · Bio · Phys · Econ" },
  { key: "global_fields", title: "OpenAlex 开放全学科域", badge: "全库域对比" },
];

const SPARK_YEARS = ["2021", "2022", "2023", "2024", "2025"];

export function TopicGalleryView({
  cards,
  pools,
  onSelectPack,
  onSelectPoolPreset,
  onOpenLegacyCcfa,
}: TopicGalleryViewProps) {
  const [cat, setCat] = useState<GalleryCategoryKey>("all");
  const [sortBy, setSortBy] = useState<SortKey>("yoy");
  const [heroTheme, setHeroTheme] = useState<"dark" | "light">("dark");
  const [visualMode, setVisualMode] = useState<VisualMode>("shader");

  const filtered = useMemo(() => {
    const base = cat === "all" ? cards : cards.filter((c) => c.category === cat);
    return [...base].sort((a, b) => {
      if (sortBy === "share") return b.sharePctRecent - a.sharePctRecent;
      if (sortBy === "volume") return b.totalHitsRecent - a.totalHitsRecent;
      return (b.yoyLatestFullPct ?? -999) - (a.yoyLatestFullPct ?? -999);
    });
  }, [cards, cat, sortBy]);

  const topBreakout = useMemo(
    () =>
      [...cards]
        .filter((c) => (c.yoyLatestFullPct ?? -1) > 0)
        .sort((a, b) => (b.yoyLatestFullPct ?? -999) - (a.yoyLatestFullPct ?? -999))[0],
    [cards]
  );

  const topEmerging = useMemo(
    () =>
      [...cards]
        .filter((c) => c.quadrantBadge === "emerging")
        .sort((a, b) => (b.yoyLatestFullPct ?? -999) - (a.yoyLatestFullPct ?? -999))[0] ||
      [...cards].sort((a, b) => a.sharePctRecent - b.sharePctRecent)[0],
    [cards]
  );

  const categoryOptions: SegmentOption<GalleryCategoryKey>[] = [
    { value: "all", label: "全部赛道", count: cards.length },
    { value: "cs_ai", label: "计算机与 AI", count: cards.filter((c) => c.category === "cs_ai").length },
    {
      value: "bio_med_neuro",
      label: "生命与脑科学",
      count: cards.filter((c) => c.category === "bio_med_neuro").length,
    },
    {
      value: "nat_phys_mat_chem",
      label: "物理化学材料",
      count: cards.filter((c) => c.category === "nat_phys_mat_chem").length,
    },
    { value: "econ_soc", label: "经管与社科", count: cards.filter((c) => c.category === "econ_soc").length },
  ];

  const isDarkHero = heroTheme === "dark";
  const activeVisualMeta = VISUAL_MODES.find((m) => m.key === visualMode) || VISUAL_MODES[0];

  return (
    <div className="space-y-8">
      {/* Split Swiss-Editorial × 21st Generative Observatory Hero */}
      <section
        className={`relative overflow-hidden rounded-2xl border transition-colors duration-300 ${
          isDarkHero
            ? "border-slate-800 bg-[#070F1D] text-slate-100 shadow-[0_14px_40px_-18px_rgba(7,15,29,0.55)]"
            : "border-slate-200/90 bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_30px_-16px_rgba(15,23,42,0.12)]"
        }`}
      >
        {/* Subtle live fluid wind particle streamlines drifting behind hero copy */}
        <div className="pointer-events-none absolute inset-0 opacity-35">
          <FluidParticlesBackground
            particleCount={220}
            theme={heroTheme}
            className="bg-transparent"
          />
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12">
          {/* Left 7 cols: Swiss-Editorial Headline + Monospace Wind Signal Ledger */}
          <div className="flex flex-col justify-between gap-5 p-6 sm:p-8 lg:col-span-7">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono-num flex items-center gap-2 text-[11px] tracking-wider uppercase">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      isDarkHero ? "bg-teal-400" : "bg-teal-600"
                    }`}
                  />
                  <span className={isDarkHero ? "text-teal-300/95" : "text-teal-800"}>
                    TOPICWIND.COM // 2021 → 2026* // OPENALEX OBSERVATORY
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHeroTheme(isDarkHero ? "light" : "dark")}
                    title={isDarkHero ? "切换宣纸白昼视图" : "切换深空墨韵视图"}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      isDarkHero
                        ? "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                    }`}
                  >
                    {isDarkHero ? (
                      <>
                        <Sun className="h-3 w-3 text-amber-400" />
                        <span>宣纸白昼</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-3 w-3 text-indigo-600" />
                        <span>深空墨韵</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onOpenLegacyCcfa}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      isDarkHero
                        ? "border-slate-700 bg-slate-900/70 text-teal-300 hover:border-teal-500/60"
                        : "border-slate-200 bg-white text-teal-800 hover:border-teal-300"
                    }`}
                  >
                    <Layers className="h-3 w-3" />
                    <span>R11 脑电专刊</span>
                  </button>
                </div>
              </div>

              <h1
                className={`font-editorial text-2xl font-semibold tracking-tight sm:text-[32px] sm:leading-[1.2] ${
                  isDarkHero ? "text-white" : "text-slate-950"
                }`}
              >
                知学术之风，察前沿之潮
              </h1>

              <p
                className={`max-w-xl text-[13.5px] leading-relaxed ${
                  isDarkHero ? "text-slate-300" : "text-slate-600"
                }`}
              >
                拒绝只看绝对发文量的幻觉——用
                <strong className={isDarkHero ? "font-semibold text-white" : "font-semibold text-slate-900"}>
                  「方向命中 ÷ 刊会同期总发文」
                </strong>
                还原真实版面份额，联动 arXiv 预印本捕捉 6–12 个月早鸟风口。
              </p>
            </div>

            {/* Swiss-Mono At-a-Glance Signal Ledger (inspired by Portfolio Mono Timeline) */}
            <div
              className={`divide-y rounded-xl border backdrop-blur-sm ${
                isDarkHero
                  ? "divide-slate-800/80 border-slate-800 bg-slate-950/65"
                  : "divide-slate-100 border-slate-200/90 bg-white/90"
              }`}
            >
              {topBreakout && (
                <button
                  type="button"
                  onClick={() => onSelectPack(topBreakout.packId)}
                  className={`group flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition ${
                    isDarkHero ? "hover:bg-slate-900/80" : "hover:bg-teal-50/50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono-num inline-flex shrink-0 items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-rose-400">
                      <Flame className="h-3 w-3" />
                      01 强风
                    </span>
                    <span
                      className={`truncate font-semibold ${
                        isDarkHero ? "text-slate-100 group-hover:text-teal-300" : "text-slate-900 group-hover:text-teal-800"
                      }`}
                    >
                      {topBreakout.title.replace(/\s*\([^)]*\)\s*$/, "")}
                    </span>
                    <span className="hidden shrink-0 text-[11px] text-slate-400 sm:inline">
                      {topBreakout.poolShortName} · {formatPct(topBreakout.sharePctRecent, 2)}
                    </span>
                  </div>
                  <div className="font-mono-num flex shrink-0 items-center gap-1.5 font-semibold text-emerald-400">
                    <span className={isDarkHero ? "text-emerald-400" : "text-emerald-700"}>
                      25年 {formatSignedPct(topBreakout.yoyLatestFullPct)}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </button>
              )}

              {topEmerging && (
                <button
                  type="button"
                  onClick={() => onSelectPack(topEmerging.packId)}
                  className={`group flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition ${
                    isDarkHero ? "hover:bg-slate-900/80" : "hover:bg-teal-50/50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono-num inline-flex shrink-0 items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-400">
                      <Sprout className="h-3 w-3" />
                      02 早鸟
                    </span>
                    <span
                      className={`truncate font-semibold ${
                        isDarkHero ? "text-slate-100 group-hover:text-teal-300" : "text-slate-900 group-hover:text-teal-800"
                      }`}
                    >
                      {topEmerging.title.replace(/\s*\([^)]*\)\s*$/, "")}
                    </span>
                    <span className="hidden shrink-0 text-[11px] text-slate-400 sm:inline">
                      {topEmerging.poolShortName} · {formatPct(topEmerging.sharePctRecent, 2)}
                    </span>
                  </div>
                  <div className="font-mono-num flex shrink-0 items-center gap-1.5 font-semibold">
                    <span className={isDarkHero ? "text-teal-300" : "text-teal-700"}>
                      25年 {formatSignedPct(topEmerging.yoyLatestFullPct)}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </button>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-num inline-flex shrink-0 items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-indigo-400">
                    <Sparkles className="h-3 w-3" />
                    03 底座
                  </span>
                  <span className={isDarkHero ? "text-slate-300" : "text-slate-700"}>
                    {pools.length} 权威刊会池 × {cards.length} 精选赛道（CS · CNS · 生医 · 物化 · 社科）
                  </span>
                </div>
                <span className="font-mono-num text-[11px] text-slate-400">
                  支持任意词实时测风 ↑
                </span>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Interactive 21st Generative Observatory Deck */}
          <div
            className={`relative flex flex-col border-t lg:col-span-5 lg:border-l lg:border-t-0 ${
              isDarkHero ? "border-slate-800 bg-[#050B14]" : "border-slate-200/80 bg-[#F3F2EC]"
            }`}
          >
            <div className="relative h-[276px] w-full flex-1 sm:h-[310px] lg:h-full lg:min-h-[300px]">
              {visualMode === "shader" && (
                <ShaderBackground
                  palette={isDarkHero ? "obsidian-wind" : "paper-breeze"}
                  className="h-full w-full"
                />
              )}
              {visualMode === "entropy" && (
                <Entropy theme={heroTheme} className="h-full w-full" />
              )}
              {visualMode === "fluid" && (
                <FluidParticlesBackground
                  particleCount={420}
                  theme={heroTheme}
                  className="h-full w-full"
                />
              )}
              {visualMode === "vortex" && (
                <VortexCanvas theme={heroTheme} className="h-full w-full" />
              )}

              {/* Top Glass Mode Switcher */}
              <div className="absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-between gap-1.5">
                <div
                  className={`inline-flex flex-wrap items-center gap-0.5 rounded-full border p-0.5 backdrop-blur-md ${
                    isDarkHero
                      ? "border-white/15 bg-slate-950/65 text-slate-300"
                      : "border-slate-900/10 bg-white/80 text-slate-700"
                  }`}
                >
                  {VISUAL_MODES.map((m) => {
                    const active = visualMode === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setVisualMode(m.key)}
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium transition ${
                          active
                            ? isDarkHero
                              ? "bg-teal-500 text-slate-950 font-semibold"
                              : "bg-teal-700 text-white font-semibold"
                            : "hover:text-teal-500"
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Monospace Caption */}
              <div
                className={`pointer-events-none absolute inset-x-3 bottom-2.5 z-20 flex items-center justify-between text-[10px] font-mono-num tracking-wider ${
                  isDarkHero ? "text-slate-200/80" : "text-slate-700/85"
                }`}
              >
                <span
                  className={`rounded px-1.5 py-0.5 backdrop-blur-xs ${
                    isDarkHero ? "bg-slate-950/60" : "bg-white/75"
                  }`}
                >
                  {activeVisualMeta.caption}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          aria-label="赛道学科筛选"
          variant="buttons"
          size="md"
          value={cat}
          onChange={setCat}
          options={categoryOptions}
        />

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1 text-xs font-medium text-slate-500 sm:inline-flex">
            <TrendingUp className="h-3.5 w-3.5" />
            排序
          </span>
          <SegmentedControl
            aria-label="赛道排序方式"
            variant="tray"
            size="sm"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: "yoy", label: "风向增速 ↓" },
              { value: "share", label: "版面份额 ↓" },
              { value: "volume", label: "命中篇数 ↓" },
            ]}
          />
        </div>
      </div>

      {/* Share-First At-a-Glance Topic Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((card) => {
          const qb = QUADRANT_BADGE[card.quadrantBadge] || QUADRANT_BADGE.mainstream;
          const yoyPos = (card.yoyLatestFullPct ?? 0) >= 0;
          return (
            <Card key={card.packId} interactive className="justify-between bg-white">
              <CardHeader
                title={
                  <button
                    type="button"
                    onClick={() => onSelectPack(card.packId)}
                    className="text-left leading-snug text-slate-950 hover:text-teal-800"
                  >
                    {card.title}
                  </button>
                }
                description={card.subtitle}
                action={
                  <Badge tone={qb.tone} dot>
                    {qb.text}
                  </Badge>
                }
              />

              <CardContent>
                <div className="flex items-end justify-between gap-4 pt-1">
                  <div>
                    <div className="text-[11px] font-medium text-slate-400">
                      近5年池内真实版面份额
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono-num text-2xl font-bold tracking-tight text-slate-950 leading-none">
                        {formatPct(card.sharePctRecent, 2)}
                      </span>
                      <span
                        className={`font-mono-num rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                          yoyPos
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        25年 {formatSignedPct(card.yoyLatestFullPct)}
                      </span>
                    </div>
                  </div>
                  <div className="w-28 shrink-0">
                    <TrendChart
                      variant="area"
                      axis={false}
                      height={42}
                      tooltip={false}
                      labels={SPARK_YEARS}
                      fill={{ opacity: 0.22, fade: 0.9 }}
                      series={[
                        {
                          label: "命中篇数",
                          values: card.sparkline,
                          color: "#0d9488",
                        },
                      ]}
                    />
                  </div>
                </div>
              </CardContent>

              <CardFooter className="border-t border-slate-100 pt-2.5 text-xs">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                  {card.poolShortName}
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-mono-num text-slate-600">
                  {formatCompact(card.totalHitsRecent)} 篇命中
                </span>
                <span
                  style={{ marginInlineStart: "auto" }}
                  className="inline-flex items-center gap-0.5 font-medium text-teal-700"
                >
                  看简报
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Grouped 3-Column Pluggable Base Pools Matrix */}
      <Card>
        <CardHeader
          icon={<Compass className="h-4 w-4 text-teal-700" />}
          title="双模态跨学科权威底座池"
          description="分为顶会池、旗舰顶刊池与 OpenAlex 六大开放学科域；点击任意卡片即刻锁定为当前测风分母"
          action={<Badge tone="neutral" count={pools.length} />}
        />
        <CardContent>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {POOL_GROUPS.map((grp) => {
              const grpPools = pools.filter((p) => p.group === grp.key);
              return (
                <div
                  key={grp.key}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/55 p-3.5"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">{grp.title}</span>
                    <span className="font-mono-num text-[10.5px] font-medium text-slate-500">
                      {grp.badge}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {grpPools.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectPoolPreset(p.id)}
                        className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-left transition hover:border-teal-300 hover:bg-teal-50/35"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900">{p.shortName}</div>
                          <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                            {p.description}
                          </div>
                        </div>
                        <Badge
                          tone={p.kind === "openalex_field" ? "purple" : "neutral"}
                          size="sm"
                        >
                          {p.kind === "openalex_field" ? "开放域" : `${p.venueCount} 刊`}
                        </Badge>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
