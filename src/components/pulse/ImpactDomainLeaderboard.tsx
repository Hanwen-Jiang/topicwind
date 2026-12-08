import "@/deferred-ui.css";
import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Clock,
  Cpu,
  Layers,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from "lucide-react";
import { AnimatedCollapse } from "@/components/ui/animated-collapse";
import { Badge } from "@/components/ui/badge";
import { useAnimatedFilterGrid } from "@/lib/useAnimatedFilterGrid";
import { useI18n } from "../../i18n/context";
import { localizeCard, localizePoolShortName } from "../../i18n/catalog";
import {
  ACADEMIC_DOMAINS,
  DOMAIN_BY_ID,
  classifyAcademicDomain,
  normalizeAcademicDomainId,
  resolveDomainSpec,
} from "../../shared/domainClassifier";
import {
  IMPACT_PRESET_ORDER,
  IMPACT_WEIGHT_PRESETS,
  resolveHalfLifeProfile,
} from "../../shared/impactScoring";
import { resolvePoolPreprintServer, PREPRINT_SERVERS } from "../../shared/realmsPreprints";
import type {
  AcademicDomainId,
  CuratedPackCardMeta,
  ImpactWeightPreset,
  VenuePoolMeta,
} from "../../types/lens";

interface ImpactDomainLeaderboardProps {
  cards: CuratedPackCardMeta[];
  pools: VenuePoolMeta[];
  onSelectPack: (packId: string) => void;
  onQuickExplorePool?: (poolId: string, topicQuery: string) => void;
}

const CLASSIFIER_SAMPLES = [
  {
    id: "s-math",
    labelZh: "Lean 4 形式化证明",
    labelEn: "Lean 4 Proofs",
    text: '"formal verification" OR "Lean 4" OR "theorem proving"',
  },
  {
    id: "s-llm",
    labelZh: "大模型慢思考推理",
    labelEn: "LLM Reasoning RL",
    text: "DeepSeek-R1 test-time compute GRPO reinforcement learning chain-of-thought reasoning",
  },
  {
    id: "s-earth",
    labelZh: "气候临界点 AMOC",
    labelEn: "Climate AMOC Risk",
    text: "Atlantic meridional overturning circulation climate tipping point direct air capture",
  },
  {
    id: "s-eng",
    labelZh: "Chiplet 3D 集成电路",
    labelEn: "Chiplet 3D-IC",
    text: "chiplet heterogeneous integration CFET nanosheet transistor UCIe packaging",
  },
  {
    id: "s-agri",
    labelZh: "抗旱育种与土壤菌群",
    labelEn: "Crop Drought Breeding",
    text: "CRISPR prime editing crop drought resilience soil microbiome nitrogen fixation",
  },
  {
    id: "s-med",
    labelZh: "高带宽脑机接口",
    labelEn: "Speech BCI",
    text: "intracortical microelectrode array neural speech decoding brain-computer interface",
  },
  {
    id: "s-law",
    labelZh: "AI 算法监管法",
    labelEn: "AI Antitrust Law",
    text: "AI regulation algorithmic accountability antitrust liability copyright fair use",
  },
  {
    id: "s-hum",
    labelZh: "数字人文与古基因",
    labelEn: "Digital Humanities",
    text: "digital humanities computational literary stylometry archaeogenetics environmental history",
  },
];

