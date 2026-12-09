import "@/deferred-ui.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Compass,
  Filter,
  Loader2,
  Sparkles,
  Wand2,
  Zap,
} from "lucide-react";
import { localizePoolShortName } from "../../i18n/poolShortNames";
import {
  STARTER_COLLOQUIAL_EXAMPLES,
  buildLocalQueryPlanAndSuggestions,
  hasCjk,
  resolvePoolZhLabel,
  type PlannerSubVariant,
  type SmartQueryPlan,
  type SmartSuggestItem,
  type SuggestApiResponse,
} from "../../shared/queryPlanner";
import type { Locale } from "../../i18n/context";
import type { VenuePoolMeta } from "../../types/lens";

export interface ApplySearchPlanPayload {
  query: string;
  label?: string;
  poolId?: string;
  excludeTerms?: string[];
  overlayMethodId?: string;
  packId?: string;
  fromOriginal?: string;
  reasonZh?: string;
  reasonEn?: string;
  keepPopoverOpen?: boolean;
}

interface SmartSearchPlannerPopoverProps {
  variant: "hero" | "explore";
  isEn: boolean;
  lang: Locale;
  query: string;
  poolId: string;
  pools: VenuePoolMeta[];
  onClose: () => void;
  onFillDraft: (payload: ApplySearchPlanPayload) => void;
  onRunPlannedQuery: (payload: ApplySearchPlanPayload) => void;
  onSelectPack?: (packId: string) => void;
  onRegisterKeyHandler?: (handler: ((e: React.KeyboardEvent) => boolean) | null) => void;
}

