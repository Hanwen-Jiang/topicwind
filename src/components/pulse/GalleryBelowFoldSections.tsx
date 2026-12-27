import "@/deferred-ui.css";
import { TopicIndicators, cohort } from "./TopicEvidence";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  Database,
  FolderTree,
  Layers,
  Search,
} from "lucide-react";
import { AnimatedCollapse } from "@/components/ui/animated-collapse";
import { useAnimatedFilterGrid } from "@/lib/useAnimatedFilterGrid";
import { useI18n } from "../../i18n/context";
import { localizeCard, localizePool } from "../../i18n/catalog";
import {
  KNOWLEDGE_REALMS,
  PREPRINT_SERVERS,
  REALM_BY_ID,
  inferCardConvergenceTags,
  resolveCardRealm,
  resolvePoolPreprintServer,
} from "../../shared/realmsPreprints";
import { INITIAL_HERO_STATS } from "../../shared/initialHeroData";
import type {
  ConvergenceTagId,
  CuratedPackCardMeta,
  KnowledgeRealmId,
  RealmFilterKey,
  VenuePoolMeta,
} from "../../types/lens";
import { formatCompact, formatInt, formatSignedPct } from "../../utils/format";
import { MiniSparkline } from "./MiniSparkline";

export interface LocalizedGalleryCard extends CuratedPackCardMeta {
  resolvedRealm: KnowledgeRealmId;
  resolvedConvergence: ConvergenceTagId[];
}

export interface GalleryBelowFoldSectionsProps {
  cards: CuratedPackCardMeta[];
  pools: VenuePoolMeta[];
  activeRealm: RealmFilterKey;
  selectedConvergenceTag: ConvergenceTagId | "all";
  onSelectPack: (packId: string) => void;
  onSelectPoolPreset: (poolId: string) => void;
}

const SPARK_YEARS = ["2021", "2022", "2023", "2024", "2025", "2026"];

