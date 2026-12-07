import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  Cpu,
  Database,
  Download,
  ExternalLink,
  Filter,
  Flame,
  Info,
  Layers,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Table2,
  TrendingDown,
  Waves,
  Wind,
} from "lucide-react";
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { CompactBreakdown } from "@/components/ui/compact-breakdown";
import { DataTable, type DataColumn, type DataRow, type TagTone } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ShaderBackground } from "@/components/ui/grain-gradient-truchet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { TextField } from "@/components/ui/text-field";
import { TrendChart } from "@/components/ui/trend-chart";
import { ALL_YEARS, WINDOW_YEARS } from "../../shared/analytics";
import type {
  QuadrantLabel,
  RepresentativePaper,
  SubTopicQuadrantItem,
  UniversalLensReport,
  WindowKey,
} from "../../types/lens";
import {
  formatCompact,
  formatInt,
  formatPct,
  formatSignedPct,
  formatSignedPp,
} from "../../utils/format";
import { exportLensPapersCsv } from "../../utils/slideExport";

interface TopicExploreReportViewProps {
  report: UniversalLensReport;
  windowKey: WindowKey;
  onDrillTopic: (topicName: string) => void;
  onEnableArxivAndRun: () => void;
  onApplyOverlayMethod: (methodId: string) => void;
  onAddExclusionAndRun: (term: string) => void;
  onOpenLegacyCcfa: () => void;
}

type TimelineMode = "share" | "volume" | "arxiv";
type SubtopicView = "rising" | "top" | "scatter";
type VenueSortMode = "affinity" | "volume";
type EvidenceView = "topCited" | "latest" | "audit";

const QUAD_META: Record<
  QuadrantLabel,
  { label: string; short: string; color: string; tone: BadgeTone }
> = {
  breakout: { label: "爆发风口", short: "爆发", color: "#e11d48", tone: "danger" },
  emerging: { label: "早期萌芽", short: "萌芽", color: "#059669", tone: "success" },
  mainstream: { label: "主流大盘", short: "主流", color: "#2563eb", tone: "info" },
  cooling: { label: "增速放缓", short: "放缓", color: "#64748b", tone: "neutral" },
};

function computeWindVerdict(report: UniversalLensReport, windowKey: WindowKey) {
  const mainLayer = report.funnel[1] || report.funnel[0];
  const poolLayer = report.funnel[0];
  const years = WINDOW_YEARS[windowKey];
  const firstFull = years[0];
  const lastFull =
    years.filter((y) => y !== report.partialYear).slice(-1)[0] || years[years.length - 1];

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
      ? `arXiv 剪刀差 ${ll.preprintSurgeRatio}x（预印本领先正刊抢跑，未来 6–12 个月录用有望继续放量）。`
      : ll.leadSignal === "venue_dominant"
        ? `arXiv 剪刀差 ${ll.preprintSurgeRatio}x（正刊录用正在集中兑现前期预印本存量）。`
        : `arXiv 与正式刊会节奏基本同步（PSR ${ll.preprintSurgeRatio ?? "—"}x）。`
    : "当前未开启 arXiv 预印本时滞对照。";

  const summary = `${firstFull} 至 ${lastFull} 完整年间，该方向在「${report.poolMeta.shortName}」的真实版面份额由 ${shareStart.toFixed(2)}% 演化至 ${shareEnd.toFixed(2)}%，完整年复合增速 ${formatSignedPct(cagr)}（同期底座大盘增速 ${formatSignedPct(poolCagr)}）。${arxivNote}`;

  return { stage, summary };
}

