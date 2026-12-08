import type {
  ExtractedTermStat,
  FunnelLayerSeries,
  LensQuerySpec,
  MethodOverlayPreset,
  PreprintLeadLagMetrics,
  QuadrantLabel,
  RepresentativePaper,
  SubTopicQuadrantItem,
  TimeAxisConfig,
  TimeBucketMeta,
  UniversalLensReport,
  VenuePoolMeta,
  WhiteBoxAuditSummary,
  WindowKey,
} from "../types/lens";

export const ALL_YEARS = ["2021", "2022", "2023", "2024", "2025", "2026"] as const;
export const PARTIAL_YEAR = "2026";
export const MIN_START_YEAR = 1500;
export const DEFAULT_START_YEAR = 2022;
export const DEFAULT_END_YEAR = 2026;
export const CURRENT_MONTH_KEY = "2026-12";
export const ARXIV_SOURCE_ID = "S4306400194";

export const DEFAULT_TIME_CONFIG: TimeAxisConfig = {
  granularity: "year",
  bucketSize: 1,
  startYear: DEFAULT_START_YEAR,
  endYear: DEFAULT_END_YEAR,
  startMonth: "2022-01",
  endMonth: CURRENT_MONTH_KEY,
};

export const WINDOW_YEARS: Record<WindowKey, string[]> = {
  "2022-2026": ["2022", "2023", "2024", "2025", "2026"],
  "2021-2025": ["2021", "2022", "2023", "2024", "2025"],
};

export const WINDOW_FULL_YEARS: Record<WindowKey, string[]> = {
  "2022-2026": ["2022", "2023", "2024", "2025", "2026"],
  "2021-2025": ["2021", "2022", "2023", "2024", "2025"],
};

export const METHOD_OVERLAY_PRESETS: MethodOverlayPreset[] = [
  // AI & Computing Paradigms
  {
    id: "llm-foundation",
    group: "ai_computing",
    label: "大语言模型与基础模型 (LLM / Foundation)",
    shortLabel: "LLM / Foundation",
    query: '("large language model" OR LLM OR "foundation model")',
    patterns: ["large language model", "llm", "foundation model", "gpt", "pre-trained model"],
  },
  {
    id: "ai-agent",
    group: "ai_computing",
    label: "自主智能体与多智能体 (AI Agent)",
    shortLabel: "AI Agent",
    query: '("AI agent" OR "autonomous agent" OR "multi-agent" OR "tool use")',
    patterns: ["agent", "multi-agent", "tool use", "agentic", "planning"],
  },
  {
    id: "diffusion-flow",
    group: "ai_computing",
    label: "扩散与流匹配生成 (Diffusion / Flow)",
    shortLabel: "Diffusion / Flow",
    query: '("diffusion model" OR "flow matching" OR "score-based generative")',
    patterns: ["diffusion", "flow matching", "denoising", "score-based"],
  },
  {
    id: "transformer-ssm",
    group: "ai_computing",
    label: "Transformer 与状态空间 (Transformer / Mamba)",
    shortLabel: "Transformer / Mamba",
    query: '(transformer OR "state space model" OR mamba)',
    patterns: ["transformer", "attention", "mamba", "state space"],
  },
  {
    id: "gnn-topology",
    group: "ai_computing",
    label: "图神经与拓扑几何计算 (GNN / Topology)",
    shortLabel: "GNN / Topology",
    query: '("graph neural" OR GNN OR "persistent homology" OR "geometric deep learning")',
    patterns: ["graph neural", "gnn", "gcn", "topolog", "manifold", "hypergraph"],
  },
  {
    id: "reinforcement-learning",
    group: "ai_computing",
    label: "强化学习与偏好对齐 (RL / RLHF)",
    shortLabel: "RL / Alignment",
    query: '("reinforcement learning" OR RLHF OR "direct preference optimization")',
    patterns: ["reinforcement learning", "rlhf", "policy optimization", "q-learning", "reward model"],
  },
  // Cross-Disciplinary Scientific & Quantitative Methods
  {
    id: "causal-econometrics",
    group: "science_methods",
    label: "因果推断与计量识别 (Causal / DiD / IV)",
    shortLabel: "Causal / DiD",
    query: '("causal inference" OR "difference-in-differences" OR "instrumental variable")',
    patterns: ["causal", "difference-in-differences", "instrumental variable", "counterfactual", "propensity"],
  },
  {
    id: "single-cell-spatial",
    group: "science_methods",
    label: "单细胞与空间多组学 (scRNA-seq / Spatial)",
    shortLabel: "Single-Cell / Spatial",
    query: '("single-cell" OR "spatial transcriptomics" OR scRNA-seq)',
    patterns: ["single-cell", "scrna", "spatial transcriptomics", "multi-omics", "cell atlas"],
  },
  {
    id: "crispr-gene",
    group: "science_methods",
    label: "基因编辑与合成生物学 (CRISPR / Gene)",
    shortLabel: "CRISPR / Gene",
    query: '(CRISPR OR "gene editing" OR "base editing")',
    patterns: ["crispr", "cas9", "gene editing", "prime editing", "base editing"],
  },
  {
    id: "dft-md-simulation",
    group: "science_methods",
    label: "第一性原理与分子模拟 (DFT / MD)",
    shortLabel: "DFT / MD",
    query: '("density functional theory" OR "molecular dynamics" OR "ab initio")',
    patterns: ["density functional theory", "dft", "molecular dynamics", "ab initio", "force field"],
  },
  {
    id: "clinical-rct-meta",
    group: "science_methods",
    label: "随机对照试验与循证荟萃 (RCT / Meta)",
    shortLabel: "RCT / Meta",
    query: '("randomized controlled trial" OR "meta-analysis" OR "cohort study")',
    patterns: ["randomized controlled", "meta-analysis", "cohort", "double-blind", "clinical trial"],
  },
  {
    id: "explainable-mechanistic",
    group: "science_methods",
    label: "可解释性与机理剖析 (XAI / Mechanistic)",
    shortLabel: "XAI / Mechanistic",
    query: '("explainable" OR "interpretability" OR "mechanistic")',
    patterns: ["explainable", "interpretab", "mechanistic", "shap", "saliency"],
  },
];

