import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, Compass, Flame, TrendingUp } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Entropy } from "@/components/ui/entropy";
import { FluidParticlesBackground } from "@/components/ui/fluid-particles-background";
import { ShaderBackground } from "@/components/ui/grain-gradient-truchet";
import { SegmentedControl, type SegmentOption } from "@/components/ui/segmented-control";
import { TrendChart } from "@/components/ui/trend-chart";
import { VortexCanvas } from "@/components/ui/vortex";
import { ImpactDomainLeaderboard } from "./ImpactDomainLeaderboard";
import { DOMAIN_BY_ID } from "../../shared/domainClassifier";
import { useI18n } from "../../i18n/context";
import { useTheme } from "../../theme/context";
import {
  CATEGORY_I18N,
  PACK_EN_MAP,
  POOL_GROUP_I18N,
  QUADRANT_I18N,
  localizeCard,
  localizePool,
} from "../../i18n/catalog";
import type { CuratedPackCardMeta, GalleryCategoryKey, VenuePoolMeta } from "../../types/lens";
import { formatCompact, formatPct, formatSignedPct } from "../../utils/format";

interface TopicGalleryViewProps {
  cards: CuratedPackCardMeta[];
  pools: VenuePoolMeta[];
  heroSearchBar: ReactNode;
  onSelectPack: (packId: string) => void;
  onSelectPoolPreset: (poolId: string) => void;
  onQuickExplorePool?: (poolId: string, topicQuery: string) => void;
}

type SortKey = "yoy" | "impact" | "share" | "volume";

const QUADRANT_BADGE: Record<string, { tone: BadgeTone }> = {
  breakout: { tone: "danger" },
  emerging: { tone: "success" },
  mainstream: { tone: "info" },
  cooling: { tone: "neutral" },
};

const SPOTLIGHT_PILLS: Record<string, { zh: string; en: string }> = {
  "llm-reasoning-rl": { zh: "大模型推理 · RL", en: "LLM Reasoning · RL" },
  "embodied-vla": { zh: "具身智能 · VLA", en: "Embodied VLA" },
  "spatial-single-cell": { zh: "空间单细胞 · CNS", en: "Spatial Single-Cell" },
  "perovskite-solid-battery": { zh: "钙钛矿与固态电池", en: "Perovskite & Batteries" },
};

const SPARK_YEARS = ["2022", "2023", "2024", "2025", "2026*"];

