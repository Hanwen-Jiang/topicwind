import React, { useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Clock,
  Compass,
  Database,
  Flame,
  Layers,
  Radar,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AnimatedCollapse } from "@/components/ui/animated-collapse";
import { Badge } from "@/components/ui/badge";
import { Entropy } from "@/components/ui/entropy";
import { FluidParticlesBackground } from "@/components/ui/fluid-particles-background";
import { ShaderBackground } from "@/components/ui/grain-gradient-truchet";
import { useAnimatedFilterGrid } from "@/lib/useAnimatedFilterGrid";
import { useI18n } from "../../i18n/context";
import { useTheme } from "../../theme/context";
import {
  POOL_GROUP_I18N,
  localizeCard,
  localizeConvergenceTag,
  localizePool,
} from "../../i18n/catalog";
import { resolveDomainSpec } from "../../shared/domainClassifier";
import {
  CONVERGENCE_TAGS,
  KNOWLEDGE_REALMS,
  PREPRINT_SERVERS,
  PREPRINT_SERVER_IDS,
  REALM_BY_ID,
  inferCardConvergenceTags,
  resolveCardRealm,
  resolvePoolPreprintServer,
} from "../../shared/realmsPreprints";
import type {
  ConvergenceTagId,
  CuratedPackCardMeta,
  KnowledgeRealmId,
  PoolGroupKey,
  RealmFilterKey,
  VenuePoolMeta,
} from "../../types/lens";
import { formatCompact, formatInt, formatSignedPct } from "../../utils/format";
import { ImpactDomainLeaderboard } from "./ImpactDomainLeaderboard";

interface TopicGalleryViewProps {
  cards: CuratedPackCardMeta[];
  pools: VenuePoolMeta[];
  activeRealm: RealmFilterKey;
  onSelectRealm: (realm: RealmFilterKey) => void;
  heroSearchBar: React.ReactNode;
  onSelectPack: (packId: string) => void;
  onQuickExplorePool: (poolId: string, topicQuery: string) => void;
  onSelectPoolPreset: (poolId: string) => void;
}

const SPARK_YEARS = ["2021", "2022", "2023", "2024", "2025", "2026"];

