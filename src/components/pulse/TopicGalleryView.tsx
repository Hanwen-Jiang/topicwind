import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, Compass, Flame, Layers, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
  heroSearchBar: ReactNode;
  onSelectPack: (packId: string) => void;
  onSelectPoolPreset: (poolId: string) => void;
  onOpenLegacyCcfa: () => void;
}

type SortKey = "yoy" | "share" | "volume";

const QUADRANT_BADGE: Record<string, { text: string; strong?: boolean }> = {
  breakout: { text: "爆发风口", strong: true },
  emerging: { text: "早鸟萌芽", strong: false },
  mainstream: { text: "稳健主流", strong: false },
  cooling: { text: "增速放缓", strong: false },
};

const POOL_GROUPS: { key: VenuePoolMeta["group"]; title: string; badge: string }[] = [
  { key: "cs_venues", title: "计算机顶会与权威期刊", badge: "CS / AI / Sys" },
  { key: "cross_flagship", title: "跨学科旗舰顶刊", badge: "CNS · Bio · Phys · Econ" },
  { key: "global_fields", title: "OpenAlex 开放全学科域", badge: "全库域对比" },
];

const SPOTLIGHT_PILLS: Record<string, string> = {
  "llm-reasoning-rl": "大模型推理 · RL",
  "embodied-vla": "具身智能 · VLA",
  "spatial-single-cell": "空间单细胞 · CNS",
  "perovskite-solid-battery": "钙钛矿与固态电池",
};

const SPARK_YEARS = ["2021", "2022", "2023", "2024", "2025"];

