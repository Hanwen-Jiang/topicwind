import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Compass, Search, SlidersHorizontal, Sparkles, Wind, X } from "lucide-react";
import { AnimatedCollapse } from "@/components/ui/animated-collapse";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_END_YEAR,
  DEFAULT_START_YEAR,
  normalizeTimeAxisConfig,
} from "../../shared/timeAxis";
import { useI18n } from "../../i18n/context";
import { localizePoolShortName } from "../../i18n/poolShortNames";
import type {
  AnyAcademicDomainId,
  DomainClassificationResult,
  LensQuerySpec,
  TimeAxisConfig,
  VenuePoolMeta,
} from "../../types/lens";

const LazyPoolSelectorCombobox = lazy(() => import("./PoolSelectorCombobox"));

const LazyLensAdvancedFiltersPanel = lazy(() => import("./LensAdvancedFiltersPanel"));

const prefetchCombobox = () => {
  void import("./PoolSelectorCombobox");
};

const prefetchAdvancedFilters = () => {
  void import("./LensAdvancedFiltersPanel");
};

interface ThreeSlotLensBarProps {
  variant?: "hero" | "explore";
  pools: VenuePoolMeta[];
  spec: LensQuerySpec;
  loading: boolean;
  onRunQuery: (nextSpec: LensQuerySpec) => void;
  onSelectPack?: (packId: string) => void;
  onBackToGallery?: () => void;
  onEnsurePools?: () => void;
  initialSearchDraft?: string;
  autoFocusSearch?: boolean;
  initialOpenPool?: boolean;
  initialOpenFilters?: boolean;
}

interface SuggestItem {
  id: string;
  displayName: string;
  worksCount: number;
}

interface LiveDomainState {
  classification: DomainClassificationResult;
  roman: string;
  labelEn: string;
  labelZh: string;
  citedHalfLifeYears: number;
  primaryDomain: AnyAcademicDomainId;
  routedPreprintLabel: string;
}

const QUICK_TRY_EXAMPLES = [
  { packId: "math-formal-verification", labelZh: "I · Lean 4 形式证明", labelEn: "I · Lean 4 Formal Proofs" },
  { packId: "llm-reasoning-rl", labelZh: "II · 大模型推理 RL", labelEn: "II · LLM Reasoning · RL" },
  { packId: "earth-climate-tipping", labelZh: "III · 气候临界与碳捕集", labelEn: "III · Climate Tipping & DAC" },
  { packId: "eng-chiplet-3dic", labelZh: "IV · 芯粒与 CFET 半导体", labelEn: "IV · Chiplet & CFET IC" },
  { packId: "life-gene-editing", labelZh: "V · CRISPR 基因编辑", labelEn: "V · CRISPR Gene Editing" },
  { packId: "bci-neural-decoding", labelZh: "VI · 脑机接口神经解码", labelEn: "VI · BCI & Neural Decoding" },
  { packId: "law-ai-governance", labelZh: "VII · AI 监管与反垄断法", labelEn: "VII · AI Governance & Law" },
  { packId: "hum-digital-heritage", labelZh: "VIII · 数字人文计算", labelEn: "VIII · Digital Humanities" },
];

