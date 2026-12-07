import { useMemo, useState } from "react";
import { ArrowUpRight, Award, Layers, Search, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useI18n } from "../../i18n/context";
import { localizeCard, localizePoolShortName } from "../../i18n/catalog";
import {
  ACADEMIC_DOMAINS,
  DOMAIN_BY_ID,
  classifyAcademicDomain,
} from "../../shared/domainClassifier";
import {
  IMPACT_PRESET_ORDER,
  IMPACT_WEIGHT_PRESETS,
} from "../../shared/impactScoring";
import type {
  AcademicDomainId,
  CuratedPackCardMeta,
  ImpactWeightPreset,
  VenuePoolMeta,
} from "../../types/lens";
import { formatCompact, formatSignedPct } from "../../utils/format";

interface ImpactDomainLeaderboardProps {
  cards: CuratedPackCardMeta[];
  pools: VenuePoolMeta[];
  onSelectPack: (packId: string) => void;
  onQuickExplorePool?: (poolId: string, topicQuery: string) => void;
}

const CLASSIFIER_SAMPLES = [
  {
    zh: "KV-Cache 投机解码",
    en: "KV-Cache Speculative Decoding",
    query: "KV-cache pagedattention speculative decoding LLM serving",
  },
  {
    zh: "GLP-1 三期临床",
    en: "GLP-1 Phase-3 Trial",
    query: "semaglutide GLP-1 receptor agonist randomized clinical trial",
  },
  {
    zh: "CRISPR 先导编辑",
    en: "CRISPR Prime Editing",
    query: "CRISPR prime editing in vivo gene therapy Cas9",
  },
  {
    zh: "端到端自动驾驶",
    en: "E2E Autonomous Driving",
    query: "end-to-end autonomous driving occupancy network trajectory planning",
  },
];