export const KNOWN_BENCHMARKS: { name: string; regex: RegExp }[] = [
  { name: "ImageNet", regex: /\bimagenet(?:-1k|-22k)?\b/i },
  { name: "COCO", regex: /\b(?:ms-?)?coco\b/i },
  { name: "MMLU", regex: /\bmmlu(?:-pro)?\b/i },
  { name: "GSM8K", regex: /\bgsm8k\b/i },
  { name: "MATH", regex: /\bmath(?:-500)?\s+benchmark\b/i },
  { name: "HumanEval", regex: /\bhumaneval(?:\+)?\b/i },
  { name: "SWE-bench", regex: /\bswe-?bench\b/i },
  { name: "GPQA", regex: /\bgpqa\b/i },
  { name: "SEED / SEED-IV / VII", regex: /\bseed(?:-(?:iv|v|vii))?\b/i },
  { name: "DEAP", regex: /\bdeap\b/i },
  { name: "DREAMER", regex: /\bdreamer\b/i },
  { name: "BCI Competition IV", regex: /\bbci\s+competition\b/i },
  { name: "TUH EEG", regex: /\btuh(?:\s+eeg)?\b/i },
  { name: "UK Biobank", regex: /\buk\s+biobank\b/i },
  { name: "MIMIC-III / IV", regex: /\bmimic-(?:iii|iv)\b/i },
  { name: "TCGA", regex: /\btcga\b/i },
  { name: "BraTS", regex: /\bbrats\b/i },
  { name: "PDB / AlphaFoldDB", regex: /\b(?:pdb|alphafold|protein data bank)\b/i },
  { name: "QM9", regex: /\bqm9\b/i },
  { name: "Materials Project", regex: /\bmaterials project\b/i },
  { name: "Open Catalyst (OC20/22)", regex: /\boc2[02]\b|\bopen catalyst\b/i },
  { name: "RLBench", regex: /\brlbench\b/i },
  { name: "Open X-Embodiment", regex: /\bopen x-?embodiment\b/i },
  { name: "LIBERO", regex: /\blibero\b/i },
  { name: "ScanNet", regex: /\bscannet\b/i },
  { name: "ShapeNet", regex: /\bshapenet\b/i },
  { name: "WebArena", regex: /\bwebarena\b/i },
  { name: "OSWorld", regex: /\bosworld\b/i },
  { name: "BEIR", regex: /\bbeir\b/i },
  { name: "MS MARCO", regex: /\bms\s*marco\b/i },
];