export default function SmartSearchPlannerPopover({
  variant,
  isEn,
  lang,
  query,
  poolId,
  pools,
  onClose,
  onFillDraft,
  onRunPlannedQuery,
  onSelectPack,
  onRegisterKeyHandler,
}: SmartSearchPlannerPopoverProps) {
  const trimmed = query.trim();
  const [remoteData, setRemoteData] = useState<{
    forQuery: string;
    data: SuggestApiResponse;
  } | null>(null);
  const [fetching, setFetching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const abortRef = useRef<AbortController | null>(null);

  const localResult = useMemo(
    () => buildLocalQueryPlanAndSuggestions(trimmed, poolId),
    [trimmed, poolId]
  );

  useEffect(() => {
    setActiveIndex(-1);
    const needLookup = trimmed.length >= 2 || (trimmed.length === 1 && hasCjk(trimmed));
    const hasRawBoolean = /\b(?:AND|OR|NOT)\b/.test(trimmed) && trimmed.includes("(");
    if (!needLookup || hasRawBoolean) {
      setRemoteData(null);
      setFetching(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setFetching(true);
      try {
        const resp = await fetch(
          `/api/suggest?q=${encodeURIComponent(trimmed)}&pool=${encodeURIComponent(poolId)}`,
          { signal: ctrl.signal }
        );
        if (!cancelled && resp.ok) {
          const parsed = (await resp.json()) as Partial<SuggestApiResponse>;
          if (!cancelled) {
            setRemoteData({
              forQuery: trimmed,
              data: {
                plan: parsed.plan ?? null,
                results: Array.isArray(parsed.results) ? parsed.results : [],
              },
            });
          }
        }
      } catch {
        // Offline or aborted: local planner stays seamlessly active
      } finally {
        if (!cancelled) {
          setFetching(false);
        }
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [trimmed, poolId]);

  const activeRemote = remoteData?.forQuery === trimmed ? remoteData.data : null;
  const activePlan: SmartQueryPlan | null = localResult.plan || activeRemote?.plan || null;

  const mergedResults: SmartSuggestItem[] = useMemo(() => {
    if (!trimmed) return [];
    const seen = new Set<string>();
    const out: SmartSuggestItem[] = [];
    const pushAll = (list: SmartSuggestItem[]) => {
      for (const item of list) {
        const key = (item.query || item.displayName || "").toLowerCase().replace(/\s+/g, " ").trim();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(item);
        if (out.length >= 12) return;
      }
    };
    pushAll(localResult.results);
    if (activeRemote?.results) {
      pushAll(activeRemote.results);
    }
    return out;
  }, [trimmed, localResult.results, activeRemote]);

  const formatPoolName = useCallback(
    (pid?: string) => {
      if (!pid) return "";
      const raw = pools.find((p) => p.id === pid)?.shortName || resolvePoolZhLabel(pid);
      return localizePoolShortName(pid, raw, lang);
    },
    [pools, lang]
  );

  const applyOptimalPlan = useCallback(
    (plan: SmartQueryPlan, runNow: boolean) => {
      const payload: ApplySearchPlanPayload = {
        query: plan.booleanQuery,
        label: isEn
          ? plan.titleEn.slice(0, 44)
          : `${plan.originalInput.slice(0, 14)} · ${plan.titleZh.split("（")[0].split("：")[0]}`.slice(0, 44),
        poolId: plan.recommendedPoolId,
        excludeTerms: plan.excludeTerms,
        overlayMethodId: plan.overlayMethodId,
        packId: plan.packId,
        fromOriginal: plan.originalInput,
        reasonZh: plan.reasonZh,
        reasonEn: plan.reasonEn,
      };
      if (runNow) {
        onRunPlannedQuery(payload);
        onClose();
      } else {
        onFillDraft(payload);
        onClose();
      }
    },
    [isEn, onClose, onFillDraft, onRunPlannedQuery]
  );

  const applySubVariant = useCallback(
    (plan: SmartQueryPlan, sv: PlannerSubVariant) => {
      onRunPlannedQuery({
        query: sv.query,
        label: isEn ? sv.labelEn : `${plan.originalInput.slice(0, 12)} · ${sv.labelZh}`,
        poolId: sv.poolId || plan.recommendedPoolId,
        excludeTerms: sv.excludeTerms ?? plan.excludeTerms,
        packId: sv.packId,
        fromOriginal: plan.originalInput,
      });
      onClose();
    },
    [isEn, onClose, onRunPlannedQuery]
  );

  const applySuggestItem = useCallback(
    (item: SmartSuggestItem, runNow: boolean) => {
      if (runNow && item.kind === "instant_pack" && item.packId && onSelectPack) {
        onSelectPack(item.packId);
        onClose();
        return;
      }
      const payload: ApplySearchPlanPayload = {
        query: item.query,
        label: isEn
          ? item.titleEn.slice(0, 44)
          : `${trimmed.slice(0, 12)} · ${item.titleZh.split("（")[0].split("：")[0]}`.slice(0, 44),
        poolId: item.recommendedPoolId || activePlan?.recommendedPoolId,
        excludeTerms: item.excludeTerms || activePlan?.excludeTerms,
        overlayMethodId: item.overlayMethodId,
        fromOriginal: trimmed,
      };
      if (runNow) {
        onRunPlannedQuery(payload);
      } else {
        onFillDraft(payload);
      }
      onClose();
    },
    [activePlan, isEn, onClose, onFillDraft, onRunPlannedQuery, onSelectPack, trimmed]
  );

  useEffect(() => {
    if (!onRegisterKeyHandler) return;
    const totalCount = (activePlan ? 1 : 0) + mergedResults.length;
    const handler = (e: React.KeyboardEvent): boolean => {
      if (totalCount === 0) return false;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % totalCount);
        return true;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? totalCount - 1 : prev - 1));
        return true;
      }
      if (e.key === "Enter" && activeIndex >= 0) {
        e.preventDefault();
        if (activePlan && activeIndex === 0) {
          applyOptimalPlan(activePlan, true);
          return true;
        }
        const itemIdx = activePlan ? activeIndex - 1 : activeIndex;
        const item = mergedResults[itemIdx];
        if (item) {
          applySuggestItem(item, true);
          return true;
        }
      }
      return false;
    };
    onRegisterKeyHandler(handler);
    return () => onRegisterKeyHandler(null);
  }, [activeIndex, activePlan, applyOptimalPlan, applySuggestItem, mergedResults, onRegisterKeyHandler]);

  const renderKindBadge = (item: SmartSuggestItem) => {
    switch (item.kind) {
      case "instant_pack":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800 ring-1 ring-teal-600/20 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30">
            <Zap className="h-2.5 w-2.5" />
            {isEn ? "0ms Pack" : "秒开赛道"}
          </span>
        );
      case "composed_plan":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 ring-1 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
            {isEn ? "AND Combo" : "组合交集"}
          </span>
        );
      case "curated_plan":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 ring-1 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
            {isEn ? "Optimal Query" : "精准方案"}
          </span>
        );
      case "bilingual_bridge":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800 ring-1 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30">
            {isEn ? "Concept Bridge" : "跨语转译"}
          </span>
        );
      case "oa_topic":
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
            {isEn ? "Topic Cluster" : "主题簇"}
          </span>
        );
      default:
        return (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
            {isEn ? "OA Keyword" : "高频术语"}
          </span>
        );
    }
  };

  const marginTopClass = variant === "hero" ? "mt-2" : "mt-1.5";
  const widthPositionClass =
    variant === "hero"
      ? "left-0 right-0 md:left-1/2 md:right-auto md:w-[min(88vw,42rem)] md:-translate-x-1/2"
      : "left-0 right-0 md:right-auto md:w-[min(88vw,42rem)]";

  return (
    <div
      role="region"
      aria-label={isEn ? "Smart academic query planner and suggestions" : "智能检索规划与学术联想面板"}
      className={`tw-popover-enter absolute ${widthPositionClass} top-full z-50 ${marginTopClass} max-h-[min(30rem,72vh)] overflow-y-auto overscroll-contain rounded-xl border border-neutral-200 bg-white p-2.5 text-left shadow-2xl dark:border-neutral-800 dark:bg-neutral-900`}
    >
      {!trimmed ? (
        <div className="space-y-2.5 p-1">
          <div className="rounded-lg border border-teal-200/80 bg-teal-50/50 p-2.5 dark:border-teal-800/70 dark:bg-teal-950/35">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-900 dark:text-teal-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
              <span>
                {isEn
                  ? "Search Efficiency Guide — Plain Language, Chinese & Boolean Ready"
                  : "高效检索规划指南 — 支持中文、大白话与英文逻辑表达式"}
              </span>
            </div>
            <ul className="mt-1.5 grid gap-1 text-[11px] leading-relaxed text-neutral-700 dark:text-neutral-300 sm:grid-cols-3 sm:gap-2">
              <li>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {isEn ? "1. Plain / Chinese Input: " : "1. 中文/大白话直搜："}
                </strong>
                {isEn
                  ? 'Type everyday phrasing (e.g. "weight loss drug", "减肥神药") to auto-map scholarly terms.'
                  : "直接输入「减肥神药」「AI胡说八道」「常温超导」，自动转为英文标准术语。"}
              </li>
              <li>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {isEn ? "2. OR Expansion + Exclusions: " : "2. 同义扩展 + 自动去噪："}
                </strong>
                {isEn
                  ? "Link synonyms via OR and drop ambiguous homonyms (e.g. MoE, DID, hallucination)."
                  : "自动用 OR 聚合主流异名，并剔除临床/物理同名缩写噪声。"}
              </li>
              <li>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {isEn ? "3. Pick Best Venue Pool: " : "3. 匹配最优刊会池："}
                </strong>
                {isEn
                  ? "Cross-field breakthroughs shine in CNS; subfield momentum peaks in dedicated pools."
                  : "看跨界突破选 CNS，看学科真风向切至推荐的细分顶刊顶会池。"}
              </li>
            </ul>
          </div>

          <div className="space-y-1.5 px-1">
            <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              {isEn
                ? "Try a colloquial or Chinese concept to preview its query plan:"
                : "点选一个大白话或中文热词，实时生成检索优化方案："}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STARTER_COLLOQUIAL_EXAMPLES.map((ex) => {
                const displayQ = isEn ? ex.queryEn : ex.queryZh;
                const displayTarget = isEn ? ex.targetEn : ex.targetZh;
                return (
                  <button
                    key={ex.queryZh}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onFillDraft({ query: displayQ, keepPopoverOpen: true });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50/90 px-2.5 py-1 text-[11px] text-neutral-800 transition hover:border-teal-600/50 hover:bg-teal-50/70 hover:text-teal-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:border-teal-500/50 dark:hover:bg-teal-950/60 dark:hover:text-teal-200 cursor-pointer"
                  >
                    <span className="font-semibold">{displayQ}</span>
                    <span className="text-neutral-500 dark:text-neutral-400">→ {displayTarget}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Optimal Search Plan Card */}
          {activePlan && (
            <div
              className={`rounded-lg border p-2.5 transition-colors ${
                activeIndex === 0
                  ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/30 dark:border-teal-500 dark:bg-teal-950/50"
                  : "border-teal-200/90 bg-teal-50/40 dark:border-teal-800/80 dark:bg-teal-950/25"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                    <span className="inline-flex shrink-0 items-center gap-1 rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-teal-600">
                      <Wand2 className="h-2.5 w-2.5" />
                      {activePlan.wasTranslated
                        ? isEn
                          ? "Bilingual / Plain Query Plan"
                          : "中文/口语智能转译规划"
                        : isEn
                          ? "Boolean & Pool Optimization"
                          : "高效布尔与选池规划"}
                    </span>
                    <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      {isEn ? activePlan.titleEn : activePlan.titleZh}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applyOptimalPlan(activePlan, false);
                      }}
                      className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-800 transition hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      {isEn ? "Fill Only" : "填入微调"}
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applyOptimalPlan(activePlan, true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 cursor-pointer"
                    >
                      <span>{isEn ? "Apply & Search" : "套用最优方案并检索"}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="rounded border border-neutral-200/80 bg-white/95 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed break-words text-neutral-800 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-200">
                  {activePlan.booleanQuery}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-700 dark:text-neutral-300">
                  <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-medium text-neutral-800 ring-1 ring-neutral-200 dark:bg-neutral-900 dark:text-neutral-200 dark:ring-neutral-700">
                    <Compass className="h-3 w-3 shrink-0 text-teal-700 dark:text-teal-400" />
                    {isEn ? "Best Pool: " : "推荐底座："}
                    {formatPoolName(activePlan.recommendedPoolId)}
                  </span>
                  {activePlan.excludeTerms.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-medium text-amber-900 ring-1 ring-amber-600/20 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-700/40">
                      <Filter className="h-2.5 w-2.5 shrink-0" />
                      {isEn ? "Auto-exclude: " : "自动降噪排除："}
                      {activePlan.excludeTerms.slice(0, 3).join(", ")}
                    </span>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {isEn ? activePlan.reasonEn : activePlan.reasonZh}
                </p>
              </div>

              {activePlan.subVariants && activePlan.subVariants.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-teal-200/70 pt-2 dark:border-teal-800/60">
                  <span className="text-[10.5px] font-medium text-neutral-600 dark:text-neutral-400">
                    {isEn ? "Focus Sub-Angles:" : "细分子方向速选："}
                  </span>
                  {activePlan.subVariants.map((sv) => (
                    <button
                      key={sv.labelEn}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applySubVariant(activePlan, sv);
                      }}
                      className="rounded-md border border-teal-300/80 bg-white px-2 py-0.5 text-[11px] font-medium text-teal-900 transition hover:border-teal-600 hover:bg-teal-50 dark:border-teal-700 dark:bg-neutral-900 dark:text-teal-200 dark:hover:bg-teal-900/50 cursor-pointer"
                    >
                      {isEn ? sv.labelEn : sv.labelZh}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Multi-Dimensional Suggestions List */}
          <div className="space-y-0.5">
            <div className="flex items-center justify-between px-2 py-1 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              <span>
                {isEn
                  ? `Academic & Bilingual Suggestions (${mergedResults.length})`
                  : `精准检索建议与跨语术语联想（共 ${mergedResults.length} 条，支持 ↑↓ 键选）`}
              </span>
              {fetching && (
                <span className="inline-flex items-center gap-1 text-[10.5px] text-teal-700 dark:text-teal-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {isEn ? "Expanding..." : "正在联想词库..."}
                </span>
              )}
            </div>

            {mergedResults.length === 0 && !fetching && (
              <div className="rounded-lg px-3 py-2 text-xs text-neutral-600 dark:text-neutral-400">
                {isEn
                  ? "No indexed preset matched yet — press Search and the edge worker will translate/resolve via Wikipedia & OpenAlex."
                  : "本地词典暂无精确预设——直接点击「探索趋势」，边缘节点将通过维基百科跨语图谱与 OpenAlex 自动转译并完成检索。"}
              </div>
            )}

            {mergedResults.map((item, idx) => {
              const rowIdx = activePlan ? idx + 1 : idx;
              const isHighlighted = activeIndex === rowIdx;
              const hintText = isEn
                ? item.hintEn || item.hint
                : item.hintZh || item.hint;
              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setActiveIndex(rowIdx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applySuggestItem(item, true);
                  }}
                  className={`group flex cursor-pointer items-start justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                    isHighlighted
                      ? "bg-teal-50 dark:bg-teal-500/15"
                      : "hover:bg-neutral-50 dark:hover:bg-neutral-800/70"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {renderKindBadge(item)}
                      <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        {isEn ? item.titleEn : item.titleZh}
                      </span>
                      {typeof item.worksCount === "number" && item.worksCount > 0 && (
                        <span className="font-mono-num text-[10.5px] text-neutral-600 dark:text-neutral-400">
                          {item.worksCount.toLocaleString("en-US")} {isEn ? "works" : "篇"}
                        </span>
                      )}
                    </div>
                    <div className="truncate font-mono text-[11px] text-teal-800 dark:text-teal-300">
                      {item.query}
                    </div>
                    {hintText && (
                      <div className="line-clamp-1 text-[10.5px] text-neutral-600 dark:text-neutral-400">
                        {hintText}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1 pt-0.5">
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        applySuggestItem(item, false);
                      }}
                      className="rounded border border-neutral-200 bg-white px-2 py-0.5 text-[10.5px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      {isEn ? "Fill" : "填入"}
                    </button>
                    <span className="inline-flex items-center gap-0.5 rounded bg-neutral-900 px-2 py-0.5 text-[10.5px] font-medium text-white group-hover:bg-teal-700 dark:bg-neutral-100 dark:text-neutral-900 dark:group-hover:bg-teal-400">
                      {isEn ? "Go" : "直搜"}
                      <ArrowRight className="h-2.5 w-2.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
