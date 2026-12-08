import type {
  AcademicDomainId,
  AnyAcademicDomainId,
  HalfLifeCalibrationMeta,
  ImpactWeightPreset,
  RepresentativePaper,
  TrackImpactMetrics,
  VenueAffinityItem,
} from "../types/lens";
import { normalizeAcademicDomainId } from "./domainClassifier";

export interface ImpactPresetSpec {
  id: ImpactWeightPreset;
  labelZh: string;
  labelEn: string;
  shortZh: string;
  shortEn: string;
  weights: {
    venue: number;
    cite: number;
    fwci: number;
    momentum: number;
  };
  descriptionZh: string;
  descriptionEn: string;
}

export const IMPACT_WEIGHT_PRESETS: Record<
  ImpactWeightPreset,
  ImpactPresetSpec
> = {
  balanced: {
    id: "balanced",
    labelZh: "均衡学术权重 (默认)",
    labelEn: "Balanced Scientometric",
    shortZh: "均衡综合",
    shortEn: "Balanced",
    weights: { venue: 0.35, cite: 0.25, fwci: 0.25, momentum: 0.15 },
    descriptionZh:
      "0.35×半衰期校准IF + 0.25×年均引用 + 0.25×FWCI/Top10% + 0.15×近两年动能",
    descriptionEn:
      "0.35×Half-Life Venue IF + 0.25×Cite Rate + 0.25×FWCI/Top10% + 0.15×Momentum",
  },
  venue_if: {
    id: "venue_if",
    labelZh: "期刊影响因子优先 (2Y-IF)",
    labelEn: "Venue Impact Factor (2Y-IF)",
    shortZh: "顶刊/IF优先",
    shortEn: "Venue 2Y-IF",
    weights: { venue: 0.55, cite: 0.15, fwci: 0.2, momentum: 0.1 },
    descriptionZh:
      "0.55×半衰期校准2Y-IF + 0.20×FWCI + 0.15×引用 + 0.10×动能",
    descriptionEn:
      "0.55×Calibrated Venue 2Y-IF + 0.20×FWCI + 0.15×Cite Rate + 0.10×Momentum",
  },
  cite_fwci: {
    id: "cite_fwci",
    labelZh: "高引与学科归一化 FWCI 优先",
    labelEn: "Citations & FWCI Priority",
    shortZh: "高引与FWCI",
    shortEn: "Cite & FWCI",
    weights: { venue: 0.15, cite: 0.4, fwci: 0.4, momentum: 0.05 },
    descriptionZh:
      "0.40×引用速率 + 0.40×学科归一化FWCI + 0.15×期刊IF + 0.05×动能",
    descriptionEn:
      "0.40×Cite Rate + 0.40×Field-Weighted FWCI + 0.15×Venue IF + 0.05×Momentum",
  },
  yoy_surge: {
    id: "yoy_surge",
    labelZh: "前沿爆发与近两年增速优先",
    labelEn: "Surge & Momentum Priority",
    shortZh: "增速动能优先",
    shortEn: "Momentum Surge",
    weights: { venue: 0.2, cite: 0.15, fwci: 0.2, momentum: 0.45 },
    descriptionZh:
      "0.45×YoY增速与近两年占比 + 0.20×期刊IF + 0.20×FWCI + 0.15×引用",
    descriptionEn:
      "0.45×YoY Surge + 0.20×Venue IF + 0.20×FWCI + 0.15×Cite Rate",
  },
};

export const IMPACT_PRESET_ORDER: ImpactWeightPreset[] = [
  "balanced",
  "venue_if",
  "cite_fwci",
  "yoy_surge",
];

export interface DisciplineHalfLifeConfig {
  domainId: AcademicDomainId;
  citedHalfLifeYears: number;
  baselineHalfLifeYears: number;
  calibrationMultiplier: number; // sqrt(max(1, H_d / 3.2))
  decayLambda: number; // ln(2) / H_d
}

export const BASELINE_HALF_LIFE_YEARS = 3.2;

function buildProfile(
  domainId: AcademicDomainId,
  citedHalfLifeYears: number
): DisciplineHalfLifeConfig {
  const ratio = Math.max(1, citedHalfLifeYears / BASELINE_HALF_LIFE_YEARS);
  return {
    domainId,
    citedHalfLifeYears,
    baselineHalfLifeYears: BASELINE_HALF_LIFE_YEARS,
    calibrationMultiplier: Number(Math.sqrt(ratio).toFixed(2)),
    decayLambda: Number((Math.LN2 / citedHalfLifeYears).toFixed(4)),
  };
}

