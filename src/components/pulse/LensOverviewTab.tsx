import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  ExternalLink,
  Flame,
  Info,
  Layers,
  Radar,
  Sparkles,
  Sprout,
  Target,
  TrendingDown,
  Waves,
  Wind,
} from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ShaderBackground } from "@/components/ui/grain-gradient-truchet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatCard } from "@/components/ui/stat-card";
import { TrendChart } from "@/components/ui/trend-chart";
import { WINDOW_YEARS } from "../../shared/analytics";
import type { LensTabKey, QuadrantLabel, UniversalLensReport, WindowKey } from "../../types/lens";
import {
  formatCompact,
  formatInt,
  formatPct,
  formatSignedPct,
  formatSignedPp,
} from "../../utils/format";

interface LensOverviewTabProps {
  report: UniversalLensReport;
  windowKey: WindowKey;
  onNavigateTab: (tab: LensTabKey) => void;
  onOpenLegacyCcfa: () => void;
}

type ChartMode = "share" | "volume" | "base100";

const QUAD_STYLES: Record<QuadrantLabel, { label: string; tone: BadgeTone }> = {
  breakout: { label: "爆发", tone: "danger" },
  emerging: { label: "萌芽", tone: "success" },
  mainstream: { label: "主流", tone: "info" },
  cooling: { label: "放缓", tone: "neutral" },
};

function computeWindVerdict(report: UniversalLensReport, windowKey: WindowKey) {
  const mainLayer = report.funnel[1] || report.funnel[0];
  const poolLayer = report.funnel[0];
  const years = WINDOW_YEARS[windowKey];
  const firstFull = years[0];
  const lastFull = years.filter((y) => y !== report.partialYear).slice(-1)[0] || years[years.length - 1];

  const shareStart = mainLayer.byYearSharePct[firstFull] || 0;
  const shareEnd = mainLayer.byYearSharePct[lastFull] || 0;
  const yoy = mainLayer.yoyLatestFullPct ?? 0;
  const cagr = mainLayer.cagrFullYearsPctByWindow[windowKey] ?? 0;
  const poolCagr = poolLayer.cagrFullYearsPctByWindow[windowKey] ?? 0;
  const ll = report.preprintLeadLag;

  let stage: { label: string; tone: BadgeTone; Icon: typeof Flame } = {
    label: "稳健深水区",
    tone: "info",
    Icon: Waves,
  };
  if (yoy >= 45 || (cagr >= 25 && shareEnd > shareStart)) {
    stage = { label: "强风破圈期", tone: "danger", Icon: Flame };
  } else if (yoy > 10 || (ll.enabled && (ll.preprintSurgeRatio ?? 0) >= 1.2)) {
    stage = { label: "早鸟上升期", tone: "success", Icon: Sprout };
  } else if (yoy < -5 && shareEnd < shareStart) {
    stage = { label: "退潮整理期", tone: "neutral", Icon: TrendingDown };
  }

  const arxivNote = ll.enabled
    ? ll.leadSignal === "strong_lead"
      ? `arXiv 剪刀差达 ${ll.preprintSurgeRatio}x（大量预印本领先正刊抢跑，未来 6–12 个月顶会录用有望继续放量）。`
      : ll.leadSignal === "venue_dominant"
        ? `arXiv 剪刀差 ${ll.preprintSurgeRatio}x（正刊录用正在集中兑现前期预印本存量）。`
        : `arXiv 与正式刊会演进节奏基本同步（PSR ${ll.preprintSurgeRatio ?? "—"}x）。`
    : "当前未开启 arXiv 预印本时滞对照。";

  const summary = `${firstFull} 至 ${lastFull} 完整年间，该方向在「${report.poolMeta.shortName}」的版面份额由 ${shareStart.toFixed(2)}% 演化至 ${shareEnd.toFixed(2)}%，完整年复合增速 ${formatSignedPct(cagr)}（同期底座大盘增速 ${formatSignedPct(poolCagr)}）。${arxivNote}`;

  return { stage, summary };
}