export function TopicExploreReportView({
  report,
  windowKey,
  onDrillTopic,
  onEnableArxivAndRun,
  onApplyOverlayMethod,
  onAddExclusionAndRun,
  onOpenLegacyCcfa,
}: TopicExploreReportViewProps) {
  const [timelineMode, setTimelineMode] = useState<TimelineMode>("share");
  const [subtopicView, setSubtopicView] = useState<SubtopicView>("rising");
  const [venueSort, setVenueSort] = useState<VenueSortMode>("affinity");
  const [showFullVenueTable, setShowFullVenueTable] = useState(false);
  const [evidenceView, setEvidenceView] = useState<EvidenceView>("topCited");
  const [paperFilter, setPaperFilter] = useState("");
  const [onlyOverlay, setOnlyOverlay] = useState(false);

  const years = WINDOW_YEARS[windowKey];
  const shortYears = years.map((y) => (y === report.partialYear ? `${y}*` : y));
  const poolLayer = report.funnel[0];
  const mainLayer = report.funnel[1] || poolLayer;
  const overlayLayer = report.funnel[2];
  const ll = report.preprintLeadLag;

  const { stage, summary } = useMemo(
    () => computeWindVerdict(report, windowKey),
    [report, windowKey]
  );

  const mainShareVals = years.map((y) => Number((mainLayer.byYearSharePct[y] || 0).toFixed(3)));
  const mainCountVals = years.map((y) => mainLayer.byYearCount[y] || 0);
  const overlayCountVals = overlayLayer
    ? years.map((y) => overlayLayer.byYearCount[y] || 0)
    : [];

  // Subtopics: Rising vs Top
  const subtopicRows = useMemo(() => {
    const items = [...report.quadrantTopics];
    if (subtopicView === "top") {
      return items.sort((a, b) => b.count - a.count).slice(0, 8);
    }
    return items.sort((a, b) => b.momentumLog2 - a.momentumLog2).slice(0, 8);
  }, [report.quadrantTopics, subtopicView]);

  const sortedShares = useMemo(
    () => [...report.quadrantTopics].map((i) => i.shareOfPoolPct).sort((a, b) => a - b),
    [report.quadrantTopics]
  );
  const medianShare = sortedShares[Math.floor(sortedShares.length / 2)] || 0;

  // Venues Leaderboard
  const sortedVenues = useMemo(
    () =>
      [...report.venueAffinity].sort((a, b) =>
        venueSort === "affinity" ? b.affinityPct - a.affinityPct : b.topicCount - a.topicCount
      ),
    [report.venueAffinity, venueSort]
  );
  const maxVenueVal = Math.max(
    0.01,
    ...sortedVenues.map((v) => (venueSort === "affinity" ? v.affinityPct : v.topicCount))
  );

  const venueTableCols: DataColumn[] = useMemo(
    () => [
      { key: "rankLabel", label: "排名", type: "tag", width: "74px" },
      { key: "abbr", label: "刊会简称", type: "title", width: "140px" },
      { key: "full", label: "刊会全称", type: "text", width: "240px" },
      { key: "kindTag", label: "类型", type: "tag", width: "86px" },
      { key: "topicCount", label: "22–25 命中", type: "number", width: "105px" },
      { key: "poolTotalCount", label: "同期总盘", type: "number", width: "105px" },
      {
        key: "affinityPct",
        label: "题材浓度",
        type: "number",
        width: "100px",
        format: (v) => `${v.toFixed(2)}%`,
      },
      { key: "deltaLabel", label: "近2年变化", type: "text", width: "105px" },
    ],
    []
  );

  const venueTableRows: DataRow[] = useMemo(
    () =>
      sortedVenues.map((v, idx) => ({
        id: v.sourceId,
        rankLabel: `#${idx + 1}`,
        abbr: v.abbr,
        full: v.full,
        kindTag: v.type === "conference" ? "顶会" : "期刊",
        topicCount: v.topicCount,
        poolTotalCount: v.poolTotalCount,
        affinityPct: v.affinityPct,
        deltaLabel:
          v.recentAffinityDeltaPp === null ? "—" : formatSignedPp(v.recentAffinityDeltaPp, 2),
      })),
    [sortedVenues]
  );

  const venueTagTones: Record<string, TagTone> = {
    "#1": "amber",
    "#2": "green",
    "#3": "blue",
    顶会: "violet",
    期刊: "blue",
  };

  // Filtered Evidence Papers
  const sourcePapers: RepresentativePaper[] =
    evidenceView === "latest" ? report.latestPapers : report.topCitedPapers;
  const filteredPapers = useMemo(() => {
    const q = paperFilter.trim().toLowerCase();
    return sourcePapers.filter((p) => {
      if (onlyOverlay && !p.isOverlayMatched) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.abstractSnippet.toLowerCase().includes(q) ||
        p.venueAbbr.toLowerCase().includes(q) ||
        p.primaryTopicName.toLowerCase().includes(q)
      );
    });
  }, [sourcePapers, paperFilter, onlyOverlay]);

  return (
    <div className="space-y-6 pb-8">
      {/* BLOCK 1 (ABOVE THE FOLD): Hero Trajectory Card — Google Trends "Interest Over Time" */}
      <section
        id="section-timeline"
        className="relative overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_2px_16px_-8px_rgba(15,23,42,0.08)]"
      >
        {/* Seamless subtle Paper Shader header wash */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-40">
          <ShaderBackground palette="paper-breeze" timeScale={0.28} className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white" />
        </div>

        <div className="relative z-10 space-y-5 p-5 sm:p-6">
          {/* Title + Stage + Pool Meta */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={report.mode === "static_pack" ? "neutral" : "info"} dot>
                  {report.poolMeta.shortName}
                </Badge>
                <Badge tone={stage.tone} dot>
                  {stage.label}
                </Badge>
                {windowKey === "2022-2026" && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/90 bg-amber-50/85 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                    <Info className="h-3 w-3 text-amber-600" />
                    {report.partialYear}* 在途数据不计入增速排名
                  </span>
                )}
              </div>

              <h1 className="font-editorial text-2xl font-semibold tracking-tight text-slate-950 sm:text-[28px]">
                {report.query.topicLabel || report.query.topicQuery}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {report.hasLegacyEegDeepDive && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Layers className="h-3.5 w-3.5" />}
                  onClick={onOpenLegacyCcfa}
                >
                  打开 R11 脑电深度专刊
                </Button>
              )}
              <span className="font-mono-num text-[11px] text-slate-400">
                {report.mode === "static_pack" ? "预聚合报告" : report.cacheStatus || "LIVE"} · {report.generatedAt}
              </span>
            </div>
          </div>

          {/* 3 Giant Inline Headline Metrics + 1-Sentence Verdict */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-stone-200/80 bg-[#FAF9F5]/80 p-4 md:grid-cols-12 md:items-center">
            <div className="grid grid-cols-3 gap-4 md:col-span-5 md:border-r md:border-stone-200/90 md:pr-4">
              <div>
                <div className="text-[11px] font-medium text-slate-500">池内真实版面份额</div>
                <div className="font-mono-num mt-0.5 text-2xl font-bold text-slate-950">
                  {formatPct(mainLayer.shareOfPoolPctByWindow[windowKey], 2)}
                </div>
                <div className="font-mono-num text-[11px] text-teal-700">
                  25年 {formatSignedPp(mainLayer.shareDeltaLatestPp, 2)}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-slate-500">完整年复合增速</div>
                <div className="font-mono-num mt-0.5 text-2xl font-bold text-slate-950">
                  {formatSignedPct(mainLayer.cagrFullYearsPctByWindow[windowKey])}
                </div>
                <div className="font-mono-num text-[11px] text-emerald-700">
                  25同比 {formatSignedPct(mainLayer.yoyLatestFullPct)}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  {ll.enabled ? "命中 / arXiv 前哨" : "近5年命中篇数"}
                </div>
                <div className="font-mono-num mt-0.5 text-2xl font-bold text-slate-950">
                  {formatCompact(mainLayer.totalCountByWindow[windowKey])}
                </div>
                <div className="font-mono-num text-[11px] text-slate-500">
                  {ll.enabled
                    ? `PSR ${ll.preprintSurgeRatio ?? "—"}x`
                    : `底座 ${formatCompact(poolLayer.totalCountByWindow[windowKey])}`}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 md:col-span-7 md:pl-1">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-700 text-white">
                <Wind className="h-3.5 w-3.5" />
              </span>
              <p className="text-[13px] leading-relaxed text-slate-700">{summary}</p>
            </div>
          </div>

          {/* Interactive Timeline Toolbar & Full-Width Master Chart */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                {timelineMode === "share" && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                    目标方向占底座真实份额 (%) —— 消除扩招通胀后的渗透率曲线
                  </span>
                )}
                {timelineMode === "volume" && (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                      <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
                      目标方向命中篇数
                    </span>
                    {overlayLayer && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                        <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
                        {overlayLayer.label}
                      </span>
                    )}
                  </>
                )}
                {timelineMode === "arxiv" && (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
                      arXiv 预印本 (Base-100)
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                      <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                      {report.poolMeta.shortName} 正式刊会 (Base-100)
                    </span>
                  </>
                )}
              </div>

              <SegmentedControl
                aria-label="主趋势图视角切换"
                size="sm"
                variant="tray"
                value={timelineMode}
                onChange={setTimelineMode}
                options={[
                  { value: "share", label: "版面份额 %" },
                  { value: "volume", label: "绝对篇数" },
                  { value: "arxiv", label: "arXiv 前哨对比" },
                ]}
              />
            </div>

            {timelineMode === "share" && (
              <TrendChart
                variant="area"
                height={236}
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

            {timelineMode === "volume" && (
              <TrendChart
                variant="bar"
                height={236}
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

            {timelineMode === "arxiv" &&
              (ll.enabled ? (
                <TrendChart
                  variant="line"
                  height={236}
                  labels={shortYears}
                  format={(n) => `${Math.round(n)}`}
                  series={[
                    {
                      label: "arXiv 预印本 (Base-100)",
                      color: "#e11d48",
                      values: years.map((y) => ll.arxivByYearBase100ByWindow[windowKey]?.[y] ?? 0),
                    },
                    {
                      label: `${report.poolMeta.shortName} (Base-100)`,
                      color: "#0d9488",
                      values: years.map((y) => ll.venueByYearBase100ByWindow[windowKey]?.[y] ?? 0),
                    },
                  ]}
                />
              ) : (
                <EmptyState
                  icon={<Radar className="h-5 w-5" />}
                  title="尚未叠加 arXiv 预印本前哨"
                  text="开启 arXiv 对比后，可同屏查看预印本是否提前 6–12 个月领先正式顶会放量。"
                  action={
                    <Button variant="primary" size="sm" onClick={onEnableArxivAndRun}>
                      立即开启 arXiv 实时对比
                    </Button>
                  }
                />
              ))}

            {/* 5-Year Share Readout Strip */}
            <div className="grid grid-cols-5 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
              {years.map((y) => (
                <div key={y} className="rounded-lg bg-[#FAF9F5] px-2 py-1.5">
                  <div className="text-[11px] font-medium text-slate-500">
                    {y === report.partialYear ? `${y}*` : y}
                  </div>
                  <div className="font-mono-num font-semibold text-teal-800">
                    {(mainLayer.byYearSharePct[y] || 0).toFixed(2)}%
                  </div>
                  <div className="font-mono-num text-[10.5px] text-slate-400">
                    {formatCompact(mainLayer.byYearCount[y] || 0)} 篇
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BLOCK 2: Google Trends Iconic 2-Column Split — Related Subtopics × Venue Affinity */}
      <section id="section-breakdown" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 6 cols: Related Subtopics (Rising / Top / Quadrant Scatterplot) */}
        <Card className="bg-white lg:col-span-6">
          <CardHeader
            icon={<Activity className="h-4 w-4 text-teal-700" />}
            title={`相关细分方向（共 ${report.quadrantTopics.length} 个子课题）`}
            description={
              subtopicView === "scatter"
                ? "横轴 22–25 底座份额 (%)，纵轴去通胀份额动量 log2，气泡越大篇数越多"
                : "对标 Google Trends：切换「飙升榜」与「总量榜」，点击右侧即可下钻独立建镜"
            }
            action={
              <SegmentedControl
                aria-label="细分方向视图"
                size="sm"
                variant="tray"
                value={subtopicView}
                onChange={setSubtopicView}
                options={[
                  { value: "rising", label: "飙升榜" },
                  { value: "top", label: "总量榜" },
                  { value: "scatter", label: "四象限图" },
                ]}
              />
            }
          />
          <CardContent>
            {report.quadrantTopics.length === 0 ? (
              <EmptyState
                bare
                title="子方向样本偏少"
                text="当前检索词命中篇数较少，尝试放宽底座池或简化关键词。"
              />
            ) : subtopicView === "scatter" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-emerald-200/80 bg-emerald-50/90 px-2 py-0.5 font-semibold text-emerald-800">
                      ↖ 左上 · 早鸟萌芽
                    </span>
                    <span className="rounded-md border border-rose-200/80 bg-rose-50/90 px-2 py-0.5 font-semibold text-rose-800">
                      ↗ 右上 · 强风爆发
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-blue-200/80 bg-blue-50/90 px-2 py-0.5 font-medium text-blue-800">
                      ↘ 右下 · 稳健主流
                    </span>
                    <span className="rounded-md border border-slate-200/80 bg-slate-50/90 px-2 py-0.5 font-medium text-slate-600">
                      ↙ 左下 · 放缓
                    </span>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 12, right: 20, bottom: 12, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        type="number"
                        dataKey="shareOfPoolPct"
                        name="底座份额"
                        unit="%"
                        tick={{ fontSize: 11, fill: "#64748b" }}
                      />
                      <YAxis
                        type="number"
                        dataKey="momentumLog2"
                        name="动量"
                        tick={{ fontSize: 11, fill: "#64748b" }}
                      />
                      <ZAxis type="number" dataKey="count" range={[80, 680]} name="篇数" />
                      <ReferenceLine x={medianShare} stroke="#94a3b8" strokeDasharray="4 4" />
                      <ReferenceLine y={0} stroke="#475569" strokeWidth={1.2} />
                      <Tooltip
                        cursor={{ strokeDasharray: "3 3" }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const item = payload[0].payload as SubTopicQuadrantItem;
                          const qm = QUAD_META[item.quadrant];
                          return (
                            <div className="max-w-xs rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
                              <div className="font-semibold text-slate-900">{item.name}</div>
                              <div className="mt-1">
                                <Badge tone={qm.tone} dot>
                                  {qm.label}
                                </Badge>
                              </div>
                              <div className="mt-2 space-y-0.5 font-mono-num text-slate-600">
                                <div>22–25 累计：{formatInt(item.count)} 篇</div>
                                <div>底座份额：{item.shareOfPoolPct.toFixed(3)}%</div>
                                <div>
                                  份额动量：{item.momentumLog2 >= 0 ? "+" : ""}
                                  {item.momentumLog2}
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Scatter data={report.quadrantTopics}>
                        {report.quadrantTopics.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={QUAD_META[entry.quadrant].color}
                            fillOpacity={0.82}
                          />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {subtopicRows.map((item, idx) => {
                  const qm = QUAD_META[item.quadrant] || QUAD_META.mainstream;
                  return (
                    <div
                      key={item.topicId}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono-num w-5 shrink-0 font-bold text-slate-400">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-900">{item.name}</div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                            <Badge tone={qm.tone} size="sm">
                              {qm.short}
                            </Badge>
                            <span className="font-mono-num">{formatInt(item.count)} 篇</span>
                            <span>·</span>
                            <span className="font-mono-num">
                              {item.priorSharePct.toFixed(2)}% → {item.recentSharePct.toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`font-mono-num rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            item.momentumLog2 >= 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.momentumLog2 >= 0 ? "+" : ""}
                          {item.momentumLog2.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDrillTopic(item.name)}
                          className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                        >
                          探索
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right 6 cols: Venue Affinity Horizontal Progress Leaderboard (100% legible labels) */}
        <Card className="bg-white lg:col-span-6">
          <CardHeader
            icon={<Award className="h-4 w-4 text-teal-700" />}
            title={`投稿选刊亲和度榜（${report.poolMeta.shortName}）`}
            description="题材浓度 = 该刊命中篇数 ÷ 该刊同期总发文量，有效屏蔽大型会议扩招干扰"
            action={
              <SegmentedControl
                aria-label="刊会排序指标"
                size="sm"
                variant="tray"
                value={venueSort}
                onChange={setVenueSort}
                options={[
                  { value: "affinity", label: "题材浓度 %" },
                  { value: "volume", label: "绝对篇数" },
                ]}
              />
            }
          />
          <CardContent className="space-y-4">
            {sortedVenues.length === 0 ? (
              <EmptyState
                bare
                title="暂无细分刊会分布"
                text="当前底座或检索词在细分刊源上样本不足。"
              />
            ) : (
              <>
                <div className="space-y-3">
                  {sortedVenues.slice(0, 8).map((v, idx) => {
                    const rawVal = venueSort === "affinity" ? v.affinityPct : v.topicCount;
                    const barPct = Math.max(6, (rawVal / maxVenueVal) * 100);
                    return (
                      <div key={v.sourceId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`font-mono-num inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${
                                idx === 0
                                  ? "bg-amber-100 text-amber-800"
                                  : idx === 1
                                    ? "bg-emerald-100 text-emerald-800"
                                    : idx === 2
                                      ? "bg-blue-100 text-blue-800"
                                      : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span className="shrink-0 whitespace-nowrap font-semibold text-slate-950">
                              {v.abbr}
                            </span>
                            <span className="truncate text-[11px] text-slate-400">
                              {v.domainShort} · {v.full}
                            </span>
                          </div>

                          <div className="font-mono-num flex shrink-0 items-center gap-2">
                            <span className="text-[11px] text-slate-500">
                              {v.topicCount}/{formatCompact(v.poolTotalCount)} 篇
                            </span>
                            <span className="font-semibold text-teal-700">
                              {venueSort === "affinity"
                                ? `${v.affinityPct.toFixed(2)}%`
                                : `${formatInt(v.topicCount)} 篇`}
                            </span>
                          </div>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: venueSort === "affinity" ? "#0d9488" : "#4f46e5",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {sortedVenues.length > 0 && (
                  <div className="border-t border-slate-100 pt-2.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Table2 className="h-3.5 w-3.5" />}
                      onClick={() => setShowFullVenueTable((s) => !s)}
                    >
                      {showFullVenueTable
                        ? "收起完整刊会数据表"
                        : `展开全部 ${sortedVenues.length} 个刊会明细与近2年 Δpp`}
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </section>

      {showFullVenueTable && venueTableRows.length > 0 && (
        <DataTable
          title="刊会亲和度与扩缩招完整明细表"
          icon={<Award className="h-4 w-4 text-teal-700" />}
          columns={venueTableCols}
          rows={venueTableRows}
          tagTones={venueTagTones}
          editable={false}
        />
      )}

      {/* BLOCK 3: 2-Column Split — Methods & Benchmarks × De-Inflation Funnel & Annual Table */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 6 cols: Co-occurring Methods & Benchmarks */}
        <Card className="bg-white lg:col-span-6">
          <CardHeader
            icon={<Cpu className="h-4 w-4 text-indigo-700" />}
            title="高频方法范式与评测基准雷达"
            description={`基于采样 ${report.audit.sampledDocsCount} 篇代表作摘要抽取；点击方法可叠加到检索式重算精确比例`}
          />
          <CardContent className="space-y-5">
            {report.methodPenetration.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                摘要内未命中预设方法词，可在顶部「交叉与排除」自定义任意第二交叉词。
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  交叉方法共现（点击即可叠加重算）
                </div>
                <div className="divide-y divide-slate-100">
                  {report.methodPenetration.slice(0, 6).map((m) => (
                    <div
                      key={m.key}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium text-slate-900">{m.label}</span>
                        <span className="font-mono-num shrink-0 text-[11px] text-slate-500">
                          {m.count} 篇 ({m.shareOfHitsPct}%)
                        </span>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onApplyOverlayMethod(m.key)}
                      >
                        叠加重算
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Database className="h-3.5 w-3.5 text-teal-700" />
                <span>常用公开评测基准 (Benchmarks)</span>
              </div>
              {report.extractedBenchmarks.length === 0 ? (
                <div className="text-xs text-slate-400">当前采样摘要内未检测到常见 Benchmark 缩写</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {report.extractedBenchmarks.slice(0, 10).map((b) => (
                    <div
                      key={b.key}
                      title={b.sampleTitles?.[0] || b.label}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F5] px-2.5 py-1 text-xs"
                    >
                      <span className="font-semibold text-slate-900">{b.label}</span>
                      <span className="font-mono-num text-[11px] text-teal-700">
                        {b.count} 篇
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right 6 cols: De-Inflation Funnel + Compact 2021-2026 Ledger */}
        <Card className="bg-white lg:col-span-6">
          <CardHeader
            icon={<Layers className="h-4 w-4 text-slate-600" />}
            title={`多级漏斗与 2021–2026 逐年账本（${windowKey}）`}
            description="从底座全集逐层收敛至研究方向及方法交叉，并给出全自然年硬数字"
          />
          <CardContent className="space-y-4">
            {/* Compact 3-Stage Funnel */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {report.funnel.map((layer, idx) => (
                <div
                  key={layer.id}
                  className="rounded-xl border border-stone-200/80 bg-[#FAF9F5]/80 p-3"
                >
                  <div className="truncate text-[11px] font-medium text-slate-500" title={layer.label}>
                    L{idx + 1} · {layer.label}
                  </div>
                  <div className="font-mono-num mt-1 text-lg font-bold text-slate-950">
                    {formatCompact(layer.totalCountByWindow[windowKey])}
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width:
                          idx === 0
                            ? "100%"
                            : `${Math.max(
                                12,
                                Math.min(
                                  96,
                                  idx === 1
                                    ? layer.shareOfPoolPctByWindow[windowKey] * 6
                                    : layer.shareOfParentPctByWindow[windowKey]
                                )
                              )}%`,
                        backgroundColor: layer.color,
                      }}
                    />
                  </div>
                  <div className="font-mono-num mt-1 text-[10.5px] text-slate-500">
                    {idx === 0
                      ? "全集分母"
                      : idx === 1
                        ? `占底座 ${formatPct(layer.shareOfPoolPctByWindow[windowKey], 2)}`
                        : `渗透 ${formatPct(layer.shareOfParentPctByWindow[windowKey], 1)}`}
                  </div>
                </div>
              ))}
            </div>

            {/* Compact Annual Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">年份</th>
                    <th className="px-3 py-2 font-medium text-right">底座总盘</th>
                    <th className="px-3 py-2 font-medium text-right">方向命中</th>
                    <th className="px-3 py-2 font-medium text-right">版面份额</th>
                    {ll.enabled && <th className="px-3 py-2 font-medium text-right">arXiv 同步</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono-num">
                  {ALL_YEARS.map((y) => {
                    const isPartial = y === report.partialYear;
                    return (
                      <tr key={y} className={isPartial ? "bg-amber-50/40" : ""}>
                        <td className="px-3 py-2 font-sans font-medium text-slate-800">
                          {isPartial ? `${y}* 在途` : `${y} 年`}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-500">
                          {formatInt(poolLayer.byYearCount[y] || 0)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-900">
                          {formatInt(mainLayer.byYearCount[y] || 0)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-teal-700">
                          {(mainLayer.byYearSharePct[y] || 0).toFixed(2)}%
                        </td>
                        {ll.enabled && (
                          <td className="px-3 py-2 text-right text-rose-700">
                            {formatInt(ll.arxivByYearCount[y] || 0)}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* BLOCK 4: Evidence Papers & White-Box Audit Drawer */}
      <section id="section-papers">
        <Card className="bg-white">
          <CardHeader
            icon={<ShieldCheck className="h-4 w-4 text-emerald-700" />}
            title="实证代表作与白盒口径审计"
            description="公开底层 OpenAlex 检索语句与主学科纯度检验，支持排除歧义词并导出 CSV"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedControl
                  aria-label="论文与审计视图"
                  variant="tray"
                  size="sm"
                  value={evidenceView}
                  onChange={setEvidenceView}
                  options={[
                    { value: "topCited", label: "高引基石", count: report.topCitedPapers.length },
                    { value: "latest", label: "最新前沿", count: report.latestPapers.length },
                    { value: "audit", label: "白盒口径审计" },
                  ]}
                />
                {evidenceView !== "audit" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Download className="h-3.5 w-3.5" />}
                    onClick={() =>
                      exportLensPapersCsv(
                        filteredPapers,
                        `TopicWind-${report.query.poolId}-${evidenceView}.csv`
                      )
                    }
                  >
                    导出 CSV
                  </Button>
                )}
              </div>
            }
          />
          <CardContent>
            {evidenceView === "audit" ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <CompactBreakdown
                    title={`主学科纯度 ${report.audit.primaryDomainPurityPct.toFixed(1)}%`}
                    items={report.audit.topPrimaryDomains.map((d) => ({
                      id: d.name,
                      label: d.name,
                      value: d.count,
                    }))}
                    format={(n) => `${Math.round(n)} 篇`}
                    totalLabel={`已抽样 ${report.audit.sampledDocsCount} 篇代表作`}
                  />
                </div>

                <div className="space-y-4 lg:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                      编译后的 OpenAlex 过滤表达式
                    </span>
                    <Badge
                      tone={report.audit.primaryDomainPurityPct >= 70 ? "success" : "warning"}
                      dot
                    >
                      {report.audit.primaryDomainPurityPct >= 70 ? "口径聚焦" : "建议核对排除词"}
                    </Badge>
                  </div>

                  <CodeBlock
                    filename="openalex-filter.txt"
                    wrap
                    code={report.audit.compiledOpenAlexFilter}
                  />

                  <div className="border-t border-slate-100 pt-3">
                    <div className="mb-2 text-xs font-medium text-slate-600">
                      {report.audit.suggestedExclusions.length > 0
                        ? "检测到跨学科潜在歧义词，点击一键排除并重算："
                        : "未检测到高风险歧义词；如需手动排除，可在顶部展开「交叉与排除」。"}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {report.audit.suggestedExclusions.map((ex) => (
                        <Button
                          key={ex.term}
                          variant="destructive"
                          size="sm"
                          icon={<Filter className="h-3 w-3" />}
                          onClick={() => onAddExclusionAndRun(ex.term)}
                          title={ex.reason}
                        >
                          排除 -{ex.term}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="w-72">
                    <TextField
                      aria-label="筛选文献"
                      size="sm"
                      type="search"
                      prefix={<Search className="h-3.5 w-3.5 text-slate-400" />}
                      clearable
                      value={paperFilter}
                      onClear={() => setPaperFilter("")}
                      onChange={(e) => setPaperFilter(e.target.value)}
                      placeholder="筛选标题、刊会或主题..."
                    />
                  </div>
                  {report.query.overlayMethodId && (
                    <Switch
                      size="sm"
                      label="仅看交叉命中方法"
                      checked={onlyOverlay}
                      onChange={(e) => setOnlyOverlay(e.target.checked)}
                    />
                  )}
                </div>

                {filteredPapers.length === 0 ? (
                  <EmptyState
                    bare
                    title="无匹配文献"
                    text="清空筛选词或关闭方法过滤后可查看全部代表作。"
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredPapers.map((p) => (
                      <article key={p.id} className="py-3.5 first:pt-1 last:pb-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone="neutral">
                                {p.venueAbbr} · {p.year}
                              </Badge>
                              <Badge tone="info">{p.primaryTopicName}</Badge>
                              {p.isOverlayMatched && <Badge tone="purple">交叉方法命中</Badge>}
                            </div>
                            <h4 className="text-[14px] font-semibold leading-snug text-slate-950">
                              {p.title}
                            </h4>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-mono-num text-xs text-slate-500">
                              被引 {formatInt(p.citations)}
                            </span>
                            <a
                              href={p.doiUrl || p.openAlexUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50/50"
                            >
                              原文 <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                        {p.abstractSnippet && (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {p.abstractSnippet}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