export function ThreeSlotLensBar({
  variant = "hero",
  pools,
  spec,
  loading,
  onRunQuery,
  onSelectPack,
  onBackToGallery,
  onEnsurePools,
  initialSearchDraft,
  autoFocusSearch,
  initialOpenPool,
  initialOpenFilters,
}: ThreeSlotLensBarProps) {
  const { lang, isEn } = useI18n();
  const isHero = variant === "hero";
  const [poolId, setPoolId] = useState(spec.poolId);
  const [topicQuery, setTopicQuery] = useState(() =>
    isHero ? initialSearchDraft || "" : spec.topicQuery
  );
  const [excludeTerms, setExcludeTerms] = useState<string[]>(() =>
    isHero ? [] : spec.excludeTerms
  );
  const [overlayMethodId, setOverlayMethodId] = useState(() =>
    isHero ? "" : spec.overlayMethodId || ""
  );
  const [customOverlayQuery, setCustomOverlayQuery] = useState(
    spec.overlayMethodId === "custom" ? spec.overlayQuery || "" : ""
  );
  const [includeArxiv, setIncludeArxiv] = useState(spec.includeArxiv);
  const [preprintServer, setPreprintServer] = useState(
    spec.preprintServer ?? "auto"
  );
  const [timeCfg, setTimeCfg] = useState<TimeAxisConfig>(() =>
    normalizeTimeAxisConfig(spec, spec.windowKey)
  );
  const [expanded, setExpanded] = useState(() => Boolean(isHero && initialOpenFilters));
  const [everExpanded, setEverExpanded] = useState(() =>
    Boolean(isHero && initialOpenFilters)
  );
  const [comboboxActivated, setComboboxActivated] = useState(() =>
    Boolean(isHero && initialOpenPool)
  );

  const [suggestions, setSuggestions] = useState<SuggestItem[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [liveDomainState, setLiveDomainState] = useState<LiveDomainState | null>(null);

  const heroInputRef = useRef<HTMLInputElement | null>(null);
  const didInitSyncRef = useRef(false);
  const everLiveDomainRef = useRef(false);
  if (liveDomainState) {
    everLiveDomainRef.current = true;
  }

  useEffect(() => {
    if (isHero && autoFocusSearch) {
      const raf = requestAnimationFrame(() => {
        const el = heroInputRef.current;
        if (el) {
          el.focus();
          const len = el.value.length;
          el.setSelectionRange(len, len);
        }
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isHero, autoFocusSearch]);

  useEffect(() => {
    if (!didInitSyncRef.current) {
      didInitSyncRef.current = true;
      return;
    }
    setPoolId(spec.poolId);
    if (!isHero) {
      setTopicQuery(spec.topicQuery);
      setExcludeTerms(spec.excludeTerms);
      setOverlayMethodId(spec.overlayMethodId || "");
      if (spec.overlayMethodId === "custom") {
        setCustomOverlayQuery(spec.overlayQuery || "");
      }
    } else {
      setTopicQuery("");
      setExcludeTerms([]);
      setOverlayMethodId("");
    }
    setIncludeArxiv(spec.includeArxiv);
    setPreprintServer(spec.preprintServer ?? "auto");
    setTimeCfg(normalizeTimeAxisConfig(spec, spec.windowKey));
  }, [spec, isHero]);

  useEffect(() => {
    const trimmed = topicQuery.trim();
    if (!showSuggest || trimmed.length < 3 || trimmed.includes(" OR ") || trimmed.includes('"')) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const resp = await fetch(`/api/suggest?q=${encodeURIComponent(trimmed)}`);
        if (resp.ok) {
          const data = (await resp.json()) as { results?: SuggestItem[] };
          setSuggestions(data.results || []);
        }
      } catch {
        // Ignore offline suggest failures
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [topicQuery, showSuggest]);

  useEffect(() => {
    const q = topicQuery.trim();
    if (q.length < 3) {
      setLiveDomainState(null);
      return;
    }
    let cancelled = false;
    void Promise.all([
      import("../../shared/domainClassifier"),
      import("../../shared/realmsPreprints"),
    ]).then(([dc, rp]) => {
      if (cancelled) return;
      const classification = dc.classifyAcademicDomain({ text: q });
      const dSpec = dc.resolveDomainSpec(classification.primaryDomain);
      const routedId = rp.resolvePoolPreprintServer(
        poolId,
        classification.primaryDomain,
        preprintServer
      );
      setLiveDomainState({
        classification,
        roman: dSpec.roman,
        labelEn: dSpec.labelEn,
        labelZh: dSpec.labelZh,
        citedHalfLifeYears: dSpec.citedHalfLifeYears,
        primaryDomain: classification.primaryDomain,
        routedPreprintLabel: rp.PREPRINT_SERVERS[routedId].label,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [topicQuery, poolId, preprintServer]);

  const isCustomTime =
    timeCfg.granularity !== "year" ||
    timeCfg.bucketSize !== 1 ||
    timeCfg.startYear !== DEFAULT_START_YEAR ||
    timeCfg.endYear !== DEFAULT_END_YEAR;

  const activeAdvancedCount =
    (overlayMethodId ? 1 : 0) +
    (excludeTerms.length > 0 ? 1 : 0) +
    (includeArxiv ? 1 : 0) +
    (isCustomTime ? 1 : 0);

  const rawSelectedPool = pools.find((p) => p.id === poolId);
  const selectedPoolLabel = localizePoolShortName(
    poolId,
    rawSelectedPool?.shortName || (poolId === "cns-flagship" ? "CNS 综合顶刊" : poolId),
    lang
  );

  const renderPoolSelector = (selectorVariant: "hero" | "explore") => {
    const handlePrefetchCombobox = () => {
      prefetchCombobox();
      onEnsurePools?.();
    };
    const fallbackButton = (
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={false}
        aria-label={
          isEn
            ? `${selectedPoolLabel} — ${selectorVariant === "hero" ? "Select venue pool or field" : "Venue pool / discipline"}`
            : `${selectedPoolLabel} — ${selectorVariant === "hero" ? "选择刊会或学科底座" : "底座刊会 / 学科域"}`
        }
        onPointerEnter={handlePrefetchCombobox}
        onFocus={handlePrefetchCombobox}
        onClick={() => {
          handlePrefetchCombobox();
          setComboboxActivated(true);
        }}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-[10px] border border-neutral-200/90 bg-white px-3 text-left text-[13px] font-medium text-neutral-900 shadow-2xs transition hover:border-neutral-300 focus-visible:outline-2 focus-visible:outline-teal-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-neutral-700 cursor-pointer"
      >
        <span className="truncate">{selectedPoolLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-neutral-500 dark:text-neutral-400" />
      </button>
    );

    if (!comboboxActivated || pools.length === 0) {
      return fallbackButton;
    }

    return (
      <Suspense fallback={fallbackButton}>
        <LazyPoolSelectorCombobox
          selectorVariant={selectorVariant}
          pools={pools}
          poolId={poolId}
          onSelectPool={setPoolId}
        />
      </Suspense>
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicQuery.trim()) return;
    setShowSuggest(false);
    let overlayQueryVal =
      overlayMethodId === "custom" ? customOverlayQuery.trim() || undefined : undefined;
    if (overlayMethodId && overlayMethodId !== "custom") {
      const { METHOD_OVERLAY_PRESETS } = await import("../../shared/analytics");
      overlayQueryVal = METHOD_OVERLAY_PRESETS.find((m) => m.id === overlayMethodId)?.query;
    }
    onRunQuery({
      poolId,
      topicQuery: topicQuery.trim(),
      topicLabel: topicQuery.replace(/[()"]/g, "").trim().slice(0, 36),
      excludeTerms,
      overlayMethodId: overlayMethodId || undefined,
      overlayQuery: overlayQueryVal,
      includeArxiv,
      preprintServer,
      windowKey:
        timeCfg.startYear === 2021 && timeCfg.endYear === 2025 ? "2021-2025" : "2022-2026",
      granularity: timeCfg.granularity,
      bucketSize: timeCfg.bucketSize,
      startYear: timeCfg.startYear,
      endYear: timeCfg.endYear,
      startMonth: timeCfg.startMonth,
      endMonth: timeCfg.endMonth,
    });
  };

  if (isHero) {
    return (
      <div className="relative z-30 mx-auto w-full max-w-4xl space-y-3.5">
        <div className="relative z-30 rounded-2xl border border-neutral-200/95 bg-white p-2 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.12)] dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-[0_18px_42px_-16px_rgba(0,0,0,0.75)]">
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-0">
              <div className="relative z-30 w-full md:w-64 md:shrink-0 md:border-r md:border-neutral-200 md:pr-2 dark:md:border-neutral-800">
                {renderPoolSelector("hero")}
              </div>

              <div className="relative z-20 min-w-0 flex-1 md:px-2">
                <div className="flex h-9 w-full items-center rounded-[10px] border border-neutral-200/90 bg-white px-2.5 shadow-2xs transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20 dark:border-neutral-800 dark:bg-neutral-900 dark:focus-within:border-teal-500">
                  <Search className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  <input
                    ref={heroInputRef}
                    aria-label={isEn ? "Enter English research topic query" : "输入研究方向英文关键词"}
                    type="search"
                    dir="auto"
                    value={topicQuery}
                    onFocus={() => setShowSuggest(true)}
                    onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape" && topicQuery) {
                        e.preventDefault();
                        setTopicQuery("");
                      }
                    }}
                    onChange={(e) => {
                      setTopicQuery(e.target.value);
                      setShowSuggest(true);
                    }}
                    placeholder={
                      isEn
                        ? 'Search any topic, e.g. Embodied AI, "spatial transcriptomics", Perovskite...'
                        : '输入任意研究方向，如 Embodied AI、"spatial transcriptomics"、Perovskite...'
                    }
                    className="min-w-0 flex-1 bg-transparent px-2 text-[13px] text-neutral-950 placeholder:text-neutral-500 focus:outline-none dark:text-neutral-50 dark:placeholder:text-neutral-400 [&::-webkit-search-cancel-button]:hidden"
                  />
                  {topicQuery.length > 0 && (
                    <button
                      type="button"
                      aria-label={isEn ? "Clear search" : "清空检索词"}
                      onClick={() => setTopicQuery("")}
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
            {showSuggest && suggestions.length > 0 && (
              <div className="tw-popover-enter absolute left-0 right-0 top-full z-50 mt-2 max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 text-left shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                <div className="px-2.5 py-1 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  {isEn
                    ? "OpenAlex Topic Suggestions (click to fill)"
                    : "OpenAlex 权威主题联想（点击填入）"}
                </div>
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => {
                      setTopicQuery(`"${s.displayName}"`);
                      setShowSuggest(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-teal-50 dark:hover:bg-teal-500/15"
                  >
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">{s.displayName}</span>
                    <span className="font-mono-num text-[11px] text-neutral-600 dark:text-neutral-400">
                      {s.worksCount.toLocaleString("en-US")} {isEn ? "works" : "篇"}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end md:pl-1">
            <Button
              type="button"
              variant={expanded ? "secondary" : "ghost"}
              size="md"
              aria-expanded={expanded}
              icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              iconRight={
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ease-out ${
                    expanded ? "rotate-180 text-teal-600 dark:text-teal-400" : "text-neutral-500"
                  }`}
                />
              }
              onPointerEnter={prefetchAdvancedFilters}
              onFocus={prefetchAdvancedFilters}
              onClick={() =>
                setExpanded((v) => {
                  const next = !v;
                  if (next) setEverExpanded(true);
                  return next;
                })
              }
              title={isEn ? "Advanced: method overlay & exclusions" : "高级筛选：交叉方法与排除词"}
            >
              <span className="text-xs">{isEn ? "Filters" : "筛选"}</span>
              {activeAdvancedCount > 0 && (
                <Badge tone="info" count={activeAdvancedCount} size="sm" />
              )}
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="flex-1 sm:flex-none"
              loading={loading}
              disabled={!topicQuery.trim()}
              icon={<Wind className="h-3.5 w-3.5" />}
            >
              {isEn ? "Explore" : "探索趋势"}
            </Button>
          </div>
        </div>

        {(expanded || everExpanded) && (
          <AnimatedCollapse open={expanded} keepMounted={everExpanded}>
            <Suspense fallback={null}>
              <LazyLensAdvancedFiltersPanel
                variant="hero"
                isEn={isEn}
                poolId={poolId}
                primaryDomain={liveDomainState?.primaryDomain}
                overlayMethodId={overlayMethodId}
                onChangeOverlayMethodId={setOverlayMethodId}
                customOverlayQuery={customOverlayQuery}
                onChangeCustomOverlayQuery={setCustomOverlayQuery}
                excludeTerms={excludeTerms}
                onChangeExcludeTerms={setExcludeTerms}
                includeArxiv={includeArxiv}
                onChangeIncludeArxiv={setIncludeArxiv}
                preprintServer={preprintServer}
                onChangePreprintServer={setPreprintServer}
                timeCfg={timeCfg}
                onChangeTimeCfg={setTimeCfg}
                loading={loading}
              />
            </Suspense>
          </AnimatedCollapse>
        )}
      </form>
    </div>

    {(Boolean(liveDomainState) || everLiveDomainRef.current) && (
      <AnimatedCollapse open={Boolean(liveDomainState)}>
        {liveDomainState && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
              <Sparkles className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="text-neutral-500 dark:text-neutral-400">
                {isEn ? "Predicted Domain:" : "识别总域："}
              </span>
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                {liveDomainState.roman} · {isEn ? liveDomainState.labelEn : liveDomainState.labelZh}
              </span>
              <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                ({Math.round(liveDomainState.classification.confidence * 100)}%)
              </span>
              <span className="font-mono text-[10.5px] text-amber-700 dark:text-amber-300">
                H={liveDomainState.citedHalfLifeYears.toFixed(1)}y · {liveDomainState.routedPreprintLabel}
              </span>
            </span>
            {liveDomainState.classification.recommendedPoolId !== poolId && (
              <button
                type="button"
                onClick={() => setPoolId(liveDomainState.classification.recommendedPoolId)}
                className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800 hover:bg-teal-100 transition-colors cursor-pointer dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
              >
                {isEn
                  ? `Use Recommended Pool: ${localizePoolShortName(
                      liveDomainState.classification.recommendedPoolId,
                      liveDomainState.classification.recommendedPoolId,
                      lang
                    )}`
                  : `切换推荐池：${localizePoolShortName(
                      liveDomainState.classification.recommendedPoolId,
                      pools.find((p) => p.id === liveDomainState.classification.recommendedPoolId)?.shortName ||
                        liveDomainState.classification.recommendedPoolId,
                      lang
                    )}`}
              </button>
            )}
          </div>
        )}
      </AnimatedCollapse>
    )}

        {onSelectPack && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
            <span className="text-neutral-500 dark:text-neutral-400">{isEn ? "Trending:" : "热门风向："}</span>
            {QUICK_TRY_EXAMPLES.map((item) => (
              <button
                key={item.packId}
                type="button"
                onClick={() => onSelectPack(item.packId)}
                className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 transition hover:border-teal-600/40 hover:bg-teal-50/60 hover:text-teal-800 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:border-teal-500/40 dark:hover:bg-teal-500/15 dark:hover:text-teal-300"
              >
                {isEn ? item.labelEn : item.labelZh}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative z-30 mb-5 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative z-30 flex min-w-0 items-center gap-2">
            {onBackToGallery && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={<ArrowLeft className="h-3.5 w-3.5" />}
                onClick={onBackToGallery}
              >
                {isEn ? "Trends" : "广场"}
              </Button>
            )}
            <div className="min-w-0 flex-1 lg:w-60 lg:flex-none">
              {renderPoolSelector("explore")}
            </div>
          </div>

          <div className="relative z-20 min-w-0 flex-1">
            <div className="flex h-8 w-full items-center rounded-[10px] border border-neutral-200/90 bg-white px-2.5 shadow-2xs transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20 dark:border-neutral-800 dark:bg-neutral-900 dark:focus-within:border-teal-500">
              <Compass className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <input
                aria-label={isEn ? "Research topic boolean query" : "研究方向布尔检索式"}
                type="search"
                dir="auto"
                value={topicQuery}
                onFocus={() => setShowSuggest(true)}
                onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && topicQuery) {
                    e.preventDefault();
                    setTopicQuery("");
                  }
                }}
                onChange={(e) => {
                  setTopicQuery(e.target.value);
                  setShowSuggest(true);
                }}
                placeholder={
                  isEn
                    ? "Modify or enter a new English research topic query..."
                    : "修改或输入新的研究方向英文关键词..."
                }
                className="min-w-0 flex-1 bg-transparent px-2 text-xs text-neutral-950 placeholder:text-neutral-500 focus:outline-none dark:text-neutral-50 dark:placeholder:text-neutral-400 [&::-webkit-search-cancel-button]:hidden"
              />
              {topicQuery.length > 0 && (
                <button
                  type="button"
                  aria-label={isEn ? "Clear search" : "清空检索词"}
                  onClick={() => setTopicQuery("")}
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            {showSuggest && suggestions.length > 0 && (
              <div className="tw-popover-enter absolute left-0 right-0 top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => {
                      setTopicQuery(`"${s.displayName}"`);
                      setShowSuggest(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-teal-50 dark:hover:bg-teal-500/15"
                  >
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">{s.displayName}</span>
                    <span className="font-mono-num text-[11px] text-neutral-600 dark:text-neutral-400">
                      {s.worksCount.toLocaleString("en-US")} {isEn ? "works" : "篇"}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-expanded={expanded}
              icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              iconRight={
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ease-out ${
                    expanded ? "rotate-180 text-teal-600 dark:text-teal-400" : "text-neutral-500"
                  }`}
                />
              }
              onPointerEnter={prefetchAdvancedFilters}
              onFocus={prefetchAdvancedFilters}
              onClick={() =>
                setExpanded((v) => {
                  const next = !v;
                  if (next) setEverExpanded(true);
                  return next;
                })
              }
            >
              <span>{isEn ? "Overlay & Exclude" : "交叉与排除"}</span>
              {activeAdvancedCount > 0 && (
                <Badge tone="info" count={activeAdvancedCount} size="sm" />
              )}
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={loading}
              disabled={!topicQuery.trim()}
              icon={<Wind className="h-3.5 w-3.5" />}
            >
              {isEn ? "Analyze" : "测风向"}
            </Button>
          </div>
        </div>

        {(expanded || everExpanded) && (
          <AnimatedCollapse open={expanded} keepMounted={everExpanded}>
            <Suspense fallback={null}>
              <LazyLensAdvancedFiltersPanel
                variant="explore"
                isEn={isEn}
                poolId={poolId}
                primaryDomain={liveDomainState?.primaryDomain}
                overlayMethodId={overlayMethodId}
                onChangeOverlayMethodId={setOverlayMethodId}
                customOverlayQuery={customOverlayQuery}
                onChangeCustomOverlayQuery={setCustomOverlayQuery}
                excludeTerms={excludeTerms}
                onChangeExcludeTerms={setExcludeTerms}
                includeArxiv={includeArxiv}
                onChangeIncludeArxiv={setIncludeArxiv}
                preprintServer={preprintServer}
                onChangePreprintServer={setPreprintServer}
                timeCfg={timeCfg}
                onChangeTimeCfg={setTimeCfg}
                loading={loading}
              />
            </Suspense>
          </AnimatedCollapse>
        )}
      </form>
    </div>
  );
}