export function LensOverviewTab({
  report,
  windowKey,
  onNavigateTab,
  onOpenLegacyCcfa,
}: LensOverviewTabProps) {
  const [chartMode, setChartMode] = useState<ChartMode>("share");

  const years = WINDOW_YEARS[windowKey];
  const shortYears = years.map((y) => (y === report.partialYear ? `${y}*` : y));
  const poolLayer = report.funnel[0];
  const mainLayer = report.funnel[1] || poolLayer;
  const overlayLayer = report.funnel[2];

  const { stage, summary } = useMemo(
    () => computeWindVerdict(report, windowKey),
    [report, windowKey]
  );

  const mainShareVals = years.map((y) => Number((mainLayer.byYearSharePct[y] || 0).toFixed(3)));
  const mainCountVals = years.map((y) => mainLayer.byYearCount[y] || 0);
  const overlayCountVals = overlayLayer
    ? years.map((y) => overlayLayer.byYearCount[y] || 0)
    : [];

  // Prevent small-denominator overlay explosions (like Base-100 = 60,000) from flattening the main line
  const maxBase100Main = Math.max(
    1,
    ...years.map((y) => mainLayer.byYearBase100ByWindow[windowKey]?.[y] ?? 0)
  );
  const overlayBase100Max = overlayLayer
    ? Math.max(...years.map((y) => overlayLayer.byYearBase100ByWindow[windowKey]?.[y] ?? 0))
    : 0;
  const base100HideExtremeOverlay = overlayBase100Max > maxBase100Main * 6 && maxBase100Main > 0;

  const base100Series = useMemo(() => {
    const list = [poolLayer, mainLayer];
    if (overlayLayer && !base100HideExtremeOverlay) {
      list.push(overlayLayer);
    }
    return list.map((layer) => ({
      label: layer.label,
      color: layer.color,
      values: years.map((y) => layer.byYearBase100ByWindow[windowKey]?.[y] ?? 0),
    }));
  }, [poolLayer, mainLayer, overlayLayer, base100HideExtremeOverlay, years, windowKey]);

  const topVenues = useMemo(
    () => [...report.venueAffinity].sort((a, b) => b.affinityPct - a.affinityPct).slice(0, 5),
    [report.venueAffinity]
  );
  const maxAffinity = Math.max(0.01, ...topVenues.map((v) => v.affinityPct));

  const topQuadrant = useMemo(
    () =>
      [...report.quadrantTopics]
        .sort((a, b) => b.momentumLog2 - a.momentumLog2)
        .slice(0, 5),
    [report.quadrantTopics]
  );

  const topPapers = useMemo(() => {
    const merged = [...report.topCitedPapers];
    return merged.slice(0, 3);
  }, [report.topCitedPapers]);

  const StageIcon = stage.Icon;

  return (
    <div className="space-y-6">
      {/* Row 0: 知风判词 (Wind Verdict Executive Summary with Subtle Paper Shader Texture) */}
      <div className="relative overflow-hidden rounded-2xl border border-teal-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <ShaderBackground palette="paper-breeze" timeScale={0.45} className="h-full w-full" />
        </div>
        <div className="relative z-10 space-y-3 bg-white/75 p-5 backdrop-blur-[2px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-teal-700 text-white">
                <Wind className="h-4 w-4" />
              </span>
              <span className="font-editorial text-base font-semibold text-slate-950">
                知风判词 · 一句话风向结论
              </span>
              <Badge tone={stage.tone} dot size="md">
                {stage.label}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {windowKey === "2022-2026" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50/80 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                  <Info className="h-3 w-3 text-amber-600" />
                  {report.partialYear}* 为在途年份，同比与 CAGR 均仅取完整自然年
                </span>
              )}
              {report.hasLegacyEegDeepDive && (
                <Button
                  variant="primary"
                  size="sm"
                  iconRight={<ArrowRight className="h-3.5 w-3.5" />}
                  onClick={onOpenLegacyCcfa}
                >
                  打开 R11 脑电深度专刊
                </Button>
              )}
            </div>
          </div>

          <p className="text-[13.5px] leading-relaxed text-slate-700">{summary}</p>

          {topVenues.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 text-xs">
              <span className="font-medium text-slate-500">最友好投稿阵地：</span>
              {topVenues.slice(0, 3).map((v) => (
                <button
                  key={v.sourceId}
                  type="button"
                  onClick={() => onNavigateTab("venues")}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-slate-700 transition hover:border-teal-300 hover:text-teal-800"
                >
                  <span>{v.abbr}</span>
                  <span className="font-mono-num text-teal-700">{v.affinityPct.toFixed(1)}%</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 1: 4 High-Clarity 21st-style KPI Sparkline Tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Target className="h-4 w-4 text-teal-700" />}
          label={`池内真实版面份额 (${windowKey})`}
          value={Number(mainLayer.shareOfPoolPctByWindow[windowKey].toFixed(2))}
          format={(n) => `${n.toFixed(2)}%`}
          change={mainLayer.shareDeltaLatestPp ?? undefined}
          changeFormat={(n) => `${n.toFixed(2)} pp`}
          changeLabel="25年份额变动"
          footer={`去通胀检验 · 完整年 CAGR ${formatSignedPct(mainLayer.cagrFullYearsPctByWindow[windowKey])}`}
          chart={
            <TrendChart
              variant="area"
              axis={false}
              height={38}
              tooltip={false}
              labels={shortYears}
              fill={{ opacity: 0.22, fade: 0.9 }}
              series={[{ label: "版面份额 %", values: mainShareVals, color: "#0d9488" }]}
            />
          }
        />

        <StatCard
          icon={<Layers className="h-4 w-4 text-slate-600" />}
          label="目标方向命中总量"
          value={mainLayer.totalCountByWindow[windowKey]}
          format={(n) => `${formatCompact(n)} 篇`}
          change={mainLayer.yoyLatestFullPct ?? undefined}
          changeLabel="25年篇数同比"
          footer={`同期底座总盘 ${formatCompact(poolLayer.totalCountByWindow[windowKey])} 篇 (${report.poolMeta.shortName})`}
          chart={
            <TrendChart
              variant="bar"
              axis={false}
              height={38}
              tooltip={false}
              labels={shortYears}
              series={[{ label: "命中篇数", values: mainCountVals, color: "#475569" }]}
            />
          }
        />

        {overlayLayer ? (
          <StatCard
            icon={<Sparkles className="h-4 w-4 text-indigo-700" />}
            label={overlayLayer.label}
            value={Number(overlayLayer.shareOfParentPctByWindow[windowKey].toFixed(1))}
            format={(n) => `${n.toFixed(1)}%`}
            change={overlayLayer.yoyLatestFullPct ?? undefined}
            changeLabel="25年同比"
            footer={`命中 ${formatCompact(overlayLayer.totalCountByWindow[windowKey])} 篇 · 占本方向比例`}
            chart={
              <TrendChart
                variant="area"
                axis={false}
                height={38}
                tooltip={false}
                labels={shortYears}
                fill={{ opacity: 0.18, fade: 0.9 }}
                series={[{ label: overlayLayer.label, values: overlayCountVals, color: "#4f46e5" }]}
              />
            }
          />
        ) : (
          <StatCard
            icon={<Target className="h-4 w-4 text-indigo-700" />}
            label="主学科聚焦纯度"
            value={Number(report.audit.primaryDomainPurityPct.toFixed(1))}
            format={(n) => `${n.toFixed(1)}%`}
            footer={`${report.audit.topPrimaryDomains[0]?.name || "跨学科"} · 采样 ${report.audit.sampledDocsCount} 篇`}
          />
        )}

        <StatCard
          icon={<Radar className="h-4 w-4 text-rose-600" />}
          label={report.preprintLeadLag.enabled ? "arXiv 前哨剪刀差" : "细分方向聚类数"}
          value={
            report.preprintLeadLag.enabled
              ? `${report.preprintLeadLag.preprintSurgeRatio ?? "—"}x`
              : `${report.quadrantTopics.length} 个`
          }
          change={
            report.preprintLeadLag.enabled
              ? report.preprintLeadLag.arxivLatestFullGrowthPct ?? undefined
              : undefined
          }
          changeLabel={report.preprintLeadLag.enabled ? "arXiv 25增速" : undefined}
          footer={
            report.preprintLeadLag.enabled
              ? `arXiv ${formatCompact(report.preprintLeadLag.arxivTotalByWindow[windowKey])} 篇 · ${
                  report.preprintLeadLag.leadSignal === "strong_lead"
                    ? "预印本领先正刊"
                    : "正刊集中兑现"
                }`
              : "查看「四象限风向盘」探索细分子课题"
          }
        />
      </div>

      {/* Row 2: Master De-Inflated Trend Chart (7 cols) + 21st Conversion Funnel (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title={
              chartMode === "share"
                ? "池内真实版面份额演化（去除了顶会扩招噪音）"
                : chartMode === "volume"
                  ? "逐年绝对命中篇数与方法交叉分布"
                  : "首年基期 = 100 相对增速对比"
            }
            description={
              chartMode === "share"
                ? "指标 = 目标方向年度命中 ÷ 所选刊会底座同期总发文量；单调抬升代表真实抢占顶会版面"
                : chartMode === "volume"
                  ? "展示该方向及叠加方法范式的逐年绝对产出力"
                  : base100HideExtremeOverlay
                    ? "为防极小基数交叉项将尺度拉爆，指数视图聚焦对比「目标方向」与「底座大盘」"
                    : "曲线明显高于灰色底座线，说明增速跑赢大盘扩招"
            }
            action={
              <SegmentedControl
                aria-label="趋势图指标切换"
                size="sm"
                variant="tray"
                value={chartMode}
                onChange={setChartMode}
                options={[
                  { value: "share", label: "版面份额 %" },
                  { value: "volume", label: "命中篇数" },
                  { value: "base100", label: "增速指数" },
                ]}
              />
            }
          />
          <CardContent className="space-y-4">
            {/* Explicit color legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              {chartMode === "share" && (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                  目标方向占底座版面份额 (%)
                </span>
              )}
              {chartMode === "volume" && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
                    {mainLayer.label}
                  </span>
                  {overlayLayer && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                      <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
                      {overlayLayer.label}
                    </span>
                  )}
                </>
              )}
              {chartMode === "base100" &&
                base100Series.map((s) => (
                  <span key={s.label} className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.label}
                  </span>
                ))}
            </div>

            {chartMode === "share" && (
              <TrendChart
                variant="area"
                height={210}
                labels={shortYears}
                format={(n) => `${n.toFixed(2)}%`}
                axisFormat={(n) => `${n.toFixed(1)}%`}
                fill={{ opacity: 0.2, fade: 0.92 }}
                series={[
                  {
                    label: "池内版面份额",
                    values: mainShareVals,
                    color: "#0d9488",
                  },
                ]}
              />
            )}

            {chartMode === "volume" && (
              <TrendChart
                variant="bar"
                height={210}
                labels={shortYears}
                format={(n) => `${formatInt(n)} 篇`}
                series={[
                  {
                    label: mainLayer.label,
                    values: mainCountVals,
                    color: "#0d9488",
                  },
                  ...(overlayLayer
                    ? [
                        {
                          label: overlayLayer.label,
                          values: overlayCountVals,
                          color: "#4f46e5",
                        },
                      ]
                    : []),
                ]}
              />
            )}

            {chartMode === "base100" && (
              <TrendChart
                variant="line"
                height={210}
                labels={shortYears}
                format={(n) => `${Math.round(n)}`}
                series={base100Series}
              />
            )}

            {/* Year-by-Year Share Strip */}
            <div className="grid grid-cols-5 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
              {years.map((y) => (
                <div key={y} className="rounded-lg bg-slate-50 px-2 py-1.5">
                  <div className="text-[11px] font-medium text-slate-500">
                    {y === report.partialYear ? `${y}*` : y}
                  </div>
                  <div className="font-mono-num font-semibold text-teal-700">
                    {(mainLayer.byYearSharePct[y] || 0).toFixed(2)}%
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 21st HTML Academic Funnel */}
        <Card className="lg:col-span-5">
          <CardHeader
            title={`三层学术渗透漏斗（${windowKey}）`}
            description="从刊会总盘逐层过滤至研究方向与交叉方法"
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigateTab("leadlag")}>
                年度表
              </Button>
            }
          />
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {report.funnel.map((layer, idx) => {
                const cnt = layer.totalCountByWindow[windowKey];
                const barWidthPct =
                  idx === 0
                    ? 100
                    : Math.max(
                        10,
                        Math.min(
                          96,
                          idx === 1
                            ? Math.max(layer.shareOfPoolPctByWindow[windowKey] * 5, 22)
                            : Math.max(layer.shareOfParentPctByWindow[windowKey] * 0.85, 16)
                        )
                      );
                return (
                  <div
                    key={layer.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">
                        L{idx + 1} · {layer.label}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-800">
                        {formatCompact(cnt)} 篇
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${barWidthPct}%`, backgroundColor: layer.color }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {idx === 0
                          ? `分母总盘：${report.poolMeta.shortName}`
                          : idx === 1
                            ? `占底座份额 ${formatPct(layer.shareOfPoolPctByWindow[windowKey], 2)}`
                            : `占上层方向 ${formatPct(layer.shareOfParentPctByWindow[windowKey], 1)}`}
                      </span>
                      <span className="font-mono-num">
                        25同比 {formatSignedPct(layer.yoyLatestFullPct)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: At-a-Glance Decision Bento Trio (Subtopics + Venues + Key Papers) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Card A: Top 5 Rising Subtopics */}
        <Card className="justify-between">
          <CardHeader
            icon={<Flame className="h-4 w-4 text-rose-600" />}
            title="细分风口速览"
            description="OpenAlex 子方向按动量排行"
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigateTab("quadrant")}>
                四象限 →
              </Button>
            }
          />
          <CardContent>
            {topQuadrant.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">暂无足够子方向样本</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {topQuadrant.map((item) => {
                  const qs = QUAD_STYLES[item.quadrant] || QUAD_STYLES.mainstream;
                  return (
                    <div
                      key={item.topicId}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">{item.name}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                          <Badge tone={qs.tone} size="sm">
                            {qs.label}
                          </Badge>
                          <span className="font-mono-num">{formatInt(item.count)} 篇</span>
                        </div>
                      </div>
                      <span
                        className={`font-mono-num shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                          item.momentumLog2 >= 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.momentumLog2 >= 0 ? "+" : ""}
                        {item.momentumLog2.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card B: Top 5 Friendly Venues */}
        <Card className="justify-between">
          <CardHeader
            icon={<Award className="h-4 w-4 text-teal-700" />}
            title="最友好投稿刊会"
            description="按该方向占刊会总盘浓度排序"
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigateTab("venues")}>
                完整榜单 →
              </Button>
            }
          />
          <CardContent>
            {topVenues.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">暂无细分刊会分布</div>
            ) : (
              <div className="space-y-3">
                {topVenues.map((v, i) => (
                  <div key={v.sourceId} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`font-mono-num inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${
                            i === 0
                              ? "bg-amber-100 text-amber-800"
                              : i === 1
                                ? "bg-slate-200 text-slate-700"
                                : i === 2
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className="truncate font-semibold text-slate-900">{v.abbr}</span>
                        <span className="truncate text-[11px] text-slate-400">{v.domainShort}</span>
                      </div>
                      <span className="font-mono-num shrink-0 font-semibold text-teal-700">
                        {v.affinityPct.toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-600/85"
                        style={{ width: `${Math.max(8, (v.affinityPct / maxAffinity) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card C: Top 3 Landmark Papers */}
        <Card className="justify-between">
          <CardHeader
            icon={<Sparkles className="h-4 w-4 text-indigo-700" />}
            title="代表性高引基石"
            description="可直接点击查看原文与白盒校验"
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigateTab("audit")}>
                全部文献 →
              </Button>
            }
          />
          <CardContent>
            {topPapers.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">暂无代表作样本</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {topPapers.map((p) => (
                  <div key={p.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                        {p.venueAbbr} · {p.year}
                      </span>
                      <span className="font-mono-num text-slate-500">
                        被引 {formatCompact(p.citations)}
                      </span>
                    </div>
                    <a
                      href={p.doiUrl || p.openAlexUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 flex items-start justify-between gap-1.5 text-xs font-medium leading-snug text-slate-900 hover:text-teal-700"
                    >
                      <span className="line-clamp-2">{p.title}</span>
                      <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
