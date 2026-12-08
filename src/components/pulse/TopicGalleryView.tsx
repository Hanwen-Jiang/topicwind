import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Compass, Sparkles } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { useTheme } from "../../theme/context";
import { REALM_SWITCHER_ITEMS } from "../../shared/realmRoutes";
import type {
  CuratedPackCardMeta,
  ConvergenceTagId,
  KnowledgeRealmId,
  RealmFilterKey,
  VenuePoolMeta,
} from "../../types/lens";
import { INITIAL_HERO_STATS } from "../../shared/initialHeroData";
import GalleryShowcaseSection from "./GalleryShowcaseSection";

const LazyShaderBackground = lazy(() =>
  import("@/components/ui/grain-gradient-truchet").then((m) => ({
    default: m.ShaderBackground,
  }))
);

const LazyFluidParticlesBackground = lazy(() =>
  import("@/components/ui/fluid-particles-background").then((m) => ({
    default: m.FluidParticlesBackground,
  }))
);

const LazyImpactDomainLeaderboard = lazy(() =>
  import("./ImpactDomainLeaderboard").then((m) => ({
    default: m.ImpactDomainLeaderboard,
  }))
);

const LazyGalleryBelowFoldSections = lazy(
  () => import("./GalleryBelowFoldSections")
);

interface TopicGalleryViewProps {
  cards: CuratedPackCardMeta[];
  pools: VenuePoolMeta[];
  fullDataReady?: boolean;
  belowFoldActivated?: boolean;
  onActivateBelowFold?: () => void;
  activeRealm: RealmFilterKey;
  onSelectRealm: (realm: RealmFilterKey) => void;
  heroSearchBar: React.ReactNode;
  onSelectPack: (packId: string) => void;
  onQuickExplorePool: (poolId: string, topicQuery: string) => void;
  onSelectPoolPreset: (poolId: string) => void;
}

