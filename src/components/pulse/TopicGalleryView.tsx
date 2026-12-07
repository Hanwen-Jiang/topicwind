import { useState } from "react";
import { ArrowUpRight, Compass, Layers } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { GridBackground } from "@/components/ui/grid-background";
import { SegmentedControl, type SegmentOption } from "@/components/ui/segmented-control";
import { TrendChart } from "@/components/ui/trend-chart";
import type { CuratedPackCardMeta, GalleryCategoryKey, VenuePoolMeta } from "../../types/lens";
import { formatCompact, formatPct, formatSignedPct } from "../../utils/format";

interface TopicGalleryViewProps {
  cards: CuratedPackCardMeta[];
  pools: VenuePoolMeta[];
  onSelectPack: (packId: string) => void;
  onSelectPoolPreset: (poolId: string) => void;
  onOpenLegacyCcfa: () => void;
}

const QUADRANT_BADGE: Record<string, { text: string; tone: BadgeTone }> = {
  breakout: { text: "爆发风口", tone: "danger" },
  emerging: { text: "早期萌芽", tone: "success" },
  mainstream: { text: "主流大盘", tone: "info" },
  cooling: { text: "增速放缓", tone: "neutral" },
};

const SPARK_YEARS = ["2021", "2022", "2023", "2024", "2025"];

export function TopicGalleryView({
  cards,
  pools,
  onSelectPack,
  onSelectPoolPreset,
  onOpenLegacyCcfa,
}: TopicGalleryViewProps) {
  const [cat, setCat] = useState<GalleryCategoryKey>("all");
  const filtered = cat === "all" ? cards : cards.filter((c) => c.category === cat);

  const categoryOptions: SegmentOption<GalleryCategoryKey>[] = [
    { value: "all", label: "全部赛道", count: cards.length },
    { value: "cs_ai", label: "计算机与 AI", count: cards.filter((c) => c.category === "cs_ai").length },
    {
      value: "bio_med_neuro",
      label: "生命医学与脑科学",
      count: cards.filter((c) => c.category === "bio_med_neuro").length,
    },
    {
      value: "nat_phys_mat_chem",
      label: "物理化学与材料",
      count: cards.filter((c) => c.category === "nat_phys_mat_chem").length,
    },
    { value: "econ_soc", label: "经管与社科", count: cards.filter((c) => c.category === "econ_soc").length },
  ];

  return (
    <div className="space-y-8">
      {/* Calm Technical Hero with GridBackground */}
      <Card className="p-0 overflow-hidden">
        <GridBackground size={44} speed={6} fade={75}>
          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-2.5">
              <div className="flex items-center gap-2">
                <Badge tone="info" dot size="md">
                  OpenAlex 全学科自由透镜
                </Badge>
                <Badge tone="neutral" size="md">
                  15 个跨学科底座池
                </Badge>
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                观察顶会真实渗透率，而不被全网扩招噪音误导
              </h1>
              <p className="text-[13px] leading-relaxed text-slate-600">
                支持 CCF-A、AI/CV/NLP/系统顶会、CNS 综合顶刊、医学神经/物化材料/经管社科旗舰，以及 OpenAlex 六大全学科开放域。点击任意预置赛道卡片立即进入 6 维报告，或在上方输入英文检索式实时聚合。
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="md"
                icon={<Layers className="h-4 w-4 text-slate-600" />}
                onClick={onOpenLegacyCcfa}
              >
                CCF-A × EEG 情绪 R11 完整专刊
              </Button>
            </div>
          </div>
        </GridBackground>
      </Card>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          aria-label="赛道学科筛选"
          variant="buttons"
          size="md"
          value={cat}
          onChange={setCat}
          options={categoryOptions}
        />
        <span className="text-xs text-slate-500">
          {filtered.length} 个精选预聚合赛道 · 点击卡片即刻分析
        </span>
      </div>

      {/* Uniform 3-Column Card Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((card) => {
          const qb = QUADRANT_BADGE[card.quadrantBadge] || QUADRANT_BADGE.mainstream;
          return (
            <Card key={card.packId} interactive className="justify-between">
              <CardHeader
                title={
                  <button
                    type="button"
                    onClick={() => onSelectPack(card.packId)}
                    className="text-left"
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
                  <div className="space-y-0.5">
                    <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-none">
                      {formatCompact(card.totalHitsRecent)}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      近5年命中 · 占比 {formatPct(card.sharePctRecent, 2)}
                    </div>
                  </div>
                  <div className="w-28 shrink-0">
                    <TrendChart
                      variant="sparkline"
                      height={36}
                      tooltip={false}
                      labels={SPARK_YEARS}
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

              <CardFooter className="border-t border-slate-100 pt-2.5">
                <span className="font-medium text-slate-700">{card.poolShortName}</span>
                <span className="text-slate-300">·</span>
                <span
                  className={`font-medium tabular-nums ${
                    (card.yoyLatestFullPct ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  25年同比 {formatSignedPct(card.yoyLatestFullPct)}
                </span>
                <span
                  style={{ marginInlineStart: "auto" }}
                  className="inline-flex items-center gap-0.5 font-medium text-slate-500"
                >
                  进入
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Pluggable Base Pools Overview */}
      <Card>
        <CardHeader
          icon={<Compass className="h-4 w-4 text-slate-500" />}
          title="双模态跨学科底座池目录"
          description="点击任一底座池可快速填入顶部检索栏，随时搭配自定义英文词实时聚合"
          action={
            <Badge tone="neutral" count={pools.length} />
          }
        />
        <CardContent>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {pools.map((p) => (
              <Card key={p.id} interactive className="gap-1.5 p-3.5">
                <CardHeader
                  titleAs="h4"
                  title={
                    <button type="button" onClick={() => onSelectPoolPreset(p.id)}>
                      {p.shortName}
                    </button>
                  }
                  description={p.description}
                  action={
                    <Badge tone={p.kind === "openalex_field" ? "purple" : "neutral"}>
                      {p.kind === "openalex_field" ? "开放域" : `${p.venueCount} 刊`}
                    </Badge>
                  }
                />
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
