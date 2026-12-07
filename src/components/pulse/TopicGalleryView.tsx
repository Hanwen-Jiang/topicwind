import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, Compass, Flame, Layers, TrendingUp } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FluidParticlesBackground } from "@/components/ui/fluid-particles-background";
import { ShaderBackground } from "@/components/ui/grain-gradient-truchet";
import { SegmentedControl, type SegmentOption } from "@/components/ui/segmented-control";
import { TrendChart } from "@/components/ui/trend-chart";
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

const QUADRANT_BADGE: Record<string, { text: string; tone: BadgeTone }> = {
  breakout: { text: "爆发风口", tone: "danger" },
  emerging: { text: "早鸟萌芽", tone: "success" },
  mainstream: { text: "稳健主流", tone: "info" },
  cooling: { text: "增速放缓", tone: "neutral" },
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
    [cards]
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
    <div className="space-y-10 pb-10">
      {/* Full-Bleed Seamless Trends Search Hero (Paper Grain + Subtle Wind Streamlines) */}
      <section className="relative overflow-hidden border-b border-stone-200/80 bg-[#FAF9F5]">
        <div className="pointer-events-none absolute inset-0 opacity-75">
          <ShaderBackground palette="paper-breeze" timeScale={0.35} className="h-full w-full" />
        </div>
        <div className="pointer-events-none absolute inset-0 opacity-45">
          <FluidParticlesBackground
            particleCount={170}
            theme="light"
            className="bg-transparent"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 via-[#FAF9F5]/40 to-[#FAF9F5]" />

        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-12 pt-10 text-center sm:px-6 sm:pb-14 sm:pt-12 lg:px-8">
          <div className="font-mono-num mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-teal-700/15 bg-white/85 px-3 py-1 text-[11px] font-medium text-teal-900 shadow-2xs backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
            <span>OPENALEX 2.5亿+ 文献底座 · {pools.length || 15} 个权威刊会池 · 去通胀真实版面份额</span>
          </div>

          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-slate-950 sm:text-[42px] sm:leading-[1.15]">
            知学术之风，察前沿之潮
          </h1>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            学术版的 Google Trends —— 一眼看清任意研究方向在顶会、CNS 顶刊与 arXiv 预印本中的真实走势与投稿风向
          </p>

          <div className="mt-7">{heroSearchBar}</div>
        </div>
      </section>

      {/* Main Discovery Container */}
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
        {/* Section 1: Asymmetric Trends Pulse (Left: Interactive Spotlight Chart | Right: Rising Now Leaderboard) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Featured Breakout Spotlight Chart */}
          {activeSpotlight && (
            <Card className="justify-between bg-white lg:col-span-7">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                      <TrendingUp className="h-3 w-3" />
                      焦点趋势透视
                    </span>
                    <span className="text-xs text-slate-400">2021–2025 真实年度轨迹</span>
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
                                ? "bg-slate-900 text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                            }`}
                          >
                            {SPOTLIGHT_PILLS[item.packId] || item.title}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {activeSpotlight.poolShortName}
                      </span>
                      <Badge
                        tone={(QUADRANT_BADGE[activeSpotlight.quadrantBadge] || QUADRANT_BADGE.mainstream).tone}
                        dot
                      >
                        {(QUADRANT_BADGE[activeSpotlight.quadrantBadge] || QUADRANT_BADGE.mainstream).text}
                      </Badge>
                    </div>
                    <h2 className="font-editorial text-xl font-semibold text-slate-950">
                      {activeSpotlight.title}
                    </h2>
                    <p className="text-xs text-slate-500">{activeSpotlight.subtitle}</p>
                  </div>

                  <div className="flex items-baseline gap-4 text-right">
                    <div>
                      <div className="text-[11px] text-slate-400">近5年池内份额</div>
                      <div className="font-mono-num text-2xl font-bold text-slate-950">
                        {formatPct(activeSpotlight.sharePctRecent, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">24→25 同比</div>
                      <div className="font-mono-num text-xl font-bold text-emerald-700">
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
                  fill={{ opacity: 0.2, fade: 0.92 }}
                  series={[
                    {
                      label: `${activeSpotlight.poolShortName} 命中篇数`,
                      values: activeSpotlight.sparkline,
                      color: "#0d9488",
                    },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                <span className="font-mono-num text-slate-500">
                  近5年累计命中 <strong className="text-slate-900">{formatCompact(activeSpotlight.totalHitsRecent)} 篇</strong>
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Layers className="h-3.5 w-3.5" />}
                    onClick={onOpenLegacyCcfa}
                  >
                    R11 脑电专刊
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    iconRight={<ArrowUpRight className="h-3.5 w-3.5" />}
                    onClick={() => onSelectPack(activeSpotlight.packId)}
                  >
                    查看完整趋势报告
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Right 5 cols: Google-Trends-style Rising Now Leaderboard */}
          <Card className="bg-white lg:col-span-5">
            <CardHeader
              icon={<Flame className="h-4 w-4 text-rose-600" />}
              title="全学科风速飙升榜"
              description="按完整自然年（2024→2025）同比增速实时排序，点击即入简报"
            />
            <CardContent>
              <div className="divide-y divide-slate-100">
                {risingLeaderboard.map((item, idx) => {
                  const isPos = (item.yoyLatestFullPct ?? 0) >= 0;
                  return (
                    <button
                      key={item.packId}
                      type="button"
                      onClick={() => onSelectPack(item.packId)}
                      className="group flex w-full items-center justify-between gap-3 py-2.5 text-left transition hover:bg-teal-50/40 px-1.5 -mx-1.5 rounded-lg"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`font-mono-num w-5 shrink-0 text-xs font-bold ${
                            idx < 3 ? "text-teal-700" : "text-slate-400"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-slate-900 group-hover:text-teal-800">
                            {item.title.replace(/\s*\([^)]*\)\s*$/, "")}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-slate-400">
                            <span>{item.poolShortName}</span>
                            <span>·</span>
                            <span className="font-mono-num">份额 {formatPct(item.sharePctRecent, 2)}</span>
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
                                color: isPos ? "#0d9488" : "#64748b",
                              },
                            ]}
                          />
                        </div>
                        <span
                          className={`font-mono-num min-w-[68px] rounded-full px-2 py-0.5 text-right text-[11px] font-semibold ${
                            isPos
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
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

        {/* Section 2: Exploding Topics Full-Width Sparkline Discovery Grid */}
        <section id="section-tracks" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-slate-950">
                跨学科趋势卡片库
              </h2>
              <p className="text-xs text-slate-500">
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
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-teal-300/90 hover:shadow-[0_10px_28px_-14px_rgba(13,148,136,0.28)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {card.poolShortName}
                      </span>
                      <Badge tone={qb.tone} dot>
                        {qb.text}
                      </Badge>
                    </div>

                    <div>
                      <h3 className="line-clamp-1 text-[15.5px] font-semibold text-slate-950 group-hover:text-teal-800">
                        {card.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {card.subtitle}
                      </p>
                    </div>

                    {/* Full-card-width Exploding-Topics style area curve */}
                    <div className="pt-1">
                      <TrendChart
                        variant="area"
                        axis="x"
                        height={82}
                        tooltip={false}
                        labels={SPARK_YEARS}
                        fill={{ opacity: 0.2, fade: 0.92 }}
                        series={[
                          {
                            label: "年度命中",
                            values: card.sparkline,
                            color: yoyPos ? "#0d9488" : "#64748b",
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between border-t border-stone-100 pt-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-num text-lg font-bold text-slate-950">
                        {formatPct(card.sharePctRecent, 2)}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        份额 · {formatCompact(card.totalHitsRecent)} 篇
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono-num rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          yoyPos
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {formatSignedPct(card.yoyLatestFullPct)}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-teal-700" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: Pluggable Academic Venue Pools Directory */}
        <section id="section-pools">
          <Card className="bg-white">
            <CardHeader
              icon={<Compass className="h-4 w-4 text-teal-700" />}
              title="15 个跨学科权威刊会底座池"
              description="分为计算机顶会群、跨学科旗舰顶刊与 OpenAlex 开放全学科域；点击任一底座立即回到顶部搜索栏试跑"
              action={<Badge tone="neutral" count={pools.length} />}
            />
            <CardContent>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {POOL_GROUPS.map((grp) => {
                  const grpPools = pools.filter((p) => p.group === grp.key);
                  return (
                    <div
                      key={grp.key}
                      className="rounded-xl border border-stone-200/80 bg-[#FAF9F5]/80 p-3.5"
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
                            className="flex w-full items-start justify-between gap-2 rounded-lg border border-stone-200/80 bg-white px-3 py-2 text-left transition hover:border-teal-300 hover:bg-teal-50/40"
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
        </section>
      </div>
    </div>
  );
}