export function ImpactDomainLeaderboard({
  cards,
  pools,
  onSelectPack,
  onQuickExplorePool,
}: ImpactDomainLeaderboardProps) {
  const { lang, isEn } = useI18n();
  const [preset, setPreset] = useState<ImpactWeightPreset>("balanced");
  const [selectedDomain, setSelectedDomain] = useState<AcademicDomainId | "all">(
    "all"
  );
  const [classifierQuery, setClassifierQuery] = useState<string>(
    "end-to-end autonomous driving occupancy network"
  );

  const poolMap = useMemo(
    () => Object.fromEntries(pools.map((p) => [p.id, p])),
    [pools]
  );

  const presetSpec = IMPACT_WEIGHT_PRESETS[preset];

  const domainCounts = useMemo(() => {
    const counts: Record<AcademicDomainId, number> = {
      ai_ml: 0,
      cs_sys: 0,
      robotics_eng: 0,
      life_bio: 0,
      med_neuro: 0,
      phys_chem_energy: 0,
      econ_soc: 0,
    };
    for (const c of cards) {
      const dom = c.classifiedDomain || "ai_ml";
      if (dom in counts) counts[dom] += 1;
    }
    return counts;
  }, [cards]);

  const rankedCards = useMemo(() => {
    return cards
      .filter((c) => {
        if (selectedDomain === "all") return true;
        return (c.classifiedDomain || "ai_ml") === selectedDomain;
      })
      .map((c) => {
        const local = localizeCard(c, lang);
        const imp = c.impactSummary;
        const score = imp
          ? imp.presetScores?.[preset] ?? imp.compositeScore
          : Math.min(100, Math.max(0, (c.yoyLatestFullPct || 0) / 3));
        return {
          raw: c,
          card: local,
          score,
          imp,
          domainId: c.classifiedDomain || "ai_ml",
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [cards, lang, preset, selectedDomain]);

  const classification = useMemo(
    () =>
      classifyAcademicDomain({
        text: classifierQuery || "AI reasoning",
      }),
    [classifierQuery]
  );

  const topProbEntries = useMemo(() => {
    return Object.entries(classification.scores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([domId, prob]) => ({
        spec: DOMAIN_BY_ID[domId as AcademicDomainId],
        prob,
      }));
  }, [classification]);

  const primarySpec = DOMAIN_BY_ID[classification.primaryDomain];
  const secondarySpec = classification.secondaryDomain
    ? DOMAIN_BY_ID[classification.secondaryDomain]
    : null;
  const recPool = poolMap[classification.recommendedPoolId];
  const recPoolLabel = recPool
    ? localizePoolShortName(recPool.id, recPool.shortName, lang)
    : classification.recommendedPoolId;

  return (
    <section
      id="section-ranking"
      className="relative z-10"
    >
      <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-950">
        {/* Header & White-Box Formula Banner */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-neutral-800">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isEn
                  ? "Scientometric Weighting & 7-Domain Classifier"
                  : "科学计量加权模型 × 七大学科分类排行"}
              </span>
            </div>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 dark:text-neutral-50">
              {isEn
                ? "Impact-Weighted Topic Ranking by Academic Domain"
                : "论文影响因子 · 引用 · FWCI 多维加权与分领域排行榜"}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-neutral-600 max-w-3xl leading-relaxed dark:text-neutral-400">
              {isEn
                ? "Fuses OpenAlex 2-Year Venue Impact Factor (2Y-IF), h-index, age-normalized citation velocity, field-weighted FWCI / Top 10% rate, and 25→26* YoY growth (* unclosed YTD included) into a transparent 0–100 score."
                : "融合 OpenAlex 期刊/顶会两年影响因子 (2Y-IF)、h-index、年均引用速率、学科归一化 FWCI / Top 10% 高引占比与 25→26* 同比增速（2026* 未完全收盘已计入），透明合成 0–100 加权指数。"}
            </p>
          </div>

          <div className="shrink-0 w-full lg:w-auto max-w-full min-w-0">
            <div className="text-[11px] font-medium text-neutral-500 mb-1.5 dark:text-neutral-400">
              {isEn ? "Weighting Scheme Preset" : "加权方案切换"}
            </div>
            <div className="w-full max-w-full overflow-x-auto pb-1">
              <SegmentedControl
                size="sm"
                variant="buttons"
                value={preset}
                onChange={(v) => setPreset(v as ImpactWeightPreset)}
                options={IMPACT_PRESET_ORDER.map((id) => ({
                  value: id,
                  label: isEn
                    ? IMPACT_WEIGHT_PRESETS[id].shortEn
                    : IMPACT_WEIGHT_PRESETS[id].shortZh,
                }))}
              />
            </div>
          </div>
        </div>

        {/* Formula Legend Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
          <div className="font-mono text-[11px] sm:text-xs text-neutral-800 break-words dark:text-neutral-200">
            <span className="font-semibold text-neutral-950 dark:text-neutral-50">
              {isEn ? "Formula: " : "权重公式："}
            </span>
            {isEn ? presetSpec.descriptionEn : presetSpec.descriptionZh}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-600" />
              {isEn ? "Venue 2Y-IF" : "期刊IF"} ({Math.round(presetSpec.weights.venue * 100)}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" />
              {isEn ? "Cite Rate" : "年均引用"} ({Math.round(presetSpec.weights.cite * 100)}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-violet-600" />
              {isEn ? "FWCI / Top10%" : "FWCI质量"} ({Math.round(presetSpec.weights.fwci * 100)}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
              {isEn ? "Momentum" : "增速动能"} ({Math.round(presetSpec.weights.momentum * 100)}%)
            </span>
          </div>
        </div>

        {/* Interactive Layout: Left Classifier Workbench + Right Ranked Leaderboard */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Domain Classifier Workbench */}
          <div className="lg:col-span-4 rounded-xl border border-neutral-200 bg-white p-4 min-w-0 dark:border-neutral-800 dark:bg-neutral-900/50">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>
                  {isEn ? "Interactive Domain Classifier" : "学术领域智能分类器"}
                </span>
              </div>
              <Badge tone="neutral">7 Domains</Badge>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={classifierQuery}
                onChange={(e) => setClassifierQuery(e.target.value)}
                placeholder={
                  isEn
                    ? "Enter any paper title, keyword or research topic..."
                    : "输入任意论文标题、关键词或研究方向..."
                }
                aria-label={isEn ? "Classify research topic" : "输入主题进行领域分类"}
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-teal-500"
              />
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {CLASSIFIER_SAMPLES.map((s) => (
                <button
                  key={s.en}
                  type="button"
                  onClick={() => setClassifierQuery(s.query)}
                  className="text-[11px] px-2 py-0.5 rounded-md border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:text-neutral-300"
                >
                  {isEn ? s.en : s.zh}
                </button>
              ))}
            </div>

            {/* Prediction Result Box */}
            <div className="mt-3.5 rounded-xl border border-neutral-200 bg-neutral-50 p-3 space-y-2.5 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${primarySpec.barClass}`}
                  />
                  <span className="text-xs font-bold text-neutral-950 truncate dark:text-neutral-50">
                    {isEn ? primarySpec.labelEn : primarySpec.labelZh}
                  </span>
                </div>
                <span className="text-[11px] font-mono font-semibold text-neutral-700 dark:text-neutral-300">
                  {Math.round(classification.confidence * 100)}%
                </span>
              </div>

              {secondarySpec && (
                <div className="flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-400">
                  <Layers className="w-3 h-3 text-violet-600 dark:text-violet-400 shrink-0" />
                  <span>
                    {isEn ? "Interdisciplinary w/ " : "跨学科交叉："}
                    <strong className="text-neutral-800 dark:text-neutral-200">
                      {isEn ? secondarySpec.shortEn : secondarySpec.shortZh}
                    </strong>
                  </span>
                </div>
              )}

              {/* Probability Bars */}
              <div className="space-y-1.5 pt-1">
                {topProbEntries.map(({ spec, prob }) => (
                  <div key={spec.id} className="space-y-0.5">
                    <div className="flex justify-between text-[11px] text-neutral-600 dark:text-neutral-400">
                      <span className="truncate">
                        {isEn ? spec.shortEn : spec.shortZh}
                      </span>
                      <span className="font-mono text-neutral-700 dark:text-neutral-300">
                        {(prob * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden dark:bg-neutral-800">
                      <div
                        className={`h-full rounded-full ${spec.barClass}`}
                        style={{ width: `${Math.min(100, Math.max(4, prob * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {classification.matchedSignals.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1">
                  {classification.matchedSignals.slice(0, 4).map((sig) => (
                    <span
                      key={sig}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-neutral-200 text-neutral-600 dark:bg-neutral-950 dark:border-neutral-800 dark:text-neutral-300"
                    >
                      {sig}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-1.5 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSelectedDomain(classification.primaryDomain)}
                  className="flex-1 min-w-[120px] text-[11px]"
                >
                  {isEn ? "Filter Leaderboard" : "按此领域筛选排行"}
                </Button>
                {onQuickExplorePool && (
                  <Button
                    size="sm"
                    onClick={() =>
                      onQuickExplorePool(
                        classification.recommendedPoolId,
                        classifierQuery
                      )
                    }
                    className="flex-1 min-w-[130px] text-[11px]"
                  >
                    {isEn ? `Explore · ${recPoolLabel}` : `在「${recPoolLabel}」深钻`}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Domain Filter + Impact Ranked Table */}
          <div className="lg:col-span-8 min-w-0 space-y-3">
            {/* 7-Domain Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDomain("all")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  selectedDomain === "all"
                    ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white"
                    : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50 dark:bg-neutral-900 dark:text-neutral-300 dark:border-neutral-800 dark:hover:bg-neutral-800"
                }`}
              >
                {isEn ? `All Domains (${cards.length})` : `全部领域 (${cards.length})`}
              </button>
              {ACADEMIC_DOMAINS.map((d) => {
                const cnt = domainCounts[d.id];
                const active = selectedDomain === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDomain(d.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white"
                        : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50 dark:bg-neutral-900 dark:text-neutral-300 dark:border-neutral-800 dark:hover:bg-neutral-800"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${d.barClass}`} />
                    <span>{isEn ? d.shortEn : d.shortZh}</span>
                    <span
                      className={`text-[10px] font-mono ${
                        active ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-400 dark:text-neutral-500"
                      }`}
                    >
                      {cnt}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Domain Description Notice */}
            {selectedDomain !== "all" && (
              <div className="text-xs text-neutral-600 px-3 py-2 rounded-lg border border-neutral-200 bg-neutral-50 dark:text-neutral-300 dark:border-neutral-800 dark:bg-neutral-900">
                <strong className="text-neutral-900 dark:text-neutral-100">
                  {isEn
                    ? DOMAIN_BY_ID[selectedDomain].labelEn
                    : DOMAIN_BY_ID[selectedDomain].labelZh}
                  :
                </strong>{" "}
                {isEn
                  ? DOMAIN_BY_ID[selectedDomain].descriptionEn
                  : DOMAIN_BY_ID[selectedDomain].descriptionZh}
              </div>
            )}

            {/* Leaderboard Rows */}
            <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white overflow-hidden dark:divide-neutral-800/90 dark:border-neutral-800 dark:bg-neutral-950">
              {rankedCards.map(({ raw, card, score, imp, domainId }, idx) => {
                const domSpec = DOMAIN_BY_ID[domainId];
                const comps = imp?.components;
                const w = presetSpec.weights;
                const vPart = comps ? w.venue * comps.venueImpact : 0;
                const cPart = comps ? w.cite * comps.citationImpact : 0;
                const fPart = comps ? w.fwci * comps.fwciQuality : 0;
                const mPart = comps ? w.momentum * comps.momentumGrowth : 0;

                return (
                  <button
                    key={raw.packId}
                    type="button"
                    onClick={() => onSelectPack(raw.packId)}
                    className="w-full text-left px-3.5 sm:px-4 py-3 hover:bg-neutral-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer dark:hover:bg-neutral-900/80"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span
                        className={`mt-0.5 text-xs font-mono font-bold w-6 shrink-0 ${
                          idx < 3 ? "text-teal-700 dark:text-teal-400" : "text-neutral-400 dark:text-neutral-500"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs sm:text-sm font-semibold text-neutral-950 truncate max-w-full dark:text-neutral-50">
                            {card.title}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded border shrink-0 ${domSpec.pillClass}`}
                          >
                            {isEn ? domSpec.shortEn : domSpec.shortZh}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                          <span>{card.poolShortName}</span>
                          {imp && (
                            <>
                              <span className="font-mono text-neutral-700 dark:text-neutral-300">
                                2Y-IF{" "}
                                <strong>{imp.meanVenueIf2Yr.toFixed(1)}</strong>
                              </span>
                              <span className="font-mono text-neutral-700 dark:text-neutral-300">
                                FWCI{" "}
                                <strong>{imp.meanPaperFwci.toFixed(1)}</strong>
                              </span>
                              <span className="font-mono text-neutral-700 dark:text-neutral-300">
                                Top10%{" "}
                                <strong>{imp.top10PctRate.toFixed(0)}%</strong>
                              </span>
                            </>
                          )}
                          <span className="font-mono">
                            {formatCompact(raw.totalHitsRecent)}{" "}
                            {isEn ? "papers" : "篇"}
                          </span>
                        </div>

                        {/* Stacked Contribution Bar (4 white-box weighted components) */}
                        {comps && (
                          <div className="mt-2 flex items-center gap-2 max-w-md">
                            <div className="flex-1 h-1.5 rounded-full bg-neutral-100 overflow-hidden flex dark:bg-neutral-800">
                              <div
                                className="h-full bg-teal-600"
                                style={{ width: `${vPart}%` }}
                                title={`Venue IF contribution: ${vPart.toFixed(1)}`}
                              />
                              <div
                                className="h-full bg-blue-600"
                                style={{ width: `${cPart}%` }}
                                title={`Citation rate contribution: ${cPart.toFixed(1)}`}
                              />
                              <div
                                className="h-full bg-violet-600"
                                style={{ width: `${fPart}%` }}
                                title={`FWCI quality contribution: ${fPart.toFixed(1)}`}
                              />
                              <div
                                className="h-full bg-amber-500"
                                style={{ width: `${mPart}%` }}
                                title={`Momentum contribution: ${mPart.toFixed(1)}`}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-9 sm:pl-0">
                      <div className="text-left sm:text-right">
                        <div className="text-sm sm:text-base font-mono font-bold text-neutral-950 dark:text-neutral-50">
                          {score.toFixed(1)}
                          <span className="text-[10px] font-normal text-neutral-400 dark:text-neutral-500 ml-0.5">
                            /100
                          </span>
                        </div>
                        <div
                          className={`text-[11px] font-mono ${
                            (raw.yoyLatestFullPct || 0) >= 0
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-neutral-500 dark:text-neutral-400"
                          }`}
                        >
                          25→26* {formatSignedPct(raw.yoyLatestFullPct)}
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-neutral-400 dark:text-neutral-500 shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
