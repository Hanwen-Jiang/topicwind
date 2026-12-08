import "@/deferred-ui.css";
import { Suspense, lazy, useMemo, useRef } from "react";
import {
  ArrowUpRight,
  Clock,
  Flame,
  Radar,
  TrendingUp,
} from "lucide-react";
import { AnimatedCollapse } from "@/components/ui/animated-collapse";
import { Badge } from "@/components/ui/badge";
import { useAnimatedFilterGrid } from "@/lib/useAnimatedFilterGrid";
import { useI18n } from "../../i18n/context";
import { useTheme } from "../../theme/context";
import { localizeCard, localizeConvergenceTag } from "../../i18n/catalog";
import {
  CONVERGENCE_TAGS,
  PREPRINT_SERVERS,
  PREPRINT_SERVER_IDS,
  REALM_BY_ID,
  inferCardConvergenceTags,
  resolveCardRealm,
  resolvePoolPreprintServer,
} from "../../shared/realmsPreprints";
import { INITIAL_SPOTLIGHT_CARDS } from "../../shared/initialHeroData";
import type {
  ConvergenceTagId,
  CuratedPackCardMeta,
  KnowledgeRealmId,
  RealmFilterKey,
} from "../../types/lens";
import { formatSignedPct } from "../../utils/format";
import { MiniSparkline } from "./MiniSparkline";

const LazyEntropy = lazy(() =>
  import("@/components/ui/entropy").then((m) => ({
    default: m.Entropy,
  }))
);

export interface GalleryShowcaseSectionProps {
  cards: CuratedPackCardMeta[];
  activeRealm: RealmFilterKey;
  selectedConvergenceTag: ConvergenceTagId | "all";
  onSelectConvergenceTag: (tag: ConvergenceTagId | "all") => void;
  onSelectRealm: (realm: RealmFilterKey) => void;
  showDesktopEntropy: boolean;
  onSelectPack: (packId: string) => void;
  onQuickExplorePool: (poolId: string, topicQuery: string) => void;
}

export default function GalleryShowcaseSection({
  cards,
  activeRealm,
  selectedConvergenceTag,
  onSelectConvergenceTag,
  onSelectRealm,
  showDesktopEntropy,
  onSelectPack,
  onQuickExplorePool,
}: GalleryShowcaseSectionProps) {
  const { lang, isEn } = useI18n();
  const { isDark } = useTheme();

  const sourceCards = cards.length > 0 ? cards : INITIAL_SPOTLIGHT_CARDS;
  const everConvergenceRef = useRef(activeRealm === "convergence");
  if (activeRealm === "convergence") {
    everConvergenceRef.current = true;
  }

  const localizedCards = useMemo(
    () =>
      sourceCards.map((c) => ({
        ...localizeCard(c, lang),
        resolvedRealm: resolveCardRealm(c),
        resolvedConvergence: inferCardConvergenceTags(c),
      })),
    [sourceCards, lang]
  );

  const cardById = useMemo(
    () => Object.fromEntries(sourceCards.map((c) => [c.packId, c])),
    [sourceCards]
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

  return (
    <>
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
                        <span className="text-[10px] font-medium text-neutral-600 dark:text-neutral-400">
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
        {(activeRealm === "convergence" || everConvergenceRef.current) && (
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
                    onSelectConvergenceTag("all");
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
                  onClick={() => onSelectConvergenceTag("all")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    selectedConvergenceTag === "all"
                      ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                      : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                  }`}
                >
                  {isEn ? "All X1–X7 Bridges" : "全部交叉前沿"}
                </button>
                {CONVERGENCE_TAGS.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelectConvergenceTag(tag.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                      selectedConvergenceTag === tag.id
                        ? "border-teal-700 bg-teal-700 text-white"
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
                        <span className="font-mono text-[10px] text-neutral-600 dark:text-neutral-400">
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
        )}
      </AnimatedCollapse>

      {/* ZONE B: Dual-System Entropy Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center sm:min-h-[148px]">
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
            {showDesktopEntropy && (
              <div className="hidden shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 p-1.5 sm:flex dark:border-neutral-800 dark:bg-black">
                <Suspense fallback={<div className="h-[132px] w-[132px]" aria-hidden="true" />}>
                  <LazyEntropy
                    size={132}
                    theme={isDark ? "dark" : "light"}
                    showCaptions={false}
                  />
                </Suspense>
              </div>
            )}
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
            <span className="text-[11px] text-neutral-600 dark:text-neutral-400">
              {isEn ? "Click any track for deep report" : "点击卡片进入深度报告"}
            </span>
          </div>

          <div
            ref={spotlightGridRef}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            {spotlightCards.slice(0, 6).map((card) => {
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
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {card.subtitle}
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-2 border-t border-neutral-100 pt-2.5 dark:border-neutral-800">
                    <div>
                      <div className="font-mono-num text-sm font-extrabold text-neutral-950 dark:text-white">
                        {card.sharePctRecent.toFixed(2)}%{" "}
                        <span className="text-[10px] font-normal text-neutral-600 dark:text-neutral-400">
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
    </>
  );
}