export default function GalleryBelowFoldSections({
  cards,
  pools,
  activeRealm,
  selectedConvergenceTag,
  onSelectPack,
  onSelectPoolPreset,
}: GalleryBelowFoldSectionsProps) {
  const { lang, isEn } = useI18n();
  const [searchFilter, setSearchFilter] = useState("");
  const [sortKey, setSortKey] = useState<"impact" | "yoy" | "volume" | "high" | "risk">("impact");
  const [showAllPoolsInRealm, setShowAllPoolsInRealm] = useState(false);
  const [rootExpanded, setRootExpanded] = useState(true);
  const [expandAllTree, setExpandAllTree] = useState(false);
  const [expandedRealmNodes, setExpandedRealmNodes] = useState<Record<string, boolean>>({});
  const [expandedFlagshipNodes, setExpandedFlagshipNodes] = useState<Record<string, boolean>>({});
  const [showPoolsTree, setShowPoolsTree] = useState(false);

  useEffect(() => {
    let timer = 0;
    const raf = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        setShowPoolsTree(true);
      }, 16);
    });
    return () => {
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const localizedCards = useMemo<LocalizedGalleryCard[]>(
    () =>
      cards.map((c) => ({
        ...localizeCard(c, lang),
        resolvedRealm: resolveCardRealm(c),
        resolvedConvergence: inferCardConvergenceTags(c),
      })),
    [cards, lang]
  );

  const realmFilteredCards = useMemo(() => {
    return localizedCards.filter((c) => {
      if (activeRealm === "all") return true;
      if (activeRealm === "convergence") {
        if (selectedConvergenceTag === "all") {
          return c.resolvedConvergence.length > 0;
        }
        return c.resolvedConvergence.includes(selectedConvergenceTag);
      }
      return c.resolvedRealm === activeRealm;
    });
  }, [localizedCards, activeRealm, selectedConvergenceTag]);

  const explorerCards = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    const list = realmFilteredCards.filter((c) => {
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.topicQuery.toLowerCase().includes(q) ||
        c.poolShortName.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortKey === "yoy") {
        return (b.yoyLatestFullPct ?? 0) - (a.yoyLatestFullPct ?? 0);
      }
      if (sortKey === "volume") return b.totalHitsRecent - a.totalHitsRecent;
      if (sortKey === "high" || sortKey === "risk") {
        const first = cohort(a.packId), second = cohort(b.packId);
        const key = sortKey === "high" ? "high" : "retracted";
        return (second?.[key] || 0) - (first?.[key] || 0);
      }
      return (
        (b.impactSummary?.compositeScore ?? b.yoyLatestFullPct ?? 0) -
        (a.impactSummary?.compositeScore ?? a.yoyLatestFullPct ?? 0)
      );
    });
  }, [realmFilteredCards, searchFilter, sortKey]);

  const localizedPools = useMemo(() => {
    if (!showPoolsTree) return [];
    return pools.map((p) => localizePool(p, lang));
  }, [pools, lang, showPoolsTree]);

  const treePools = useMemo(() => {
    if (!showPoolsTree) return [];
    return localizedPools
      .filter((p) => !p.hiddenFromTree)
      .sort((a, b) => (a.treeOrder ?? 999) - (b.treeOrder ?? 999));
  }, [localizedPools, showPoolsTree]);

  const poolChildrenMap = useMemo(() => {
    const map = new Map<string, VenuePoolMeta[]>();
    if (!showPoolsTree) return map;
    for (const p of treePools) {
      if (p.parentId) {
        const list = map.get(p.parentId) ?? [];
        list.push(p);
        map.set(p.parentId, list);
      }
    }
    return map;
  }, [treePools, showPoolsTree]);

  const globalRootPool = useMemo(
    () => (!showPoolsTree ? undefined : treePools.find((p) => p.id === "field-all-global")),
    [treePools, showPoolsTree]
  );

  const cnsFlagshipPool = useMemo(
    () => (!showPoolsTree ? undefined : treePools.find((p) => p.id === "cns-flagship")),
    [treePools, showPoolsTree]
  );

  const totalFlagshipVenues = useMemo(() => {
    if (!showPoolsTree || treePools.length === 0) {
      return INITIAL_HERO_STATS.totalFlagshipVenues;
    }
    const cnsCount = cnsFlagshipPool?.venueCount || 0;
    const realmFlagshipCount = treePools
      .filter((p) => p.treeDepth === 2)
      .reduce((acc, p) => acc + (p.venueCount || 0), 0);
    return cnsCount + realmFlagshipCount;
  }, [treePools, cnsFlagshipPool, showPoolsTree]);

  const realmTreeNodes = useMemo(() => {
    if (!showPoolsTree) return [];
    const depth1Globals = treePools.filter(
      (p) => p.treeDepth === 1 && p.kind === "openalex_field" && p.realmId
    );
    const activeSet =
      activeRealm !== "all" && activeRealm !== "convergence" && !showAllPoolsInRealm
        ? new Set<KnowledgeRealmId>([activeRealm])
        : null;

    return KNOWLEDGE_REALMS.filter((r) => !activeSet || activeSet.has(r.id)).map((realm) => {
      const globalPool =
        depth1Globals.find((p) => p.realmId === realm.id) ||
        treePools.find((p) => realm.poolIds.includes(p.id) && p.kind === "openalex_field");
      const childrenOfGlobal = globalPool ? poolChildrenMap.get(globalPool.id) ?? [] : [];
      const flagshipPool =
        childrenOfGlobal.find((p) => p.treeDepth === 2) ?? childrenOfGlobal[0];
      const subPools = flagshipPool ? poolChildrenMap.get(flagshipPool.id) ?? [] : [];
      return {
        realm,
        globalPool,
        flagshipPool,
        subPools,
      };
    });
  }, [treePools, poolChildrenMap, activeRealm, showAllPoolsInRealm, showPoolsTree]);

  const totalTreePoolsCount =
    treePools.length > 0 ? treePools.length : INITIAL_HERO_STATS.totalTreePools;

  const explorerGridRef = useAnimatedFilterGrid<HTMLDivElement>(
    `${activeRealm}:${selectedConvergenceTag}:${sortKey}:${searchFilter.trim()}`
  );
  const poolsContainerRef = useAnimatedFilterGrid<HTMLDivElement>(
    `${activeRealm}:${showAllPoolsInRealm}:${expandAllTree}`
  );

  return (
    <>
      {/* ZONE C2: Curated Frontier Sparkline Explorer Grid */}
      <section
        id="section-tracks"
        style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }}
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-neutral-950 dark:text-white">
              {isEn
                ? `Frontier Track Explorer (${explorerCards.length})`
                : `全部研究赛道浏览 (${explorerCards.length})`}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {isEn
                ? `Showing ${SPARK_YEARS[0]}–${SPARK_YEARS[SPARK_YEARS.length - 1]}* trajectories across ${activeRealm === "all" ? "all 8 realms" : "selected realm"}`
                : `展示 ${SPARK_YEARS[0]}–${SPARK_YEARS[SPARK_YEARS.length - 1]}* 趋势曲线与半衰期校准指数`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-neutral-400" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder={isEn ? "Filter tracks..." : "检索赛道关键词..."}
                className="w-44 rounded-lg border border-neutral-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-neutral-900 focus:border-teal-500 focus:outline-none sm:w-56 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100"
              />
            </div>

            <select
              aria-label={isEn ? "Sort tracks" : "赛道排序"}
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as typeof sortKey)}
              className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 focus:border-teal-500 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200"
            >
              <option value="high">{isEn ? "Sort by top-decile count" : "按高引篇数排序"}</option>
              <option value="risk">{isEn ? "Sort by retraction count" : "按撤稿篇数排序"}</option>
              <option value="impact">
                {isEn ? "Sort: Calibrated Impact" : "排序：半衰期加权总分"}
              </option>
              <option value="yoy">
                {isEn ? "Sort: 2025 YoY Surge" : "排序：最新 YoY 增速"}
              </option>
              <option value="volume">
                {isEn ? "Sort: Publication Volume" : "排序：近年总文献量"}
              </option>
            </select>
          </div>
        </div>

        <div ref={explorerGridRef} className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {explorerCards.map((card) => {
            const realmSpec = REALM_BY_ID[card.resolvedRealm];
            const ppId =
              card.preprintServer ??
              resolvePoolPreprintServer(card.poolId, card.classifiedDomain, "auto");
            const ppBadge = PREPRINT_SERVERS[ppId];
            return (
              <button
                key={card.packId}
                data-flip-id={card.packId}
                type="button"
                onClick={() => onSelectPack(card.packId)}
                className="group flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 text-left transition-all hover:border-teal-500/60 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-950 cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${realmSpec.pillClass}`}
                    >
                      {realmSpec.roman} ·{" "}
                      {isEn ? realmSpec.shortEn : realmSpec.shortZh}
                    </span>
                    <div className="flex items-center gap-1">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${ppBadge.pillClass}`}
                      >
                        {ppBadge.label}
                      </span>
                      {card.impactSummary && (
                        <span className="font-mono-num rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
                          {card.impactSummary.compositeScore.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="line-clamp-1 text-sm font-bold text-neutral-950 group-hover:text-teal-700 dark:text-neutral-50 dark:group-hover:text-teal-300">
                    {card.title}
                  </h3>
                  <p className="line-clamp-2 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {card.subtitle}
                  </p>
                </div>

                <div className="flex items-end justify-between gap-2 border-t border-neutral-100 pt-2.5 dark:border-neutral-800">
                  <div className="space-y-0.5">
                    <div className="text-[10.5px] font-medium text-neutral-600 dark:text-neutral-400">
                      {card.poolShortName} · {formatCompact(card.totalHitsRecent)}{" "}
                      {isEn ? "works" : "篇"}
                    </div>
                    <div className="font-mono-num text-xs font-bold text-neutral-900 dark:text-neutral-100">
                      {card.sharePctRecent.toFixed(2)}%{" "}
                      <span
                        className={
                          (card.yoyLatestFullPct ?? 0) >= 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400"
                        }
                      >
                        (2025 YoY {formatSignedPct(card.yoyLatestFullPct)})
                      </span>
                    </div>
                  </div>
                  <MiniSparkline
                    values={card.sparkline}
                    highlightPositive={(card.yoyLatestFullPct ?? 0) >= 0}
                  />
                </div>
                {(sortKey === "high" || sortKey === "risk") && <TopicIndicators id={card.packId} />}
              </button>
            );
          })}
        </div>
      </section>

      {/* ZONE D: 4-Tier Global-to-Subfield Containment Directory Tree */}
      <section
        id="section-pools"
        style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }}
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        {showPoolsTree ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
            <div className="flex flex-col gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <FolderTree className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                  <h2 className="text-base font-bold text-neutral-950 dark:text-white">
                    {isEn
                      ? `Global Corpus & Flagship Venue Containment Tree (${totalTreePoolsCount})`
                      : `全学科文献与权威顶刊包含目录树 (${totalTreePoolsCount})`}
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  {isEn
                    ? `Hierarchy: Global Corpus ⊃ 8 MECE Realms ⊃ Realm Flagship Catalogs (${totalFlagshipVenues} venues) ⊃ Subfield Pools. Click any level to set as search denominator.`
                    : `集合包含树：全球全学科总库 ⊃ 八大知识总域（26个一级学科互斥全覆盖） ⊃ 域旗舰顶刊全集（${totalFlagshipVenues} 刊） ⊃ 细分方向顶刊池。`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeRealm !== "all" && activeRealm !== "convergence" && (
                  <button
                    type="button"
                    aria-pressed={showAllPoolsInRealm}
                    onClick={() => setShowAllPoolsInRealm((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      showAllPoolsInRealm
                        ? "border-teal-500/50 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-300"
                        : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>
                      {showAllPoolsInRealm
                        ? isEn
                          ? "Active Realm Only"
                          : "仅看当前总域"
                        : isEn
                          ? "All 8 Realms"
                          : "显示全部 8 大总域"}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  aria-expanded={expandAllTree}
                  onClick={() => {
                    const next = !expandAllTree;
                    setExpandAllTree(next);
                    if (next) setRootExpanded(true);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    expandAllTree
                      ? "border-teal-500/50 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-300"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
                  }`}
                >
                  <Database className="h-3.5 w-3.5" />
                  <span>
                    {expandAllTree
                      ? isEn
                        ? "Collapse All Subfields"
                        : "收起至总域目录"
                      : isEn
                        ? "Expand All Flagship Tiers"
                        : "展开全部顶刊层"}
                  </span>
                </button>
              </div>
            </div>

            <div ref={poolsContainerRef} className="mt-5 space-y-3">
              {/* Tier 0: Global All-Disciplines Root */}
              {globalRootPool && (
                <div
                  data-flip-id={globalRootPool.id}
                  className="rounded-xl border border-neutral-300 bg-neutral-50/70 p-3.5 dark:border-neutral-700 dark:bg-neutral-900/70 sm:p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-teal-600/30 bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-800 dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300">
                          {isEn ? "L0 · GLOBAL ROOT" : "L0 · 唯一全学科总根"}
                        </span>
                        <span className="text-sm font-bold text-neutral-950 dark:text-white">
                          {globalRootPool.shortName}
                        </span>
                        <span className="font-mono-num text-[11px] text-neutral-500 dark:text-neutral-400">
                          2025: {formatCompact(globalRootPool.totalByYear?.["2025"] || 0)} · 2026*:{" "}
                          {formatCompact(globalRootPool.totalByYear?.["2026"] || 0)}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                        {globalRootPool.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-expanded={rootExpanded}
                        onClick={() => setRootExpanded((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-teal-500/50 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 cursor-pointer"
                      >
                        <span>
                          {rootExpanded
                            ? isEn
                              ? "Collapse Tree"
                              : "折叠目录树"
                            : isEn
                              ? "Expand CNS + 8 Realms"
                              : "展开 CNS + 8大总域"}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            rootExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectPoolPreset(globalRootPool.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-neutral-950 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700 dark:bg-white dark:text-neutral-950 dark:hover:bg-teal-300 cursor-pointer"
                      >
                        {isEn ? "Use Global Root →" : "设为全局底座 →"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tier 1: Direct Children of Global Root (CNS Flagships + 8 Realm Corpora) */}
              <AnimatedCollapse open={rootExpanded || expandAllTree}>
                <div className="space-y-3 border-l-2 border-neutral-200 pl-3 sm:pl-5 dark:border-neutral-800">
                  {/* Cross-Disciplinary CNS Branch */}
                  {cnsFlagshipPool && (
                    <div
                      data-flip-id={cnsFlagshipPool.id}
                      className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-neutral-950"
                    >
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded border border-neutral-300 bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                              {isEn ? "L1 · CROSS-REALM" : "L1 · 跨界综合顶刊"}
                            </span>
                            <span className="text-xs font-bold text-neutral-950 dark:text-white sm:text-sm">
                              {cnsFlagshipPool.shortName}
                            </span>
                            <span className="rounded border border-teal-500/30 bg-teal-50 px-1.5 py-0 text-[10px] font-semibold text-teal-700 dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300">
                              {isEn
                                ? `${cnsFlagshipPool.venueCount} venues`
                                : `${cnsFlagshipPool.venueCount} 刊`}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0 text-[10px] font-medium ${PREPRINT_SERVERS.biorxiv.pillClass}`}
                            >
                              {PREPRINT_SERVERS.biorxiv.label}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                            {cnsFlagshipPool.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 shrink-0 sm:justify-end">
                          <span className="font-mono-num text-[11px] text-neutral-500 dark:text-neutral-400">
                            25: {formatInt(cnsFlagshipPool.totalByYear?.["2025"] || 0)} · 26*:{" "}
                            {formatInt(cnsFlagshipPool.totalByYear?.["2026"] || 0)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectPoolPreset(cnsFlagshipPool.id)}
                            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-teal-700 transition hover:border-teal-500 hover:bg-teal-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-teal-300 cursor-pointer"
                          >
                            {isEn ? "Use Pool →" : "设为底座 →"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 8 MECE Realm Tree Branches */}
                  {realmTreeNodes.map(({ realm, globalPool, flagshipPool, subPools }) => {
                    if (!globalPool) return null;
                    const realmOpen =
                      expandAllTree ||
                      activeRealm === realm.id ||
                      Boolean(expandedRealmNodes[realm.id]);
                    const flagshipOpen = flagshipPool
                      ? expandAllTree || Boolean(expandedFlagshipNodes[flagshipPool.id])
                      : false;
                    const globalPp =
                      PREPRINT_SERVERS[
                        globalPool.defaultPreprint ??
                          resolvePoolPreprintServer(globalPool.id, undefined, "auto")
                      ];

                    return (
                      <div
                        key={realm.id}
                        data-flip-id={globalPool.id}
                        className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-neutral-950"
                      >
                        {/* Depth 1: Realm MECE Full Corpus */}
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded border px-1.5 py-0 text-[10px] font-bold ${realm.pillClass}`}
                              >
                                L1 · {realm.roman}
                              </span>
                              <span className="text-xs font-bold text-neutral-950 dark:text-white sm:text-sm">
                                {globalPool.shortName}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0 text-[10px] font-medium ${globalPp.pillClass}`}
                              >
                                {globalPp.label}
                              </span>
                              <span className="font-mono-num text-[11px] text-neutral-500 dark:text-neutral-400">
                                25: {formatCompact(globalPool.totalByYear?.["2025"] || 0)} · 26*:{" "}
                                {formatCompact(globalPool.totalByYear?.["2026"] || 0)}
                              </span>
                            </div>
                            <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                              {globalPool.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {flagshipPool && (
                              <button
                                type="button"
                                aria-expanded={realmOpen}
                                onClick={() =>
                                  setExpandedRealmNodes((prev) => ({
                                    ...prev,
                                    [realm.id]: !realmOpen,
                                  }))
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 transition hover:border-teal-500/50 hover:text-teal-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:text-teal-300 cursor-pointer"
                              >
                                <span>
                                  {realmOpen
                                    ? isEn
                                      ? `Hide Top ${flagshipPool.venueCount}`
                                      : `收起域顶刊 (${flagshipPool.venueCount}刊)`
                                    : isEn
                                      ? `Top ${flagshipPool.venueCount} Venues`
                                      : `展开顶刊全集 (${flagshipPool.venueCount}刊)`}
                                </span>
                                <ChevronDown
                                  className={`h-3 w-3 transition-transform duration-200 ${
                                    realmOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onSelectPoolPreset(globalPool.id)}
                              className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-teal-700 transition hover:border-teal-500 hover:bg-teal-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-teal-300 cursor-pointer"
                            >
                              {isEn ? "Use Realm →" : "设为总域底座 →"}
                            </button>
                          </div>
                        </div>

                        {/* Depth 2: Realm Flagship Venue Catalog */}
                        {flagshipPool && (
                          <AnimatedCollapse open={realmOpen}>
                            <div className="mt-3 space-y-2.5 border-l-2 border-neutral-200 pl-3 sm:pl-4 dark:border-neutral-800">
                              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-900/60">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="rounded border border-neutral-300 bg-white px-1.5 py-0 text-[10px] font-semibold text-neutral-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300">
                                        {isEn ? "L2 · REALM FLAGSHIPS" : "L2 · 域权威顶刊全集"}
                                      </span>
                                      <span className="text-xs font-bold text-neutral-950 dark:text-white">
                                        {flagshipPool.shortName}
                                      </span>
                                      <span className="rounded border border-teal-500/30 bg-teal-50 px-1.5 py-0 text-[10px] font-semibold text-teal-700 dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300">
                                        {isEn
                                          ? `${flagshipPool.venueCount} venues`
                                          : `${flagshipPool.venueCount} 刊`}
                                      </span>
                                      <span className="font-mono-num text-[10.5px] text-neutral-500 dark:text-neutral-400">
                                        25: {formatInt(flagshipPool.totalByYear?.["2025"] || 0)} · 26*:{" "}
                                        {formatInt(flagshipPool.totalByYear?.["2026"] || 0)}
                                      </span>
                                    </div>
                                    <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                                      {flagshipPool.description}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    {subPools.length > 0 && (
                                      <button
                                        type="button"
                                        aria-expanded={flagshipOpen}
                                        onClick={() =>
                                          setExpandedFlagshipNodes((prev) => ({
                                            ...prev,
                                            [flagshipPool.id]: !flagshipOpen,
                                          }))
                                        }
                                        className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 transition hover:border-teal-500/50 hover:text-teal-800 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:text-teal-300 cursor-pointer"
                                      >
                                        <span>
                                          {flagshipOpen
                                            ? isEn
                                              ? `Hide ${subPools.length} Subfields`
                                              : `收起 ${subPools.length} 个细分池`
                                            : isEn
                                              ? `${subPools.length} Subfield Pools`
                                              : `展开 ${subPools.length} 个细分方向池`}
                                        </span>
                                        <ChevronDown
                                          className={`h-3 w-3 transition-transform duration-200 ${
                                            flagshipOpen ? "rotate-180" : ""
                                          }`}
                                        />
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => onSelectPoolPreset(flagshipPool.id)}
                                      className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-teal-700 transition hover:border-teal-500 hover:bg-teal-50 dark:border-neutral-700 dark:bg-neutral-950 dark:text-teal-300 cursor-pointer"
                                    >
                                      {isEn ? "Use Flagships →" : "设为顶刊全集 →"}
                                    </button>
                                  </div>
                                </div>

                                {/* Depth 3: Subfield Venue Pools */}
                                {subPools.length > 0 && (
                                  <AnimatedCollapse open={flagshipOpen}>
                                    <div className="mt-3 border-l-2 border-dashed border-neutral-200 pl-2.5 sm:pl-4 dark:border-neutral-800">
                                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                        {subPools.map((sub) => {
                                          const subTot25 = sub.totalByYear?.["2025"] || 0;
                                          const subTot26 = sub.totalByYear?.["2026"] || 0;
                                          const subPpId =
                                            sub.defaultPreprint ??
                                            resolvePoolPreprintServer(sub.id, undefined, "auto");
                                          const subPp = PREPRINT_SERVERS[subPpId];
                                          return (
                                            <button
                                              key={sub.id}
                                              type="button"
                                              onClick={() => onSelectPoolPreset(sub.id)}
                                              className="group flex min-w-0 flex-col justify-between gap-2 rounded-lg border border-neutral-200 bg-white p-3 text-left transition hover:border-teal-500/60 hover:bg-neutral-50/70 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:bg-neutral-900 cursor-pointer"
                                            >
                                              <div className="space-y-1">
                                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                                  <span className="text-xs font-bold text-neutral-950 group-hover:text-teal-700 dark:text-neutral-100 dark:group-hover:text-teal-300">
                                                    {sub.shortName}
                                                  </span>
                                                  <div className="flex items-center gap-1">
                                                    <span className="rounded border border-neutral-200 bg-neutral-50 px-1 py-0 text-[9.5px] font-semibold text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                                                      {isEn
                                                        ? `${sub.venueCount}v`
                                                        : `${sub.venueCount}刊`}
                                                    </span>
                                                    <span
                                                      className={`rounded border px-1.5 py-0 text-[9.5px] font-medium ${subPp.pillClass}`}
                                                    >
                                                      {subPp.label}
                                                    </span>
                                                  </div>
                                                </div>
                                                <p className="line-clamp-2 text-[10.5px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                                                  {sub.description}
                                                </p>
                                              </div>
                                              <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-1.5 font-mono-num text-[10px] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                                                <span>
                                                  25: {formatInt(subTot25)} · 26*: {formatInt(subTot26)}
                                                </span>
                                                <span className="font-sans shrink-0 whitespace-nowrap font-semibold text-teal-700 dark:text-teal-400">
                                                  {isEn ? "Use →" : "设为底座 →"}
                                                </span>
                                              </div>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </AnimatedCollapse>
                                )}
                              </div>
                            </div>
                          </AnimatedCollapse>
                        )}
                      </div>
                    );
                  })}
                </div>
              </AnimatedCollapse>
            </div>
          </div>
        ) : (
          <div className="min-h-[520px]" aria-hidden="true" />
        )}
      </section>
    </>
  );
}