export function TopicGalleryView({
  cards,
  pools,
  heroSearchBar,
  onSelectPack,
  onSelectPoolPreset,
  onOpenLegacyCcfa,
}: TopicGalleryViewProps) {
  const [cat, setCat] = useState<GalleryCategoryKey>("all");
  const [sortBy, setSortBy] = useState<SortKey>("yoy");
  const spotlightIds = Object.keys(SPOTLIGHT_PILLS);
  const [spotlightId, setSpotlightId] = useState<string>(spotlightIds[0]);

  const spotlightOptions = useMemo(
    () =>
      spotlightIds
        .map((id) => cards.find((c) => c.packId === id))
        .filter((c): c is CuratedPackCardMeta => Boolean(c)),
    [cards, spotlightIds]
  );

  const activeSpotlight = useMemo(
    () =>
      spotlightOptions.find((c) => c.packId === spotlightId) ||
      spotlightOptions[0] ||
      cards[0],
    [spotlightOptions, spotlightId, cards]
  );

  const risingLeaderboard = useMemo(
    () =>
      [...cards]
        .sort((a, b) => (b.yoyLatestFullPct ?? -999) - (a.yoyLatestFullPct ?? -999))
        .slice(0, 7),
    [cards]
  );

  const filtered = useMemo(() => {
    const base = cat === "all" ? cards : cards.filter((c) => c.category === cat);
    return [...base].sort((a, b) => {
      if (sortBy === "share") return b.sharePctRecent - a.sharePctRecent;
      if (sortBy === "volume") return b.totalHitsRecent - a.totalHitsRecent;
      return (b.yoyLatestFullPct ?? -999) - (a.yoyLatestFullPct ?? -999);
    });
  }, [cards, cat, sortBy]);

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

  return (
    <div className="space-y-9 pb-10">
      {/* Zone A: Seamless Monochrome Search Hero (Paper Grain Shader + Simplex Fluid Wind) */}
      <section className="relative overflow-hidden border-b border-neutral-200 bg-[#F7F7F7]">
        <div className="pointer-events-none absolute inset-0 opacity-85">
          <ShaderBackground palette="mono-light" timeScale={0.38} className="h-full w-full" />
        </div>
        <div className="pointer-events-none absolute inset-0 opacity-55">
          <FluidParticlesBackground
            particleCount={190}
            theme="light"
            className="bg-transparent"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 via-[#F7F7F7]/35 to-[#F7F7F7]" />

        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-12 pt-10 text-center sm:px-6 sm:pb-14 sm:pt-12 lg:px-8">
          <div className="font-mono-num mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white/90 px-3 py-1 text-[11px] font-medium text-neutral-800 backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-neutral-900" />
            <span>OPENALEX 2.5亿+ 文献底座 · {pools.length || 15} 个权威刊会池 · 去通胀真实份额</span>
          </div>

          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-neutral-950 sm:text-[42px] sm:leading-[1.15]">
            知学术之风，察前沿之潮
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
            学术版的 Google Trends —— 以纯粹黑白文献计量坐标，看清任意方向在顶会、顶刊与 arXiv 中的真实风向
          </p>

          <div className="mt-7">{heroSearchBar}</div>
        </div>
      </section>

      {/* Main Discovery Container */}
      <div className="mx-auto max-w-7xl space-y-9 px-4 sm:px-6 lg:px-8">
        {/* Zone B: Architectural Obsidian Strip powered seamlessly by Order-vs-Chaos Entropy */}
        <section className="relative overflow-hidden rounded-2xl border border-neutral-900 bg-[#0A0A0A] text-white">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-80 md:w-3/5">
            <Entropy theme="dark" showCaptions={false} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/80 to-transparent" />
          </div>

          <div className="relative z-10 flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center sm:px-7">
            <div className="max-w-xl space-y-1">
              <div className="font-mono-num flex items-center gap-2 text-[10.5px] uppercase tracking-widest text-neutral-400">
                <span>ORDER · 经典刊会共识</span>
                <span>→</span>
                <span className="text-white">EMERGENCE · 前沿交叉涌现</span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-300 sm:text-[13px]">
                传统综述往往滞后一年。我们将每方向年度命中除以刊会同期总发文量，剔除整体扩招泡沫，分离出真正从有序大盘中涌现的研究浪潮。
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenLegacyCcfa}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-xs transition hover:border-white hover:bg-white hover:text-neutral-950"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>CCF-A × EEG R11 专刊</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Zone C1: Asymmetric Trends Pulse (Left: Interactive Spotlight Chart | Right: Rising Now Leaderboard) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {activeSpotlight && (
            <Card className="justify-between border-neutral-200 bg-white lg:col-span-7">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-900">
                      <TrendingUp className="h-3 w-3" />
                      焦点趋势透视
                    </span>
                    <span className="text-xs text-neutral-400">2021–2025 真实年度轨迹</span>
                  </div>
                  {spotlightOptions.length > 1 && (
                    <div className="flex flex-wrap gap-1">
                      {spotlightOptions.map((item) => {
                        const active = item.packId === activeSpotlight.packId;
                        return (
                          <button
                            key={item.packId}
                            type="button"
                            onClick={() => setSpotlightId(item.packId)}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                              active
                                ? "bg-neutral-950 text-white"
                                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:text-neutral-950"
                            }`}
                          >
                            {SPOTLIGHT_PILLS[item.packId] || item.title}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-700">
                        {activeSpotlight.poolShortName}
                      </span>
                      <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[10.5px] font-medium text-white">
                        {(QUADRANT_BADGE[activeSpotlight.quadrantBadge] || QUADRANT_BADGE.mainstream).text}
                      </span>
                    </div>
                    <h2 className="font-editorial text-xl font-semibold text-neutral-950">
                      {activeSpotlight.title}
                    </h2>
                    <p className="text-xs text-neutral-500">{activeSpotlight.subtitle}</p>
                  </div>

                  <div className="flex items-baseline gap-4 text-right">
                    <div>
                      <div className="text-[11px] text-neutral-400">近5年池内份额</div>
                      <div className="font-mono-num text-2xl font-bold text-neutral-950">
                        {formatPct(activeSpotlight.sharePctRecent, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-neutral-400">24→25 同比</div>
                      <div className="font-mono-num text-xl font-bold text-neutral-900">
                        {formatSignedPct(activeSpotlight.yoyLatestFullPct)}
                      </div>
                    </div>
                  </div>
                </div>

                <TrendChart
                  variant="area"
                  height={196}
                  labels={SPARK_YEARS}
                  format={(n) => `${formatCompact(n)} 篇`}
                  fill={{ opacity: 0.14, fade: 0.95 }}
                  series={[
                    {
                      label: `${activeSpotlight.poolShortName} 命中篇数`,
                      values: activeSpotlight.sparkline,
                      color: "#171717",
                    },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 text-xs">
                <span className="font-mono-num text-neutral-500">
                  近5年累计命中{" "}
                  <strong className="text-neutral-950">
                    {formatCompact(activeSpotlight.totalHitsRecent)} 篇
                  </strong>
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  iconRight={<ArrowUpRight className="h-3.5 w-3.5" />}
                  onClick={() => onSelectPack(activeSpotlight.packId)}
                >
                  查看完整趋势报告
                </Button>
              </div>
            </Card>
          )}

          {/* Right 5 cols: Monochrome Rising Now Leaderboard */}
          <Card className="border-neutral-200 bg-white lg:col-span-5">
            <CardHeader
              icon={<Flame className="h-4 w-4 text-neutral-900" />}
              title="全学科风速飙升榜"
              description="按完整自然年（2024→2025）同比增速实时排序，点击即入简报"
            />
            <CardContent>
              <div className="divide-y divide-neutral-100">
                {risingLeaderboard.map((item, idx) => (
                  <button
                    key={item.packId}
                    type="button"
                    onClick={() => onSelectPack(item.packId)}
                    className="group -mx-1.5 flex w-full items-center justify-between gap-3 rounded-lg px-1.5 py-2.5 text-left transition hover:bg-neutral-100/80"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`font-mono-num w-5 shrink-0 text-xs font-bold ${
                          idx < 3 ? "text-neutral-950" : "text-neutral-400"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-neutral-900 group-hover:text-black">
                          {item.title.replace(/\s*\([^)]*\)\s*$/, "")}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-neutral-500">
                          <span>{item.poolShortName}</span>
                          <span>·</span>
                          <span className="font-mono-num">
                            份额 {formatPct(item.sharePctRecent, 2)}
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
                              label: "篇数",
                              values: item.sparkline,
                              color: idx < 3 ? "#0a0a0a" : "#737373",
                            },
                          ]}
                        />
                      </div>
                      <span
                        className={`font-mono-num min-w-[68px] rounded-full px-2 py-0.5 text-right text-[11px] font-semibold ${
                          idx < 3
                            ? "bg-neutral-900 text-white"
                            : "bg-neutral-100 text-neutral-800"
                        }`}
                      >
                        {formatSignedPct(item.yoyLatestFullPct)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Zone C2: Exploding Topics Full-Width Sparkline Discovery Grid */}
        <section id="section-tracks" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-neutral-950">
                跨学科趋势卡片库
              </h2>
              <p className="text-xs text-neutral-500">
                横跨 CS 顶会、CNS、临床生医、物理化学与经管社科；每张卡直观呈现 5 年曲线形态与去通胀真实份额
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl
                aria-label="赛道学科筛选"
                variant="buttons"
                size="sm"
                value={cat}
                onChange={setCat}
                options={categoryOptions}
              />
              <SegmentedControl
                aria-label="赛道排序方式"
                variant="tray"
                size="sm"
                value={sortBy}
                onChange={setSortBy}
                options={[
                  { value: "yoy", label: "增速 ↓" },
                  { value: "share", label: "份额 ↓" },
                  { value: "volume", label: "篇数 ↓" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((card) => {
              const qb = QUADRANT_BADGE[card.quadrantBadge] || QUADRANT_BADGE.mainstream;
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
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-neutral-900/50 hover:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.16)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700">
                        {card.poolShortName}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                          qb.strong
                            ? "bg-neutral-950 text-white"
                            : "border border-neutral-200 bg-neutral-50 text-neutral-700"
                        }`}
                      >
                        {qb.text}
                      </span>
                    </div>

                    <div>
                      <h3 className="line-clamp-1 text-[15.5px] font-semibold text-neutral-950 group-hover:underline group-hover:underline-offset-4">
                        {card.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500">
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
                        fill={{ opacity: 0.14, fade: 0.94 }}
                        series={[
                          {
                            label: "年度命中",
                            values: card.sparkline,
                            color: yoyPos ? "#171717" : "#737373",
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between border-t border-neutral-100 pt-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-num text-lg font-bold text-neutral-950">
                        {formatPct(card.sharePctRecent, 2)}
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        份额 · {formatCompact(card.totalHitsRecent)} 篇
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono-num rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          yoyPos
                            ? "bg-neutral-900 text-white"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {formatSignedPct(card.yoyLatestFullPct)}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-950" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Zone D: 15 Venue Pools Observatory Card with Seamless Polar Vortex Dithered Wave Backdrop */}
        <section id="section-pools">
          <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            {/* Polar Vortex architectural radar wave radiating cleanly in the header right edge */}
            <div className="pointer-events-none absolute right-0 top-0 h-36 w-full opacity-30 sm:w-96">
              <VortexCanvas theme="light" expressionIndex={0} className="h-full w-full" />
              <div className="absolute inset-0 bg-gradient-to-r from-white via-white/60 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent" />
            </div>

            <div className="relative z-10 p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900" />
                  <div>
                    <h2 className="text-[15px] font-semibold text-neutral-950">
                      15 个跨学科权威刊会底座池
                    </h2>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      分为计算机顶会群、跨学科旗舰顶刊与 OpenAlex 开放全学科域；点击任一底座立即回到顶部搜索栏试跑
                    </p>
                  </div>
                </div>
                <span className="font-mono-num rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-xs font-semibold text-neutral-800">
                  {pools.length} 底座
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {POOL_GROUPS.map((grp) => {
                  const grpPools = pools.filter((p) => p.group === grp.key);
                  return (
                    <div
                      key={grp.key}
                      className="rounded-xl border border-neutral-200/80 bg-[#F7F7F7]/85 p-3.5"
                    >
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-neutral-900">{grp.title}</span>
                        <span className="font-mono-num text-[10.5px] font-medium text-neutral-500">
                          {grp.badge}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {grpPools.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onSelectPoolPreset(p.id)}
                            className="flex w-full items-start justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-left transition hover:border-neutral-900/50 hover:bg-neutral-50"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-neutral-950">
                                {p.shortName}
                              </div>
                              <div className="mt-0.5 line-clamp-1 text-[11px] text-neutral-500">
                                {p.description}
                              </div>
                            </div>
                            <span className="font-mono-num shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10.5px] font-medium text-neutral-700">
                              {p.kind === "openalex_field" ? "开放域" : `${p.venueCount} 刊`}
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