export function sanitizeSearchClause(raw: string, maxLen = 160): string {
  let cleaned = (raw || "")
    .replace(/[\r\n\t]+/g, " ")
    // Commas and colons inside OpenAlex filter values break filter parsing
    .replace(/[,:;\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length > maxLen) {
    cleaned = cleaned.slice(0, maxLen).trim();
  }

  // Ensure balanced quotes
  const quoteCount = (cleaned.match(/"/g) || []).length;
  if (quoteCount % 2 !== 0) {
    cleaned = cleaned.replace(/"/g, "");
  }

  // Balance parentheses safely
  let open = 0;
  let balanced = "";
  for (const ch of cleaned) {
    if (ch === "(") {
      open++;
      balanced += ch;
    } else if (ch === ")") {
      if (open > 0) {
        open--;
        balanced += ch;
      }
    } else {
      balanced += ch;
    }
  }
  while (open > 0) {
    balanced += ")";
    open--;
  }
  return balanced.trim();
}

export function normalizeExcludeTerms(terms: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of terms) {
    const clean = sanitizeSearchClause(t.replace(/^-+/, ""), 48).replace(/[()]/g, "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
    if (out.length >= 6) break;
  }
  return out;
}

export function compileOpenAlexSearch(
  topicQuery: string,
  excludeTerms: string[] = [],
  overlayQuery?: string
): string {
  const base = sanitizeSearchClause(topicQuery, 160);
  if (!base) {
    throw new Error("检索关键词不能为空");
  }
  const ex = normalizeExcludeTerms(excludeTerms);
  const overlay = overlayQuery ? sanitizeSearchClause(overlayQuery, 160) : "";

  let expr = base.includes(" OR ") && !base.startsWith("(") ? `(${base})` : base;
  if (overlay) {
    const ov = overlay.includes(" OR ") && !overlay.startsWith("(") ? `(${overlay})` : overlay;
    expr = `(${expr}) AND (${ov})`;
  }
  if (ex.length > 0) {
    const exJoined = ex.map((t) => (t.includes(" ") ? `"${t}"` : t)).join(" OR ");
    expr = `(${expr}) NOT (${exJoined})`;
  }
  return expr;
}

export function normalizeMonthKey(
  raw: string | undefined,
  fallbackYear = DEFAULT_END_YEAR,
  fallbackMonth = CURRENT_MONTH_KEY
): string {
  const m = /^(\d{4})-(\d{1,2})$/.exec((raw || "").trim());
  if (!m) {
    const fb = /^(\d{4})-(\d{2})$/.test(fallbackMonth)
      ? fallbackMonth
      : `${String(Math.max(MIN_START_YEAR, Math.min(DEFAULT_END_YEAR, fallbackYear))).padStart(4, "0")}-01`;
    return fb;
  }
  const yr = Math.max(MIN_START_YEAR, Math.min(DEFAULT_END_YEAR, Number(m[1])));
  let mo = Math.max(1, Math.min(12, Number(m[2])));
  if (yr === DEFAULT_END_YEAR) {
    const maxCurMo = Number(CURRENT_MONTH_KEY.slice(5, 7));
    mo = Math.min(maxCurMo, mo);
  }
  return `${String(yr).padStart(4, "0")}-${String(mo).padStart(2, "0")}`;
}

export function normalizeTimeAxisConfig(
  raw?: Partial<TimeAxisConfig>,
  legacyWindow?: WindowKey
): TimeAxisConfig {
  const granularity = raw?.granularity === "month" ? "month" : "year";
  const hasExplicitYears =
    raw?.startYear !== undefined ||
    raw?.endYear !== undefined ||
    Boolean(raw?.startMonth) ||
    Boolean(raw?.endMonth);

  const fallbackStart =
    !hasExplicitYears && legacyWindow === "2021-2025" ? 2021 : DEFAULT_START_YEAR;
  const fallbackEnd =
    !hasExplicitYears && legacyWindow === "2021-2025" ? 2025 : DEFAULT_END_YEAR;

  if (granularity === "month") {
    let rawEndYear = raw?.endYear ?? fallbackEnd;
    rawEndYear = Number.isFinite(rawEndYear)
      ? Math.max(MIN_START_YEAR, Math.min(DEFAULT_END_YEAR, Math.round(rawEndYear)))
      : fallbackEnd;
    let rawStartYear = raw?.startYear ?? fallbackStart;
    rawStartYear = Number.isFinite(rawStartYear)
      ? Math.max(MIN_START_YEAR, Math.min(rawEndYear, Math.round(rawStartYear)))
      : Math.min(fallbackStart, rawEndYear);

    const defEndMonth =
      rawEndYear >= DEFAULT_END_YEAR
        ? CURRENT_MONTH_KEY
        : `${String(rawEndYear).padStart(4, "0")}-12`;
    const endMonth = normalizeMonthKey(raw?.endMonth, rawEndYear, defEndMonth);
    const defStartMonth = `${String(rawStartYear).padStart(4, "0")}-01`;
    let startMonth = normalizeMonthKey(raw?.startMonth, rawStartYear, defStartMonth);
    if (startMonth > endMonth) {
      startMonth = endMonth;
    }
    return {
      granularity: "month",
      bucketSize: 1,
      startYear: Number(startMonth.slice(0, 4)),
      endYear: Number(endMonth.slice(0, 4)),
      startMonth,
      endMonth,
    };
  }

  let endYear = raw?.endYear ?? (raw?.endMonth ? Number(raw.endMonth.slice(0, 4)) : fallbackEnd);
  endYear = Number.isFinite(endYear)
    ? Math.max(MIN_START_YEAR, Math.min(DEFAULT_END_YEAR, Math.round(endYear)))
    : fallbackEnd;

  let startYear =
    raw?.startYear ?? (raw?.startMonth ? Number(raw.startMonth.slice(0, 4)) : fallbackStart);
  startYear = Number.isFinite(startYear)
    ? Math.max(MIN_START_YEAR, Math.min(endYear, Math.round(startYear)))
    : Math.min(fallbackStart, endYear);

  const bucketSize = Number.isFinite(raw?.bucketSize)
    ? Math.max(1, Math.min(100, Math.round(raw!.bucketSize!)))
    : 1;

  return {
    granularity: "year",
    bucketSize,
    startYear,
    endYear,
    startMonth: `${String(startYear).padStart(4, "0")}-01`,
    endMonth:
      endYear >= DEFAULT_END_YEAR ? CURRENT_MONTH_KEY : `${String(endYear).padStart(4, "0")}-12`,
  };
}

export function enumerateYears(startYear: number, endYear: number): string[] {
  const lo = Math.max(MIN_START_YEAR, Math.round(startYear));
  const hi = Math.max(lo, Math.min(DEFAULT_END_YEAR, Math.round(endYear)));
  const out: string[] = [];
  for (let y = lo; y <= hi && out.length < 600; y++) {
    out.push(String(y));
  }
  return out;
}

export function enumerateMonths(startMonth: string, endMonth: string): string[] {
  const s = normalizeMonthKey(startMonth, DEFAULT_START_YEAR, "2022-01");
  const e = normalizeMonthKey(endMonth, DEFAULT_END_YEAR, CURRENT_MONTH_KEY);
  let y = Number(s.slice(0, 4));
  let m = Number(s.slice(5, 7));
  const endY = Number(e.slice(0, 4));
  const endM = Number(e.slice(5, 7));
  const out: string[] = [];
  while ((y < endY || (y === endY && m <= endM)) && out.length < 2400) {
    out.push(`${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

export function lastDayOfMonth(ym: string): string {
  const y = Number(ym.slice(0, 4));
  const m = Number(ym.slice(5, 7));
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
}

export function buildTimeBuckets(
  rawConfig?: Partial<TimeAxisConfig>,
  partialYear = PARTIAL_YEAR,
  currentMonth = CURRENT_MONTH_KEY
): TimeBucketMeta[] {
  const cfg = normalizeTimeAxisConfig(rawConfig);
  if (cfg.granularity === "month") {
    const months = enumerateMonths(
      cfg.startMonth || `${cfg.startYear}-01`,
      cfg.endMonth || CURRENT_MONTH_KEY
    );
    return months.map((ym) => {
      const y = Number(ym.slice(0, 4));
      const m = Number(ym.slice(5, 7));
      const isPartial = ym >= currentMonth || y > Number(partialYear);
      return {
        key: ym,
        label: isPartial ? `${ym}*` : ym,
        tooltipLabelZh: isPartial ? `${ym}*（当月未完全收盘）` : ym,
        tooltipLabelEn: isPartial ? `${ym}* (Unclosed MTD)` : ym,
        isPartial,
        spanYears: 1 / 12,
        midpointYear: y + (m - 0.5) / 12,
        rawKeys: [ym],
      };
    });
  }

  if (cfg.bucketSize <= 1) {
    const yrs = enumerateYears(cfg.startYear, cfg.endYear);
    return yrs.map((y) => {
      const isPartial = y === partialYear;
      return {
        key: y,
        label: isPartial ? `${y}*` : y,
        tooltipLabelZh: isPartial ? `${y}*（未完全收盘）` : `${y} 年`,
        tooltipLabelEn: isPartial ? `${y}* (Unclosed YTD)` : y,
        isPartial,
        spanYears: 1,
        midpointYear: Number(y) + 0.5,
        rawKeys: [y],
      };
    });
  }

  // Right-aligned x-year buckets from endYear back to startYear
  const spans: [number, number][] = [];
  let curEnd = cfg.endYear;
  while (curEnd >= cfg.startYear) {
    const curStart = Math.max(cfg.startYear, curEnd - cfg.bucketSize + 1);
    spans.push([curStart, curEnd]);
    curEnd = curStart - 1;
  }
  spans.reverse();

  return spans.map(([bStart, bEnd]) => {
    const rawKeys = enumerateYears(bStart, bEnd);
    const isPartial = rawKeys.includes(partialYear);
    const sameCentury = Math.floor(bStart / 100) === Math.floor(bEnd / 100);
    const label =
      bStart === bEnd
        ? `${bStart}${isPartial ? "*" : ""}`
        : sameCentury && spans.length > 6
          ? `${bStart}–${String(bEnd).slice(2)}${isPartial ? "*" : ""}`
          : `${bStart}–${bEnd}${isPartial ? "*" : ""}`;
    return {
      key: bStart === bEnd ? String(bStart) : `${bStart}-${bEnd}`,
      label,
      tooltipLabelZh:
        bStart === bEnd
          ? `${bStart}${isPartial ? "*（未完全收盘）" : " 年"}`
          : `${bStart}–${bEnd}${isPartial ? "*（含未完全收盘）" : " 年"}`,
      tooltipLabelEn:
        bStart === bEnd
          ? `${bStart}${isPartial ? "* (Unclosed YTD)" : ""}`
          : `${bStart}–${bEnd}${isPartial ? "* (incl. unclosed YTD)" : ""}`,
      isPartial,
      spanYears: rawKeys.length,
      midpointYear: (bStart + bEnd + 1) / 2,
      rawKeys,
    };
  });
}

export interface BucketedLayerStats {
  id: string;
  layerIndex: number;
  color: string;
  counts: number[];
  sharesPct: number[];
  base100: number[];
  totalCount: number;
  shareOfPoolPct: number;
  shareOfParentPct: number;
  cagrPct: number | null;
  latestGrowthPct: number | null;
  shareDeltaLatestPp: number | null;
}

export interface BucketedTimelineResult {
  config: TimeAxisConfig;
  buckets: TimeBucketMeta[];
  hasPartialBucket: boolean;
  hasMonthlyData: boolean;
  rangeLabel: string;
  rangeLabelWithStar: string;
  latestTransitionLabel: string;
  granularityLabelZh: string;
  granularityLabelEn: string;
  pool: BucketedLayerStats;
  main: BucketedLayerStats;
  overlay?: BucketedLayerStats;
  arxiv: {
    enabled: boolean;
    counts: number[];
    poolCounts: number[];
    sharesPct: number[];
    base100: number[];
    venueBase100: number[];
    totalCount: number;
    sharePct: number;
    latestGrowthPct: number | null;
    venueLatestGrowthPct: number | null;
    preprintSurgeRatio: number | null;
    leadSignal: PreprintLeadLagMetrics["leadSignal"];
    preprintServer?: PreprintLeadLagMetrics["preprintServer"];
    preprintServerLabel?: string;
    preprintServerLabelZh?: string;
  };
}

function aggregateLayerOverBuckets(
  layer: Pick<FunnelLayerSeries, "id" | "layerIndex" | "color" | "byYearCount">,
  rawMonthMap: Record<string, number> | undefined,
  buckets: TimeBucketMeta[],
  poolCounts: number[],
  parentCounts: number[] | undefined,
  useMonthly: boolean
): BucketedLayerStats {
  const counts = buckets.map((b) =>
    b.rawKeys.reduce(
      (sum, k) => sum + ((useMonthly ? rawMonthMap?.[k] : layer.byYearCount?.[k]) || 0),
      0
    )
  );
  const sharesPct = counts.map((c, i) => {
    const den = poolCounts[i] || 0;
    return den > 0 ? Number(((c / den) * 100).toFixed(3)) : 0;
  });

  const firstPosIdx = counts.findIndex((c) => c > 0);
  const baseVal = firstPosIdx >= 0 ? counts[firstPosIdx] : 0;
  const base100 = counts.map((c) =>
    baseVal > 0 ? Number(((c / baseVal) * 100).toFixed(1)) : 0
  );

  const totalCount = counts.reduce((a, b) => a + b, 0);
  const poolTotal = poolCounts.reduce((a, b) => a + b, 0);
  const parentTotal = parentCounts ? parentCounts.reduce((a, b) => a + b, 0) : poolTotal;

  const shareOfPoolPct = poolTotal > 0 ? Number(((totalCount / poolTotal) * 100).toFixed(2)) : 0;
  const shareOfParentPct =
    parentTotal > 0 ? Number(((totalCount / parentTotal) * 100).toFixed(2)) : 0;

  const lastIdx = buckets.length - 1;
  const latestGrowthPct =
    lastIdx >= 1 ? computeFullPct(counts[lastIdx - 1], counts[lastIdx]) : null;
  const shareDeltaLatestPp =
    lastIdx >= 1 ? Number((sharesPct[lastIdx] - sharesPct[lastIdx - 1]).toFixed(3)) : null;

  let cagrPct: number | null = null;
  if (lastIdx >= 1 && counts[lastIdx] > 0) {
    const startIdx = counts[0] > 0 ? 0 : counts.findIndex((c, idx) => idx < lastIdx && c > 0);
    if (startIdx >= 0 && startIdx < lastIdx) {
      const rate0 = counts[startIdx] / Math.max(1e-6, buckets[startIdx].spanYears);
      const rateLast = counts[lastIdx] / Math.max(1e-6, buckets[lastIdx].spanYears);
      const dt = buckets[lastIdx].midpointYear - buckets[startIdx].midpointYear;
      cagrPct = computeCagr(rate0, rateLast, dt);
    }
  }

  return {
    id: layer.id,
    layerIndex: layer.layerIndex,
    color: layer.color,
    counts,
    sharesPct,
    base100,
    totalCount,
    shareOfPoolPct,
    shareOfParentPct,
    cagrPct,
    latestGrowthPct,
    shareDeltaLatestPp,
  };
}

export function computeBucketedTimeline(
  report: UniversalLensReport,
  rawConfig?: Partial<TimeAxisConfig>
): BucketedTimelineResult {
  const config = normalizeTimeAxisConfig(rawConfig || report.timeConfig, report.query.windowKey);
  const buckets = buildTimeBuckets(config, report.partialYear, CURRENT_MONTH_KEY);
  const hasPartialBucket = buckets.some((b) => b.isPartial);
  const hasMonthlyData = config.granularity === "month" && Boolean(report.monthlySeries);
  const useMonthly = hasMonthlyData;

  const poolLayer = report.funnel[0];
  const mainLayer = report.funnel[1] || poolLayer;
  const overlayLayer = report.funnel[2];

  const poolCounts = buckets.map((b) =>
    b.rawKeys.reduce(
      (sum, k) =>
        sum + ((useMonthly ? report.monthlySeries?.poolByMonth?.[k] : poolLayer?.byYearCount?.[k]) || 0),
      0
    )
  );

  const pool = aggregateLayerOverBuckets(
    poolLayer,
    report.monthlySeries?.poolByMonth,
    buckets,
    poolCounts,
    undefined,
    useMonthly
  );
  const main = aggregateLayerOverBuckets(
    mainLayer,
    report.monthlySeries?.topicByMonth,
    buckets,
    poolCounts,
    poolCounts,
    useMonthly
  );
  const overlay = overlayLayer
    ? aggregateLayerOverBuckets(
        overlayLayer,
        report.monthlySeries?.overlayByMonth,
        buckets,
        poolCounts,
        main.counts,
        useMonthly
      )
    : undefined;

  const ll = report.preprintLeadLag;
  let arxivCounts = buckets.map(() => 0);
  let arxivPoolCounts = buckets.map(() => 0);
  let arxivSharesPct = buckets.map(() => 0);
  let arxivBase100 = buckets.map(() => 0);
  let venueBase100 = main.base100;
  let arxivTotal = 0;
  let arxivSharePct = 0;
  let arxivLatestGrowthPct: number | null = null;
  let venueLatestGrowthPct: number | null = main.latestGrowthPct;
  let preprintSurgeRatio: number | null = null;
  let leadSignal: PreprintLeadLagMetrics["leadSignal"] = "aligned";

  if (ll.enabled) {
    arxivCounts = buckets.map((b) =>
      b.rawKeys.reduce(
        (sum, k) =>
          sum + ((useMonthly ? report.monthlySeries?.arxivByMonth?.[k] : ll.arxivByYearCount?.[k]) || 0),
        0
      )
    );
    arxivPoolCounts = buckets.map((b) =>
      b.rawKeys.reduce((sum, k) => {
        if (useMonthly) {
          return sum + (report.monthlySeries?.arxivPoolByMonth?.[k] || 0);
        }
        if (ll.arxivPoolByYear?.[k] !== undefined) {
          return sum + (ll.arxivPoolByYear[k] || 0);
        }
        const c = ll.arxivByYearCount?.[k] || 0;
        const sh = ll.arxivByYearSharePct?.[k] || 0;
        return sum + (sh > 0 && c > 0 ? Math.round((c / sh) * 100) : 0);
      }, 0)
    );
    arxivSharesPct = arxivCounts.map((c, i) => {
      const den = arxivPoolCounts[i] || 0;
      return den > 0 ? Number(((c / den) * 100).toFixed(3)) : 0;
    });
    const firstAx = arxivCounts.findIndex((c) => c > 0);
    const axBaseVal = firstAx >= 0 ? arxivCounts[firstAx] : 0;
    arxivBase100 = arxivCounts.map((c) =>
      axBaseVal > 0 ? Number(((c / axBaseVal) * 100).toFixed(1)) : 0
    );
    arxivTotal = arxivCounts.reduce((a, b) => a + b, 0);
    const axPoolTot = arxivPoolCounts.reduce((a, b) => a + b, 0);
    arxivSharePct = axPoolTot > 0 ? Number(((arxivTotal / axPoolTot) * 100).toFixed(3)) : 0;
    const lastIdx = buckets.length - 1;
    arxivLatestGrowthPct =
      lastIdx >= 1 ? computeFullPct(arxivCounts[lastIdx - 1], arxivCounts[lastIdx]) : null;
    if (arxivLatestGrowthPct !== null && venueLatestGrowthPct !== null) {
      const num = Math.max(0.1, arxivLatestGrowthPct / 100 + 1);
      const den = Math.max(0.1, venueLatestGrowthPct / 100 + 1);
      preprintSurgeRatio = Number((num / den).toFixed(2));
      if (preprintSurgeRatio >= 1.25 && arxivLatestGrowthPct > 5) leadSignal = "strong_lead";
      else if (preprintSurgeRatio <= 0.8) leadSignal = "venue_dominant";
    }
  }

  const rangeLabel =
    config.granularity === "month"
      ? `${config.startMonth}–${config.endMonth}`
      : config.startYear === config.endYear
        ? String(config.startYear)
        : `${config.startYear}–${config.endYear}`;
  const rangeLabelWithStar = hasPartialBucket ? `${rangeLabel}*` : rangeLabel;

  const shortArrowEnd = (b: TimeBucketMeta) => {
    if (config.granularity === "month") {
      return `${b.key.slice(2)}${b.isPartial ? "*" : ""}`;
    }
    if (config.bucketSize === 1) {
      return `${b.key.slice(-2)}${b.isPartial ? "*" : ""}`;
    }
    return b.label;
  };
  const latestTransitionLabel =
    buckets.length >= 2
      ? `${shortArrowEnd(buckets[buckets.length - 2])}→${shortArrowEnd(buckets[buckets.length - 1])}`
      : buckets[0]?.label || "";

  const granularityLabelZh =
    config.granularity === "month"
      ? "按月 (1M)"
      : config.bucketSize === 1
        ? "按年 (1Y)"
        : `${config.bucketSize}年粒度`;
  const granularityLabelEn =
    config.granularity === "month"
      ? "Monthly (1M)"
      : config.bucketSize === 1
        ? "Annual (1Y)"
        : `${config.bucketSize}-Year`;

  return {
    config,
    buckets,
    hasPartialBucket,
    hasMonthlyData,
    rangeLabel,
    rangeLabelWithStar,
    latestTransitionLabel,
    granularityLabelZh,
    granularityLabelEn,
    pool,
    main,
    overlay,
    arxiv: {
      enabled: ll.enabled,
      counts: arxivCounts,
      poolCounts: arxivPoolCounts,
      sharesPct: arxivSharesPct,
      base100: arxivBase100,
      venueBase100,
      totalCount: arxivTotal,
      sharePct: arxivSharePct,
      latestGrowthPct: arxivLatestGrowthPct,
      venueLatestGrowthPct,
      preprintSurgeRatio,
      leadSignal,
      preprintServer: report.preprintLeadLag?.preprintServer ?? "arxiv",
      preprintServerLabel:
        report.preprintLeadLag?.preprintServerLabel ?? "arXiv",
      preprintServerLabelZh:
        report.preprintLeadLag?.preprintServerLabelZh ?? "arXiv",
    },
  };
}

export function buildCanonicalCacheKey(spec: LensQuerySpec): string {
  const qNorm = sanitizeSearchClause(spec.topicQuery, 160).toLowerCase();
  const exNorm = normalizeExcludeTerms(spec.excludeTerms)
    .map((x) => x.toLowerCase())
    .sort()
    .join(",");
  const ovNorm = spec.overlayQuery
    ? sanitizeSearchClause(spec.overlayQuery, 160).toLowerCase()
    : spec.overlayMethodId || "";
  const cfg = normalizeTimeAxisConfig(spec, spec.windowKey);
  const timeKey =
    cfg.granularity === "month"
      ? `m:${cfg.startMonth}-${cfg.endMonth}`
      : `y:${cfg.startYear}-${cfg.endYear}`;
  const pp = spec.preprintServer ?? "auto";
  return `v5|pool=${spec.poolId}|q=${qNorm}|ex=${exNorm}|ov=${ovNorm}|arxiv=${spec.includeArxiv ? 1 : 0}|pp=${pp}|t=${timeKey}`;
}

export function extractQueryTokens(topicQuery: string): string[] {
  const cleaned = sanitizeSearchClause(topicQuery, 160)
    .replace(/\b(?:AND|OR|NOT)\b/g, " ")
    .replace(/[()"]/g, " ");
  const parts = cleaned
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  return Array.from(new Set(parts)).slice(0, 8);
}

export function reconstructAbstract(
  invIndex: Record<string, number[]> | null | undefined,
  maxWords = 110
): string {
  if (!invIndex || typeof invIndex !== "object") return "";
  const pairs: [number, string][] = [];
  for (const [word, positions] of Object.entries(invIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === "number" && pos < maxWords * 2) {
        pairs.push([pos, word]);
      }
    }
  }
  if (pairs.length === 0) return "";
  pairs.sort((a, b) => a[0] - b[0]);
  const words = pairs.slice(0, maxWords).map((p) => p[1]);
  const text = words.join(" ");
  return pairs.length > maxWords ? `${text}...` : text;
}

export function computeCagr(
  startVal: number | undefined,
  endVal: number | undefined,
  nYears: number
): number | null {
  if (!startVal || startVal <= 0 || !endVal || endVal <= 0 || nYears <= 0) {
    return null;
  }
  const cagr = (Math.pow(endVal / startVal, 1 / nYears) - 1) * 100;
  return Number.isFinite(cagr) ? Number(cagr.toFixed(1)) : null;
}

export function computeFullPct(prevVal: number | undefined, currVal: number | undefined): number | null {
  if (!prevVal || prevVal <= 0 || currVal === undefined) return null;
  const pct = ((currVal - prevVal) / prevVal) * 100;
  return Number.isFinite(pct) ? Number(pct.toFixed(1)) : null;
}

export function buildFunnelLayer(
  layerIndex: number,
  id: string,
  label: string,
  color: string,
  byYearCount: Record<string, number>,
  poolYearTotal: Record<string, number>,
  parentByWindow?: Record<WindowKey, number>,
  yearsList: readonly string[] = ALL_YEARS
): FunnelLayerSeries {
  const effectiveYears = yearsList.length > 0 ? yearsList : ALL_YEARS;
  const byYearSharePct: Record<string, number> = {};
  for (const y of effectiveYears) {
    const c = byYearCount[y] || 0;
    const denom = poolYearTotal[y] || 0;
    byYearSharePct[y] = denom > 0 ? Number(((c / denom) * 100).toFixed(3)) : 0;
  }

  const totalCountByWindow = {} as Record<WindowKey, number>;
  const shareOfPoolPctByWindow = {} as Record<WindowKey, number>;
  const shareOfParentPctByWindow = {} as Record<WindowKey, number>;
  const cagrFullYearsPctByWindow = {} as Record<WindowKey, number | null>;
  const byYearBase100ByWindow = {} as Record<WindowKey, Record<string, number>>;

  for (const wk of ["2022-2026", "2021-2025"] as WindowKey[]) {
    const yrs = WINDOW_YEARS[wk];
    const fullYrs = WINDOW_FULL_YEARS[wk];
    let sum = 0;
    let poolSum = 0;
    for (const y of yrs) {
      sum += byYearCount[y] || 0;
      poolSum += poolYearTotal[y] || 0;
    }
    totalCountByWindow[wk] = sum;
    shareOfPoolPctByWindow[wk] = poolSum > 0 ? Number(((sum / poolSum) * 100).toFixed(2)) : 0;
    const parentSum = parentByWindow ? parentByWindow[wk] : poolSum;
    shareOfParentPctByWindow[wk] = parentSum > 0 ? Number(((sum / parentSum) * 100).toFixed(2)) : 0;

    const firstYIdx =
      (byYearCount[fullYrs[0]] || 0) > 0
        ? 0
        : fullYrs.findIndex((y, i) => i < fullYrs.length - 1 && (byYearCount[y] || 0) > 0);
    const firstY = firstYIdx >= 0 ? fullYrs[firstYIdx] : fullYrs[0];
    const lastY = fullYrs[fullYrs.length - 1];
    const span = firstYIdx >= 0 ? fullYrs.length - 1 - firstYIdx : 0;
    cagrFullYearsPctByWindow[wk] =
      span > 0 ? computeCagr(byYearCount[firstY], byYearCount[lastY], span) : null;

    const baseVal = byYearCount[firstY] || 0;
    const b100: Record<string, number> = {};
    for (const y of yrs) {
      b100[y] = baseVal > 0 ? Number((((byYearCount[y] || 0) / baseVal) * 100).toFixed(1)) : 0;
    }
    byYearBase100ByWindow[wk] = b100;
  }

  const lastY = effectiveYears[effectiveYears.length - 1] || PARTIAL_YEAR;
  const prevY = effectiveYears.length >= 2 ? effectiveYears[effectiveYears.length - 2] : undefined;
  const yoyLatestFullPct = prevY ? computeFullPct(byYearCount[prevY], byYearCount[lastY]) : null;
  const shareDeltaLatestPp = prevY
    ? Number(((byYearSharePct[lastY] || 0) - (byYearSharePct[prevY] || 0)).toFixed(3))
    : null;

  return {
    layerIndex,
    id,
    label,
    color,
    totalCountByWindow,
    shareOfPoolPctByWindow,
    shareOfParentPctByWindow,
    cagrFullYearsPctByWindow,
    yoyLatestFullPct,
    shareDeltaLatestPp,
    byYearCount,
    byYearSharePct,
    byYearBase100ByWindow,
  };
}

export function buildQuadrantItems(
  recentTopics: { id: string; name: string; count: number }[],
  priorTopicsMap: Record<string, number>,
  poolYearTotal: Record<string, number>,
  priorYears: string[] = ["2022", "2023"],
  recentYears: string[] = ["2024", "2025", "2026"]
): SubTopicQuadrantItem[] {
  const priorTotal = priorYears.reduce((acc, y) => acc + (poolYearTotal[y] || 0), 0);
  const recentTotal = recentYears.reduce((acc, y) => acc + (poolYearTotal[y] || 0), 0);
  const windowTotal = Math.max(1, priorTotal + recentTotal);

  const raw = recentTopics.slice(0, 15).map((t) => {
    const priorCnt = priorTopicsMap[t.id] || 0;
    const totalCnt = t.count + priorCnt;
    const shareOfPoolPct = Number(((totalCnt / windowTotal) * 100).toFixed(4));
    const recentSharePct = recentTotal > 0 ? Number(((t.count / recentTotal) * 100).toFixed(4)) : 0;
    const priorSharePct = priorTotal > 0 ? Number(((priorCnt / priorTotal) * 100).toFixed(4)) : 0;
    const eps = 0.001;
    const momentumLog2 = Number(
      Math.log2((recentSharePct + eps) / (priorSharePct + eps)).toFixed(2)
    );
    return {
      topicId: t.id,
      name: t.name,
      count: totalCnt,
      shareOfPoolPct,
      momentumLog2,
      recentSharePct,
      priorSharePct,
    };
  });

  if (raw.length === 0) return [];
  const sortedShares = [...raw].map((r) => r.shareOfPoolPct).sort((a, b) => a - b);
  const medianShare = sortedShares[Math.floor(sortedShares.length / 2)] || 0;

  return raw.map((item) => {
    let quadrant: QuadrantLabel;
    if (item.shareOfPoolPct >= medianShare && item.momentumLog2 >= 0) {
      quadrant = "breakout";
    } else if (item.shareOfPoolPct < medianShare && item.momentumLog2 >= 0) {
      quadrant = "emerging";
    } else if (item.shareOfPoolPct >= medianShare && item.momentumLog2 < 0) {
      quadrant = "mainstream";
    } else {
      quadrant = "cooling";
    }
    return { ...item, quadrant };
  });
}

export function buildPreprintLeadLag(
  enabled: boolean,
  arxivByYearCount: Record<string, number>,
  arxivYearTotal: Record<string, number>,
  venueByYearCount: Record<string, number>,
  yearsList: readonly string[] = ALL_YEARS,
  serverMeta?: {
    id?: PreprintLeadLagMetrics["preprintServer"];
    label?: string;
    labelZh?: string;
  }
): PreprintLeadLagMetrics {
  const result = buildPreprintLeadLagInner(
    enabled,
    arxivByYearCount,
    arxivYearTotal,
    venueByYearCount,
    yearsList
  );
  return {
    ...result,
    preprintServer: serverMeta?.id ?? "arxiv",
    preprintServerLabel: serverMeta?.label ?? "arXiv",
    preprintServerLabelZh: serverMeta?.labelZh ?? "arXiv",
  };
}

function buildPreprintLeadLagInner(
  enabled: boolean,
  arxivByYearCount: Record<string, number>,
  arxivYearTotal: Record<string, number>,
  venueByYearCount: Record<string, number>,
  yearsList: readonly string[] = ALL_YEARS
): PreprintLeadLagMetrics {
  const emptyWindow = { "2022-2026": 0, "2021-2025": 0 } as Record<WindowKey, number>;
  const emptyB100 = { "2022-2026": {}, "2021-2025": {} } as Record<WindowKey, Record<string, number>>;

  if (!enabled) {
    return {
      enabled: false,
      arxivTotalByWindow: emptyWindow,
      arxivSharePctByWindow: emptyWindow,
      arxivByYearCount: {},
      arxivPoolByYear: {},
      arxivByYearSharePct: {},
      arxivByYearBase100ByWindow: emptyB100,
      venueByYearBase100ByWindow: emptyB100,
      preprintSurgeRatio: null,
      arxivLatestFullGrowthPct: null,
      venueLatestFullGrowthPct: null,
      leadSignal: "aligned",
    };
  }

  const effectiveYears = yearsList.length > 0 ? yearsList : ALL_YEARS;
  const arxivByYearSharePct: Record<string, number> = {};
  const arxivPoolByYear: Record<string, number> = {};
  for (const y of effectiveYears) {
    const c = arxivByYearCount[y] || 0;
    const denom = arxivYearTotal[y] || 0;
    arxivPoolByYear[y] = denom;
    arxivByYearSharePct[y] = denom > 0 ? Number(((c / denom) * 100).toFixed(3)) : 0;
  }

  const arxivTotalByWindow = {} as Record<WindowKey, number>;
  const arxivSharePctByWindow = {} as Record<WindowKey, number>;
  const arxivByYearBase100ByWindow = {} as Record<WindowKey, Record<string, number>>;
  const venueByYearBase100ByWindow = {} as Record<WindowKey, Record<string, number>>;

  for (const wk of ["2022-2026", "2021-2025"] as WindowKey[]) {
    const yrs = WINDOW_YEARS[wk];
    let aSum = 0;
    let aDenom = 0;
    for (const y of yrs) {
      aSum += arxivByYearCount[y] || 0;
      aDenom += arxivYearTotal[y] || 0;
    }
    arxivTotalByWindow[wk] = aSum;
    arxivSharePctByWindow[wk] = aDenom > 0 ? Number(((aSum / aDenom) * 100).toFixed(3)) : 0;

    const firstAxIdx =
      (arxivByYearCount[yrs[0]] || 0) > 0
        ? 0
        : yrs.findIndex((y) => (arxivByYearCount[y] || 0) > 0);
    const firstVnIdx =
      (venueByYearCount[yrs[0]] || 0) > 0
        ? 0
        : yrs.findIndex((y) => (venueByYearCount[y] || 0) > 0);
    const aBase = firstAxIdx >= 0 ? arxivByYearCount[yrs[firstAxIdx]] || 0 : 0;
    const vBase = firstVnIdx >= 0 ? venueByYearCount[yrs[firstVnIdx]] || 0 : 0;
    const aB100: Record<string, number> = {};
    const vB100: Record<string, number> = {};
    for (const y of yrs) {
      aB100[y] = aBase > 0 ? Number((((arxivByYearCount[y] || 0) / aBase) * 100).toFixed(1)) : 0;
      vB100[y] = vBase > 0 ? Number((((venueByYearCount[y] || 0) / vBase) * 100).toFixed(1)) : 0;
    }
    arxivByYearBase100ByWindow[wk] = aB100;
    venueByYearBase100ByWindow[wk] = vB100;
  }

  const lastY = effectiveYears[effectiveYears.length - 1] || PARTIAL_YEAR;
  const prevY = effectiveYears.length >= 2 ? effectiveYears[effectiveYears.length - 2] : undefined;
  const arxivG = prevY ? computeFullPct(arxivByYearCount[prevY], arxivByYearCount[lastY]) : null;
  const venueG = prevY ? computeFullPct(venueByYearCount[prevY], venueByYearCount[lastY]) : null;

  let psr: number | null = null;
  let leadSignal: PreprintLeadLagMetrics["leadSignal"] = "aligned";
  if (arxivG !== null && venueG !== null) {
    const num = Math.max(0.1, arxivG / 100 + 1);
    const den = Math.max(0.1, venueG / 100 + 1);
    psr = Number((num / den).toFixed(2));
    if (psr >= 1.25 && arxivG > 5) leadSignal = "strong_lead";
    else if (psr <= 0.8) leadSignal = "venue_dominant";
  }

  return {
    enabled: true,
    arxivTotalByWindow,
    arxivSharePctByWindow,
    arxivByYearCount,
    arxivPoolByYear,
    arxivByYearSharePct,
    arxivByYearBase100ByWindow,
    venueByYearBase100ByWindow,
    preprintSurgeRatio: psr,
    arxivLatestFullGrowthPct: arxivG,
    venueLatestFullGrowthPct: venueG,
    leadSignal,
  };
}

export function extractMethodsBenchmarksAndAudit(
  works: RepresentativePaper[],
  query: LensQuerySpec,
  poolMeta: VenuePoolMeta,
  compiledOpenAlexFilter: string
): {
  methodPenetration: ExtractedTermStat[];
  extractedBenchmarks: ExtractedTermStat[];
  audit: WhiteBoxAuditSummary;
} {
  const nDocs = Math.max(1, works.length);
  const methodCounts = new Map<string, { label: string; count: number; titles: string[] }>();
  for (const m of METHOD_OVERLAY_PRESETS) {
    methodCounts.set(m.id, { label: m.shortLabel, count: 0, titles: [] });
  }

  const benchCounts = new Map<string, { count: number; titles: string[] }>();
  const fieldCounts = new Map<string, number>();
  const tokenCounts = new Map<string, number>();
  const queryTokens = extractQueryTokens(query.topicQuery);
  for (const tk of queryTokens) {
    tokenCounts.set(tk, 0);
  }

  for (const w of works) {
    const text = `${w.title} ${w.abstractSnippet}`.toLowerCase();
    for (const m of METHOD_OVERLAY_PRESETS) {
      if (m.patterns.some((p) => text.includes(p))) {
        const entry = methodCounts.get(m.id)!;
        entry.count += 1;
        if (entry.titles.length < 2) entry.titles.push(w.title);
      }
    }

    for (const b of KNOWN_BENCHMARKS) {
      if (b.regex.test(text)) {
        const entry = benchCounts.get(b.name) || { count: 0, titles: [] };
        entry.count += 1;
        if (entry.titles.length < 2) entry.titles.push(w.title);
        benchCounts.set(b.name, entry);
      }
    }

    // Dynamic capitalized Benchmark/Dataset regex on raw text
    const rawText = `${w.title} ${w.abstractSnippet}`;
    const dynamicMatches = rawText.match(/\b[A-Z][A-Za-z0-9-]{2,14}(?:Bench|Eval|QA|Set|Net)\b/g) || [];
    for (const dm of dynamicMatches) {
      if (dm === "ResNet" || dm === "EEGNet" || dm === "ImageNet") continue;
      const entry = benchCounts.get(dm) || { count: 0, titles: [] };
      entry.count += 1;
      if (entry.titles.length < 2) entry.titles.push(w.title);
      benchCounts.set(dm, entry);
    }

    const field = w.primaryFieldName || "Other";
    fieldCounts.set(field, (fieldCounts.get(field) || 0) + 1);

    for (const tk of queryTokens) {
      if (text.includes(tk.toLowerCase())) {
        tokenCounts.set(tk, (tokenCounts.get(tk) || 0) + 1);
      }
    }
  }

  const methodPenetration: ExtractedTermStat[] = Array.from(methodCounts.entries())
    .map(([key, v]) => ({
      key,
      label: v.label,
      count: v.count,
      shareOfHitsPct: Number(((v.count / nDocs) * 100).toFixed(1)),
      sampleTitles: v.titles,
    }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);

  const extractedBenchmarks: ExtractedTermStat[] = Array.from(benchCounts.entries())
    .map(([name, v]) => ({
      key: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      label: name,
      count: v.count,
      shareOfHitsPct: Number(((v.count / nDocs) * 100).toFixed(1)),
      sampleTitles: v.titles,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const topPrimaryDomains = Array.from(fieldCounts.entries())
    .map(([name, count]) => ({
      name,
      count,
      sharePct: Number(((count / nDocs) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const primaryDomainPurityPct = topPrimaryDomains[0]?.sharePct ?? 100;

  // Heuristic ambiguity / suggested exclusions detection
  const suggestedExclusions: { term: string; reason: string }[] = [];
  const lowerQ = query.topicQuery.toLowerCase();
  const existingEx = new Set(query.excludeTerms.map((t) => t.toLowerCase()));
  const checkSuggest = (term: string, reason: string) => {
    if (!existingEx.has(term.toLowerCase())) {
      suggestedExclusions.push({ term, reason });
    }
  };
  if (lowerQ.includes("transformer") && !lowerQ.includes("power")) {
    checkSuggest("power grid", "剔除电力系统变压器相关同名跨学科干扰");
  }
  if (lowerQ.includes("eeg") || lowerQ.includes("electroencephalogram")) {
    checkSuggest("seizure", "聚焦通用神经解码或情绪识别时可排除纯临床癫痫检测");
  }
  if (lowerQ.includes("agent") && !lowerQ.includes("chemical")) {
    checkSuggest("chemical agent", "排除化学试剂/生物制剂等同名非智能体文献");
  }
  if (topPrimaryDomains.length >= 2 && topPrimaryDomains[0].sharePct < 60 && !existingEx.has("survey")) {
    checkSuggest("survey", "可选：排除纯综述类论文，专注实证方法发文");
  }

  return {
    methodPenetration,
    extractedBenchmarks,
    audit: {
      compiledOpenAlexFilter,
      resolvedVenuesCount: poolMeta.venueCount,
      uniqueSourceIdsCount: poolMeta.uniqueSourceIds.length,
      poolKind: poolMeta.kind,
      primaryDomainPurityPct,
      topMatchedTerms: Array.from(tokenCounts.entries()).map(([term, docCount]) => ({
        term,
        docCount,
      })),
      suggestedExclusions: suggestedExclusions.slice(0, 4),
      topPrimaryDomains,
      sampledDocsCount: works.length,
    },
  };
}
