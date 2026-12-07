import type {
  ExtractedTermStat,
  FunnelLayerSeries,
  LensQuerySpec,
  MethodOverlayPreset,
  PreprintLeadLagMetrics,
  QuadrantLabel,
  RepresentativePaper,
  SubTopicQuadrantItem,
  VenuePoolMeta,
  WhiteBoxAuditSummary,
  WindowKey,
} from "../types/lens";

export const ALL_YEARS = ["2021", "2022", "2023", "2024", "2025", "2026"] as const;
export const PARTIAL_YEAR = "2026";
export const ARXIV_SOURCE_ID = "S4306400194";

export const WINDOW_YEARS: Record<WindowKey, string[]> = {
  "2022-2026": ["2022", "2023", "2024", "2025", "2026"],
  "2021-2025": ["2021", "2022", "2023", "2024", "2025"],
};

export const WINDOW_FULL_YEARS: Record<WindowKey, string[]> = {
  "2022-2026": ["2022", "2023", "2024", "2025"],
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

export function buildCanonicalCacheKey(spec: LensQuerySpec): string {
  const qNorm = sanitizeSearchClause(spec.topicQuery, 160).toLowerCase();
  const exNorm = normalizeExcludeTerms(spec.excludeTerms)
    .map((x) => x.toLowerCase())
    .sort()
    .join(",");
  const ovNorm = spec.overlayQuery
    ? sanitizeSearchClause(spec.overlayQuery, 160).toLowerCase()
    : spec.overlayMethodId || "";
  return `v2|pool=${spec.poolId}|q=${qNorm}|ex=${exNorm}|ov=${ovNorm}|arxiv=${spec.includeArxiv ? 1 : 0}`;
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
  parentByWindow?: Record<WindowKey, number>
): FunnelLayerSeries {
  const byYearSharePct: Record<string, number> = {};
  for (const y of ALL_YEARS) {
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

    const firstY = fullYrs[0];
    const lastY = fullYrs[fullYrs.length - 1];
    cagrFullYearsPctByWindow[wk] = computeCagr(
      byYearCount[firstY],
      byYearCount[lastY],
      fullYrs.length - 1
    );

    const baseVal = byYearCount[firstY] || 0;
    const b100: Record<string, number> = {};
    for (const y of yrs) {
      b100[y] = baseVal > 0 ? Number((((byYearCount[y] || 0) / baseVal) * 100).toFixed(1)) : 0;
    }
    byYearBase100ByWindow[wk] = b100;
  }

  const yoyLatestFullPct = computeFullPct(byYearCount["2024"], byYearCount["2025"]);
  const shareDeltaLatestPp = Number(
    ((byYearSharePct["2025"] || 0) - (byYearSharePct["2024"] || 0)).toFixed(3)
  );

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
  poolYearTotal: Record<string, number>
): SubTopicQuadrantItem[] {
  const priorTotal = (poolYearTotal["2022"] || 0) + (poolYearTotal["2023"] || 0);
  const recentTotal = (poolYearTotal["2024"] || 0) + (poolYearTotal["2025"] || 0);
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
  venueByYearCount: Record<string, number>
): PreprintLeadLagMetrics {
  const emptyWindow = { "2022-2026": 0, "2021-2025": 0 } as Record<WindowKey, number>;
  const emptyB100 = { "2022-2026": {}, "2021-2025": {} } as Record<WindowKey, Record<string, number>>;

  if (!enabled) {
    return {
      enabled: false,
      arxivTotalByWindow: emptyWindow,
      arxivSharePctByWindow: emptyWindow,
      arxivByYearCount: {},
      arxivByYearSharePct: {},
      arxivByYearBase100ByWindow: emptyB100,
      venueByYearBase100ByWindow: emptyB100,
      preprintSurgeRatio: null,
      arxivLatestFullGrowthPct: null,
      venueLatestFullGrowthPct: null,
      leadSignal: "aligned",
    };
  }

  const arxivByYearSharePct: Record<string, number> = {};
  for (const y of ALL_YEARS) {
    const c = arxivByYearCount[y] || 0;
    const denom = arxivYearTotal[y] || 0;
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

    const firstY = yrs[0];
    const aBase = arxivByYearCount[firstY] || 0;
    const vBase = venueByYearCount[firstY] || 0;
    const aB100: Record<string, number> = {};
    const vB100: Record<string, number> = {};
    for (const y of yrs) {
      aB100[y] = aBase > 0 ? Number((((arxivByYearCount[y] || 0) / aBase) * 100).toFixed(1)) : 0;
      vB100[y] = vBase > 0 ? Number((((venueByYearCount[y] || 0) / vBase) * 100).toFixed(1)) : 0;
    }
    arxivByYearBase100ByWindow[wk] = aB100;
    venueByYearBase100ByWindow[wk] = vB100;
  }

  const arxivG = computeFullPct(arxivByYearCount["2024"], arxivByYearCount["2025"]);
  const venueG = computeFullPct(venueByYearCount["2024"], venueByYearCount["2025"]);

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
