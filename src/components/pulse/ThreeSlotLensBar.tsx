import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Compass, Search, SlidersHorizontal, Sparkles, Wand2, Wind, X } from "lucide-react";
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
import type { ApplySearchPlanPayload } from "./SmartSearchPlannerPopover";
import type {
  AnyAcademicDomainId,
  DomainClassificationResult,
  LensQuerySpec,
  TimeAxisConfig,
  VenuePoolMeta,
} from "../../types/lens";

const LazyPoolSelectorCombobox = lazy(() => import("./PoolSelectorCombobox"));

const LazyLensAdvancedFiltersPanel = lazy(() => import("./LensAdvancedFiltersPanel"));

const LazySmartSearchPlannerPopover = lazy(() => import("./SmartSearchPlannerPopover"));

const prefetchCombobox = () => {
  void import("./PoolSelectorCombobox");
};

const prefetchAdvancedFilters = () => {
  void import("./LensAdvancedFiltersPanel");
};

const prefetchSearchPlanner = () => {
  void import("./SmartSearchPlannerPopover");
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
  onDraftChange?: (value: string) => void;
  autoFocusSearch?: boolean;
  initialOpenPool?: boolean;
  initialOpenFilters?: boolean;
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

interface TranslationNoticeState {
  from: string;
  to: string;
  recommendedPoolId?: string;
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
  onDraftChange,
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

  const [suggestActivated, setSuggestActivated] = useState(false);
  const [showSuggest, setShowSuggest] = useState(false);
  const [liveDomainState, setLiveDomainState] = useState<LiveDomainState | null>(null);
  const [translationNotice, setTranslationNotice] = useState<TranslationNoticeState | null>(() =>
    !isHero && !spec.packId && spec.translatedFrom && spec.translatedFrom !== spec.topicQuery
      ? {
          from: spec.translatedFrom,
          to: spec.topicQuery,
          recommendedPoolId: spec.recommendedPoolId,
        }
      : null
  );

  const heroInputRef = useRef<HTMLInputElement | null>(null);
  const exploreInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const popoverKeyHandlerRef = useRef<((e: React.KeyboardEvent) => boolean) | null>(null);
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
      if (!spec.packId && spec.translatedFrom && spec.translatedFrom !== spec.topicQuery) {
        setTranslationNotice({
          from: spec.translatedFrom,
          to: spec.topicQuery,
          recommendedPoolId: spec.recommendedPoolId,
        });
      } else {
        setTranslationNotice(null);
      }
    } else {
      setTopicQuery(initialSearchDraft || "");
      setExcludeTerms([]);
      setOverlayMethodId("");
      setTranslationNotice(null);
    }
    setIncludeArxiv(spec.includeArxiv);
    setPreprintServer(spec.preprintServer ?? "auto");
    setTimeCfg(normalizeTimeAxisConfig(spec, spec.windowKey));
  }, [spec, isHero]);

  useEffect(() => {
    if (!showSuggest) return;
    const onOutsideMouseDown = (ev: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(ev.target as Node)
      ) {
        setShowSuggest(false);
      }
    };
    document.addEventListener("mousedown", onOutsideMouseDown);
    return () => document.removeEventListener("mousedown", onOutsideMouseDown);
  }, [showSuggest]);

  useEffect(() => {
    const q = topicQuery.trim();
    const hasCjkChars = /[\u3400-\u9FFF]/.test(q);
    if (q.length < (hasCjkChars ? 2 : 3)) {
      setLiveDomainState(null);
      return;
    }
    let cancelled = false;
    void Promise.all([
      import("../../shared/domainClassifier"),
      import("../../shared/realmsPreprints"),
      hasCjkChars ? import("../../shared/queryPlanner") : Promise.resolve(null),
    ]).then(([dc, rp, qp]) => {
      if (cancelled) return;
      let textForClassify = q;
      let forcedPoolId: string | undefined;
      if (qp) {
        const localPlan = qp.buildLocalQueryPlanAndSuggestions(q, poolId).plan;
        if (localPlan) {
          textForClassify = `${localPlan.titleEn} ${localPlan.booleanQuery}`;
          forcedPoolId = localPlan.recommendedPoolId;
        }
      }
      const classification = dc.classifyAcademicDomain({
        text: textForClassify,
        ...(forcedPoolId ? { poolId: forcedPoolId } : {}),
      });
      if (forcedPoolId) {
        classification.recommendedPoolId = forcedPoolId;
      }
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

  const activateSuggest = () => {
    prefetchSearchPlanner();
    onEnsurePools?.();
    setSuggestActivated(true);
    setShowSuggest(true);
  };

  const dispatchQuery = useCallback(
    async ({
      targetPoolId,
      targetQuery,
      targetLabel,
      targetExcludes,
      targetOverlayId,
      translatedFrom,
      recommendedPoolId,
    }: {
      targetPoolId: string;
      targetQuery: string;
      targetLabel: string;
      targetExcludes: string[];
      targetOverlayId: string;
      translatedFrom?: string;
      recommendedPoolId?: string;
    }) => {
      let overlayQueryVal =
        targetOverlayId === "custom" ? customOverlayQuery.trim() || undefined : undefined;
      if (targetOverlayId && targetOverlayId !== "custom") {
        const { METHOD_OVERLAY_PRESETS } = await import("../../shared/analytics");
        overlayQueryVal = METHOD_OVERLAY_PRESETS.find((m) => m.id === targetOverlayId)?.query;
      }
      onRunQuery({
        poolId: targetPoolId,
        topicQuery: targetQuery,
        topicLabel: targetLabel,
        excludeTerms: targetExcludes,
        overlayMethodId: targetOverlayId || undefined,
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
        translatedFrom,
        recommendedPoolId,
      });
    },
    [customOverlayQuery, includeArxiv, onRunQuery, preprintServer, timeCfg]
  );

  const handleFillPlannedDraft = useCallback(
    (payload: ApplySearchPlanPayload) => {
      setTopicQuery(payload.query);
      if (payload.poolId) setPoolId(payload.poolId);
      if (payload.excludeTerms && payload.excludeTerms.length > 0) {
        setExcludeTerms(payload.excludeTerms);
      }
      if (payload.overlayMethodId) {
        setOverlayMethodId(payload.overlayMethodId);
      }
      if (payload.fromOriginal && payload.fromOriginal !== payload.query) {
        setTranslationNotice({
          from: payload.fromOriginal,
          to: payload.query,
          recommendedPoolId: payload.poolId,
        });
      }
      if (payload.keepPopoverOpen) {
        setSuggestActivated(true);
        setShowSuggest(true);
        requestAnimationFrame(() => {
          (isHero ? heroInputRef.current : exploreInputRef.current)?.focus();
        });
      } else {
        setShowSuggest(false);
        requestAnimationFrame(() => {
          (isHero ? heroInputRef.current : exploreInputRef.current)?.focus();
        });
      }
    },
    [isHero]
  );

  const handleRunPlannedQuery = useCallback(
    async (payload: ApplySearchPlanPayload) => {
      setShowSuggest(false);
      const nextPoolId = payload.poolId || poolId;
      const nextExcludes =
        payload.excludeTerms && payload.excludeTerms.length > 0
          ? payload.excludeTerms
          : excludeTerms;
      const nextOverlay = payload.overlayMethodId ?? overlayMethodId;
      const nextLabel =
        payload.label || payload.query.replace(/[()"]/g, "").trim().slice(0, 36);

      setTopicQuery(payload.query);
      if (payload.poolId) setPoolId(payload.poolId);
      if (payload.excludeTerms && payload.excludeTerms.length > 0) {
        setExcludeTerms(payload.excludeTerms);
      }
      if (payload.overlayMethodId) {
        setOverlayMethodId(payload.overlayMethodId);
      }
      const translatedFromVal =
        payload.fromOriginal && payload.fromOriginal !== payload.query
          ? payload.fromOriginal
          : undefined;
      const recommendedPoolIdVal = translatedFromVal
        ? payload.poolId || nextPoolId
        : undefined;
      if (translatedFromVal) {
        setTranslationNotice({
          from: translatedFromVal,
          to: payload.query,
          recommendedPoolId: recommendedPoolIdVal,
        });
      } else {
        setTranslationNotice(null);
      }

      await dispatchQuery({
        targetPoolId: nextPoolId,
        targetQuery: payload.query,
        targetLabel: nextLabel,
        targetExcludes: nextExcludes,
        targetOverlayId: nextOverlay,
        translatedFrom: translatedFromVal,
        recommendedPoolId: recommendedPoolIdVal,
      });
    },
    [dispatchQuery, excludeTerms, overlayMethodId, poolId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawQ = topicQuery.trim();
    if (!rawQ) return;
    setShowSuggest(false);

    let finalQuery = rawQ;
    let finalLabel = rawQ.replace(/[()"]/g, "").trim().slice(0, 36);
    let finalExcludes = excludeTerms;
    let finalTranslatedFrom: string | undefined;
    let finalRecommendedPoolId: string | undefined;

    const inputHasCjk = /[\u3400-\u9FFF]/.test(rawQ);
    if (inputHasCjk) {
      try {
        const qp = await import("../../shared/queryPlanner");
        let plan = qp.buildLocalQueryPlanAndSuggestions(rawQ, poolId).plan;
        if (!plan) {
          const resp = await fetch(
            `/api/suggest?q=${encodeURIComponent(rawQ)}&pool=${encodeURIComponent(poolId)}`,
            { signal: AbortSignal.timeout(2600) }
          );
          if (resp.ok) {
            const parsed = (await resp.json()) as { plan?: typeof plan };
            plan = parsed.plan ?? null;
          }
        }
        if (plan && plan.booleanQuery && !qp.hasCjk(plan.booleanQuery)) {
          finalQuery = plan.booleanQuery;
          const shortTitle = plan.titleZh.split("（")[0].split("：")[0];
          finalLabel = `${rawQ.slice(0, 14)} · ${shortTitle}`.slice(0, 44);
          if (finalExcludes.length === 0 && plan.excludeTerms.length > 0) {
            finalExcludes = plan.excludeTerms;
            setExcludeTerms(finalExcludes);
          }
          finalTranslatedFrom = rawQ;
          finalRecommendedPoolId = plan.recommendedPoolId;
          setTopicQuery(finalQuery);
          setTranslationNotice({
            from: rawQ,
            to: finalQuery,
            recommendedPoolId: plan.recommendedPoolId,
          });
        }
      } catch {
        // Fallback to worker-side resolution in /api/lens
      }
    } else if (translationNotice && rawQ === translationNotice.to) {
      finalTranslatedFrom = translationNotice.from;
      finalRecommendedPoolId = translationNotice.recommendedPoolId;
    } else {
      setTranslationNotice(null);
    }

    await dispatchQuery({
      targetPoolId: poolId,
      targetQuery: finalQuery,
      targetLabel: finalLabel,
      targetExcludes: finalExcludes,
      targetOverlayId: overlayMethodId,
      translatedFrom: finalTranslatedFrom,
      recommendedPoolId: finalRecommendedPoolId,
    });
  };

  const renderTranslationNotice = () => {
    if (!translationNotice) return null;
    const recPoolId = translationNotice.recommendedPoolId;
    const recPoolLabel = recPoolId
      ? localizePoolShortName(
          recPoolId,
          pools.find((p) => p.id === recPoolId)?.shortName || recPoolId,
          lang
        )
      : "";
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-200/80 bg-teal-50/50 px-2.5 py-1.5 text-[11px] text-teal-950 dark:border-teal-800/70 dark:bg-teal-950/35 dark:text-teal-200">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <Wand2 className="h-3 w-3 shrink-0 text-teal-700 dark:text-teal-400" />
          <span>
            {isEn ? (
              <>
                Translated &ldquo;<strong>{translationNotice.from}</strong>&rdquo; →{" "}
                <code className="font-mono text-[10.5px] break-words text-teal-800 dark:text-teal-300">
                  {translationNotice.to}
                </code>
              </>
            ) : (
              <>
                已自动将「<strong>{translationNotice.from}</strong>」转译为英文学术检索式：{" "}
                <code className="font-mono text-[10.5px] break-words text-teal-800 dark:text-teal-300">
                  {translationNotice.to}
                </code>
              </>
            )}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {recPoolId && recPoolId !== poolId && (
            <button
              type="button"
              onClick={() => {
                setPoolId(recPoolId);
                void dispatchQuery({
                  targetPoolId: recPoolId,
                  targetQuery: translationNotice.to,
                  targetLabel: spec.topicLabel || translationNotice.from,
                  targetExcludes: excludeTerms,
                  targetOverlayId: overlayMethodId,
                  translatedFrom: translationNotice.from,
                  recommendedPoolId: recPoolId,
                });
              }}
              className="rounded border border-teal-300 bg-white px-2 py-0.5 font-medium text-teal-900 hover:bg-teal-50 dark:border-teal-700 dark:bg-neutral-900 dark:text-teal-200 dark:hover:bg-teal-900/50 cursor-pointer"
            >
              {isEn ? `Switch to ${recPoolLabel}` : `切至推荐底座：${recPoolLabel}`}
            </button>
          )}
          <button
            type="button"
            aria-label={isEn ? "Dismiss notice" : "关闭提示"}
            onClick={() => setTranslationNotice(null)}
            className="rounded p-0.5 text-neutral-600 hover:bg-neutral-200/70 dark:text-neutral-400 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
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

              <div
                ref={searchContainerRef}
                className={`relative ${showSuggest ? "z-40" : "z-20"} min-w-0 flex-1 md:px-2`}
              >
                <div className="flex h-9 w-full items-center rounded-[10px] border border-neutral-200/90 bg-white px-2.5 shadow-2xs transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20 dark:border-neutral-800 dark:bg-neutral-900 dark:focus-within:border-teal-500">
                  <Search className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  <input
                    ref={heroInputRef}
                    aria-label={
                      isEn
                        ? "Search research topics in plain language, Chinese, or English boolean query"
                        : "支持中文、大白话或英文布尔检索研究方向"
                    }
                    type="search"
                    dir="auto"
                    value={topicQuery}
                    onPointerEnter={prefetchSearchPlanner}
                    onFocus={activateSuggest}
                    onKeyDown={(e) => {
                      if (showSuggest && popoverKeyHandlerRef.current?.(e)) {
                        return;
                      }
                      if (e.key === "Escape") {
                        if (showSuggest) {
                          e.preventDefault();
                          setShowSuggest(false);
                        } else if (topicQuery) {
                          e.preventDefault();
                          setTopicQuery("");
                        }
                      }
                    }}
                    onChange={(e) => {
                      setTopicQuery(e.target.value);
                      onDraftChange?.(e.target.value);
                      activateSuggest();
                    }}
                    placeholder={
                      isEn
                        ? 'Search in plain language, Chinese, or English — e.g. weight loss drug, "spatial transcriptomics"...'
                        : "支持中文、大白话或英文检索，如：减肥神药、大模型幻觉、常温超导、Embodied AI..."
                    }
                    className="min-w-0 flex-1 bg-transparent px-2 text-[13px] text-neutral-950 placeholder:text-neutral-500 focus:outline-none dark:text-neutral-50 dark:placeholder:text-neutral-400 [&::-webkit-search-cancel-button]:hidden"
                  />
                  {topicQuery.length > 0 && (
                    <button
                      type="button"
                      aria-label={isEn ? "Clear search" : "清空检索词"}
                      onClick={() => { setTopicQuery(""); onDraftChange?.(""); }}
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {suggestActivated && showSuggest && (
                  <Suspense fallback={null}>
                    <LazySmartSearchPlannerPopover
                      variant="hero"
                      isEn={isEn}
                      lang={lang}
                      query={topicQuery}
                      poolId={poolId}
                      pools={pools}
                      onClose={() => setShowSuggest(false)}
                      onFillDraft={handleFillPlannedDraft}
                      onRunPlannedQuery={handleRunPlannedQuery}
                      onSelectPack={onSelectPack}
                      onRegisterKeyHandler={(fn) => {
                        popoverKeyHandlerRef.current = fn;
                      }}
                    />
                  </Suspense>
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

          <div
            ref={searchContainerRef}
            className={`relative ${showSuggest ? "z-40" : "z-20"} min-w-0 flex-1`}
          >
            <div className="flex h-8 w-full items-center rounded-[10px] border border-neutral-200/90 bg-white px-2.5 shadow-2xs transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20 dark:border-neutral-800 dark:bg-neutral-900 dark:focus-within:border-teal-500">
              <Compass className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <input
                ref={exploreInputRef}
                aria-label={
                  isEn
                    ? "Research topic boolean query or plain-language input"
                    : "支持中文、大白话或英文布尔检索式"
                }
                type="search"
                dir="auto"
                value={topicQuery}
                onPointerEnter={prefetchSearchPlanner}
                onFocus={activateSuggest}
                onKeyDown={(e) => {
                  if (showSuggest && popoverKeyHandlerRef.current?.(e)) {
                    return;
                  }
                  if (e.key === "Escape") {
                    if (showSuggest) {
                      e.preventDefault();
                      setShowSuggest(false);
                    } else if (topicQuery) {
                      e.preventDefault();
                      setTopicQuery("");
                    }
                  }
                }}
                onChange={(e) => {
                  setTopicQuery(e.target.value);
                  activateSuggest();
                }}
                placeholder={
                  isEn
                    ? "Enter plain language, Chinese, or English query..."
                    : "支持中文、大白话或英文关键词（点击获取检索优化规划）..."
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

            {suggestActivated && showSuggest && (
              <Suspense fallback={null}>
                <LazySmartSearchPlannerPopover
                  variant="explore"
                  isEn={isEn}
                  lang={lang}
                  query={topicQuery}
                  poolId={poolId}
                  pools={pools}
                  onClose={() => setShowSuggest(false)}
                  onFillDraft={handleFillPlannedDraft}
                  onRunPlannedQuery={handleRunPlannedQuery}
                  onSelectPack={onSelectPack}
                  onRegisterKeyHandler={(fn) => {
                    popoverKeyHandlerRef.current = fn;
                  }}
                />
              </Suspense>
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

        {renderTranslationNotice()}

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