export function TopicGalleryView({
  cards,
  pools,
  heroSearchBar,
  onSelectPack,
  onSelectPoolPreset,
  onQuickExplorePool,
}: TopicGalleryViewProps) {
  const { lang, isEn } = useI18n();
  const { isDark } = useTheme();
  const [cat, setCat] = useState<GalleryCategoryKey>("all");
  const [sortBy, setSortBy] = useState<SortKey>("yoy");
  const spotlightIds = Object.keys(SPOTLIGHT_PILLS);
  const [spotlightId, setSpotlightId] = useState<string>(spotlightIds[0]);

  const localizedCards = useMemo(
    () => cards.map((c) => localizeCard(c, lang)),
    [cards, lang]
  );

  const localizedPools = useMemo(
    () => pools.map((p) => localizePool(p, lang)),
    [pools, lang]
  );

  const spotlightOptions = useMemo(
    () =>
      spotlightIds
        .map((id) => localizedCards.find((c) => c.packId === id))
        .filter((c): c is CuratedPackCardMeta => Boolean(c)),
    [localizedCards, spotlightIds]
  );

  const activeSpotlight = useMemo(
    () =>
      spotlightOptions.find((c) => c.packId === spotlightId) ||
      spotlightOptions[0] ||
      localizedCards[0],
    [spotlightOptions, spotlightId, localizedCards]
  );

  const risingLeaderboard = useMemo(
    () =>
      [...localizedCards]
        .sort((a, b) => (b.yoyLatestFullPct ?? -999) - (a.yoyLatestFullPct ?? -999))
        .slice(0, 7),
    [localizedCards]
  );

  const filtered = useMemo(() => {
    const base =
      cat === "all" ? localizedCards : localizedCards.filter((c) => c.category === cat);
    return [...base].sort((a, b) => {
      if (sortBy === "impact") {
        return (b.impactSummary?.compositeScore ?? 0) - (a.impactSummary?.compositeScore ?? 0);
      }
      if (sortBy === "share") return b.sharePctRecent - a.sharePctRecent;
      if (sortBy === "volume") return b.totalHitsRecent - a.totalHitsRecent;
      return (b.yoyLatestFullPct ?? -999) - (a.yoyLatestFullPct ?? -999);
    });
  }, [localizedCards, cat, sortBy]);

  const categoryOptions: SegmentOption<GalleryCategoryKey>[] = [
    { value: "all", label: isEn ? CATEGORY_I18N.all.en : CATEGORY_I18N.all.zh, count: localizedCards.length },
    {
      value: "cs_ai",
      label: isEn ? CATEGORY_I18N.cs_ai.en : CATEGORY_I18N.cs_ai.zh,
      count: localizedCards.filter((c) => c.category === "cs_ai").length,
    },
    {
      value: "bio_med_neuro",
      label: isEn ? CATEGORY_I18N.bio_med_neuro.en : CATEGORY_I18N.bio_med_neuro.zh,
      count: localizedCards.filter((c) => c.category === "bio_med_neuro").length,
    },
    {
      value: "nat_phys_mat_chem",
      label: isEn ? CATEGORY_I18N.nat_phys_mat_chem.en : CATEGORY_I18N.nat_phys_mat_chem.zh,
      count: localizedCards.filter((c) => c.category === "nat_phys_mat_chem").length,
    },
    {
      value: "econ_soc",
      label: isEn ? CATEGORY_I18N.econ_soc.en : CATEGORY_I18N.econ_soc.zh,
      count: localizedCards.filter((c) => c.category === "econ_soc").length,
    },
  ];

  return (
    <div className="space-y-9 pb-10">
      {/* Zone A: Pure White/Black Search Hero with Subtle Dynamic Wind-Breeze Paper Grain & Simplex Fluid */}
      <section className="relative z-30 border-b border-neutral-200/90 bg-white dark:border-neutral-800 dark:bg-black">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 opacity-80">
            <ShaderBackground
              palette={isDark ? "breeze-dark" : "breeze-light"}
              timeScale={0.38}
              className="h-full w-full"
            />
          </div>
          <div className="absolute inset-0 opacity-55">
            <FluidParticlesBackground
              particleCount={180}
              theme={isDark ? "dark" : "light"}
              className="bg-transparent"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/35 to-white dark:from-black/10 dark:via-black/45 dark:to-black" />
        </div>

        <div className="relative z-20 mx-auto max-w-5xl px-4 pb-11 pt-9 text-center sm:px-6 sm:pb-14 sm:pt-12 lg:px-8">
          <div className="font-mono-num mx-auto mb-3 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-medium text-neutral-700 shadow-2xs dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400" />
            <span>
              {isEn
                ? `OPENALEX 250M+ WORKS · ${localizedPools.length || 15} VENUE POOLS · DEFLATED PUBLICATION SHARE`
                : `OPENALEX 2.5亿+ 文献底座 · ${localizedPools.length || 15} 个权威刊会池 · 去通胀真实版面份额`}
            </span>
          </div>

          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-neutral-950 sm:text-[42px] sm:leading-[1.15] dark:text-white">
            {isEn ? "Read the Winds of Academic Frontier" : "知学术之风，察前沿之潮"}
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl text-sm leading-relaxed text-neutral-600 sm:text-[15px] dark:text-neutral-400">
            {isEn
              ? "Google Trends for Scholarship — Track true deflated share across top CS conferences, CNS flagships, and arXiv preprints."
              : "学术版的 Google Trends —— 一眼看清任意研究方向在顶会、CNS 顶刊与 arXiv 预印本中的真实走势与投稿风向"}
          </p>

          <div className="mt-7">{heroSearchBar}</div>
        </div>
      </section>

      {/* Main Discovery Container */}
      <div className="relative z-10 mx-auto max-w-7xl space-y-9 px-4 sm:px-6 lg:px-8">
        {/* Zone B: Pure Black Architectural Obsidian Strip powered by Dynamic Order-to-Emergence Entropy */}
        <section className="relative overflow-hidden rounded-2xl border border-neutral-900 bg-black text-white dark:border-neutral-800 dark:bg-neutral-950">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-80 md:w-3/5">
            <Entropy theme="dark" showCaptions={false} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent dark:from-neutral-950 dark:via-neutral-950/80" />
          </div>

          <div className="relative z-10 flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
            <div className="max-w-xl space-y-1">
              <div className="font-mono-num flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-widest text-neutral-400">
                <span>{isEn ? "ORDER · ESTABLISHED CONSENSUS" : "ORDER · 经典刊会共识"}</span>
                <span>→</span>
                <span className="font-semibold text-teal-400">
                  {isEn ? "EMERGENCE · FRONTIER BREAKOUTS" : "EMERGENCE · 前沿交叉涌现"}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-300 sm:text-[13px]">
                {isEn
                  ? "Surveys lag by a year or more. We normalize yearly topic hits by each venue pool's total output—stripping away venue expansion inflation to isolate genuine scientific waves."
                  : "传统综述往往滞后一年。我们将每方向年度命中除以刊会同期总发文量，剔除整体扩招泡沫，分离出真正从有序大盘中涌现的研究浪潮。"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                document.getElementById("section-pools")?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-medium text-white transition hover:border-teal-400 hover:bg-teal-600 hover:text-white sm:self-auto"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>
                {isEn
                  ? `Browse ${localizedPools.length || 15} Baseline Pools`
                  : `浏览 ${localizedPools.length || 15} 个学科底座池`}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Zone C1: Asymmetric Trends Pulse (Left: Interactive Spotlight Chart | Right: Rising Now Leaderboard) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {activeSpotlight && (
            <Card className="justify-between border-neutral-200 bg-white lg:col-span-7 dark:border-neutral-800 dark:bg-neutral-950">
              <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                      <TrendingUp className="h-3 w-3" />
                      {isEn ? "Spotlight Pulse" : "焦点趋势透视"}
                    </span>
                    <span className="text-xs text-neutral-400 dark:text-neutral-500">
                      {isEn ? "2022–2026* 5Y Trajectory (* Unclosed YTD)" : "2022–2026* 近5年年度轨迹（* 未完全收盘）"}
                    </span>
                  </div>
                  {spotlightOptions.length > 1 && (
                    <div className="flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {spotlightOptions.map((item) => {
                        const active = item.packId === activeSpotlight.packId;
                        const pillText = isEn
                          ? SPOTLIGHT_PILLS[item.packId]?.en || PACK_EN_MAP[item.packId]?.shortPill || item.title
                          : SPOTLIGHT_PILLS[item.packId]?.zh || item.title;
                        return (
                          <button
                            key={item.packId}
                            type="button"
                            onClick={() => setSpotlightId(item.packId)}
                            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                              active
                                ? "bg-teal-700 text-white"
                                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:text-neutral-950 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                            }`}
                          >
                            {pillText}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-4 dark:border-neutral-800">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                        {activeSpotlight.poolShortName}
                      </span>
                      <Badge
                        tone={(QUADRANT_BADGE[activeSpotlight.quadrantBadge] || QUADRANT_BADGE.mainstream).tone}
                        dot
                      >
                        {isEn
                          ? (QUADRANT_I18N[activeSpotlight.quadrantBadge] || QUADRANT_I18N.mainstream).en
                          : (QUADRANT_I18N[activeSpotlight.quadrantBadge] || QUADRANT_I18N.mainstream).zh}
                      </Badge>
                    </div>
                    <h2 className="font-editorial text-xl font-semibold text-neutral-950 dark:text-neutral-50">
                      {activeSpotlight.title}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{activeSpotlight.subtitle}</p>
                  </div>

                  <div className="flex items-baseline gap-4 text-right">
                    <div>
                      <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        {isEn ? "5Y Pool Share" : "近5年池内份额"}
                      </div>
                      <div className="font-mono-num text-2xl font-bold text-neutral-950 dark:text-neutral-50">
                        {formatPct(activeSpotlight.sharePctRecent, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        {isEn ? "25→26* YoY" : "25→26* 同比"}
                      </div>
                      <div
                        className={`font-mono-num text-xl font-bold ${
                          (activeSpotlight.yoyLatestFullPct ?? 0) >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-neutral-500 dark:text-neutral-400"
                        }`}
                      >
                        {formatSignedPct(activeSpotlight.yoyLatestFullPct)}
                      </div>
                    </div>
                  </div>
                </div>

                <TrendChart
                  variant="area"
                  height={196}
                  labels={SPARK_YEARS}
                  format={(n) => (isEn ? `${formatCompact(n)} works` : `${formatCompact(n)} 篇`)}
                  fill={{ opacity: 0.18, fade: 0.94 }}
                  series={[
                    {
                      label: isEn
                        ? `${activeSpotlight.poolShortName} Hits`
                        : `${activeSpotlight.poolShortName} 命中篇数`,
                      values: activeSpotlight.sparkline,
                      color: "#0d9488",
                    },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 text-xs dark:border-neutral-800">
                <span className="font-mono-num text-neutral-500 dark:text-neutral-400">
                  {isEn ? "5Y Cumulative Hits " : "近5年累计命中 "}
                  <strong className="text-neutral-950 dark:text-neutral-50">
                    {formatCompact(activeSpotlight.totalHitsRecent)} {isEn ? "works" : "篇"}
                  </strong>
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  iconRight={<ArrowUpRight className="h-3.5 w-3.5" />}
                  onClick={() => onSelectPack(activeSpotlight.packId)}
                >
                  {isEn ? "View Full Report" : "查看完整趋势报告"}
                </Button>
              </div>
            </Card>
          )}

          {/* Right 5 cols: Rising Now Leaderboard */}
          <Card className="border-neutral-200 bg-white lg:col-span-5 dark:border-neutral-800 dark:bg-neutral-950">
            <CardHeader
              icon={<Flame className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
              title={isEn ? "Rising Now Leaderboard" : "全学科风速飙升榜"}
              description={
                isEn
                  ? "Ranked by 2025→2026* YoY growth (* = unclosed YTD included). Click any track to inspect."
                  : "按 2025→2026* 同比增速实时排序（2026* 未完全收盘已计入），点击即入简报"
              }
            />
            <CardContent>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {risingLeaderboard.map((item, idx) => {
                  const isPos = (item.yoyLatestFullPct ?? 0) >= 0;
                  return (
                    <button
                      key={item.packId}
                      type="button"
                      onClick={() => onSelectPack(item.packId)}
                      className="group -mx-1.5 flex w-full items-center justify-between gap-3 rounded-lg px-1.5 py-2.5 text-left transition hover:bg-neutral-50 dark:hover:bg-neutral-900/70"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`font-mono-num w-5 shrink-0 text-xs font-bold ${
                            idx < 3 ? "text-teal-700 dark:text-teal-400" : "text-neutral-400 dark:text-neutral-500"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-neutral-900 group-hover:text-teal-800 dark:text-neutral-100 dark:group-hover:text-teal-300">
                            {isEn ? item.title : item.title.replace(/\s*\([^)]*\)\s*$/, "")}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-neutral-400 dark:text-neutral-500">
                            <span>{item.poolShortName}</span>
                            <span>·</span>
                            <span className="font-mono-num">
                              {isEn ? "Share" : "份额"} {formatPct(item.sharePctRecent, 2)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <div className="hidden w-16 sm:block">
                          <TrendChart
                            variant="sparkline"
                            height={26}
                            tooltip={false}
                            labels={SPARK_YEARS}
                            series={[
                              {
                                label: isEn ? "Works" : "篇数",
                                values: item.sparkline,
                                color: isPos ? "#0d9488" : "#64748b",
                              },
                            ]}
                          />
                        </div>
                        <span
                          className={`font-mono-num min-w-[68px] rounded-full px-2 py-0.5 text-right text-[11px] font-semibold ${
                            isPos
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"
                          }`}
                        >
                          {formatSignedPct(item.yoyLatestFullPct)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Zone C1.5: Scientometric Weighting & 7-Domain Ranked Leaderboard + Live Domain Classifier */}
        <ImpactDomainLeaderboard
          cards={cards}
          pools={pools}
          onSelectPack={onSelectPack}
          onQuickExplorePool={onQuickExplorePool}
        />

        {/* Zone C2: Exploding Topics Full-Width Sparkline Discovery Grid */}
        <section id="section-tracks" className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h2 className="font-editorial text-xl font-semibold text-neutral-950 dark:text-neutral-50">
                {isEn ? "Cross-Disciplinary Trend Explorer" : "跨学科趋势卡片库"}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {isEn
                  ? "Spanning CS flagships, CNS journals, BioMed, Physical Sciences & Econ—showing 5Y (2022–2026*) curves (* unclosed YTD) and deflated pool share."
                  : "横跨 CS 顶会、CNS、临床生医、物理化学与经管社科；每张卡直观呈现 2022–2026* 曲线（* 未完全收盘）与去通胀真实份额"}
              </p>
            </div>

            <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between lg:w-auto lg:justify-end">
              <div className="w-full max-w-full min-w-0 sm:w-auto">
                <SegmentedControl
                  aria-label={isEn ? "Filter by discipline" : "赛道学科筛选"}
                  variant="buttons"
                  size="sm"
                  value={cat}
                  onChange={setCat}
                  options={categoryOptions}
                />
              </div>
              <div className="shrink-0 self-start sm:self-auto">
                <SegmentedControl
                  aria-label={isEn ? "Sort tracks" : "赛道排序方式"}
                  variant="tray"
                  size="sm"
                  value={sortBy}
                  onChange={setSortBy}
                  options={[
                    { value: "yoy", label: isEn ? "YoY ↓" : "增速 ↓" },
                    { value: "impact", label: isEn ? "Impact ↓" : "影响力 ↓" },
                    { value: "share", label: isEn ? "Share ↓" : "份额 ↓" },
                    { value: "volume", label: isEn ? "Volume ↓" : "篇数 ↓" },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((card) => {
              const qb = QUADRANT_BADGE[card.quadrantBadge] || QUADRANT_BADGE.mainstream;
              const qLabel = QUADRANT_I18N[card.quadrantBadge] || QUADRANT_I18N.mainstream;
              const domSpec = DOMAIN_BY_ID[card.classifiedDomain || "ai_ml"];
              const yoyPos = (card.yoyLatestFullPct ?? 0) >= 0;
              return (
                <div
                  key={card.packId}
                  onClick={() => onSelectPack(card.packId)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectPack(card.packId);
                    }
                  }}
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-teal-600/40 hover:shadow-[0_12px_28px_-14px_rgba(13,148,136,0.18)] dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-teal-500/40 dark:hover:shadow-[0_14px_32px_-12px_rgba(20,184,166,0.22)]"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                          {card.poolShortName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] font-medium ${domSpec.pillClass}`}
                        >
                          {isEn ? domSpec.shortEn : domSpec.shortZh}
                        </span>
                      </div>
                      <Badge tone={qb.tone} dot>
                        {isEn ? qLabel.en : qLabel.zh}
                      </Badge>
                    </div>

                    <div>
                      <h3 className="line-clamp-1 text-[15.5px] font-semibold text-neutral-950 transition group-hover:text-teal-800 dark:text-neutral-50 dark:group-hover:text-teal-300">
                        {card.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {card.subtitle}
                      </p>
                    </div>

                    <div className="pt-1">
                      <TrendChart
                        variant="area"
                        axis="x"
                        height={82}
                        tooltip={false}
                        labels={SPARK_YEARS}
                        fill={{ opacity: 0.16, fade: 0.94 }}
                        series={[
                          {
                            label: isEn ? "Annual Hits" : "年度命中",
                            values: card.sparkline,
                            color: yoyPos ? "#0d9488" : "#64748b",
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono-num text-lg font-bold text-neutral-950 dark:text-neutral-50">
                        {formatPct(card.sharePctRecent, 2)}
                      </span>
                      <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        {isEn ? "Share" : "份额"} · {formatCompact(card.totalHitsRecent)}{" "}
                        {isEn ? "works" : "篇"}
                      </span>
                      {card.impactSummary && (
                        <span className="font-mono-num rounded bg-neutral-100 px-1.5 py-0.5 text-[10.5px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                          {isEn ? "Impact" : "影响力"}{" "}
                          {card.impactSummary.compositeScore.toFixed(1)} · IF{" "}
                          {card.impactSummary.meanVenueIf2Yr.toFixed(1)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono-num rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          yoyPos
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"
                        }`}
                      >
                        {formatSignedPct(card.yoyLatestFullPct)}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-teal-700 dark:text-neutral-500 dark:group-hover:text-teal-400" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Zone D: 15 Venue Pools Observatory Card with Seamless Dynamic Polar Vortex Wave */}
        <section id="section-pools">
          <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <div className="pointer-events-none absolute right-0 top-0 h-36 w-full opacity-30 sm:w-96">
              <VortexCanvas theme={isDark ? "dark" : "light"} expressionIndex={0} className="h-full w-full" />
              <div className="absolute inset-0 bg-gradient-to-r from-white via-white/60 to-transparent dark:from-neutral-950 dark:via-neutral-950/60" />
              <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent dark:from-neutral-950" />
            </div>

            <div className="relative z-10 p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                  <div>
                    <h2 className="text-[15px] font-semibold text-neutral-950 dark:text-neutral-50">
                      {isEn
                        ? "15 Cross-Disciplinary Venue & Field Baseline Pools"
                        : "15 个跨学科权威刊会底座池"}
                    </h2>
                    <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                      {isEn
                        ? "Covering CS top conferences, multidisciplinary flagship journals & OpenAlex global fields. Click any pool to test in the hero search bar."
                        : "分为计算机顶会群、跨学科旗舰顶刊与 OpenAlex 开放全学科域；点击任一底座立即回到顶部搜索栏试跑"}
                    </p>
                  </div>
                </div>
                <span className="font-mono-num rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                  {localizedPools.length} {isEn ? "Pools" : "底座"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {(["cs_venues", "cross_flagship", "global_fields"] as const).map((grpKey) => {
                  const grp = POOL_GROUP_I18N[grpKey];
                  const grpPools = localizedPools.filter((p) => p.group === grpKey);
                  return (
                    <div
                      key={grpKey}
                      className="rounded-xl border border-neutral-200/80 bg-neutral-50/90 p-3.5 dark:border-neutral-800 dark:bg-neutral-900/70"
                    >
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                          {isEn ? grp.en : grp.zh}
                        </span>
                        <span className="font-mono-num text-[10.5px] font-medium text-neutral-500 dark:text-neutral-400">
                          {isEn ? grp.badgeEn : grp.badgeZh}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {grpPools.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onSelectPoolPreset(p.id)}
                            className="flex w-full items-start justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-left transition hover:border-teal-600/40 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-teal-500/40 dark:hover:bg-neutral-900"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                                {p.shortName}
                              </div>
                              <div className="mt-0.5 line-clamp-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                                {p.description}
                              </div>
                            </div>
                            <span className="font-mono-num shrink-0 rounded bg-teal-50 px-1.5 py-0.5 text-[10.5px] font-medium text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                              {p.kind === "openalex_field"
                                ? isEn
                                  ? "Open Field"
                                  : "开放域"
                                : isEn
                                  ? `${p.venueCount} venues`
                                  : `${p.venueCount} 刊`}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