export const ImpactDomainLeaderboard: React.FC<ImpactDomainLeaderboardProps> = ({
  cards,
  pools,
  onSelectPack,
  onQuickExplorePool,
}) => {
  const { lang, isEn } = useI18n();
  const [selectedDomain, setSelectedDomain] = useState<AcademicDomainId | "all">("all");
  const [weightPreset, setWeightPreset] = useState<ImpactWeightPreset>("balanced");
  const [halfLifeCalibrated, setHalfLifeCalibrated] = useState<boolean>(true);
  const [probeText, setProbeText] = useState<string>(CLASSIFIER_SAMPLES[0].text);
  const [probeOpen, setProbeOpen] = useState<boolean>(false);
  const [probeEverOpened, setProbeEverOpened] = useState<boolean>(false);
  const leaderboardGridRef = useAnimatedFilterGrid<HTMLDivElement>(
    `${selectedDomain}:${weightPreset}:${halfLifeCalibrated}`
  );

  const poolById = useMemo(
    () => Object.fromEntries(pools.map((p) => [p.id, p])),
    [pools]
  );

  const domainCounts = useMemo(() => {
    const counts: Record<AcademicDomainId, number> = {
      math_formal: 0,
      cs_ai: 0,
      phys_earth: 0,
      eng_mat_energy: 0,
      life_agri: 0,
      med_neuro: 0,
      econ_law_soc: 0,
      humanities_arts: 0,
    };
    for (const c of cards) {
      const dom = normalizeAcademicDomainId(c.classifiedDomain);
      counts[dom] += 1;
    }
    return counts;
  }, [cards]);

  const rankedCards = useMemo(() => {
    const list = cards
      .filter((c) => c.impactSummary)
      .filter((c) => {
        if (selectedDomain === "all") return true;
        return normalizeAcademicDomainId(c.classifiedDomain) === selectedDomain;
      })
      .map((c) => {
        const local = localizeCard(c, lang);
        const imp = c.impactSummary!;
        const domId = normalizeAcademicDomainId(c.classifiedDomain);
        const hlMeta = imp.halfLifeMeta ?? resolveHalfLifeProfile(domId, true);
        const calibratedScore =
          imp.presetScores?.[weightPreset] ?? imp.compositeScore ?? 0;
        const rawScore =
          imp.rawPresetScores?.[weightPreset] ??
          imp.rawCompositeScore ??
          calibratedScore;
        const activeScore = halfLifeCalibrated ? calibratedScore : rawScore;
        const liftPts = Number((calibratedScore - rawScore).toFixed(1));
        return {
          card: local,
          domId,
          hlMeta,
          score: activeScore,
          calibratedScore,
          rawScore,
          liftPts,
          imp,
        };
      });

    list.sort((a, b) => b.score - a.score);
    return list;
  }, [cards, lang, selectedDomain, weightPreset, halfLifeCalibrated]);

  const probeEnabled = probeOpen || probeEverOpened;

  const classification = useMemo(
    () => (probeEnabled ? classifyAcademicDomain({ text: probeText }) : null),
    [probeEnabled, probeText]
  );

  const sortedProbabilities = useMemo(() => {
    if (!classification) return [];
    return ACADEMIC_DOMAINS.map((spec) => ({
      domain: spec.id,
      score: classification.scores[spec.id] ?? 0,
      spec,
    })).sort((a, b) => b.score - a.score);
  }, [classification]);

  const primarySpec = classification
    ? resolveDomainSpec(classification.primaryDomain)
    : null;
  const secondarySpec = classification?.secondaryDomain
    ? resolveDomainSpec(classification.secondaryDomain)
    : null;
  const recPool = classification
    ? poolById[classification.recommendedPoolId]
    : undefined;
  const recPoolLabel = classification
    ? recPool
      ? localizePoolShortName(recPool.id, recPool.shortName, lang)
      : classification.recommendedPoolId
    : "";
  const presetMeta = IMPACT_WEIGHT_PRESETS[weightPreset];

  return (
    <section
      id="section-impact-ranking"
      className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_2px_16px_-8px_rgba(0,0,0,0.06)] dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-[0_6px_24px_-12px_rgba(0,0,0,0.7)] sm:p-6">
        {/* Section Header */}
        <div className="flex flex-col gap-4 border-b border-neutral-100 pb-4 lg:flex-row lg:items-start lg:justify-between dark:border-neutral-800/80">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-teal-600/10 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                <Trophy className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-base font-bold tracking-tight text-neutral-950 dark:text-white sm:text-lg">
                {isEn
                  ? "Cross-Disciplinary Impact & Half-Life Calibrated Ranking"
                  : "跨学科综合影响排行与半衰期校准模型"}
              </h2>
              <Badge tone="info">
                {isEn ? "8 Domains · γ_d = √(H_d / 3.2y)" : "8大均衡总域 · 半衰期校准"}
              </Badge>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {isEn
                ? "Balances Venue 2Y-IF, Citation Velocity, FWCI and 2026* surge. Half-Life Calibration lifts slow-citation fields (Math 11.0y, Humanities 13.5y, Econ/Law 8.8y, Eng 6.8y) onto a fair cross-domain scale."
                : "综合期刊 2Y-IF、年化引用速率、FWCI 领域归一质量与 2026* 加速动能。启用学科引用半衰期修正系数 γ_d，避免短周期唯 2Y-IF 对数学、人文、法政与工科的系统偏置。"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            {/* Interactive Half-Life Calibration Toggle */}
            <button
              type="button"
              onClick={() => setHalfLifeCalibrated((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                halfLifeCalibrated
                  ? "border-teal-500/50 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-300"
                  : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
              title={
                isEn
                  ? "Toggle discipline citation half-life calibration ON/OFF to inspect raw 2Y-IF bias"
                  : "切换学科引用半衰期校准开关，直观对比长半衰期学科修正前后排名"
              }
            >
              <Clock className="h-3.5 w-3.5" />
              <span>
                {isEn
                  ? `Half-Life Calib: ${halfLifeCalibrated ? "ON" : "OFF (Raw 2Y-IF)"}`
                  : `半衰期校准 γ_d：${halfLifeCalibrated ? "开启" : "关闭 (原2Y-IF)"}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setProbeOpen((v) => {
                  const next = !v;
                  if (next) setProbeEverOpened(true);
                  return next;
                })
              }
              aria-expanded={probeOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Cpu className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>
                {probeOpen
                  ? isEn
                    ? "Hide Classifier Workbench"
                    : "收起学科分类试验台"
                  : isEn
                    ? "Open 8-Domain Classifier Workbench"
                    : "展开 8 大总域分类器试验台"}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-neutral-400 transition-transform duration-300 ease-out ${
                  probeOpen ? "rotate-180 text-teal-600 dark:text-teal-400" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* Collapsible Live 8-Domain Classifier Workbench */}
        <AnimatedCollapse open={probeOpen}>
          {probeEnabled && classification && primarySpec && (
            <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-900/50">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  <span>
                    {isEn
                      ? "Real-time 8-Realm Taxonomy & Half-Life Routing Probe"
                      : "实时 8 大知识总域分类与多预印本路由探测"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CLASSIFIER_SAMPLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setProbeText(s.text)}
                      className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-700 hover:border-teal-500/40 hover:text-teal-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:text-teal-300 cursor-pointer"
                    >
                      {isEn ? s.labelEn : s.labelZh}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-6 space-y-2">
                  <label className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    {isEn
                      ? "Enter any research query, keyword or abstract snippet:"
                      : "输入任意研究关键词或摘要片段，实时测试 8 大总域路由结果："}
                  </label>
                  <textarea
                    rows={2}
                    value={probeText}
                    onChange={(e) => setProbeText(e.target.value)}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:border-teal-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-neutral-500 dark:text-neutral-400">
                      {isEn ? "Primary Realm:" : "主归属域："}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${primarySpec.pillClass}`}
                    >
                      {primarySpec.roman} · {isEn ? primarySpec.shortEn : primarySpec.shortZh}
                    </span>
                    <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                      {Math.round(classification.confidence * 100)}%
                    </span>
                    <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
                      H={primarySpec.citedHalfLifeYears.toFixed(1)}y · γ={primarySpec.halfLifeMultiplier.toFixed(2)}×
                    </span>
                    {secondarySpec && (
                      <>
                        <span className="text-neutral-600 dark:text-neutral-400">×</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${secondarySpec.pillClass}`}
                        >
                          {secondarySpec.roman} · {isEn ? secondarySpec.shortEn : secondarySpec.shortZh}
                        </span>
                      </>
                    )}
                  </div>

                  {onQuickExplorePool && probeText.trim() && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onQuickExplorePool(
                            classification.recommendedPoolId,
                            probeText.trim()
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-teal-700 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-teal-800 cursor-pointer"
                      >
                        <span>
                          {isEn
                            ? `Explore in Recommended Pool (${recPoolLabel})`
                            : `使用推荐底座 (${recPoolLabel}) 立即探索`}
                        </span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 space-y-1.5">
                  <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    {isEn
                      ? "8-Realm Likelihood Distribution"
                      : "八大均衡总域概率分布"}
                  </div>
                  {sortedProbabilities.map(({ domain, score, spec }) => {
                    const totalSum =
                      sortedProbabilities.reduce((a, b) => a + b.score, 0) || 1;
                    const pct = Math.min(100, Math.round((score / totalSum) * 100));
                    return (
                      <div key={domain} className="flex items-center gap-2 text-[11px]">
                        <span className="w-28 truncate font-medium text-neutral-700 dark:text-neutral-300">
                          {spec.roman} · {isEn ? spec.shortEn : spec.shortZh}
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${spec.barClass}`}
                            style={{ width: `${Math.max(2, pct)}%` }}
                          />
                        </div>
                        <span className="w-9 text-right font-mono text-neutral-500 dark:text-neutral-400">
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </AnimatedCollapse>

        {/* Controls Bar: Weight Presets + 8-Domain Filter */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Weight Scheme Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              <Scale className="h-3.5 w-3.5" />
              {isEn ? "Weighting:" : "权重视角："}
            </span>
            {IMPACT_PRESET_ORDER.map((presetId) => {
              const p = IMPACT_WEIGHT_PRESETS[presetId];
              const active = weightPreset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => setWeightPreset(presetId)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-950"
                      : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  }`}
                >
                  {isEn ? p.shortEn : p.shortZh}
                </button>
              );
            })}
          </div>

          {/* 8-Domain Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              <Layers className="h-3.5 w-3.5" />
              {isEn ? "Domain:" : "总域："}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDomain("all")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                selectedDomain === "all"
                  ? "bg-teal-700 text-white"
                  : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
            >
              {isEn ? `All (${cards.length})` : `全部 (${cards.length})`}
            </button>
            {ACADEMIC_DOMAINS.map((spec) => {
              const cnt = domainCounts[spec.id] || 0;
              if (cnt === 0) return null;
              const active = selectedDomain === spec.id;
              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => setSelectedDomain(spec.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-teal-700 text-white"
                      : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold ${
                      active ? "text-white" : "text-neutral-600 dark:text-neutral-300"
                    }`}
                  >
                    {spec.roman}
                  </span>
                  <span>{isEn ? spec.shortEn : spec.shortZh}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      active ? "text-white" : "text-neutral-600 dark:text-neutral-300"
                    }`}
                  >
                    {cnt}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Formula Caption Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 px-3 py-2 text-[11px] text-neutral-600 dark:bg-neutral-900/70 dark:text-neutral-400">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            <span className="font-medium text-neutral-800 dark:text-neutral-200">
              {isEn ? presetMeta.labelEn : presetMeta.labelZh}:
            </span>
            <span>
              {isEn ? presetMeta.descriptionEn : presetMeta.descriptionZh}
            </span>
          </div>
          {selectedDomain !== "all" && (
            <span className="text-neutral-600 dark:text-neutral-400">
              {isEn
                ? `${DOMAIN_BY_ID[selectedDomain].roman} · H=${DOMAIN_BY_ID[selectedDomain].citedHalfLifeYears.toFixed(1)}y (γ=${DOMAIN_BY_ID[selectedDomain].halfLifeMultiplier.toFixed(2)}×)`
                : `${DOMAIN_BY_ID[selectedDomain].roman} · 半衰期 ${DOMAIN_BY_ID[selectedDomain].citedHalfLifeYears.toFixed(1)}年 (修正系数 γ=${DOMAIN_BY_ID[selectedDomain].halfLifeMultiplier.toFixed(2)}×)`}
            </span>
          )}
        </div>

        {/* Ranked Leaderboard Cards */}
        <div ref={leaderboardGridRef} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {rankedCards
            .slice(0, selectedDomain === "all" ? 10 : 12)
            .map(({ card, domId, hlMeta, score, liftPts, imp }, idx) => {
              const domSpec = resolveDomainSpec(domId);
              const ppId =
                card.preprintServer ??
                resolvePoolPreprintServer(card.poolId, domId, "auto");
              const ppSpec = PREPRINT_SERVERS[ppId];
              return (
                <button
                  key={card.packId}
                  data-flip-id={card.packId}
                  type="button"
                  onClick={() => onSelectPack(card.packId)}
                  className="group flex flex-col justify-between gap-2.5 rounded-xl border border-neutral-200 bg-white p-3.5 text-left transition-all hover:border-teal-500/50 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-teal-500/40 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex h-5 w-6 items-center justify-center rounded text-[11px] font-bold font-mono ${
                            idx === 0
                              ? "bg-teal-700 text-white"
                              : idx <= 2
                                ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950"
                                : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10.5px] font-medium ${domSpec.pillClass}`}
                        >
                          {domSpec.roman} · {isEn ? domSpec.shortEn : domSpec.shortZh}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${ppSpec.pillClass}`}
                        >
                          {ppSpec.label}
                        </span>
                        {halfLifeCalibrated && hlMeta.calibrationMultiplier > 1.05 && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            H={hlMeta.citedHalfLifeYears.toFixed(1)}y · γ={hlMeta.calibrationMultiplier.toFixed(2)}×
                            {liftPts > 0.2 ? ` (+${liftPts.toFixed(1)})` : ""}
                          </span>
                        )}
                      </div>
                      <h3 className="truncate text-sm font-bold text-neutral-950 group-hover:text-teal-700 dark:text-neutral-50 dark:group-hover:text-teal-300">
                        {card.title}
                      </h3>
                      <p className="line-clamp-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                        {card.poolShortName} ·{" "}
                        {isEn
                          ? `Top-10% ${imp.top10PctRate.toFixed(0)}%`
                          : `Top-10%占比 ${imp.top10PctRate.toFixed(0)}%`}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-mono text-xl font-extrabold leading-none text-neutral-950 dark:text-white">
                        {score.toFixed(1)}
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium text-neutral-600 dark:text-neutral-400">
                        {isEn
                          ? halfLifeCalibrated
                            ? "Calib Score"
                            : "Raw 2Y Score"
                          : halfLifeCalibrated
                            ? "校准加权分"
                            : "原始 2Y-IF 分"}
                      </div>
                    </div>
                  </div>

                  {/* 4 Scientometric KPIs */}
                  <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-neutral-50 px-2.5 py-1.5 font-mono text-[11px] dark:bg-neutral-900/70">
                    <div>
                      <span className="block text-[9.5px] font-sans text-neutral-600 dark:text-neutral-400">
                        2Y-IF
                      </span>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                        {imp.meanVenueIf2Yr.toFixed(1)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9.5px] font-sans text-neutral-600 dark:text-neutral-400">
                        {isEn ? "FWCI" : "FWCI归一"}
                      </span>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                        {imp.medianPaperFwci.toFixed(2)}×
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9.5px] font-sans text-neutral-600 dark:text-neutral-400">
                        {isEn ? "Weighted#" : "权重论文"}
                      </span>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                        {imp.weightedPaperCount >= 1000
                          ? `${(imp.weightedPaperCount / 1000).toFixed(1)}k`
                          : imp.weightedPaperCount}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9.5px] font-sans text-neutral-600 dark:text-neutral-400">
                        {isEn ? "2025 YoY" : "2025 YoY"}
                      </span>
                      <span
                        className={`font-semibold ${
                          (card.yoyLatestFullPct ?? 0) >= 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {(card.yoyLatestFullPct ?? 0) >= 0 ? "+" : ""}
                        {(card.yoyLatestFullPct ?? 0).toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  {/* Mini 4-Component Contribution Bar */}
                  <div className="space-y-1">
                    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                      <div
                        className="bg-sky-500"
                        style={{
                          width: `${(imp.components.venueImpact * presetMeta.weights.venue).toFixed(1)}%`,
                        }}
                        title="Venue IF"
                      />
                      <div
                        className="bg-teal-500"
                        style={{
                          width: `${(imp.components.citationImpact * presetMeta.weights.cite).toFixed(1)}%`,
                        }}
                        title="Cite Rate"
                      />
                      <div
                        className="bg-amber-500"
                        style={{
                          width: `${(imp.components.fwciQuality * presetMeta.weights.fwci).toFixed(1)}%`,
                        }}
                        title="FWCI"
                      />
                      <div
                        className="bg-rose-500"
                        style={{
                          width: `${(imp.components.momentumGrowth * presetMeta.weights.momentum).toFixed(1)}%`,
                        }}
                        title="Momentum"
                      />
                    </div>
                  </div>
                </button>
              );
            })}
        </div>
      </div>
    </section>
  );
};