export function TopicGalleryView({
  cards,
  pools,
  fullDataReady = false,
  belowFoldActivated = false,
  onActivateBelowFold,
  activeRealm,
  onSelectRealm,
  heroSearchBar,
  onSelectPack,
  onQuickExplorePool,
  onSelectPoolPreset,
}: TopicGalleryViewProps) {
  const { isEn } = useI18n();
  const { isDark } = useTheme();
  const [selectedConvergenceTag, setSelectedConvergenceTag] = useState<
    ConvergenceTagId | "all"
  >("all");
  const [showBelowFoldExplorer, setShowBelowFoldExplorer] = useState(false);
  const [canAnimateCanvases, setCanAnimateCanvases] = useState(false);
  const [showDesktopEntropy, setShowDesktopEntropy] = useState(false);
  const rankingSentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (belowFoldActivated || !onActivateBelowFold) return;
    const el = rankingSentinelRef.current;
    if (!el || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          onActivateBelowFold();
        }
      },
      { rootMargin: "160px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [belowFoldActivated, onActivateBelowFold]);

  useEffect(() => {
    if (!belowFoldActivated || !fullDataReady || showBelowFoldExplorer) return;
    let timer = 0;
    const raf = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        setShowBelowFoldExplorer(true);
      }, 16);
    });
    return () => {
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
    };
  }, [belowFoldActivated, fullDataReady, showBelowFoldExplorer]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.innerWidth < 768 ||
      (typeof window.matchMedia === "function" &&
        window.matchMedia("(pointer: coarse)").matches)
    ) {
      return;
    }
    let cancelled = false;
    let timer = 0;
    let idleId = 0;
    const runProbe = () => {
      if (cancelled) return;
      void import("@/lib/motionEnv").then(
        ({ isReducedMotionPreferred, isSoftwareWebGLRenderer }) => {
          if (cancelled) return;
          if (!isReducedMotionPreferred() && !isSoftwareWebGLRenderer()) {
            setCanAnimateCanvases(true);
            setShowDesktopEntropy(true);
          }
        }
      );
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      idleId = w.requestIdleCallback(runProbe, { timeout: 900 });
    } else {
      timer = window.setTimeout(runProbe, 280);
    }
    return () => {
      cancelled = true;
      if (idleId && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
      if (timer) clearTimeout(timer);
    };
  }, []);

  const realmCounts = useMemo(() => {
    if (
      !fullDataReady ||
      cards.length === 0 ||
      cards.length === INITIAL_HERO_STATS.totalTracks
    ) {
      return INITIAL_HERO_STATS.realmCounts;
    }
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
    for (const c of cards) {
      if (c.realmId && c.realmId in map) {
        map[c.realmId as KnowledgeRealmId] += 1;
      }
      if (c.convergenceTags && c.convergenceTags.length > 0) convergenceCnt += 1;
    }
    return { map, convergenceCnt };
  }, [fullDataReady, cards]);

  const totalTrackCount =
    fullDataReady && cards.length > 0 ? cards.length : INITIAL_HERO_STATS.totalTracks;
  const visiblePoolItems = useMemo(
    () => (pools.length > 0 ? pools.filter((p) => !p.hiddenFromTree) : []),
    [pools]
  );
  const totalTreePoolsCount =
    visiblePoolItems.length > 0 ? visiblePoolItems.length : INITIAL_HERO_STATS.totalTreePools;
  const totalFlagshipVenues = useMemo(() => {
    if (visiblePoolItems.length === 0) {
      return INITIAL_HERO_STATS.totalFlagshipVenues;
    }
    const cnsCount = visiblePoolItems.find((p) => p.id === "cns-flagship")?.venueCount || 0;
    const realmFlagshipCount = visiblePoolItems
      .filter((p) => p.treeDepth === 2)
      .reduce((acc, p) => acc + (p.venueCount || 0), 0);
    return cnsCount + realmFlagshipCount;
  }, [visiblePoolItems]);

  return (
    <div className="space-y-8 pb-12">
      {/* ZONE A: Monochrome Hero Observatory + Animated Canvases + Search Bar + 8-Realm Router */}
      <section className="relative z-30 border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-black">
        <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(120%_90%_at_18%_12%,rgba(20,184,166,0.13),transparent_58%),radial-gradient(95%_85%_at_84%_18%,rgba(56,189,248,0.10),transparent_55%)] dark:bg-[radial-gradient(120%_90%_at_18%_12%,rgba(13,148,136,0.20),transparent_60%),radial-gradient(95%_85%_at_84%_18%,rgba(14,116,144,0.15),transparent_55%)]">
          {canAnimateCanvases && (
            <Suspense fallback={null}>
              <div className="pointer-events-none absolute inset-0 opacity-60">
                <LazyShaderBackground
                  palette={isDark ? "breeze-dark" : "breeze-light"}
                  timeScale={0.25}
                  className="h-full w-full"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 opacity-45">
                <LazyFluidParticlesBackground
                  particleCount={90}
                  theme={isDark ? "dark" : "light"}
                  className="bg-transparent"
                />
              </div>
            </Suspense>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-white/35 to-white dark:via-black/45 dark:to-black" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 pb-8 pt-8 sm:px-6 sm:pt-10 lg:px-8">
          <div className="mx-auto max-w-3xl space-y-3 text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white/90 px-3 py-1 text-[11px] font-medium text-neutral-700 shadow-2xs dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-300">
              <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>
                {isEn
                  ? `8 Realms · ${totalTreePoolsCount}-Pool Containment Tree · ${totalFlagshipVenues} Flagship Venues · 6 Preprint Routers`
                  : `8 大均衡总域 · ${totalTreePoolsCount} 层级目录树 · ${totalFlagshipVenues} 去重顶刊会 · 6 大预印本路由`}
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
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-neutral-600 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <Compass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                {isEn
                  ? "Navigate Knowledge Realms (/realm/:slug)"
                  : "八大均衡知识总域 & 第九跨界收敛矩阵 (/realm/:slug)"}
              </span>
              <span className="font-mono-num">
                {isEn
                  ? `${totalTrackCount} curated tracks · ${totalTreePoolsCount} hierarchical pools`
                  : `${totalTrackCount} 条追踪赛道 · ${totalTreePoolsCount} 个层级底座`}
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
                <span
                  className={`font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                    activeRealm === "all"
                      ? "bg-white/20 text-white dark:bg-neutral-900/15 dark:text-neutral-950"
                      : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                  }`}
                >
                  {totalTrackCount}
                </span>
              </button>

              {REALM_SWITCHER_ITEMS.map((realm) => {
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
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          isActive ? "text-white dark:text-neutral-950" : "text-neutral-600 dark:text-neutral-300"
                        }`}
                      >
                        {realm.roman}
                      </span>
                      <span className="truncate font-semibold">
                        {isEn ? realm.shortEn : realm.shortZh}
                      </span>
                    </span>
                    <span
                      className={`font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                        isActive
                          ? "bg-white/20 text-white dark:bg-neutral-900/15 dark:text-neutral-950"
                          : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                      }`}
                    >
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
                <span
                  className={`font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                    activeRealm === "convergence"
                      ? "bg-white/20 text-white dark:bg-neutral-950/15 dark:text-neutral-950"
                      : "bg-teal-100/80 text-teal-900 dark:bg-teal-900/60 dark:text-teal-200"
                  }`}
                >
                  {realmCounts.convergenceCnt}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Zone B + Zone C1 + Active Realm Banners (synchronous atomic commit for CLS = 0) */}
      <div className="space-y-8">
        <GalleryShowcaseSection
          cards={cards}
          activeRealm={activeRealm}
          selectedConvergenceTag={selectedConvergenceTag}
          onSelectConvergenceTag={setSelectedConvergenceTag}
          onSelectRealm={onSelectRealm}
          showDesktopEntropy={showDesktopEntropy}
          onSelectPack={onSelectPack}
          onQuickExplorePool={onQuickExplorePool}
        />
      </div>

      {/* ZONE C1.5: 8-Domain Half-Life Calibrated Leaderboard */}
      <div
        id="section-ranking"
        ref={rankingSentinelRef}
      >
        {belowFoldActivated && fullDataReady ? (
          <Suspense fallback={<div className="min-h-[420px]" aria-hidden="true" />}>
            <LazyImpactDomainLeaderboard
              cards={cards}
              pools={pools}
              onSelectPack={onSelectPack}
              onQuickExplorePool={onQuickExplorePool}
            />
          </Suspense>
        ) : (
          <div className="min-h-[420px]" aria-hidden="true" />
        )}
      </div>

      {/* ZONE C2 & ZONE D: Explorer Grid & 4-Tier Containment Tree (demand + viewport loaded) */}
      {belowFoldActivated && fullDataReady && showBelowFoldExplorer ? (
        <Suspense
          fallback={
            <>
              <section
                id="section-tracks"
                className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
              >
                <div className="min-h-[640px]" aria-hidden="true" />
              </section>
              <section
                id="section-pools"
                className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
              >
                <div className="min-h-[520px]" aria-hidden="true" />
              </section>
            </>
          }
        >
          <LazyGalleryBelowFoldSections
            cards={cards}
            pools={pools}
            activeRealm={activeRealm}
            selectedConvergenceTag={selectedConvergenceTag}
            onSelectPack={onSelectPack}
            onSelectPoolPreset={onSelectPoolPreset}
          />
        </Suspense>
      ) : (
        <>
          <section
            id="section-tracks"
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
          >
            <div className="min-h-[640px]" aria-hidden="true" />
          </section>
          <section
            id="section-pools"
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
          >
            <div className="min-h-[520px]" aria-hidden="true" />
          </section>
        </>
      )}
    </div>
  );
}