export const DISCIPLINE_HALF_LIFE_PROFILES: Record<
  AcademicDomainId,
  DisciplineHalfLifeConfig
> = {
  math_formal: buildProfile("math_formal", 11.0), // 1.85x
  cs_ai: buildProfile("cs_ai", 3.2), // 1.00x
  phys_earth: buildProfile("phys_earth", 5.8), // 1.35x
  eng_mat_energy: buildProfile("eng_mat_energy", 6.8), // 1.46x
  life_agri: buildProfile("life_agri", 4.6), // 1.20x
  med_neuro: buildProfile("med_neuro", 4.4), // 1.17x
  econ_law_soc: buildProfile("econ_law_soc", 8.8), // 1.66x
  humanities_arts: buildProfile("humanities_arts", 13.5), // 2.05x
};

export function resolveHalfLifeProfile(
  domainId?: AnyAcademicDomainId | string | null,
  applyCalibration = true
): HalfLifeCalibrationMeta {
  const normalized = normalizeAcademicDomainId(domainId);
  const spec = DISCIPLINE_HALF_LIFE_PROFILES[normalized];
  if (!applyCalibration) {
    return {
      domainId: normalized,
      citedHalfLifeYears: spec.citedHalfLifeYears,
      baselineHalfLifeYears: spec.baselineHalfLifeYears,
      calibrationMultiplier: 1.0,
      decayLambda: Number((Math.LN2 / spec.baselineHalfLifeYears).toFixed(4)),
      applied: false,
    };
  }
  return {
    ...spec,
    applied: spec.calibrationMultiplier > 1.001,
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Normalize venue 2-year Impact Factor (OpenAlex 2yr_mean_citedness) and h-index onto 0..100.
 * When domainId is supplied, scales 2Y-IF by gamma_d = sqrt(max(1, H_d / 3.2)).
 */
export function computeVenueSubScore(
  if2Yr = 0,
  hIndex = 0,
  domainId?: AnyAcademicDomainId | string | null
): number {
  const gamma = domainId ? resolveHalfLifeProfile(domainId, true).calibrationMultiplier : 1.0;
  const safeIf = Math.max(0, (Number.isFinite(if2Yr) ? if2Yr : 0) * gamma);
  const safeH = Math.max(
    0,
    (Number.isFinite(hIndex) ? hIndex : 0) * Math.pow(gamma, 0.35)
  );
  const ifScore = 100 * Math.min(1, Math.log1p(safeIf) / Math.log1p(35));
  if (safeH <= 0) return Number(clamp(ifScore, 0, 100).toFixed(2));
  const hScore = 100 * Math.min(1, Math.log1p(safeH) / Math.log1p(1200));
  return Number(clamp(0.72 * ifScore + 0.28 * hScore, 0, 100).toFixed(2));
}

export function computeCitationSubScore(
  citations: number,
  year: number,
  refYear = 2026,
  domainId?: AnyAcademicDomainId | string | null
): { citeSub: number; citesPerYear: number } {
  const meta = domainId ? resolveHalfLifeProfile(domainId, true) : null;
  const gamma = meta?.calibrationMultiplier ?? 1.0;
  const lambda = meta?.decayLambda ?? Math.LN2 / BASELINE_HALF_LIFE_YEARS;

  const safeCites = Math.max(0, Number.isFinite(citations) ? citations : 0);
  const age = Math.max(
    0.75,
    refYear - (Number.isFinite(year) ? year : refYear) + 0.5
  );
  const citesPerYear = safeCites / age;
  const halfLifeBoost =
    gamma > 1.001
      ? 1 + (gamma - 1) * (0.45 + 0.35 * Math.exp(-lambda * Math.max(0, age - 1)))
      : 1.0;

  const rawScore =
    100 * Math.min(1, Math.log1p(safeCites * halfLifeBoost) / Math.log1p(1500));
  const velScore =
    100 *
    Math.min(1, Math.log1p(citesPerYear * halfLifeBoost) / Math.log1p(350));
  return {
    citeSub: Number(clamp(0.45 * rawScore + 0.55 * velScore, 0, 100).toFixed(2)),
    citesPerYear: Number(citesPerYear.toFixed(1)),
  };
}

export function estimateFieldNormalizedFwci(
  citesPerYear: number,
  primaryFieldName?: string,
  domainId?: AnyAcademicDomainId | string | null
): number {
  const f = (primaryFieldName || "").toLowerCase();
  let baseline = 4.5;
  if (f.includes("medicine")) {
    baseline = 6.5;
  } else if (
    f.includes("biochemistry") ||
    f.includes("immunology") ||
    f.includes("neuroscience")
  ) {
    baseline = 6.0;
  } else if (
    f.includes("materials") ||
    f.includes("chemistry") ||
    f.includes("energy")
  ) {
    baseline = 5.6;
  } else if (
    f.includes("computer science") ||
    f.includes("artificial intelligence")
  ) {
    baseline = 5.0;
  } else if (f.includes("physics")) {
    baseline = 4.0;
  } else if (f.includes("engineering")) {
    baseline = 3.8;
  } else if (f.includes("agricultural") || f.includes("earth")) {
    baseline = 3.4;
  } else if (
    f.includes("economics") ||
    f.includes("business") ||
    f.includes("social") ||
    f.includes("psychology")
  ) {
    baseline = 2.6;
  } else if (f.includes("mathematics") || f.includes("decision")) {
    baseline = 1.8;
  } else if (
    f.includes("humanities") ||
    f.includes("history") ||
    f.includes("philosophy") ||
    f.includes("arts") ||
    f.includes("law")
  ) {
    baseline = 1.4;
  }
  const gamma = domainId ? resolveHalfLifeProfile(domainId, true).calibrationMultiplier : 1.0;
  const effBaseline = baseline / Math.pow(gamma, 0.35);
  return Number((Math.max(0, citesPerYear) / Math.max(0.6, effBaseline)).toFixed(2));
}

export function computeFwciSubScore(
  fwci: number | null | undefined,
  citationPercentile: number | null | undefined,
  isTop1Pct: boolean | undefined,
  isTop10Pct: boolean | undefined,
  citesPerYear: number,
  primaryFieldName?: string,
  domainId?: AnyAcademicDomainId | string | null
): number {
  const effFwci =
    fwci != null && Number.isFinite(fwci)
      ? Math.max(0, fwci)
      : estimateFieldNormalizedFwci(citesPerYear, primaryFieldName, domainId);
  const fwciBase = 100 * Math.min(1, Math.log1p(effFwci) / Math.log1p(45));
  let score = fwciBase;
  if (citationPercentile != null && Number.isFinite(citationPercentile)) {
    const pct100 = clamp(citationPercentile * 100, 0, 100);
    score = 0.72 * fwciBase + 0.28 * pct100;
  } else if (isTop1Pct) {
    score = fwciBase + 8;
  } else if (isTop10Pct) {
    score = fwciBase + 4;
  }
  return Number(clamp(score, 0, 100).toFixed(2));
}

export function computePaperRecencySubScore(
  year: number,
  refYear = 2026,
  domainId?: AnyAcademicDomainId | string | null
): number {
  const age = Math.max(0, refYear - (Number.isFinite(year) ? year : refYear));
  const meta = domainId ? resolveHalfLifeProfile(domainId, true) : null;
  const decayRate =
    meta && meta.calibrationMultiplier > 1.01
      ? Math.min(0.28, meta.decayLambda * 1.25)
      : 0.28;
  return Number(clamp(100 * Math.exp(-decayRate * age), 0, 100).toFixed(2));
}

export interface ScoredPaperResult {
  impactScore: number;
  impactWeight: number;
  citesPerYear: number;
  components: {
    venueSub: number;
    citeSub: number;
    fwciSub: number;
    recencySub: number;
  };
}

export function scorePaperWithPreset(
  paper: Pick<
    RepresentativePaper,
    | "citations"
    | "year"
    | "fwci"
    | "citationPercentile"
    | "isTop1Pct"
    | "isTop10Pct"
    | "venueIf2Yr"
    | "primaryFieldName"
    | "classifiedDomain"
  >,
  preset: ImpactWeightPreset = "balanced",
  fallbackVenueIf = 4.0,
  fallbackVenueH = 120,
  refYear = 2026,
  domainId?: AnyAcademicDomainId | string | null
): ScoredPaperResult {
  const effDomain = domainId ?? paper.classifiedDomain;
  const w = IMPACT_WEIGHT_PRESETS[preset].weights;
  const venueIf =
    paper.venueIf2Yr != null && Number.isFinite(paper.venueIf2Yr)
      ? paper.venueIf2Yr
      : fallbackVenueIf;
  const venueSub = computeVenueSubScore(venueIf, fallbackVenueH, effDomain);
  const { citeSub, citesPerYear } = computeCitationSubScore(
    paper.citations,
    paper.year,
    refYear,
    effDomain
  );
  const fwciSub = computeFwciSubScore(
    paper.fwci,
    paper.citationPercentile,
    paper.isTop1Pct,
    paper.isTop10Pct,
    citesPerYear,
    paper.primaryFieldName,
    effDomain
  );
  const recencySub = computePaperRecencySubScore(paper.year, refYear, effDomain);

  const score = clamp(
    w.venue * venueSub +
      w.cite * citeSub +
      w.fwci * fwciSub +
      w.momentum * recencySub,
    0,
    100
  );
  const weight = 1.0 + 14.0 * Math.pow(score / 100, 1.35);

  return {
    impactScore: Number(score.toFixed(1)),
    impactWeight: Number(weight.toFixed(2)),
    citesPerYear,
    components: { venueSub, citeSub, fwciSub, recencySub },
  };
}

function computeTrackCore(
  params: {
    papers: RepresentativePaper[];
    venueAffinity: VenueAffinityItem[];
    yoyGrowthPct: number;
    recentSharePct: number;
    paperCountWindow: number;
    refYear: number;
  },
  calibrationDomainId?: AnyAcademicDomainId | string | null
) {
  const { refYear, papers, venueAffinity: venues } = params;

  let vWeightSum = 0;
  let vIfSum = 0;
  let vHSum = 0;
  let vSubSum = 0;
  for (const v of venues) {
    const if2 = v.if2Yr ?? 0;
    const hIdx = v.hIndex ?? 0;
    if (if2 > 0 || hIdx > 0) {
      const wt = Math.max(1, v.topicCount || 1);
      vWeightSum += wt;
      vIfSum += wt * if2;
      vHSum += wt * hIdx;
      vSubSum += wt * computeVenueSubScore(if2, hIdx, calibrationDomainId);
    }
  }

  let meanVenueIf2Yr = vWeightSum > 0 ? vIfSum / vWeightSum : 0;
  let meanVenueHIndex = vWeightSum > 0 ? vHSum / vWeightSum : 0;
  let venueImpact = vWeightSum > 0 ? vSubSum / vWeightSum : 0;

  const paperIfs = papers
    .map((p) => p.venueIf2Yr)
    .filter((x): x is number => x != null && Number.isFinite(x) && x > 0);
  if (meanVenueIf2Yr <= 0 && paperIfs.length > 0) {
    meanVenueIf2Yr = paperIfs.reduce((a, b) => a + b, 0) / paperIfs.length;
    venueImpact = computeVenueSubScore(
      meanVenueIf2Yr,
      meanVenueHIndex,
      calibrationDomainId
    );
  }

  const scoredPapers = papers.map((p) =>
    scorePaperWithPreset(
      p,
      "balanced",
      meanVenueIf2Yr || 4.0,
      meanVenueHIndex || 120,
      refYear,
      calibrationDomainId
    )
  );

  const nP = Math.max(1, papers.length);
  const meanCitations =
    papers.reduce((acc, p) => acc + Math.max(0, p.citations || 0), 0) / nP;

  const citeSubs = scoredPapers.map((s) => s.components.citeSub);
  const topCiteAvg =
    citeSubs.length > 0
      ? citeSubs.reduce((a, b) => a + b, 0) / citeSubs.length
      : 0;
  const gamma = calibrationDomainId
    ? resolveHalfLifeProfile(calibrationDomainId, true).calibrationMultiplier
    : 1.0;
  const meanCiteSub =
    100 *
    Math.min(1, Math.log1p(meanCitations * Math.pow(gamma, 0.4)) / Math.log1p(400));
  const citationImpact = clamp(
    0.65 * topCiteAvg + 0.35 * meanCiteSub,
    0,
    100
  );

  const fwciValues = papers
    .map((p, idx) =>
      p.fwci != null && Number.isFinite(p.fwci)
        ? Math.max(0, p.fwci)
        : Math.max(
            0.2,
            estimateFieldNormalizedFwci(
              scoredPapers[idx].citesPerYear,
              p.primaryFieldName,
              calibrationDomainId
            )
          )
    )
    .sort((a, b) => a - b);

  const meanPaperFwci =
    fwciValues.length > 0
      ? fwciValues.reduce((a, b) => a + b, 0) / fwciValues.length
      : 0;
  const medianPaperFwci =
    fwciValues.length > 0
      ? fwciValues[Math.floor(fwciValues.length / 2)]
      : 0;

  const top10Count = papers.filter(
    (p) =>
      p.isTop10Pct ||
      (p.citationPercentile != null && p.citationPercentile >= 0.9) ||
      (p.fwci != null && p.fwci >= 3.0)
  ).length;
  const top1Count = papers.filter(
    (p) =>
      p.isTop1Pct ||
      (p.citationPercentile != null && p.citationPercentile >= 0.99) ||
      (p.fwci != null && p.fwci >= 10.0)
  ).length;

  const top10PctRate = papers.length > 0 ? (top10Count / papers.length) * 100 : 0;
  const top1PctRate = papers.length > 0 ? (top1Count / papers.length) * 100 : 0;

  const fwciSubAvg =
    scoredPapers.length > 0
      ? scoredPapers.reduce((a, s) => a + s.components.fwciSub, 0) /
        scoredPapers.length
      : 0;
  const fwciQuality = clamp(
    0.72 * fwciSubAvg + 0.28 * Math.min(100, top10PctRate * 1.1),
    0,
    100
  );

  const yoyPos = Math.max(0, params.yoyGrowthPct || 0);
  const yoyNorm = 100 * Math.min(1, Math.log1p(yoyPos) / Math.log1p(450));
  const recNorm =
    100 * Math.min(1, Math.max(0, params.recentSharePct || 0) / 85);
  const momentumGrowth = clamp(0.75 * yoyNorm + 0.25 * recNorm, 0, 100);

  const components = {
    venueImpact: Number(venueImpact.toFixed(1)),
    citationImpact: Number(citationImpact.toFixed(1)),
    fwciQuality: Number(fwciQuality.toFixed(1)),
    momentumGrowth: Number(momentumGrowth.toFixed(1)),
  };

  const presetScores = Object.fromEntries(
    IMPACT_PRESET_ORDER.map((preset) => {
      const w = IMPACT_WEIGHT_PRESETS[preset].weights;
      const val =
        w.venue * components.venueImpact +
        w.cite * components.citationImpact +
        w.fwci * components.fwciQuality +
        w.momentum * components.momentumGrowth;
      return [preset, Number(clamp(val, 0, 100).toFixed(1))];
    })
  ) as Record<ImpactWeightPreset, number>;

  const avgMultiplier =
    scoredPapers.length > 0
      ? scoredPapers.reduce((a, s) => a + s.impactWeight, 0) / scoredPapers.length
      : 1 + presetScores.balanced / 25;

  const weightedPaperCount = Math.round(
    Math.max(1, params.paperCountWindow) * (0.4 + 0.25 * avgMultiplier)
  );

  return {
    compositeScore: presetScores.balanced,
    presetScores,
    meanVenueIf2Yr: Number(meanVenueIf2Yr.toFixed(2)),
    meanVenueHIndex: Math.round(meanVenueHIndex),
    medianPaperFwci: Number(medianPaperFwci.toFixed(2)),
    meanPaperFwci: Number(meanPaperFwci.toFixed(2)),
    meanCitations: Math.round(meanCitations),
    top10PctRate: Number(top10PctRate.toFixed(1)),
    top1PctRate: Number(top1PctRate.toFixed(1)),
    weightedPaperCount,
    components,
  };
}

export function computeTrackImpactMetrics(params: {
  papers: RepresentativePaper[];
  venueAffinity: VenueAffinityItem[];
  yoyGrowthPct: number;
  recentSharePct: number;
  paperCountWindow: number;
  refYear?: number;
  domainId?: AnyAcademicDomainId | string | null;
}): TrackImpactMetrics {
  const refYear = params.refYear ?? 2026;
  const halfLifeMeta = resolveHalfLifeProfile(params.domainId, true);
  const coreParams = {
    papers: params.papers || [],
    venueAffinity: params.venueAffinity || [],
    yoyGrowthPct: params.yoyGrowthPct,
    recentSharePct: params.recentSharePct,
    paperCountWindow: params.paperCountWindow,
    refYear,
  };

  const calibrated = computeTrackCore(coreParams, halfLifeMeta.domainId);
  const raw = halfLifeMeta.applied
    ? computeTrackCore(coreParams, "cs_ai")
    : calibrated;

  return {
    ...calibrated,
    rawCompositeScore: raw.compositeScore,
    rawPresetScores: raw.presetScores,
    halfLifeMeta,
  };
}
