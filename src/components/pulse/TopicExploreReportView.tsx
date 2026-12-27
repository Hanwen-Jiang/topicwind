import { useFirstPaint } from "../../lib/firstPaint";
import "@/deferred-ui.css";
import { useMemo, useState } from "react";
import "../../i18n/poolDetailEnMap";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  ChevronDown,
  Cpu,
  Database,
  Download,
  ExternalLink,
  Filter,
  Info,
  Layers,
  Radar,
  Search,
  ShieldCheck,
  Table2,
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
import { AnimatedCollapse } from "@/components/ui/animated-collapse";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { CompactBreakdown } from "@/components/ui/compact-breakdown";
import { DataTable, type DataColumn, type DataRow, type TagTone } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Entropy } from "@/components/ui/entropy";
import { FluidParticlesBackground } from "@/components/ui/fluid-particles-background";
import { ShaderBackground } from "@/components/ui/grain-gradient-truchet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { TextField } from "@/components/ui/text-field";
import { TrendChart } from "@/components/ui/trend-chart";
import { useAnimatedFilterGrid } from "@/lib/useAnimatedFilterGrid";
import {
  computeBucketedTimeline,
  formatRate,
  formatShareRate,
  perMillionScale,
  normalizeTimeAxisConfig,
  type BucketedTimelineResult,
} from "../../shared/analytics";
import {
  DOMAIN_BY_ID,
  normalizeAcademicDomainId,
  resolveDomainSpec,
} from "../../shared/domainClassifier";
import {
  PREPRINT_SERVERS,
  resolvePoolPreprintServer,
} from "../../shared/realmsPreprints";
import {
  IMPACT_PRESET_ORDER,
  IMPACT_WEIGHT_PRESETS,
  scorePaperWithPreset,
} from "../../shared/impactScoring";
import { useI18n, type Locale } from "../../i18n/context";
import { useTheme } from "../../theme/context";
import {
  QUADRANT_I18N,
  localizeDomainShort,
  localizeExclusionReason,
  localizeFunnelLayerLabel,
  localizePool,
  localizeReportTopicTitle,
} from "../../i18n/catalog";
import type {
  AcademicDomainId,
  ImpactWeightPreset,
  QuadrantLabel,
  RepresentativePaper,
  SubTopicQuadrantItem,
  TimeAxisConfig,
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
import { StatusChip, publicationType } from "./PaperEvidence";
import { TopicEvidence } from "./TopicEvidence";
import { isWithdrawn } from "../../types/discovery";
import { TimeGranularityBar } from "./TimeGranularityBar";

interface TopicExploreReportViewProps {
  report: UniversalLensReport;
  onFindPapers: () => void;
  windowKey: WindowKey;
  timeConfig?: TimeAxisConfig;
  onTimeConfigChange?: (next: TimeAxisConfig) => void;
  loading?: boolean;
  onDrillTopic: (topicName: string) => void;
  onEnableArxivAndRun: () => void;
  onApplyOverlayMethod: (methodId: string) => void;
  onAddExclusionAndRun: (term: string) => void;
}

type TimelineMode = "share" | "volume" | "arxiv";
type SubtopicView = "rising" | "top" | "scatter";
type VenueSortMode = "affinity" | "volume" | "impact";
type EvidenceView = "impactRank" | "topCited" | "latest" | "audit";

// Vibrant semantic data colors for scatter bubbles & quadrant badges
const QUAD_META: Record<
  QuadrantLabel,
  { color: string; tone: BadgeTone; pillClass: string }
> = {
  breakout: {
    color: "#e11d48",
    tone: "danger",
    pillClass: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  },
  emerging: {
    color: "#059669",
    tone: "success",
    pillClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  mainstream: {
    color: "#2563eb",
    tone: "info",
    pillClass: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  },
  cooling: {
    color: "#64748b",
    tone: "neutral",
    pillClass: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
  },
};

function computeWindVerdict(
  report: UniversalLensReport,
  timeline: BucketedTimelineResult,
  lang: Locale
) {
  const isEn = lang === "en";
  const poolShort = localizePool(report.poolMeta, lang).shortName;
  const firstBucket = timeline.buckets[0];
  const lastBucket = timeline.buckets[timeline.buckets.length - 1];
  const firstLabel = isEn
    ? firstBucket?.tooltipLabelEn || firstBucket?.label || "—"
    : firstBucket?.tooltipLabelZh || firstBucket?.label || "—";
  const lastLabel = isEn
    ? lastBucket?.tooltipLabelEn || lastBucket?.label || "—"
    : lastBucket?.tooltipLabelZh || lastBucket?.label || "—";

  const shareStart = timeline.main.sharesPct[0] || 0;
  const shareEnd = timeline.main.sharesPct[timeline.main.sharesPct.length - 1] || 0;
  const yoy = timeline.main.latestGrowthPct ?? 0;
  const cagr = timeline.main.cagrPct ?? 0;
  const ll = report.preprintLeadLag;

  let stageLabel = isEn ? "Established Core" : "稳健深水区";
  let stageTone: BadgeTone = "info";
  if (yoy >= 45 || (cagr >= 25 && shareEnd > shareStart)) {
    stageLabel = isEn ? "Breakout Surge" : "强风破圈期";
    stageTone = "danger";
  } else if (yoy > 10 || (ll.enabled && (timeline.arxiv.preprintSurgeRatio ?? 0) >= 1.2)) {
    stageLabel = isEn ? "Early Momentum" : "早鸟上升期";
    stageTone = "success";
  } else if (yoy < -5 && shareEnd < shareStart) {
    stageLabel = isEn ? "Consolidating" : "退潮整理期";
    stageTone = "neutral";
  }

  const resolvedPpId = resolvePoolPreprintServer(
    report.poolMeta.id,
    report.domainClassification?.primaryDomain,
    report.query.preprintServer
  );
  const ppSpec = PREPRINT_SERVERS[resolvedPpId];
  const ppEn = ll.preprintServerLabel || ppSpec.label;
  const ppZh = ll.preprintServerLabelZh || ppSpec.labelZh;

  const psr = timeline.arxiv.preprintSurgeRatio;
  const arxivNote = ll.enabled && psr !== null
    ? isEn ? ` ${ppEn} growth factor vs. publications: ${psr}×.` : ` ${ppZh} 与刊会的增长倍数之比为 ${psr}×。`
    : "";
  const partialFootnote = timeline.hasPartialBucket
    ? isEn ? " * Partial periods count toward volume only, not growth." :
      " * 在途数据计入总量，增速仅采用完整统计期。"
    : "";
  if (timeline.main.latestGrowthPct === null && timeline.main.cagrPct === null) {
    stageLabel = isEn ? "Insufficient history" : "可比期不足";
    stageTone = "neutral";
  }
  const growth = timeline.main.cagrPct !== null
    ? isEn ? ` Annualized growth was ${formatSignedPct(cagr)} vs. ${formatSignedPct(timeline.pool.cagrPct)} for the pool.` :
      `完整期年化增速 ${formatSignedPct(cagr)}，同期底座增速 ${formatSignedPct(timeline.pool.cagrPct)}。`
    : "";
  const tiny = perMillionScale(timeline.main.shareOfPoolPct);
  const summary = isEn
    ? `From ${firstLabel} to ${lastLabel}, publication share in ${poolShort} moved from ${formatShareRate(shareStart, tiny, isEn)} to ${formatShareRate(shareEnd, tiny, isEn)}.${growth}${arxivNote}${partialFootnote}`
    : `${firstLabel}至${lastLabel}，该方向在「${poolShort}」的发文占比从 ${formatShareRate(shareStart, tiny, isEn)} 变为 ${formatShareRate(shareEnd, tiny, isEn)}。${growth}${arxivNote}${partialFootnote}`;

  return { stageLabel, stageTone, summary };
}

export function TopicExploreReportView({
  report,
  onFindPapers,
  windowKey,
  timeConfig,
  onTimeConfigChange,
  loading = false,
  onDrillTopic,
  onEnableArxivAndRun,
  onApplyOverlayMethod,
  onAddExclusionAndRun,
}: TopicExploreReportViewProps) {
  const { lang, isEn } = useI18n();
  useFirstPaint(true);
  const { isDark } = useTheme();
  const [timelineChoice, setTimelineMode] = useState<TimelineMode | null>(null);
  const [subtopicView, setSubtopicView] = useState<SubtopicView>("rising");
  const [venueSort, setVenueSort] = useState<VenueSortMode>("affinity");
  const [showFullVenueTable, setShowFullVenueTable] = useState(false);
  const [evidenceView, setEvidenceView] = useState<EvidenceView>("impactRank");
  const [paperWeightPreset, setPaperWeightPreset] = useState<ImpactWeightPreset>("balanced");
  const [paperDomainFilter, setPaperDomainFilter] = useState<AcademicDomainId | "all">("all");
  const [paperFilter, setPaperFilter] = useState("");
  const [onlyOverlay, setOnlyOverlay] = useState(false);

  const subtopicContainerRef = useAnimatedFilterGrid<HTMLDivElement>(subtopicView);
  const venueListRef = useAnimatedFilterGrid<HTMLDivElement>(venueSort, {
    animateHeight: false,
  });
  const papersListRef = useAnimatedFilterGrid<HTMLDivElement>(
    `${evidenceView}:${paperDomainFilter}:${paperWeightPreset}:${onlyOverlay}:${paperFilter.trim()}`
  );

  const effectiveTimeConfig = useMemo(
    () => timeConfig ?? normalizeTimeAxisConfig(report.timeConfig, windowKey),
    [timeConfig, report.timeConfig, windowKey]
  );
  const timeline = useMemo(
    () => computeBucketedTimeline(report, effectiveTimeConfig),
    [report, effectiveTimeConfig]
  );
  const bucketLabels = useMemo(() => timeline.buckets.map((b) => b.label), [timeline.buckets]);
  const poolLayer = report.funnel[0];
  const mainLayer = report.funnel[1] || poolLayer;
  const overlayLayer = report.funnel[2];
  const ll = report.preprintLeadLag;
  const localizedPool = useMemo(() => localizePool(report.poolMeta, lang), [report.poolMeta, lang]);
  const localizedTopicTitle = useMemo(() => localizeReportTopicTitle(report, lang), [report, lang]);
  const activePpId = useMemo(
    () =>
      ll.preprintServer ??
      resolvePoolPreprintServer(
        report.poolMeta.id,
        report.domainClassification?.primaryDomain,
        report.query.preprintServer
      ),
    [ll.preprintServer, report.poolMeta.id, report.domainClassification?.primaryDomain, report.query.preprintServer]
  );
  const ppSpec = PREPRINT_SERVERS[activePpId] || PREPRINT_SERVERS.arxiv;
  const ppLabelEn = ll.preprintServerLabel || ppSpec.label;
  const ppLabelZh = ll.preprintServerLabelZh || ppSpec.labelZh;
  const activeHalfLife = report.impactSummary?.halfLifeMeta;

  const { stageLabel, stageTone, summary } = useMemo(
    () => computeWindVerdict(report, timeline, lang),
    [report, timeline, lang]
  );

  const tiny = perMillionScale(timeline.main.shareOfPoolPct);
  const timelineMode: TimelineMode = timelineChoice ?? (tiny || timeline.main.totalCount < 20 ? "volume" : "share");
  const rateLabel = tiny ? (isEn ? "Hits per million" : "每百万篇命中") : (isEn ? "Pool share" : "池内发文占比");
  const mainShareVals = timeline.main.sharesPct.map((v) => tiny ? v * 10000 : v);
  const deltaPp = timeline.main.shareDeltaLatestPp;
  const deltaLabel = tiny && deltaPp !== null
    ? (deltaPp > 0 ? "+" : "") + formatRate(deltaPp * 10000)
    : formatSignedPp(deltaPp, 2);
  const mainCountVals = timeline.main.counts;
  const overlayCountVals = timeline.overlay ? timeline.overlay.counts : [];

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

  const sortedVenues = useMemo(
    () =>
      [...report.venueAffinity].sort((a, b) => {
        if (venueSort === "impact") {
          return (b.if2Yr ?? 0) - (a.if2Yr ?? 0) || b.affinityPct - a.affinityPct;
        }
        return venueSort === "affinity"
          ? b.affinityPct - a.affinityPct
          : b.topicCount - a.topicCount;
      }),
    [report.venueAffinity, venueSort]
  );
  const maxVenueVal = Math.max(
    0.01,
    ...sortedVenues.map((v) =>
      venueSort === "impact"
        ? v.if2Yr ?? 0
        : venueSort === "affinity"
          ? v.affinityPct
          : v.topicCount
    )
  );

  const venueTableCols: DataColumn[] = useMemo(
    () => [
      { key: "rankLabel", label: isEn ? "Rank" : "排名", type: "tag", width: "74px" },
      { key: "abbr", label: isEn ? "Venue" : "刊会简称", type: "title", width: "140px" },
      { key: "full", label: isEn ? "Full Name" : "刊会全称", type: "text", width: "220px" },
      { key: "kindTag", label: isEn ? "Type" : "类型", type: "tag", width: "80px" },
      { key: "if2YrLabel", label: "2Y-IF", type: "text", width: "80px" },
      { key: "hIndexLabel", label: "h-index", type: "text", width: "84px" },
      { key: "topicCount", label: isEn ? "Topic Hits" : "区间命中", type: "number", width: "100px" },
      { key: "poolTotalCount", label: isEn ? "Pool Total" : "同期总盘", type: "number", width: "100px" },
      {
        key: "affinityPct",
        label: isEn ? "Affinity" : "题材浓度",
        type: "number",
        width: "96px",
        format: (v) => `${v.toFixed(2)}%`,
      },
      { key: "deltaLabel", label: isEn ? "Share Δpp" : "近期份额变化", type: "text", width: "110px" },
    ],
    [isEn]
  );

  const venueTableRows: DataRow[] = useMemo(
    () =>
      sortedVenues.map((v, idx) => ({
        id: v.sourceId,
        rankLabel: `#${idx + 1}`,
        abbr: v.abbr,
        full: v.full,
        kindTag:
          v.type === "conference" ? (isEn ? "Conf" : "顶会") : isEn ? "Journal" : "期刊",
        if2YrLabel: v.if2Yr && v.if2Yr > 0 ? v.if2Yr.toFixed(1) : "—",
        hIndexLabel: v.hIndex && v.hIndex > 0 ? String(v.hIndex) : "—",
        topicCount: v.topicCount,
        poolTotalCount: v.poolTotalCount,
        affinityPct: v.affinityPct,
        deltaLabel:
          v.recentAffinityDeltaPp === null ? "—" : formatSignedPp(v.recentAffinityDeltaPp, 2),
      })),
    [sortedVenues, isEn]
  );

  const venueTagTones: Record<string, TagTone> = {
    "#1": "amber",
    "#2": "green",
    "#3": "blue",
    顶会: "violet",
    期刊: "gray",
    Conf: "violet",
    Journal: "gray",
  };

  const dedupAllPapers = useMemo(() => {
    const map = new Map<string, RepresentativePaper>();
    for (const p of [...report.topCitedPapers, ...report.latestPapers]) {
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [report.topCitedPapers, report.latestPapers]);

  const fallbackMeanIf = report.impactSummary?.meanVenueIf2Yr || 4.0;
  const fallbackMeanH = report.impactSummary?.meanVenueHIndex || 120;

  const paperDomainOptions = useMemo(() => {
    const counts = new Map<AcademicDomainId, number>();
    for (const p of dedupAllPapers) {
      const dom = normalizeAcademicDomainId(p.classifiedDomain);
      counts.set(dom, (counts.get(dom) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [dedupAllPapers]);

  const sourcePapers: RepresentativePaper[] = useMemo(() => {
    if (evidenceView === "latest") return report.latestPapers;
    if (evidenceView === "topCited") return report.topCitedPapers;
    return dedupAllPapers.filter(p => !isWithdrawn(p.status)).sort((a, b) => {
      const sa = scorePaperWithPreset(
        a,
        paperWeightPreset,
        fallbackMeanIf,
        fallbackMeanH
      ).impactScore;
      const sb = scorePaperWithPreset(
        b,
        paperWeightPreset,
        fallbackMeanIf,
        fallbackMeanH
      ).impactScore;
      return sb - sa || b.citations - a.citations;
    });
  }, [
    evidenceView,
    dedupAllPapers,
    report.latestPapers,
    report.topCitedPapers,
    paperWeightPreset,
    fallbackMeanIf,
    fallbackMeanH,
  ]);

  const filteredPapers = useMemo(() => {
    const q = paperFilter.trim().toLowerCase();
    return sourcePapers.filter((p) => {
      if (onlyOverlay && !p.isOverlayMatched) return false;
      if (
        paperDomainFilter !== "all" &&
        normalizeAcademicDomainId(p.classifiedDomain) !== paperDomainFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.abstractSnippet.toLowerCase().includes(q) ||
        p.venueAbbr.toLowerCase().includes(q) ||
        p.primaryTopicName.toLowerCase().includes(q)
      );
    });
  }, [sourcePapers, paperFilter, onlyOverlay, paperDomainFilter]);

  return (
    <div className="space-y-6 pb-8">
      {/* BLOCK 1 (ABOVE THE FOLD): Hero Trajectory Card with Subtle Dynamic Paper Grain + Fluid + Polar Vortex */}
      <section
        id="section-timeline"
        className="relative z-10 rounded-2xl border border-neutral-200 bg-white shadow-[0_2px_16px_-8px_rgba(0,0,0,0.08)] dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-[0_6px_28px_-10px_rgba(0,0,0,0.75)]"
      >
        {/* Subtle Dynamic Paper Grain + Simplex Fluid streamlines seamlessly integrated behind header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-36 overflow-hidden rounded-t-2xl opacity-55">
          <ShaderBackground palette={isDark ? "breeze-dark" : "breeze-light"} timeScale={0.28} className="h-full w-full" />
          <div className="absolute inset-0 opacity-45">
            <FluidParticlesBackground
              particleCount={95}
              theme={isDark ? "dark" : "light"}
              className="bg-transparent"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white dark:to-neutral-950" />
        </div>

        <div className="relative z-10 space-y-5 p-4 sm:p-6">
          {/* Title + Stage + Pool Meta */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                  {localizedPool.shortName}
                </span>
                <Badge tone={stageTone} dot>
                  {stageLabel}
                </Badge>
                {report.domainClassification && (() => {
                  const pSpec = resolveDomainSpec(report.domainClassification.primaryDomain);
                  const sSpec = report.domainClassification.secondaryDomain
                    ? resolveDomainSpec(report.domainClassification.secondaryDomain)
                    : null;
                  return (
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${pSpec.pillClass}`}
                    >
                      {pSpec.roman} · {isEn ? pSpec.shortEn : pSpec.shortZh}
                      {sSpec && ` × ${isEn ? sSpec.shortEn : sSpec.shortZh}`}
                    </span>
                  );
                })()}
                {ll.enabled && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${ppSpec.pillClass}`}
                  >
                    {isEn ? `Preprint: ${ppLabelEn}` : `预印本路由: ${ppLabelZh}`}
                  </span>
                )}
                {activeHalfLife && activeHalfLife.calibrationMultiplier > 1.05 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    {isEn
                      ? `Half-Life H=${activeHalfLife.citedHalfLifeYears.toFixed(1)}y · γ=${activeHalfLife.calibrationMultiplier.toFixed(2)}×`
                      : `半衰期校准 H=${activeHalfLife.citedHalfLifeYears.toFixed(1)}y · γ=${activeHalfLife.calibrationMultiplier.toFixed(2)}×`}
                  </span>
                )}
                {timeline.hasPartialBucket && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300">
                    <Info className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                    {isEn
                      ? `${report.partialYear}* YTD/MTD included (* = unclosed period)`
                      : `已计入 ${report.partialYear}* 在途数据（* = 未完全收盘）`}
                  </span>
                )}
              </div>

              <h1 className="font-editorial break-words text-2xl font-semibold tracking-tight text-neutral-950 sm:text-[28px] dark:text-white">
                {localizedTopicTitle.length > 100 ? localizedTopicTitle.slice(0, 97) + "…" : localizedTopicTitle}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-[11px] text-neutral-400 dark:text-neutral-500">
                {report.mode === "static_pack"
                  ? isEn
                    ? "Pre-aggregated"
                    : "预聚合报告"
                  : report.cacheStatus || "LIVE"}{" "}
                · {report.generatedAt}
              </span>
            </div>
          </div>

          {onTimeConfigChange && (
            <TimeGranularityBar
              config={effectiveTimeConfig}
              onChange={onTimeConfigChange}
              loading={loading}
              partialYear={report.partialYear}
            />
          )}

          {/* 3 Giant Inline Headline Metrics + Verdict */}
          <div className="relative overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="relative z-10 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 md:col-span-5 md:border-r md:border-neutral-200 md:pr-4 dark:md:border-neutral-800">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium leading-tight text-neutral-500 dark:text-neutral-400">
                    {rateLabel}
                  </div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold tracking-tight text-neutral-950 sm:text-2xl dark:text-white">
                    {tiny ? formatRate(timeline.main.shareOfPoolPct * 10000) : formatPct(timeline.main.shareOfPoolPct, 2)}
                  </div>
                  <div
                    className={`font-mono-num text-[10.5px] font-medium leading-tight sm:text-[11px] ${
                      (timeline.main.shareDeltaLatestPp ?? 0) >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {timeline.latestTransitionLabel}{" "}
                    {deltaLabel}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="text-[11px] font-medium leading-tight text-neutral-500 dark:text-neutral-400">
                    {isEn ? "Full-period CAGR" : "完整期年化增速"}
                  </div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold tracking-tight text-neutral-950 sm:text-2xl dark:text-white">
                    {formatSignedPct(timeline.main.cagrPct)}
                  </div>
                  <div
                    className={`font-mono-num text-[10.5px] font-medium leading-tight sm:text-[11px] ${
                      (timeline.main.latestGrowthPct ?? 0) >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {timeline.latestTransitionLabel} {isEn ? "Growth" : "增速"}{" "}
                    {formatSignedPct(timeline.main.latestGrowthPct)}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="text-[11px] font-medium leading-tight text-neutral-500 dark:text-neutral-400">
                    {ll.enabled
                      ? isEn
                        ? `Hits / ${ppLabelEn}`
                        : `命中 / ${ppLabelZh} 前哨`
                      : isEn
                        ? `${timeline.rangeLabelWithStar} Hits`
                        : `${timeline.rangeLabelWithStar} 命中`}
                  </div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold tracking-tight text-neutral-950 sm:text-2xl dark:text-white">
                    {formatCompact(timeline.main.totalCount)}
                  </div>
                  <div
                    className={`font-mono-num text-[10.5px] font-medium leading-tight sm:text-[11px] ${
                      ll.enabled ? "text-teal-700 dark:text-teal-400" : "text-neutral-500 dark:text-neutral-400"
                    }`}
                  >
                    {ll.enabled
                      ? `PSR ${timeline.arxiv.preprintSurgeRatio ?? "—"}x`
                      : `${isEn ? "Pool" : "底座"} ${formatCompact(timeline.pool.totalCount)}`}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 md:col-span-7 md:pl-1">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-700 text-white">
                  <Wind className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 space-y-2.5">
                  <p className="text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300">{summary}</p>
                  {report.impactSummary && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-mono-num rounded-md border border-neutral-200 bg-white px-2 py-0.5 font-semibold text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100">
                        {isEn ? "Sample score" : "样本综合分"}{" "}
                        {report.impactSummary.compositeScore.toFixed(1)}/100
                      </span>
                      {activeHalfLife?.applied && report.impactSummary.rawCompositeScore != null && (
                        <span className="font-mono-num rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          {isEn ? "Calib" : "半衰校准"} γ={activeHalfLife.calibrationMultiplier.toFixed(2)}× (
                          {isEn ? "Raw" : "原"} {report.impactSummary.rawCompositeScore.toFixed(1)})
                        </span>
                      )}
                      <span className="font-mono-num rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300">
                        {isEn ? "2-year citation mean" : "刊会两年均引"}{" "}
                        <strong>{report.impactSummary.meanVenueIf2Yr.toFixed(2)}</strong>
                      </span>
                      <span className="font-mono-num rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300">
                        {isEn ? "Sample mean FWCI" : "样本平均 FWCI"}{" "}
                        <strong>{report.impactSummary.fwciSampleSize ? report.impactSummary.meanPaperFwci.toFixed(2) : "—"}</strong>
                      </span>
                      <span className="font-mono-num rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300">
                        {isEn ? "Sample top 10%" : "样本高引占比"}{" "}
                        <strong>{report.impactSummary.top10PctRate.toFixed(0)}%</strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Timeline Toolbar & Master Chart */}
          <div className="space-y-3">
            {timeline.config.granularity === "month" && timeline.hasMonthlyData &&
            <p className="text-xs text-amber-800 dark:text-amber-300">{isEn ? "Monthly values are estimates calibrated to yearly totals. For accurate counts, use full years." : "月度数据由日期分布按年度总量校准估算。核对实际发文量请使用年视图。"}</p>}
          {timeline.config.granularity === "month" && !timeline.hasMonthlyData && !loading && (
              <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                <Info className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>
                  {isEn
                    ? "Monthly series unavailable for this offline snapshot — live deployments fetch OpenAlex monthly distributions automatically."
                    : "当前离线快照暂未包含按月明细；部署至线上 Cloudflare Worker 后将自动拉取 OpenAlex 月度序列。"}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-600 dark:text-neutral-400">
                {timelineMode === "share" && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-teal-800 dark:text-teal-300">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400" />
                    {tiny ? rateLabel : (isEn ? "Topic share of all works in the pool (%)" : "研究方向占同期底座发文量的比例 (%)")}
                  </span>
                )}
                {timelineMode === "volume" && (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-medium text-teal-800 dark:text-teal-300">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-teal-600 dark:bg-teal-400" />
                      {isEn ? "Topic paper count" : "目标方向命中篇数"}
                    </span>
                    {overlayLayer && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-indigo-700 dark:text-indigo-300">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-indigo-600 dark:bg-indigo-400" />
                        {localizeFunnelLayerLabel(overlayLayer, report, lang)}
                      </span>
                    )}
                  </>
                )}
                {timelineMode === "arxiv" && (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-300">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-600" />
                      {isEn ? `${ppLabelEn} Preprints (Base-100)` : `${ppLabelZh} 预印本 (Base-100)`}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-teal-800 dark:text-teal-300">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-teal-600" />
                      {isEn
                        ? `${localizedPool.shortName} Venues (Base-100)`
                        : `${localizedPool.shortName} 正式刊会 (Base-100)`}
                    </span>
                  </>
                )}
              </div>

              <div className="w-full max-w-full min-w-0 sm:w-auto">
                <SegmentedControl
                  aria-label={isEn ? "Timeline view switcher" : "主趋势图视角切换"}
                  size="sm"
                  variant="tray"
                  value={timelineMode}
                  onChange={setTimelineMode}
                  options={[
                    { value: "share", label: tiny ? rateLabel : (isEn ? "Pool share %" : "版面份额 %") },
                    { value: "volume", label: isEn ? "Volume" : "绝对篇数" },
                    { value: "arxiv", label: isEn ? `${ppLabelEn} Lead-Lag` : `${ppLabelZh} 前哨对比` },
                  ]}
                />
              </div>
            </div>

            {timelineMode === "share" && (
              <TrendChart
                variant="area"
                height={236}
                labels={bucketLabels}
                label={rateLabel}
                emptyText={isEn ? "No matches in this period" : "所选时间内无匹配记录"}
                format={n => formatShareRate(tiny ? n / 10000 : n, tiny, isEn)}
                axisFormat={n => formatRate(n) + (tiny ? "" : "%")}
                fill={{ opacity: 0.18, fade: 0.94 }}
                series={[
                  {
                    label: rateLabel,
                    values: mainShareVals,
                    color: "#0d9488",
                  },
                ]}
              />
            )}

            {timelineMode === "volume" && (
              <TrendChart
                variant="bar"
                label={isEn ? "Topic volume" : "各期命中篇数"}
                emptyText={isEn ? "No matches in this period" : "所选时间内无匹配记录"}
                axisFormat={n => n < 1000 ? String(n) : formatCompact(n)}
                height={236}
                labels={bucketLabels}
                format={(n) => (isEn ? `${formatInt(n)} works` : `${formatInt(n)} 篇`)}
                series={[
                  {
                    label: localizedTopicTitle.slice(0, 42),
                    values: mainCountVals,
                    color: "#0d9488",
                  },
                  ...(overlayLayer
                    ? [
                        {
                          label: localizeFunnelLayerLabel(overlayLayer, report, lang),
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
                  labels={bucketLabels}
                  format={(n) => `${Math.round(n)}`}
                  series={[
                    {
                      label: isEn ? `${ppLabelEn} Preprints (Base-100)` : `${ppLabelZh} 预印本 (Base-100)`,
                      color: "#e11d48",
                      values: timeline.arxiv.base100,
                    },
                    {
                      label: `${localizedPool.shortName} (Base-100)`,
                      color: "#0d9488",
                      values: timeline.arxiv.venueBase100,
                    },
                  ]}
                />
              ) : (
                <EmptyState
                  icon={<Radar className="h-5 w-5" />}
                  title={isEn ? `${ppLabelEn} Lead-Lag Overlay Off` : `尚未叠加 ${ppLabelZh} 预印本前哨`}
                  text={
                    isEn
                      ? `Enable ${ppLabelEn} comparison to measure whether preprints surge 6–12 months before flagship acceptance.`
                      : `开启 ${ppLabelZh} 对比后，可同屏查看预印本是否提前 6–12 个月领先正式刊会放量。`
                  }
                  action={
                    <Button variant="primary" size="sm" onClick={onEnableArxivAndRun}>
                      {isEn ? `Enable ${ppLabelEn} Comparison` : `立即开启 ${ppLabelZh} 实时对比`}
                    </Button>
                  }
                />
              ))}

            <div
              className={`grid gap-1.5 border-t border-neutral-100 pt-3 text-center text-xs sm:gap-2 dark:border-neutral-800 ${
                timeline.buckets.length > 6 ? "max-h-48 overflow-y-auto pr-1 " : ""
              }${
                ({
                  1: "grid-cols-1",
                  2: "grid-cols-2",
                  3: "grid-cols-3",
                  4: "grid-cols-2 sm:grid-cols-4",
                  5: "grid-cols-2 sm:grid-cols-5",
                  6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
                } as Record<number, string>)[timeline.buckets.length] ??
                "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6"
              }`}
            >
              {timeline.buckets.map((b, idx) => (
                <div
                  key={b.key}
                  title={isEn ? b.tooltipLabelEn : b.tooltipLabelZh}
                  className={`rounded-lg px-1.5 py-1.5 sm:px-2 ${
                    b.isPartial
                      ? "border border-teal-200/70 bg-neutral-50 dark:border-teal-500/30 dark:bg-neutral-900"
                      : "bg-neutral-50 dark:bg-neutral-900"
                  }`}
                >
                  <div className="truncate text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    {b.label}
                  </div>
                  <div className="font-mono-num font-semibold text-teal-700 dark:text-teal-400">
                    {formatShareRate(timeline.main.sharesPct[idx] || 0, tiny, isEn)}
                  </div>
                  <div className="font-mono-num text-[10.5px] text-neutral-400 dark:text-neutral-500">
                    {formatCompact(timeline.main.counts[idx] || 0)} {isEn ? "works" : "篇"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BLOCK 2: 2-Column Split — Related Subtopics (with Entropy Lattice Wash) × Venue Affinity */}
      <section id="section-breakdown" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white lg:col-span-6 dark:border-neutral-800 dark:bg-neutral-950">
          <div className="pointer-events-none absolute right-0 top-0 h-20 w-56 opacity-25">
            <Entropy theme={isDark ? "dark" : "light"} showCaptions={false} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/60 to-transparent dark:from-neutral-950 dark:via-neutral-950/60" />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent dark:from-neutral-950" />
          </div>

          <div className="relative z-10 p-4 sm:p-6">
            <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-2">
                <Activity className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-neutral-950 dark:text-neutral-50">
                    {isEn
                      ? `Related Subtopics (${report.quadrantTopics.length})`
                      : `相关细分方向（共 ${report.quadrantTopics.length} 个子课题）`}
                  </h3>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    {subtopicView === "scatter"
                      ? isEn
                        ? "X: Window pool share (%), Y: deflated log2 momentum, bubble size: paper count"
                        : "横轴窗口底座份额 (%)，纵轴去通胀动量 log2，气泡越大篇数越多"
                      : isEn
                        ? "Switch between Rising & Top Volume; click Explore to drill down"
                        : "切换「飙升榜」与「总量榜」，点击右侧即可下钻独立建镜"}
                  </p>
                </div>
              </div>
              <div className="w-full max-w-full min-w-0 sm:w-auto">
                <SegmentedControl
                  aria-label={isEn ? "Subtopic view" : "细分方向视图"}
                  size="sm"
                  variant="tray"
                  value={subtopicView}
                  onChange={setSubtopicView}
                  options={[
                    { value: "rising", label: isEn ? "Rising" : "飙升榜" },
                    { value: "top", label: isEn ? "Top Volume" : "总量榜" },
                    { value: "scatter", label: isEn ? "Quadrants" : "四象限图" },
                  ]}
                />
              </div>
            </div>

            {report.quadrantTopics.length === 0 ? (
              <EmptyState
                bare
                title={isEn ? "Limited subtopic sample" : "子方向样本偏少"}
                text={
                  isEn
                    ? "Try a broader venue pool or simpler query keywords to inspect subtopics."
                    : "当前检索词命中篇数较少，尝试放宽底座池或简化关键词。"
                }
              />
            ) : subtopicView === "scatter" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                      ↗ {isEn ? "Breakout" : "爆发风口"}
                    </span>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      ↖ {isEn ? "Emerging" : "早鸟萌芽"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                      ↘ {isEn ? "Mainstream" : "主流大盘"}
                    </span>
                    <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                      ↙ {isEn ? "Cooling" : "放缓"}
                    </span>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 12, right: 20, bottom: 12, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#262626" : "#e5e5e5"} />
                      <XAxis
                        type="number"
                        dataKey="shareOfPoolPct"
                        name={isEn ? "Pool Share" : "底座份额"}
                        unit="%"
                        tick={{ fontSize: 11, fill: isDark ? "#a3a3a3" : "#525252" }}
                      />
                      <YAxis
                        type="number"
                        dataKey="momentumLog2"
                        name={isEn ? "Momentum" : "动量"}
                        tick={{ fontSize: 11, fill: isDark ? "#a3a3a3" : "#525252" }}
                      />
                      <ZAxis type="number" dataKey="count" range={[80, 680]} name={isEn ? "Works" : "篇数"} />
                      <ReferenceLine x={medianShare} stroke={isDark ? "#525252" : "#94a3b8"} strokeDasharray="4 4" />
                      <ReferenceLine y={0} stroke="#0d9488" strokeWidth={1.2} />
                      <Tooltip
                        cursor={{ strokeDasharray: "3 3" }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const item = payload[0].payload as SubTopicQuadrantItem;
                          const qm = QUAD_META[item.quadrant];
                          const qLabel = QUADRANT_I18N[item.quadrant];
                          return (
                            <div className="max-w-xs rounded-xl border border-neutral-200 bg-white p-3 text-xs shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
                              <div className="font-semibold text-neutral-950 dark:text-neutral-50">{item.name}</div>
                              <div className="mt-1">
                                <Badge tone={qm.tone} dot>
                                  {isEn ? qLabel.en : qLabel.zh}
                                </Badge>
                              </div>
                              <div className="mt-2 space-y-0.5 font-mono-num text-neutral-600 dark:text-neutral-300">
                                <div>
                                  {isEn ? "Window Total:" : "统计期累计："} {formatInt(item.count)}{" "}
                                  {isEn ? "works" : "篇"}
                                </div>
                                <div>
                                  {isEn ? "Pool Share:" : "底座份额："} {item.shareOfPoolPct.toFixed(3)}%
                                </div>
                                <div>
                                  {isEn ? "Momentum:" : "份额动量："}
                                  {item.momentumLog2 >= 0 ? "+" : ""}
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
                            fillOpacity={0.85}
                          />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div ref={subtopicContainerRef} className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {subtopicRows.map((item, idx) => {
                  const qm = QUAD_META[item.quadrant] || QUAD_META.mainstream;
                  const qLabel = QUADRANT_I18N[item.quadrant] || QUADRANT_I18N.mainstream;
                  const momPos = item.momentumLog2 >= 0;
                  return (
                    <div
                      key={item.topicId}
                      data-flip-id={item.topicId}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs sm:gap-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono-num w-5 shrink-0 font-bold text-neutral-400 dark:text-neutral-500">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-neutral-900 dark:text-neutral-100">{item.name}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-400 dark:text-neutral-500">
                            <span
                              className={`rounded-full px-1.5 py-0 text-[10px] font-medium ${qm.pillClass}`}
                            >
                              {isEn ? qLabel.enShort : qLabel.zhShort}
                            </span>
                            <span className="font-mono-num">
                              {formatInt(item.count)} {isEn ? "works" : "篇"}
                            </span>
                            <span>·</span>
                            <span className="font-mono-num">
                              {item.priorSharePct.toFixed(2)}% → {item.recentSharePct.toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        <span
                          className={`font-mono-num rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            momPos
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                          }`}
                        >
                          {momPos ? "+" : ""}
                          {item.momentumLog2.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDrillTopic(item.name)}
                          className="inline-flex items-center gap-0.5 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 transition hover:border-teal-600/50 hover:bg-teal-50 hover:text-teal-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-teal-500/50 dark:hover:bg-teal-500/15 dark:hover:text-teal-300"
                        >
                          {isEn ? "Explore" : "探索"}
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 6 cols: Venue Affinity Horizontal Progress Leaderboard */}
        <Card className="border-neutral-200 bg-white lg:col-span-6 dark:border-neutral-800 dark:bg-neutral-950">
          <CardHeader
            icon={<Award className="h-4 w-4 text-amber-600" />}
            title={
              isEn
                ? `Venue Affinity Ranking (${localizedPool.shortName})`
                : `投稿选刊亲和度榜（${localizedPool.shortName}）`
            }
            description={
              isEn
                ? "Affinity = topic hits ÷ total venue output, eliminating conference size inflation"
                : "题材浓度 = 该刊命中篇数 ÷ 该刊同期总发文量，有效屏蔽大型会议扩招干扰"
            }
            action={
              <div className="w-full max-w-full min-w-0 sm:w-auto">
                <SegmentedControl
                  aria-label={isEn ? "Sort venues by" : "刊会排序指标"}
                  size="sm"
                  variant="tray"
                  value={venueSort}
                  onChange={setVenueSort}
                  options={[
                    { value: "affinity", label: isEn ? "Affinity %" : "题材浓度 %" },
                    { value: "impact", label: isEn ? "2Y-IF" : "影响因子" },
                    { value: "volume", label: isEn ? "Volume" : "绝对篇数" },
                  ]}
                />
              </div>
            }
          />
          <CardContent className="space-y-4">
            {sortedVenues.length === 0 ? (
              <EmptyState
                bare
                title={isEn ? "No venue breakdown available" : "暂无细分刊会分布"}
                text={
                  isEn
                    ? "Insufficient sample size across individual venues in this pool."
                    : "当前底座或检索词在细分刊源上样本不足。"
                }
              />
            ) : (
              <>
                <div ref={venueListRef} className="space-y-3">
                  {sortedVenues.slice(0, 8).map((v, idx) => {
                    const rawVal =
                      venueSort === "impact"
                        ? v.if2Yr ?? 0
                        : venueSort === "affinity"
                          ? v.affinityPct
                          : v.topicCount;
                    const barPct = Math.max(6, (rawVal / maxVenueVal) * 100);
                    return (
                      <div key={v.sourceId} data-flip-id={v.sourceId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden sm:gap-2">
                            <span
                              className={`font-mono-num inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${
                                idx === 0
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                  : idx === 1
                                    ? "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300"
                                    : idx === 2
                                      ? "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300"
                                      : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span className="min-w-0 truncate font-semibold text-neutral-950 sm:max-w-[240px] dark:text-neutral-100">
                              {v.abbr}
                            </span>
                            {v.if2Yr && v.if2Yr > 0 ? (
                              <span className="font-mono-num shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                                IF {v.if2Yr.toFixed(1)}
                              </span>
                            ) : null}
                            <span className="hidden min-w-0 truncate text-[11px] text-neutral-400 sm:inline dark:text-neutral-500">
                              {localizeDomainShort(v.domainShort, lang)} · {v.full}
                            </span>
                          </div>

                          <div className="font-mono-num flex shrink-0 items-center gap-1.5 whitespace-nowrap sm:gap-2">
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {v.topicCount}/{formatCompact(v.poolTotalCount)}
                              {isEn ? "" : " 篇"}
                            </span>
                            <span className="font-semibold text-teal-700 dark:text-teal-400">
                              {venueSort === "impact"
                                ? `IF ${(v.if2Yr ?? 0).toFixed(1)}`
                                : venueSort === "affinity"
                                  ? `${v.affinityPct.toFixed(2)}%`
                                  : isEn
                                    ? `${formatInt(v.topicCount)} works`
                                    : `${formatInt(v.topicCount)} 篇`}
                            </span>
                          </div>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: idx < 3 ? "#0d9488" : "#14b8a6",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {sortedVenues.length > 0 && (
                  <div className="border-t border-neutral-100 pt-2.5 text-right dark:border-neutral-800">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={showFullVenueTable}
                      icon={<Table2 className="h-3.5 w-3.5" />}
                      iconRight={
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-neutral-400 transition-transform duration-300 ease-out ${
                            showFullVenueTable ? "rotate-180 text-teal-600 dark:text-teal-400" : ""
                          }`}
                        />
                      }
                      onClick={() => setShowFullVenueTable((s) => !s)}
                    >
                      {showFullVenueTable
                        ? isEn
                          ? "Hide Full Venue Table"
                          : "收起完整刊会数据表"
                        : isEn
                          ? `Show All ${sortedVenues.length} Venues & 2Y Δpp`
                          : `展开全部 ${sortedVenues.length} 个刊会明细与近2年 Δpp`}
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </section>

      <AnimatedCollapse open={showFullVenueTable && venueTableRows.length > 0}>
        {venueTableRows.length > 0 && (
          <DataTable
            title={isEn ? "Full Venue Affinity & Volume Ledger" : "刊会亲和度与扩缩招完整明细表"}
            icon={<Award className="h-4 w-4 text-amber-600" />}
            columns={venueTableCols}
            rows={venueTableRows}
            tagTones={venueTagTones}
            editable={false}
          />
        )}
      </AnimatedCollapse>

      {/* BLOCK 3: 2-Column Split — Methods & Benchmarks × Funnel & Annual Ledger */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="border-neutral-200 bg-white lg:col-span-6 dark:border-neutral-800 dark:bg-neutral-950">
          <CardHeader
            icon={<Cpu className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
            title={isEn ? "Top Methodologies & Evaluation Benchmarks" : "高频方法范式与评测基准雷达"}
            description={
              isEn
                ? `Extracted from ${report.audit.sampledDocsCount} sampled abstracts; click any method to recompute overlay share`
                : `基于采样 ${report.audit.sampledDocsCount} 篇代表作摘要抽取；点击方法可叠加到检索式重算精确比例`
            }
          />
          <CardContent className="space-y-5">
            {report.methodPenetration.length === 0 ? (
              <div className="rounded-xl bg-neutral-50 p-4 text-xs text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                {isEn
                  ? 'No preset method terms matched in sampled abstracts. Add a custom overlay via "Overlay & Exclude" above.'
                  : "摘要内未命中预设方法词，可在顶部「交叉与排除」自定义任意第二交叉词。"}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                  {isEn
                    ? "Method Co-occurrence (Click to Apply Overlay)"
                    : "交叉方法共现（点击即可叠加重算）"}
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {report.methodPenetration.slice(0, 6).map((m) => (
                    <div
                      key={m.key}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span className="truncate font-medium text-neutral-900 dark:text-neutral-100">{m.label}</span>
                        <span className="font-mono-num shrink-0 whitespace-nowrap text-[11px] text-indigo-600 dark:text-indigo-400">
                          {m.count} {isEn ? "works" : "篇"} ({m.shareOfHitsPct}%)
                        </span>
                      </div>
                      <div className="shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onApplyOverlayMethod(m.key)}
                        >
                          {isEn ? "Apply Overlay" : "叠加重算"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
              <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                <Database className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                <span>
                  {isEn ? "Detected Public Benchmarks" : "常用公开评测基准 (Benchmarks)"}
                </span>
              </div>
              {report.extractedBenchmarks.length === 0 ? (
                <div className="text-xs text-neutral-400 dark:text-neutral-500">
                  {isEn
                    ? "No standard benchmark acronyms detected in sampled abstracts"
                    : "当前采样摘要内未检测到常见 Benchmark 缩写"}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {report.extractedBenchmarks.slice(0, 10).map((b) => (
                    <div
                      key={b.key}
                      title={b.sampleTitles?.[0] || b.label}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">{b.label}</span>
                      <span className="font-mono-num text-[11px] text-teal-700 dark:text-teal-400">
                        {b.count} {isEn ? "works" : "篇"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 bg-white lg:col-span-6 dark:border-neutral-800 dark:bg-neutral-950">
          <CardHeader
            icon={<Layers className="h-4 w-4 text-teal-700 dark:text-teal-400" />}
            title={
              isEn
                ? `Multi-Stage Funnel & Period Ledger (${timeline.rangeLabelWithStar} · ${timeline.granularityLabelEn})`
                : `多级漏斗与分期账本（${timeline.rangeLabelWithStar} · ${timeline.granularityLabelZh}）`
            }
            description={
              isEn
                ? "Converging from full pool baseline to topic hits & method overlay across selected buckets"
                : "从底座全集逐层收敛至研究方向及方法交叉，按当前时间粒度统计"
            }
          />
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {report.funnel.map((layer, idx) => {
                const layerName = localizeFunnelLayerLabel(layer, report, lang);
                const tLayer =
                  idx === 0 ? timeline.pool : idx === 1 ? timeline.main : timeline.overlay;
                const layerTotal = tLayer?.totalCount ?? layer.totalCountByWindow[windowKey];
                const shareOfPool = tLayer?.shareOfPoolPct ?? layer.shareOfPoolPctByWindow[windowKey];
                const shareOfParent =
                  tLayer?.shareOfParentPct ?? layer.shareOfParentPctByWindow[windowKey];
                return (
                  <div
                    key={layer.id}
                    className="rounded-xl border border-neutral-200/80 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <div
                      className="truncate text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
                      title={layerName}
                    >
                      L{idx + 1} · {layerName}
                    </div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-neutral-950 dark:text-white">
                      {formatCompact(layerTotal)}
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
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
                                    idx === 1 ? shareOfPool * 6 : shareOfParent
                                  )
                                )}%`,
                          backgroundColor: idx === 0 ? "#94a3b8" : idx === 1 ? "#0d9488" : "#4f46e5",
                        }}
                      />
                    </div>
                    <div className="font-mono-num mt-1 text-[10.5px] text-neutral-500 dark:text-neutral-400">
                      {idx === 0
                        ? isEn
                          ? "Pool Baseline"
                          : "全集分母"
                        : idx === 1
                          ? `${isEn ? "Pool Share" : "占底座"} ${formatShareRate(shareOfPool, perMillionScale(shareOfPool), isEn)}`
                          : `${isEn ? "Overlay" : "渗透"} ${formatShareRate(shareOfParent, perMillionScale(shareOfParent), isEn)}`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="max-h-80 overflow-auto rounded-xl border border-neutral-200/80 dark:border-neutral-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-neutral-50 text-[11px] text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">
                      {timeline.config.granularity === "month"
                        ? isEn
                          ? "Month"
                          : "月份"
                        : timeline.config.bucketSize > 1
                          ? isEn
                            ? "Period"
                            : "时段"
                          : isEn
                            ? "Year"
                            : "年份"}
                    </th>
                    <th className="px-3 py-2 font-medium text-right">
                      {isEn ? "Pool Total" : "底座总盘"}
                    </th>
                    <th className="px-3 py-2 font-medium text-right">
                      {isEn ? "Topic Hits" : "方向命中"}
                    </th>
                    <th className="px-3 py-2 font-medium text-right">
                      {rateLabel}
                    </th>
                    {ll.enabled && (
                      <th className="px-3 py-2 font-medium text-right">
                        {isEn ? ppLabelEn : `${ppLabelZh} 同步`}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 font-mono-num dark:divide-neutral-800">
                  {timeline.buckets.map((b, idx) => (
                    <tr
                      key={b.key}
                      className={b.isPartial ? "bg-neutral-50 dark:bg-neutral-900/60" : ""}
                    >
                      <td
                        className="px-3 py-2 font-sans font-medium text-neutral-800 dark:text-neutral-200"
                        title={isEn ? b.tooltipLabelEn : b.tooltipLabelZh}
                      >
                        {b.isPartial
                          ? isEn
                            ? `${b.label} (${timeline.config.granularity === "month" ? "MTD" : "YTD"})`
                            : `${b.label} 在途`
                          : timeline.config.granularity === "year" &&
                              timeline.config.bucketSize === 1 &&
                              !isEn
                            ? `${b.label} 年`
                            : b.label}
                      </td>
                      <td className="px-3 py-2 text-right text-neutral-500 dark:text-neutral-400">
                        {formatInt(timeline.pool.counts[idx] || 0)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-neutral-950 dark:text-neutral-50">
                        {formatInt(timeline.main.counts[idx] || 0)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-teal-700 dark:text-teal-400">
                        {formatShareRate(timeline.main.sharesPct[idx] || 0, tiny, isEn)}
                      </td>
                      {ll.enabled && (
                        <td className="px-3 py-2 text-right text-rose-600 dark:text-rose-400">
                          {formatInt(timeline.arxiv.counts[idx] || 0)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* BLOCK 4: Evidence Papers & White-Box Audit Drawer */}
      <section id="section-papers">
        <Card className="border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
          <CardHeader
            icon={<ShieldCheck className="h-4 w-4 text-emerald-600" />}
            title={isEn ? "Representative Papers & White-Box Audit" : "实证代表作与白盒口径审计"}
            description={
              isEn
                ? "Inspect the exact OpenAlex query filter and discipline purity, add exclusions, or export CSV"
                : "公开底层 OpenAlex 检索语句与主学科纯度检验，支持排除歧义词并导出 CSV"
            }
            action={
              <div className="flex w-full max-w-full min-w-0 flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
                <div className="w-full max-w-full min-w-0 sm:w-auto">
                  <SegmentedControl
                    aria-label={isEn ? "Papers & audit tabs" : "论文与审计视图"}
                    variant="tray"
                    size="sm"
                    value={evidenceView}
                    onChange={setEvidenceView}
                    options={[
                      {
                        value: "impactRank",
                        label: isEn ? "Impact Rank" : "加权影响力榜",
                        count: dedupAllPapers.length,
                      },
                      {
                        value: "topCited",
                        label: isEn ? "Top Cited" : "高引基石",
                        count: report.topCitedPapers.length,
                      },
                      {
                        value: "latest",
                        label: isEn ? "Latest" : "最新前沿",
                        count: report.latestPapers.length,
                      },
                      { value: "audit", label: isEn ? "White-Box Audit" : "白盒口径审计" },
                    ]}
                  />
                </div>
                {evidenceView !== "audit" && (
                  <div className="shrink-0">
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
                      {isEn ? "Export CSV" : "导出 CSV"}
                    </Button>
                  </div>
                )}
              </div>
            }
          />
          <CardContent>
            <div className="mb-4">
              <TopicEvidence report={report} samples={dedupAllPapers} onFind={onFindPapers} />
            </div>
            {evidenceView === "audit" ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <CompactBreakdown
                    title={
                      isEn
                        ? `Primary Field Purity ${report.audit.primaryDomainPurityPct.toFixed(1)}%`
                        : `主学科纯度 ${report.audit.primaryDomainPurityPct.toFixed(1)}%`
                    }
                    items={report.audit.topPrimaryDomains.map((d) => ({
                      id: d.name,
                      label: d.name,
                      value: d.count,
                    }))}
                    format={(n) => (isEn ? `${Math.round(n)} works` : `${Math.round(n)} 篇`)}
                    totalLabel={
                      isEn
                        ? `Sampled ${report.audit.sampledDocsCount} representative works`
                        : `已抽样 ${report.audit.sampledDocsCount} 篇代表作`
                    }
                  />
                </div>

                <div className="space-y-4 lg:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      {isEn ? "Compiled OpenAlex Filter Expression" : "编译后的 OpenAlex 过滤表达式"}
                    </span>
                    <Badge
                      tone={report.audit.primaryDomainPurityPct >= 70 ? "success" : "warning"}
                      dot
                    >
                      {report.audit.primaryDomainPurityPct >= 70
                        ? isEn
                          ? "Focused"
                          : "口径聚焦"
                        : isEn
                          ? "Check Exclusions"
                          : "建议核对排除词"}
                    </Badge>
                  </div>

                  <CodeBlock
                    filename="openalex-filter.txt"
                    wrap
                    copyLabel={isEn ? "Copy query" : "复制检索式"}
                    copiedLabel={isEn ? "Copied" : "已复制"}
                    code={report.audit.compiledOpenAlexFilter}
                  />

                  <div className="border-t border-neutral-100 pt-3 dark:border-neutral-800">
                    <div className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      {report.audit.suggestedExclusions.length > 0
                        ? isEn
                          ? "Potential cross-field homonyms detected — click to exclude & recompute:"
                          : "检测到跨学科潜在歧义词，点击一键排除并重算："
                        : isEn
                          ? 'No high-risk homonyms detected. Add manual exclusions under "Overlay & Exclude" above.'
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
                          title={localizeExclusionReason(ex.term, ex.reason, lang)}
                        >
                          {isEn ? `Exclude -${ex.term}` : `排除 -${ex.term}`}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
                    <div className="w-full sm:w-72">
                      <TextField
                        aria-label={isEn ? "Filter papers" : "筛选文献"}
                        size="sm"
                        type="search"
                        prefix={<Search className="h-3.5 w-3.5 text-neutral-400" />}
                        clearable
                        value={paperFilter}
                        onClear={() => setPaperFilter("")}
                        onChange={(e) => setPaperFilter(e.target.value)}
                        placeholder={isEn ? "Filter by title, venue, or topic..." : "筛选标题、刊会或主题..."}
                      />
                    </div>
                    <div className="flex w-full max-w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                      {evidenceView === "impactRank" && (
                        <div className="w-full max-w-full min-w-0 sm:w-auto">
                          <SegmentedControl
                            aria-label={isEn ? "Paper impact weight preset" : "论文权重方案"}
                            variant="buttons"
                            size="sm"
                            value={paperWeightPreset}
                            onChange={(v) => setPaperWeightPreset(v as ImpactWeightPreset)}
                            options={IMPACT_PRESET_ORDER.map((id) => ({
                              value: id,
                              label: isEn
                                ? IMPACT_WEIGHT_PRESETS[id].shortEn
                                : IMPACT_WEIGHT_PRESETS[id].shortZh,
                            }))}
                          />
                        </div>
                      )}
                      {report.query.overlayMethodId && (
                        <Switch
                          size="sm"
                          label={isEn ? "Method overlay matches only" : "仅看交叉命中方法"}
                          checked={onlyOverlay}
                          onChange={(e) => setOnlyOverlay(e.target.checked)}
                        />
                      )}
                    </div>
                  </div>

                  {paperDomainOptions.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                        {isEn ? "Domain:" : "领域筛选："}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPaperDomainFilter("all")}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          paperDomainFilter === "all"
                            ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                            : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                        }`}
                      >
                        {isEn ? `All (${dedupAllPapers.length})` : `全部 (${dedupAllPapers.length})`}
                      </button>
                      {paperDomainOptions.map(([domId, cnt]) => {
                        const dSpec = resolveDomainSpec(domId);
                        const active = paperDomainFilter === domId;
                        return (
                          <button
                            key={domId}
                            type="button"
                            onClick={() => setPaperDomainFilter(domId)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                                : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${dSpec.barClass}`} />
                            <span>{isEn ? dSpec.shortEn : dSpec.shortZh}</span>
                            <span className="font-mono text-[10px] opacity-75">{cnt}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {filteredPapers.length === 0 ? (
                  <EmptyState
                    bare
                    title={isEn ? "No matching papers" : "无匹配文献"}
                    text={
                      isEn
                        ? "Clear your filter text or turn off the overlay filter to see all papers."
                        : "清空筛选词或关闭方法过滤后可查看全部代表作。"
                    }
                  />
                ) : (
                  <div ref={papersListRef} className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {filteredPapers.map((p) => {
                      const liveScored = scorePaperWithPreset(
                        p,
                        paperWeightPreset,
                        fallbackMeanIf,
                        fallbackMeanH
                      );
                      const domSpec = resolveDomainSpec(p.classifiedDomain);
                      return (
                        <article
                          key={p.id}
                          data-flip-id={p.id}
                          className="py-3.5 first:pt-1 last:pb-1"
                        >
                          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono-num rounded bg-neutral-900 px-1.5 py-0.5 text-[10.5px] font-semibold text-white dark:bg-white dark:text-neutral-950">
                                  {isEn
                                    ? `Weight ${liveScored.impactWeight.toFixed(1)}×`
                                    : `权重 ${liveScored.impactWeight.toFixed(1)}×`}
                                  {" · "}
                                  {liveScored.impactScore.toFixed(1)}
                                </span>
                                <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                                  {p.venueAbbr} · {p.year}
                                </span>
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10.5px] font-medium ${domSpec.pillClass}`}
                                >
                                  {isEn ? domSpec.shortEn : domSpec.shortZh}
                                </span>
                                {p.venueIf2Yr && p.venueIf2Yr > 0 ? (
                                  <span className="font-mono-num rounded bg-neutral-100 px-1.5 py-0.5 text-[10.5px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                                    2Y-IF {p.venueIf2Yr.toFixed(1)}
                                  </span>
                                ) : null}
                                <span className="font-mono-num rounded bg-neutral-100 px-1.5 py-0.5 text-[10.5px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                                  FWCI {p.fwci == null ? "—" : p.fwci.toFixed(1)}
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-[11px]">
                                  {p.publicationType && publicationType(p.publicationType, isEn)}
                                  <StatusChip status={p.status} notices={p.notices}/>
                                </span>
                                {p.isTop1Pct ? (
                                  <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                                    Top 1%
                                  </span>
                                ) : p.isTop10Pct ? (
                                  <span className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10.5px] font-medium text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                                    Top 10%
                                  </span>
                                ) : null}
                                <span className="max-w-full truncate rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                                  {p.primaryTopicName}
                                </span>
                                {p.isOverlayMatched && (
                                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10.5px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                    {isEn ? "Method Overlay Match" : "交叉方法命中"}
                                  </span>
                                )}
                              </div>
                              <h4 className="text-[14px] font-semibold leading-snug text-neutral-950 dark:text-neutral-50">
                                {p.title}
                              </h4>
                            </div>

                            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-neutral-100 pt-2 sm:justify-end sm:border-0 sm:pt-0 dark:border-neutral-800/80">
                              <span className="font-mono-num text-xs text-neutral-500 dark:text-neutral-400">
                                {isEn ? `Cited ${formatInt(p.citations)}` : `被引 ${formatInt(p.citations)}`}{" "}
                                <span className="text-[10.5px] text-neutral-400 dark:text-neutral-500">
                                  ({liveScored.citesPerYear.toFixed(1)}/yr)
                                </span>
                              </span>
                              <a
                                href={p.doiUrl || p.openAlexUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 transition hover:border-teal-600/40 hover:bg-teal-50 hover:text-teal-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-teal-500/40 dark:hover:bg-teal-500/15 dark:hover:text-teal-300"
                              >
                                {isEn ? "Paper" : "原文"} <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                          {p.abstractSnippet && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                              {p.abstractSnippet}
                            </p>
                          )}
                        </article>
                      );
                    })}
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
