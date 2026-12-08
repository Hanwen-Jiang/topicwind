import React, { useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Clock,
  Compass,
  Database,
  Flame,
  FolderTree,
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
  const [rootExpanded, setRootExpanded] = useState(true);
  const [expandAllTree, setExpandAllTree] = useState(false);
  const [expandedRealmNodes, setExpandedRealmNodes] = useState<Record<string, boolean>>({});
  const [expandedFlagshipNodes, setExpandedFlagshipNodes] = useState<Record<string, boolean>>({});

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

  const treePools = useMemo(
    () =>
      localizedPools
        .filter((p) => !p.hiddenFromTree)
        .sort((a, b) => (a.treeOrder ?? 999) - (b.treeOrder ?? 999)),
    [localizedPools]
  );

  const poolChildrenMap = useMemo(() => {
    const map = new Map<string, VenuePoolMeta[]>();
    for (const p of treePools) {
      if (p.parentId) {
        const list = map.get(p.parentId) ?? [];
        list.push(p);
        map.set(p.parentId, list);
      }
    }
    return map;
  }, [treePools]);

  const globalRootPool = useMemo(
    () => treePools.find((p) => p.id === "field-all-global"),
    [treePools]
  );

  const cnsFlagshipPool = useMemo(
    () => treePools.find((p) => p.id === "cns-flagship"),
    [treePools]
  );

  const totalFlagshipVenues = useMemo(() => {
    const cnsCount = cnsFlagshipPool?.venueCount || 0;
    const realmFlagshipCount = treePools
      .filter((p) => p.treeDepth === 2)
      .reduce((acc, p) => acc + (p.venueCount || 0), 0);
    return cnsCount + realmFlagshipCount;
  }, [treePools, cnsFlagshipPool]);

  const realmTreeNodes = useMemo(() => {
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
  }, [treePools, poolChildrenMap, activeRealm, showAllPoolsInRealm]);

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
    `${activeRealm}:${showAllPoolsInRealm}:${expandAllTree}`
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
                  ? `8 Realms · ${treePools.length || 48}-Pool Containment Tree · ${totalFlagshipVenues || 546} Flagship Venues · 6 Preprint Routers`
                  : `8 大均衡总域 · ${treePools.length || 48} 层级目录树 · ${totalFlagshipVenues || 546} 去重顶刊会 · 6 大预印本路由`}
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
                  ? `${cards.length} curated tracks · ${treePools.length || 48} hierarchical pools`
                  : `${cards.length} 条追踪赛道 · ${treePools.length || 48} 个层级底座`}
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

      {/* ZONE D: 4-Tier Global-to-Subfield Containment Directory Tree */}
      <section
        id="section-pools"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <FolderTree className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                <h2 className="text-base font-bold text-neutral-950 dark:text-white">
                  {isEn
                    ? `Global Corpus & Flagship Venue Containment Tree (${treePools.length})`
                    : `全学科文献与权威顶刊包含目录树 (${treePools.length})`}
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                {isEn
                  ? `Hierarchy: Global Corpus ⊃ 8 MECE Realm Corpora ⊃ Realm Flagship Catalogs (${totalFlagshipVenues} venues) ⊃ Subfield Pools. Click any level to set as search denominator.`
                  : `集合包含树：全球总库 ⊃ 八大总域全库（26个一级学科互斥全覆盖） ⊃ 域旗舰顶刊全集（${totalFlagshipVenues} 刊） ⊃ 细分方向顶刊池。`}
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
                            {isEn ? "Use Corpus →" : "设为全库底座 →"}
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
      </section>
    </div>
  );
}