function MiniSparkline({
  values,
  highlightPositive = true,
}: {
  values: number[];
  highlightPositive?: boolean;
}) {
  const safe = values.length >= 2 ? values : [0, 0, 0, 0, 0, 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = Math.max(1e-6, max - min);
  const w = 128;
  const h = 38;
  const padX = 4;
  const padY = 5;

  const pts = safe.map((v, i) => {
    const x = padX + (i / (safe.length - 1)) * (w - padX * 2);
    const y = h - padY - ((v - min) / range) * (h - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const lastPt = pts[pts.length - 1].split(",");
  const strokeColor = highlightPositive ? "#0D9488" : "#64748B";

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-9 w-28 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts.join(" ")}
      />
      <circle
        cx={lastPt[0]}
        cy={lastPt[1]}
        r="2.8"
        fill={strokeColor}
      />
    </svg>
  );
}

export function TopicGalleryView({
  cards,
  pools,
  activeRealm,
  onSelectRealm,
  heroSearchBar,
  onSelectPack,
  onQuickExplorePool,
  onSelectPoolPreset,
}: TopicGalleryViewProps) {
  const { lang, isEn } = useI18n();
  const { isDark } = useTheme();
  const [searchFilter, setSearchFilter] = useState("");
  const [sortKey, setSortKey] = useState<"impact" | "yoy" | "volume">("impact");
  const [selectedConvergenceTag, setSelectedConvergenceTag] = useState<
    ConvergenceTagId | "all"
  >("all");
  const [showAllPoolsInRealm, setShowAllPoolsInRealm] = useState(false);
  const [showCsSubPools, setShowCsSubPools] = useState(false);

  const localizedCards = useMemo(
    () =>
      cards.map((c) => ({
        ...localizeCard(c, lang),
        resolvedRealm: resolveCardRealm(c),
        resolvedConvergence: inferCardConvergenceTags(c),
      })),
    [cards, lang]
  );

  const cardById = useMemo(
    () => Object.fromEntries(cards.map((c) => [c.packId, c])),
    [cards]
  );

  const localizedPools = useMemo(
    () => pools.map((p) => localizePool(p, lang)),
    [pools, lang]
  );

  const realmCounts = useMemo(() => {
    const map: Record<KnowledgeRealmId, number> = {
      "math-systems": 0,
      "cs-ai": 0,
      "phys-earth": 0,
      "eng-mat-energy": 0,
      "life-agri": 0,
      "med-neuro": 0,
      "econ-soc-law": 0,
      "humanities-arts": 0,
    };
    let convergenceCnt = 0;
    for (const c of localizedCards) {
      map[c.resolvedRealm] += 1;
      if (c.resolvedConvergence.length > 0) convergenceCnt += 1;
    }
    return { map, convergenceCnt };
  }, [localizedCards]);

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

  const spotlightCards = useMemo(() => {
    const base = realmFilteredCards.length > 0 ? realmFilteredCards : localizedCards;
    return [...base]
      .sort(
        (a, b) =>
          (b.impactSummary?.compositeScore ?? 0) -
            (a.impactSummary?.compositeScore ?? 0) ||
          (b.yoyLatestFullPct ?? 0) - (a.yoyLatestFullPct ?? 0)
      )
      .slice(0, 6);
  }, [realmFilteredCards, localizedCards]);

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
      return (
        (b.impactSummary?.compositeScore ?? b.yoyLatestFullPct ?? 0) -
        (a.impactSummary?.compositeScore ?? a.yoyLatestFullPct ?? 0)
      );
    });
  }, [realmFilteredCards, searchFilter, sortKey]);

  const visiblePools = useMemo(() => {
    if (
      activeRealm === "all" ||
      activeRealm === "convergence" ||
      showAllPoolsInRealm
    ) {
      return localizedPools;
    }
    const spec = REALM_BY_ID[activeRealm];
    return localizedPools.filter(
      (p) =>
        p.realmId === activeRealm ||
        p.secondaryRealmIds?.includes(activeRealm) ||
        spec?.poolIds.includes(p.id)
    );
  }, [localizedPools, activeRealm, showAllPoolsInRealm]);

  const CS_SUB_POOL_IDS = useMemo(
    () => new Set(["ai-core", "cv-cg-mm", "nlp-ir-web", "sys-sec-db"]),
    []
  );

  const groupedPools = useMemo(() => {
    const FLAGSHIP_SORT = [
      "cns-flagship",
      "math-stats-flagship",
      "ccf-a",
      "phys-mat-chem",
      "earth-climate-flagship",
      "eng-mfg-ic-flagship",
      "agri-eco-flagship",
      "biomed-neuro",
      "econ-mgmt-soc",
      "law-policy-flagship",
      "humanities-arts-flagship",
    ];
    const rankMap = new Map(FLAGSHIP_SORT.map((id, idx) => [id, idx]));

    const flagshipItems = visiblePools
      .filter(
        (p) =>
          p.group === "cross_flagship" ||
          p.id === "ccf-a" ||
          (p.group === "cs_venues" && !CS_SUB_POOL_IDS.has(p.id))
      )
      .sort(
        (a, b) => (rankMap.get(a.id) ?? 99) - (rankMap.get(b.id) ?? 99)
      );

    const globalItems = visiblePools.filter((p) => p.group === "global_fields");

    return [
      {
        key: "cross_flagship" as PoolGroupKey,
        meta: POOL_GROUP_I18N.cross_flagship,
        items: flagshipItems,
      },
      {
        key: "global_fields" as PoolGroupKey,
        meta: POOL_GROUP_I18N.global_fields,
        items: globalItems,
      },
    ].filter((g) => g.items.length > 0);
  }, [visiblePools, CS_SUB_POOL_IDS]);

  const csSubPools = useMemo(
    () =>
      visiblePools.filter((p) => CS_SUB_POOL_IDS.has(p.id)),
    [visiblePools, CS_SUB_POOL_IDS]
  );

  const activeRealmSpec =
    activeRealm !== "all" &&
    activeRealm !== "convergence" &&
    activeRealm in REALM_BY_ID
      ? REALM_BY_ID[activeRealm as KnowledgeRealmId]
      : null;

  const lastRealmSpecRef = useRef(activeRealmSpec);
  if (activeRealmSpec) {
    lastRealmSpecRef.current = activeRealmSpec;
  }
  const displayRealmSpec = activeRealmSpec ?? lastRealmSpecRef.current;

  const convergenceGridRef = useAnimatedFilterGrid<HTMLDivElement>(selectedConvergenceTag);
  const spotlightGridRef = useAnimatedFilterGrid<HTMLDivElement>(
    `${activeRealm}:${selectedConvergenceTag}`
  );
  const explorerGridRef = useAnimatedFilterGrid<HTMLDivElement>(
    `${activeRealm}:${selectedConvergenceTag}:${sortKey}:${searchFilter.trim()}`
  );
  const poolsContainerRef = useAnimatedFilterGrid<HTMLDivElement>(
    `${activeRealm}:${showAllPoolsInRealm}:${showCsSubPools}`
  );

  return (
    <div className="space-y-8 pb-12">
      {/* ZONE A: Monochrome Hero Observatory + Animated Canvases + Search Bar + 8-Realm Router */}
      <section className="relative z-30 border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-black">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="pointer-events-none absolute inset-0 opacity-60">
            <ShaderBackground
              palette={isDark ? "breeze-dark" : "breeze-light"}
              timeScale={0.25}
              className="h-full w-full"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 opacity-45">
            <FluidParticlesBackground
              particleCount={90}
              theme={isDark ? "dark" : "light"}
              className="bg-transparent"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-white/35 to-white dark:via-black/45 dark:to-black" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 pb-8 pt-8 sm:px-6 sm:pt-10 lg:px-8">
          <div className="mx-auto max-w-3xl space-y-3 text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white/90 px-3 py-1 text-[11px] font-medium text-neutral-700 shadow-2xs dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-300">
              <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>
                {isEn
                  ? "8 Knowledge Realms · 26 Deduplicated Pools · 6 Preprint Routers · Half-Life Calibrated"
                  : "8 大均衡知识总域 · 26 个去重刊会底座 · 6 大预印本时滞路由 · 半衰期校准"}
              </span>
            </div>
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-neutral-950 sm:text-[42px] sm:leading-[1.15] dark:text-white">
              {isEn ? "Read the Winds of Academic Frontier" : "知学术之风，察前沿之潮"}
            </h1>
            <p className="mx-auto max-w-2xl text-xs leading-relaxed text-neutral-600 sm:text-sm dark:text-neutral-400">
              {isEn
                ? "Google Trends for Scholarship — Track deflated publication share, 2026* YTD trajectories, and multi-preprint lead-lag across top journals, conferences, and repositories (arXiv · bioRxiv · medRxiv · ChemRxiv · SSRN · PsyArXiv)."
                : "学术版 Google Trends —— 横跨纯数、计算机、物化地、工科能源、生命农林、医药神经、法政经济与人文艺术，穿透扩招泡沫观察 2026* 在途走势与六大预印本先行时滞。"}
            </p>
          </div>

          {/* Embedded Hero Search Bar */}
          {heroSearchBar}

          {/* Balanced 8 Realms + 9th Convergence Matrix Switcher (/realm/:slug) */}
          <div className="mx-auto max-w-6xl space-y-2.5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <Compass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                {isEn
                  ? "Navigate Knowledge Realms (/realm/:slug)"
                  : "八大均衡知识总域 & 第九跨界收敛矩阵 (/realm/:slug)"}
              </span>
              <span className="font-mono-num">
                {isEn
                  ? `${cards.length} curated tracks · ${pools.length} baseline pools`
                  : `${cards.length} 条追踪赛道 · ${pools.length} 个去重刊会底座`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
              <button
                type="button"
                onClick={() => onSelectRealm("all")}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                  activeRealm === "all"
                    ? "border-neutral-950 bg-neutral-950 text-white shadow-sm dark:border-white dark:bg-white dark:text-neutral-950"
                    : "border-neutral-200 bg-white/90 text-neutral-700 hover:border-teal-500/40 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-300 dark:hover:bg-neutral-900"
                }`}
              >
                <span className="truncate">
                  {isEn ? "All Realms" : "全部总域全景"}
                </span>
                <span className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px] opacity-80 bg-neutral-500/15">
                  {cards.length}
                </span>
              </button>

              {KNOWLEDGE_REALMS.map((realm) => {
                const isActive = activeRealm === realm.id;
                const count = realmCounts.map[realm.id] || 0;
                return (
                  <button
                    key={realm.id}
                    type="button"
                    onClick={() => onSelectRealm(realm.id)}
                    className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition cursor-pointer ${
                      isActive
                        ? "border-neutral-950 bg-neutral-950 text-white shadow-sm dark:border-white dark:bg-white dark:text-neutral-950"
                        : "border-neutral-200 bg-white/90 text-neutral-700 hover:border-teal-500/40 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-300 dark:hover:bg-neutral-900"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${realm.dotClass}`}
                      />
                      <span className="font-mono text-[10px] font-bold opacity-70">
                        {realm.roman}
                      </span>
                      <span className="truncate font-semibold">
                        {isEn ? realm.shortEn : realm.shortZh}
                      </span>
                    </span>
                    <span className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px] opacity-75 bg-neutral-500/15">
                      {count}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onSelectRealm("convergence")}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                  activeRealm === "convergence"
                    ? "border-teal-700 bg-teal-700 text-white shadow-sm dark:border-teal-400 dark:bg-teal-500 dark:text-neutral-950"
                    : "border-teal-200 bg-teal-50/70 text-teal-900 hover:border-teal-500/60 dark:border-teal-900/70 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:bg-teal-950/70"
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {isEn ? "IX · Convergence" : "IX · 跨界收敛"}
                  </span>
                </span>
                <span className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px] opacity-85 bg-teal-500/20">
                  {realmCounts.convergenceCnt}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ACTIVE REALM OR CONVERGENCE MATRIX BANNER */}
      <AnimatedCollapse open={Boolean(activeRealmSpec)}>
        {displayRealmSpec && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xs dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-neutral-900 px-2 py-0.5 font-mono text-xs font-bold text-white dark:bg-white dark:text-neutral-950">
                      REALM {displayRealmSpec.roman}
                    </span>
                    <h2 className="text-lg font-extrabold text-neutral-950 dark:text-white sm:text-xl">
                      {isEn ? displayRealmSpec.titleEn : displayRealmSpec.titleZh}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                        PREPRINT_SERVERS[displayRealmSpec.defaultPreprint].pillClass
                      }`}
                    >
                      <Radar className="h-3 w-3" />
                      {isEn
                        ? `Default Preprint: ${PREPRINT_SERVERS[displayRealmSpec.defaultPreprint].label}`
                        : `默认预印本路由：${PREPRINT_SERVERS[displayRealmSpec.defaultPreprint].labelZh}`}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Clock className="h-3 w-3" />
                      {isEn
                        ? `Half-Life H=${displayRealmSpec.citedHalfLifeYears.toFixed(1)}y · Calib γ=${displayRealmSpec.halfLifeMultiplier.toFixed(2)}×`
                        : `引用半衰期 ${displayRealmSpec.citedHalfLifeYears.toFixed(1)}年 · 修正系数 γ=${displayRealmSpec.halfLifeMultiplier.toFixed(2)}×`}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {isEn
                      ? displayRealmSpec.descriptionEn
                      : displayRealmSpec.descriptionZh}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRealm("all")}
                  className="self-start rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
                >
                  {isEn ? "← Back to All Realms" : "← 返回全学科全景"}
                </button>
              </div>

              {/* 3 Clickable Frontier Probes inside Realm */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3">
                {displayRealmSpec.frontierProbes.map((probe) => {
                  const hasPack = Boolean(probe.packId && cardById[probe.packId]);
                  const ppBadge = PREPRINT_SERVERS[probe.preprintServer];
                  return (
                    <button
                      key={probe.labelEn}
                      type="button"
                      onClick={() => {
                        if (hasPack && probe.packId) {
                          onSelectPack(probe.packId);
                        } else {
                          onQuickExplorePool(probe.poolId, probe.query);
                        }
                      }}
                      className="group flex flex-col justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 text-left transition hover:border-teal-500/60 hover:bg-white dark:border-neutral-800 dark:bg-neutral-900/60 dark:hover:bg-neutral-900 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${ppBadge.pillClass}`}
                        >
                          {ppBadge.label}
                        </span>
                        <span className="text-[10px] font-medium text-neutral-400">
                          {hasPack
                            ? isEn
                              ? "Curated Pack"
                              : "即时快照包"
                            : isEn
                              ? "Live Probe"
                              : "边缘实时探测"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-neutral-900 group-hover:text-teal-700 dark:text-neutral-100 dark:group-hover:text-teal-300">
                          {isEn ? probe.labelEn : probe.labelZh}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-neutral-400 group-hover:text-teal-600" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </AnimatedCollapse>

      <AnimatedCollapse open={activeRealm === "convergence"}>
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xs dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="info">IX · CONVERGENCE MATRIX</Badge>
                  <h2 className="text-lg font-extrabold text-neutral-950 dark:text-white">
                    {isEn
                      ? "Cross-Disciplinary Convergence Matrix (X1–X7)"
                      : "第九Meta总域 · 跨界收敛创新矩阵 (X1–X7)"}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {isEn
                    ? "Track breakthrough interfaces where computing, physical sciences, medicine, climate, and social governance fuse."
                    : "聚焦 AI、数理、材料气候、生命医药与法政人文交叉引爆的七大高价值前沿碰撞带。"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedConvergenceTag("all");
                  onSelectRealm("all");
                }}
                className="self-start rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
              >
                {isEn ? "← Back to All Realms" : "← 返回全学科全景"}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedConvergenceTag("all")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  selectedConvergenceTag === "all"
                    ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                    : "border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                }`}
              >
                {isEn ? "All X1–X7 Bridges" : "全部交叉前沿"}
              </button>
              {CONVERGENCE_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => setSelectedConvergenceTag(tag.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    selectedConvergenceTag === tag.id
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold">{tag.code}</span>
                  <span>{isEn ? tag.labelEn : tag.labelZh}</span>
                </button>
              ))}
            </div>

            <div
              ref={convergenceGridRef}
              className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3"
            >
              {CONVERGENCE_TAGS.filter(
                (t) =>
                  selectedConvergenceTag === "all" || t.id === selectedConvergenceTag
              ).map((tag) => (
                <div
                  key={tag.id}
                  data-flip-id={tag.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-900/60"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10.5px] font-semibold ${tag.pillClass}`}
                      >
                        {tag.code} · {localizeConvergenceTag(tag.id, lang)}
                      </span>
                      <span className="font-mono text-[10px] text-neutral-500">
                        {PREPRINT_SERVERS[tag.defaultPreprint].label}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {isEn ? tag.descriptionEn : tag.descriptionZh}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-neutral-200/70 pt-2 dark:border-neutral-800">
                    <div className="flex flex-wrap gap-1">
                      {tag.realmIds.map((rid) => (
                        <span
                          key={rid}
                          className="rounded bg-neutral-200/70 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                        >
                          {REALM_BY_ID[rid]?.roman}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickExplorePool(tag.poolId, tag.probeQuery)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-300 cursor-pointer"
                    >
                      <span>{isEn ? "Probe Matrix" : "探测前沿"}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </AnimatedCollapse>

      {/* ZONE B: Dual-System Entropy Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                <Flame className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>
                  {isEn
                    ? "Fast-Cycle Surges vs. Deep Half-Life Paradigms"
                    : "短周期急流爆发 × 长半衰期基石范式 · 跨领域统一测量"}
                </span>
              </div>
              <p className="max-w-2xl text-xs text-neutral-500 dark:text-neutral-400">
                {isEn
                  ? "6 Preprint Repositories (arXiv · bioRxiv · medRxiv · ChemRxiv · SSRN · PsyArXiv) routed automatically across 26 benchmark pools with 2026* YTD live granularity."
                  : "按底座与学科特征自动路由六大预印本仓库，并同步在榜单与探索简报中计入 2026* YTD 在途统计期与引用半衰期 γ_d 公平校正。"}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {PREPRINT_SERVER_IDS.map((pid) => (
                  <span
                    key={pid}
                    className={`rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${PREPRINT_SERVERS[pid].pillClass}`}
                  >
                    {PREPRINT_SERVERS[pid].label}
                  </span>
                ))}
              </div>
            </div>
            <div className="hidden shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 p-1.5 sm:flex dark:border-neutral-800 dark:bg-black">
              <Entropy
                size={132}
                theme={isDark ? "dark" : "light"}
                showCaptions={false}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ZONE C1: Spotlight Leaderboard */}
      {spotlightCards.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <h2 className="text-base font-bold text-neutral-950 dark:text-white">
                {isEn
                  ? activeRealmSpec
                    ? `Spotlight in ${activeRealmSpec.titleEn}`
                    : "Rising Now · 2021–2026* Frontier Spotlight"
                  : activeRealmSpec
                    ? `${activeRealmSpec.shortZh} · 前沿风口领跑榜`
                    : "当下风口聚光灯 · 2021–2026* 爆发榜"}
              </h2>
            </div>
            <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
              {isEn ? "Click any track for deep report" : "点击卡片进入深度报告"}
            </span>
          </div>

          <div ref={spotlightGridRef} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {spotlightCards.map((card) => {
              const realmSpec = REALM_BY_ID[card.resolvedRealm];
              const domSpec = resolveDomainSpec(card.classifiedDomain);
              const ppId =
                card.preprintServer ??
                resolvePoolPreprintServer(card.poolId, domSpec.id, "auto");
              const ppBadge = PREPRINT_SERVERS[ppId];
              return (
                <button
                  key={card.packId}
                  data-flip-id={card.packId}
                  type="button"
                  onClick={() => onSelectPack(card.packId)}
                  className="group flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 text-left transition-all hover:border-teal-500/60 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-950 cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${realmSpec.pillClass}`}
                      >
                        {realmSpec.roman} ·{" "}
                        {isEn ? realmSpec.shortEn : realmSpec.shortZh}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${ppBadge.pillClass}`}
                      >
                        {ppBadge.label}
                      </span>
                    </div>
                    <h3 className="line-clamp-1 text-sm font-bold text-neutral-950 group-hover:text-teal-700 dark:text-neutral-50 dark:group-hover:text-teal-300">
                      {card.title}
                    </h3>
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                      {card.subtitle}
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-2 border-t border-neutral-100 pt-2.5 dark:border-neutral-800">
                    <div>
                      <div className="font-mono-num text-sm font-extrabold text-neutral-950 dark:text-white">
                        {card.sharePctRecent.toFixed(2)}%{" "}
                        <span className="text-[10px] font-normal text-neutral-400">
                          {isEn ? "share" : "份额"}
                        </span>
                      </div>
                      <div className="font-mono-num text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                        CAGR {formatSignedPct(card.cagrFullYearsPct)} · YoY{" "}
                        {formatSignedPct(card.yoyLatestFullPct)}
                      </div>
                    </div>
                    <MiniSparkline
                      values={card.sparkline}
                      highlightPositive={(card.yoyLatestFullPct ?? 0) >= 0}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ZONE C1.5: 8-Domain Half-Life Calibrated Leaderboard */}
      <div id="section-ranking">
        <ImpactDomainLeaderboard
          cards={cards}
          pools={pools}
          onSelectPack={onSelectPack}
          onQuickExplorePool={onQuickExplorePool}
        />
      </div>

      {/* ZONE C2: Curated Frontier Sparkline Explorer Grid */}
      <section
        id="section-tracks"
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
            const domSpec = resolveDomainSpec(card.classifiedDomain);
            const realmSpec = REALM_BY_ID[card.resolvedRealm];
            const ppId =
              card.preprintServer ??
              resolvePoolPreprintServer(card.poolId, domSpec.id, "auto");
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
                  <p className="line-clamp-2 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                    {card.subtitle}
                  </p>
                </div>

                <div className="flex items-end justify-between gap-2 border-t border-neutral-100 pt-2.5 dark:border-neutral-800">
                  <div className="space-y-0.5">
                    <div className="text-[10.5px] font-medium text-neutral-500 dark:text-neutral-400">
                      {card.poolShortName} · {formatCompact(card.totalHitsRecent)}{" "}
                      {isEn ? "works" : "篇"}
                    </div>
                    <div className="font-mono-num text-xs font-bold text-neutral-900 dark:text-neutral-100">
                      {card.sharePctRecent.toFixed(2)}%{" "}
                      <span
                        className={
                          (card.yoyLatestFullPct ?? 0) >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }
                      >
                        ({formatSignedPct(card.yoyLatestFullPct)} YoY)
                      </span>
                    </div>
                  </div>
                  <MiniSparkline
                    values={card.sparkline}
                    highlightPositive={(card.yoyLatestFullPct ?? 0) >= 0}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ZONE D: 26 Balanced Baseline Pools Observatory */}
      <section
        id="section-pools"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <h2 className="text-base font-bold text-neutral-950 dark:text-white">
                  {isEn
                    ? `Benchmark Venue & OpenAlex Domain Pools (${visiblePools.length}/${pools.length})`
                    : `去重刊会与 OpenAlex 全学科底座观测站 (${visiblePools.length}/${pools.length})`}
                </h2>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {isEn
                  ? "Select any benchmark pool to auto-route its preprint repository and set it as the search denominator."
                  : "点选任意底座池即可一键切换顶部检索式分母，并自动联动该领域对应的预印本前哨路由。"}
              </p>
            </div>

            {activeRealm !== "all" && activeRealm !== "convergence" && (
              <button
                type="button"
                aria-pressed={showAllPoolsInRealm}
                onClick={() => setShowAllPoolsInRealm((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                  showAllPoolsInRealm
                    ? "border-teal-500/50 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-300"
                    : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>
                  {showAllPoolsInRealm
                    ? isEn
                      ? "Show Only Active Realm Pools"
                      : "仅显示当前总域底座"
                    : isEn
                      ? `Show All ${pools.length} Pools`
                      : `显示全部 ${pools.length} 个底座`}
                </span>
              </button>
            )}
          </div>

          <div ref={poolsContainerRef} className="mt-5 space-y-6">
            {groupedPools.map((group) => (
              <div key={group.key} data-flip-id={group.key} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  <span>{isEn ? group.meta.en : group.meta.zh}</span>
                  <div className="flex items-center gap-2">
                    {group.key === "cross_flagship" &&
                      csSubPools.length > 0 &&
                      activeRealm !== "cs-ai" && (
                        <button
                          type="button"
                          aria-expanded={showCsSubPools}
                          onClick={() => setShowCsSubPools((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-600 transition hover:border-teal-500/50 hover:text-teal-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:text-teal-300 cursor-pointer"
                        >
                          <span>
                            {showCsSubPools
                              ? isEn
                                ? "Hide 4 CS Subfields"
                                : "收起计算机 4 个细分方向"
                              : isEn
                                ? `+${csSubPools.length} CS Subfield Pools`
                                : `展开计算机 ${csSubPools.length} 个细分方向池`}
                          </span>
                        </button>
                      )}
                    <span className="font-mono text-[11px] text-neutral-400">
                      {group.items.length}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((pool) => {
                    const tot25 = pool.totalByYear?.["2025"] || 0;
                    const tot26 = pool.totalByYear?.["2026"] || 0;
                    const ppId =
                      pool.defaultPreprint ??
                      resolvePoolPreprintServer(pool.id, undefined, "auto");
                    const ppSpec = PREPRINT_SERVERS[ppId];
                    const realmBadge =
                      pool.realmId && REALM_BY_ID[pool.realmId]
                        ? REALM_BY_ID[pool.realmId]
                        : null;
                    return (
                      <button
                        key={pool.id}
                        type="button"
                        onClick={() => onSelectPoolPreset(pool.id)}
                        className="group flex flex-col justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/50 p-3.5 text-left transition hover:border-teal-500/60 hover:bg-white dark:border-neutral-800 dark:bg-neutral-900/50 dark:hover:bg-neutral-900 cursor-pointer"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="text-xs font-bold text-neutral-950 group-hover:text-teal-700 dark:text-neutral-100 dark:group-hover:text-teal-300">
                              {pool.shortName}
                            </span>
                            <div className="flex items-center gap-1">
                              {realmBadge && (
                                <span
                                  className={`rounded border px-1 py-0 text-[9.5px] font-bold ${realmBadge.pillClass}`}
                                >
                                  {realmBadge.roman}
                                </span>
                              )}
                              <span
                                className={`rounded border px-1.5 py-0 text-[9.5px] font-medium ${ppSpec.pillClass}`}
                              >
                                {ppSpec.label}
                              </span>
                            </div>
                          </div>
                          <p className="line-clamp-2 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                            {pool.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-neutral-200/70 pt-2 font-mono-num text-[10.5px] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                          <span>
                            2025: {formatInt(tot25)} · 2026*: {formatInt(tot26)}
                          </span>
                          <span className="font-sans font-semibold text-teal-700 dark:text-teal-400">
                            {isEn ? "Use Pool →" : "设为底座 →"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {group.key === "cross_flagship" && csSubPools.length > 0 && (
                  <AnimatedCollapse open={showCsSubPools || activeRealm === "cs-ai"}>
                    <div className="mt-2 rounded-xl border border-dashed border-neutral-200 bg-neutral-50/40 p-3 dark:border-neutral-800 dark:bg-neutral-900/30">
                      <div className="mb-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                        {isEn
                          ? "Computer Science Subfield Branches (collapsed under CS Flagships by default)"
                          : "计算机学科细分分支底座（默认折叠归属于「计算机顶会与期刊」）"}
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {csSubPools.map((pool) => {
                          const tot25 = pool.totalByYear?.["2025"] || 0;
                          const tot26 = pool.totalByYear?.["2026"] || 0;
                          const ppId =
                            pool.defaultPreprint ??
                            resolvePoolPreprintServer(pool.id, undefined, "auto");
                          const ppSpec = PREPRINT_SERVERS[ppId];
                          return (
                            <button
                              key={pool.id}
                              type="button"
                              onClick={() => onSelectPoolPreset(pool.id)}
                              className="group flex flex-col justify-between gap-1.5 rounded-lg border border-neutral-200 bg-white p-3 text-left transition hover:border-teal-500/60 dark:border-neutral-800 dark:bg-neutral-950 cursor-pointer"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-xs font-bold text-neutral-950 group-hover:text-teal-700 dark:text-neutral-100 dark:group-hover:text-teal-300">
                                    {pool.shortName}
                                  </span>
                                  <span
                                    className={`rounded border px-1.5 py-0 text-[9.5px] font-medium ${ppSpec.pillClass}`}
                                  >
                                    {ppSpec.label}
                                  </span>
                                </div>
                                <p className="line-clamp-2 text-[10.5px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                                  {pool.description}
                                </p>
                              </div>
                              <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-1.5 font-mono-num text-[10px] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                                <span>
                                  25: {formatInt(tot25)} · 26*: {formatInt(tot26)}
                                </span>
                                <span className="font-sans font-semibold text-teal-700 dark:text-teal-400">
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
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
