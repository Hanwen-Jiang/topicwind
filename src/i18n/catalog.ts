import type {
  CuratedPackCardMeta,
  FunnelLayerSeries,
  GalleryCategoryKey,
  MethodOverlayPreset,
  QuadrantLabel,
  UniversalLensReport,
  VenuePoolMeta,
} from "../types/lens";
import type { Locale } from "./context";
import { CONVERGENCE_TAG_BY_ID, REALM_BY_ID } from "../shared/realmsPreprints";
import {
  POOL_SHORT_EN_MAP,
  localizePoolShortName,
  stripLegacyFieldPrefix,
} from "./poolShortNames";

export { POOL_SHORT_EN_MAP, localizePoolShortName };

export interface PoolDetailEnEntry {
  name: string;
  disciplineTag: string;
  description: string;
}

let poolDetailEnRegistry: Record<string, PoolDetailEnEntry> | null = null;

export function registerPoolDetailEnMap(
  map: Record<string, PoolDetailEnEntry>
): void {
  poolDetailEnRegistry = map;
}

export const PACK_EN_MAP: Record<
  string,
  { title: string; shortPill: string; subtitle: string; highlightTag: string }
> = {
  "llm-reasoning-rl": {
    title: "Test-Time Compute, CoT & Reasoning RL",
    shortPill: "LLM Reasoning · RL",
    subtitle:
      "o1/o3-style inference-time scaling, process reward verification, and DeepSeek-R1/GRPO self-play trajectories.",
    highlightTag: "2024–2026* Core Surge",
  },
  "ai-agents": {
    title: "Autonomous AI Agents & Tool-Use Orchestration",
    shortPill: "AI Agents",
    subtitle:
      "Multi-agent planning, OSWorld / SWE-bench execution loops, memory architectures, and verifiable computer use.",
    highlightTag: "Fast-Growing Paradigm",
  },
  "embodied-vla": {
    title: "Embodied Intelligence & Vision-Language-Action (VLA)",
    shortPill: "Embodied VLA",
    subtitle:
      "Robot foundation policies, humanoid whole-body locomotion, tactile dexterous manipulation, and sim-to-real transfer.",
    highlightTag: "Physical AI Breakout",
  },
  "3d-gaussian-video": {
    title: "3D Gaussian Splatting & World Video Generation",
    shortPill: "3DGS & Video",
    subtitle:
      "Real-time 4D dynamic reconstruction, diffusion video transformers, and physically consistent world simulation.",
    highlightTag: "Visual Generation Wave",
  },
  "llm-serving-sys": {
    title: "LLM Serving Systems, KV Cache & Speculative Decoding",
    shortPill: "LLM Serving Systems",
    subtitle:
      "PagedAttention, FlashAttention-3, PD disaggregation, FP8/INT4 quantization kernels, and sparse Mixture-of-Experts serving.",
    highlightTag: "Infra Throughput Boom",
  },
  "llm-security-safety": {
    title: "Model Security, Jailbreak Defense & Red-Teaming",
    shortPill: "LLM Security & Safety",
    subtitle:
      "Prompt injection hardening, mechanistic interpretability alignment, unlearning, and cryptographic AI watermarking.",
    highlightTag: "Trust & Alignment Focus",
  },
  "rag-graph-data": {
    title: "GraphRAG, Long-Context Retrieval & Agent Memory",
    shortPill: "GraphRAG & Memory",
    subtitle:
      "Hybrid vector-knowledge graph indexing, agentic retrieval routing, and structured enterprise memory compression.",
    highlightTag: "Knowledge Systems Shift",
  },
  "bci-neural-decoding": {
    title: "High-Bandwidth BCIs & Neural Speech Decoding",
    shortPill: "BCI & Neural Decoding",
    subtitle:
      "Intracortical spike sorting, high-density microelectrode arrays, and real-time phoneme/handwriting brain decoding.",
    highlightTag: "Neuro-Tech Frontier",
  },
  "spatial-single-cell": {
    title: "Spatial Transcriptomics & Single-Cell Foundation Atlas",
    shortPill: "Spatial Single-Cell",
    subtitle:
      "Subcellular spatial proteomics, perturbation virtual cells, and multi-omic lineage tracing across tissues.",
    highlightTag: "Bio-Omics Standard",
  },
  "med-foundation-imaging": {
    title: "Clinical Multimodal Foundation Models & Radiology AI",
    shortPill: "Medical Foundation AI",
    subtitle:
      "Whole-slide digital pathology transformers, EHR predictive agents, and prospective randomized clinical decision trials.",
    highlightTag: "Clinical Translation",
  },
  "ai4science-protein": {
    title: "De Novo Protein Design & Structure Prediction",
    shortPill: "AI Protein Design",
    subtitle:
      "AlphaFold-3, RFdiffusion binders, inverse folding language models, and programmable enzyme catalysis.",
    highlightTag: "Nobel-Era Catalyst",
  },
  "perovskite-solid-battery": {
    title: "Perovskite-Silicon Tandems & Solid-State Batteries",
    shortPill: "Perovskite & Batteries",
    subtitle:
      "Sulfide/oxide solid electrolytes, dendrite-free lithium anodes, and ultra-stable >33% tandem photovoltaics.",
    highlightTag: "Clean Energy Acceleration",
  },
  "quantum-error-computing": {
    title: "Fault-Tolerant Quantum Error Correction & Logical Qubits",
    shortPill: "Quantum Error Correction",
    subtitle:
      "qLDPC surface codes, neutral-atom reconfigurable arrays, superconducting logical memory below threshold.",
    highlightTag: "Hardware Fault-Tolerance",
  },
  "genai-econ-labor": {
    title: "Generative AI Impact on Labor Economics & Productivity",
    shortPill: "GenAI Economics",
    subtitle:
      "Empirical productivity, employment & firm dynamics in AER, QJE, Management Science, MISQ & NHB.",
    highlightTag: "Econ Flagship Debate",
  },
  "misinfo-social-behavior": {
    title: "Platform Misinformation & Algorithmic Polarization",
    shortPill: "Misinfo & Polarization",
    subtitle:
      "Opinion dynamics, synthetic media governance & affective polarization across global Social Sciences.",
    highlightTag: "Computational Social Sci",
  },
  "e2e-autonomous-driving": {
    title: "End-to-End Autonomous Driving & BEV Planning",
    shortPill: "E2E Driving · BEV",
    subtitle:
      "Vision-based end-to-end driving policies, Occupancy Networks & trajectory planning across CS & Eng.",
    highlightTag: "Robotics & Autonomy",
  },
  "crispr-gene-editing": {
    title: "CRISPR & Prime Editing Gene Therapies",
    shortPill: "CRISPR · Gene Editing",
    subtitle:
      "In-vivo base editing, prime editing & CRISPR delivery breakthroughs across Nature, Science & Cell.",
    highlightTag: "CNS Life Sciences",
  },
  "glp1-clinical-trials": {
    title: "GLP-1 Agonists & Cardiometabolic Phase-3 Trials",
    shortPill: "GLP-1 Trials",
    subtitle:
      "Semaglutide, tirzepatide & multi-system clinical outcomes across NEJM, Lancet & JAMA.",
    highlightTag: "Premier Clinical Trials",
  },
  "math-formal-verification": {
    title: "Lean 4 Formal Verification & Automated Theorem Proving",
    shortPill: "Lean 4 Proofs",
    subtitle:
      "Interactive proof assistants, IMO-level neuro-symbolic provers, and formalization of modern algebraic geometry.",
    highlightTag: "Half-Life 11.0y · 1.85×",
  },
  "math-optimal-transport": {
    title: "Stochastic Optimal Transport & Wasserstein Statistics",
    shortPill: "Optimal Transport",
    subtitle:
      "Schrödinger bridges, flow-matching theory, high-dimensional minimax rates, and geometric measure transport.",
    highlightTag: "Theory Bedrock",
  },
  "phys-altermagnetism": {
    title: "Altermagnetism, Moiré Flat Bands & Topological Matter",
    shortPill: "Altermagnetism",
    subtitle:
      "Zero-net-magnetization spin splitting, twisted bilayer heterostructures, and unconventional fractional Chern states.",
    highlightTag: "Condensed Matter Breakout",
  },
  "earth-climate-tipping": {
    title: "Earth Climate Tipping Points & Direct Air Carbon Capture",
    shortPill: "Climate & Carbon",
    subtitle:
      "AMOC stability early warning, extreme compound heatwaves, ice-sheet feedbacks, and gigaton-scale carbon removal.",
    highlightTag: "Planetary Risk Watch",
  },
  "eng-chiplet-3dic": {
    title: "Chiplet Heterogeneous Integration & CFET Semiconductors",
    shortPill: "Chiplet & CFET",
    subtitle:
      "UCIe die-to-die interconnects, hybrid Cu-Cu bonding, backside power delivery, and monolithic nanosheet CFETs.",
    highlightTag: "Post-Moore Packaging",
  },
  "life-gene-editing": {
    title: "CRISPR Prime Editing, Bridge RNA & Epigenome Engineering",
    shortPill: "Prime & Epigenome Editing",
    subtitle:
      "Programmable recombinases, scarless kilobase gene insertion, and in-vivo lipid nanoparticle CRISPR delivery.",
    highlightTag: "Programmable Genetics",
  },
  "agri-crop-resilience": {
    title: "Climate-Resilient Crop Breeding & Soil Microbiomes",
    shortPill: "Crop Resilience",
    subtitle:
      "Pangenome gene editing for drought/heat tolerance, nitrogen-fixing symbiosis, and regenerative agroecosystems.",
    highlightTag: "Food Security Pillar",
  },
  "med-cell-therapy": {
    title: "CAR-T Therapies, Antibody-Drug Conjugates & Cancer Vaccines",
    shortPill: "CAR-T & ADC",
    subtitle:
      "In-vivo CAR engineering for autoimmune & solid tumors, next-gen linker ADCs, and personalized neoantigen mRNA.",
    highlightTag: "Biomedical Breakthrough",
  },
  "law-ai-governance": {
    title: "AI Regulation, Algorithmic Liability & Platform Antitrust",
    shortPill: "AI Governance Law",
    subtitle:
      "EU AI Act / compute thresholds, copyright fair-use litigation, open-weights liability, and competition law.",
    highlightTag: "Half-Life 8.8y · 1.66×",
  },
  "econ-causal-policy": {
    title: "Modern Difference-in-Differences & Machine Learning Causal Inference",
    shortPill: "Modern DiD & Causal",
    subtitle:
      "Staggered adoption estimators, synthetic DiD, double/debiased ML policy evaluation, and structural econometrics.",
    highlightTag: "Econometric Standard",
  },
  "hum-digital-heritage": {
    title: "Digital Humanities, Distant Reading & Cultural Heritage",
    shortPill: "Digital Humanities",
    subtitle:
      "Multi-century literary stylometry, multimodal archival OCR recovery, and computational cultural evolution.",
    highlightTag: "Half-Life 13.5y · 2.05×",
  },
  "hum-archaeogenetics": {
    title: "Archaeogenetics, Ancient DNA & Global Environmental History",
    shortPill: "Archaeogenetics",
    subtitle:
      "Palaeogenomic migration reconstructions paired with historical climate archives and ancient trade networks.",
    highlightTag: "Cross-Realm Convergence",
  },
  "hum-tech-philosophy": {
    title: "Philosophy of AI, Machine Epistemology & Generative Aesthetics",
    shortPill: "Philosophy of AI",
    subtitle:
      "Synthetic intentionality, normative agency in socio-technical systems, and computational theories of art.",
    highlightTag: "Normative & Critical Turn",
  },
};

export const DOMAIN_SHORT_EN_MAP: Record<string, string> = {
  体系结构与系统: "Systems & Arch",
  计算机网络: "Networking",
  网络与安全: "Security",
  软件与语言: "SE & PL",
  数据库与挖掘: "DB & Data Mining",
  计算机理论: "CS Theory",
  图形与多媒体: "Graphics & MM",
  人工智能: "AI",
  人机交互与普适: "HCI & UbiComp",
  交叉与综合: "Interdisciplinary",
  综合顶刊: "Multidisciplinary",
  生命综合: "Life Sciences",
  临床医学: "Clinical Medicine",
  神经科学: "Neuroscience",
  生物技术: "Biotechnology",
  医学影像: "Medical Imaging",
  物理科学: "Physics",
  材料科学: "Materials Sci",
  化学科学: "Chemistry",
  能源材料: "Energy Materials",
  催化化学: "Catalysis",
  经济学: "Economics",
  金融经济: "Finance",
  管理科学: "Management",
  信息管理: "Info Systems",
  行为科学: "Behavioral Sci",
  心理学: "Psychology",
  社会学: "Sociology",
  // New 8-Realm Chinese discipline tags
  "数学/统计/形式化": "Math & Stats",
  "地学/气候/行星": "Earth & Climate",
  "半导体/航空/制造": "Semi / Aero / Mfg",
  "农林/植物/生态": "Agri & Ecology",
  "法学/政管/政策": "Law & Policy",
  "哲学/历史/数字人文": "Humanities & DH",
  math_formal: "Math & Formal",
  cs_ai: "CS & AI",
  phys_earth: "Phys/Chem/Earth",
  eng_mat_energy: "Eng & Energy",
  life_agri: "Life & Agri",
  med_neuro: "Med & Neuro",
  econ_law_soc: "Econ/Law/Soc",
  humanities_arts: "Humanities & Arts",
};

export const EXCLUSION_REASON_EN_MAP: Record<string, string> = {
  "power grid":
    "Exclude electrical transformer / power grid papers across engineering venues",
  seizure:
    "Optional exclusion when focusing on affective/general EEG rather than clinical epilepsy",
  "chemical agent":
    "Exclude chemistry & biomedical reagent papers unrelated to autonomous agents",
  survey:
    "Optional exclusion to isolate original empirical & methodological papers",
};

export const POOL_GROUP_I18N: Record<
  VenuePoolMeta["group"],
  { zh: string; en: string; badgeZh: string; badgeEn: string }
> = {
  cs_venues: {
    zh: "计算机顶会与权威期刊",
    en: "CS Flagship Conferences & Journals",
    badgeZh: "CS / AI / Sys",
    badgeEn: "CS / AI / Sys",
  },
  cross_flagship: {
    zh: "八大总域旗舰顶刊与顶会",
    en: "Flagship Venues Across 8 Realms",
    badgeZh: "Math · CS · Phys · Med · Law · Hum",
    badgeEn: "Math · CS · Phys · Med · Law · Hum",
  },
  global_fields: {
    zh: "OpenAlex 开放全学科域",
    en: "OpenAlex Global Field Corpora",
    badgeZh: "全库域对比",
    badgeEn: "All-Field Baseline",
  },
};

export const CATEGORY_I18N: Record<
  GalleryCategoryKey,
  { zh: string; en: string }
> = {
  all: { zh: "全人类科学总览", en: "All Realms" },
  "math-systems": { zh: "I · 数学与形式", en: "I · Math & Formal" },
  "cs-ai": { zh: "II · 计算机与智能", en: "II · Computing & AI" },
  "phys-earth": { zh: "III · 物理化学地球", en: "III · Phys/Chem/Earth" },
  "eng-mat-energy": { zh: "IV · 工程材料能源", en: "IV · Eng & Energy" },
  "life-agri": { zh: "V · 生命农林生态", en: "V · Life & Agri" },
  "med-neuro": { zh: "VI · 医药与神经", en: "VI · Med & Neuro" },
  "econ-soc-law": { zh: "VII · 经济法政社管", en: "VII · Econ/Law/Soc" },
  "humanities-arts": { zh: "VIII · 文史哲艺术", en: "VIII · Humanities & Arts" },
  convergence: { zh: "IX · 跨界收敛矩阵", en: "IX · Convergence" },
  cs_ai: { zh: "计算机与 AI", en: "CS & AI" },
  bio_med_neuro: { zh: "生命与脑科学", en: "Bio, Med & Neuro" },
  nat_phys_mat_chem: { zh: "物理化学材料", en: "Phys, Chem & Mat" },
  econ_soc: { zh: "经管与社科", en: "Econ & Social" },
};

export const QUADRANT_I18N: Record<
  QuadrantLabel,
  { zh: string; zhShort: string; en: string; enShort: string }
> = {
  breakout: {
    zh: "爆发风口",
    zhShort: "爆发",
    en: "Breakout",
    enShort: "Breakout",
  },
  emerging: {
    zh: "早期萌芽",
    zhShort: "萌芽",
    en: "Emerging",
    enShort: "Emerging",
  },
  mainstream: {
    zh: "主流大盘",
    zhShort: "主流",
    en: "Mainstream",
    enShort: "Core",
  },
  cooling: {
    zh: "增速放缓",
    zhShort: "放缓",
    en: "Cooling",
    enShort: "Cooling",
  },
};

export const METHOD_GROUP_I18N: Record<
  MethodOverlayPreset["group"],
  { zh: string; en: string }
> = {
  ai_computing: { zh: "AI 与计算范式", en: "AI & Computing Paradigms" },
  science_methods: {
    zh: "跨学科研究方法",
    en: "Cross-Disciplinary Methods",
  },
};

export function localizePool(pool: VenuePoolMeta, lang: Locale): VenuePoolMeta {
  if (lang === "zh") {
    const cleaned = stripLegacyFieldPrefix(pool.id, pool.shortName);
    return cleaned !== pool.shortName ? { ...pool, shortName: cleaned } : pool;
  }
  const shortName = POOL_SHORT_EN_MAP[pool.id] || pool.shortName;
  const detail = poolDetailEnRegistry?.[pool.id];
  if (!detail) {
    return shortName !== pool.shortName ? { ...pool, shortName } : pool;
  }
  return {
    ...pool,
    shortName,
    name: detail.name,
    disciplineTag: detail.disciplineTag,
    description: detail.description,
  };
}

export function localizeCard(
  card: CuratedPackCardMeta,
  lang: Locale
): CuratedPackCardMeta {
  if (lang === "zh") {
    const cleanedPoolShort = stripLegacyFieldPrefix(
      card.poolId,
      card.poolShortName
    );
    return cleanedPoolShort !== card.poolShortName
      ? { ...card, poolShortName: cleanedPoolShort }
      : card;
  }
  const tr = PACK_EN_MAP[card.packId];
  const realm =
    card.realmId && card.realmId in REALM_BY_ID
      ? REALM_BY_ID[card.realmId]
      : undefined;
  const fallbackCat =
    card.category === ("bio_med" as unknown)
      ? CATEGORY_I18N.bio_med_neuro.en
      : card.categoryLabel;
  return {
    ...card,
    categoryLabel: realm
      ? `${realm.roman} · ${realm.shortEn}`
      : CATEGORY_I18N[card.category]?.en || fallbackCat,
    poolShortName: localizePoolShortName(card.poolId, card.poolShortName, lang),
    title: tr?.title || card.title,
    subtitle: tr?.subtitle || card.subtitle,
    highlightTag: tr?.highlightTag || card.highlightTag,
  };
}

export function localizeReportTopicTitle(
  report: UniversalLensReport,
  lang: Locale
): string {
  if (lang === "zh") return report.query.topicLabel || report.query.topicQuery;
  const packId = report.query.packId;
  if (packId && PACK_EN_MAP[packId]) {
    return PACK_EN_MAP[packId].title;
  }
  return report.query.topicLabel || report.query.topicQuery;
}

export function localizeFunnelLayerLabel(
  layer: FunnelLayerSeries,
  report: UniversalLensReport,
  lang: Locale
): string {
  if (lang === "zh") return layer.label;
  if (layer.layerIndex === 0 || layer.id === "pool") {
    return localizePoolShortName(report.poolMeta.id, layer.label, lang);
  }
  if (layer.layerIndex === 1 || layer.id === "topic") {
    return localizeReportTopicTitle(report, lang);
  }
  if (layer.id.startsWith("overlay-")) {
    return layer.label.replace(/^交叉\s*·\s*/, "Overlay · ");
  }
  return layer.label;
}

export function localizeDomainShort(raw: string, lang: Locale): string {
  if (lang === "zh") return raw;
  return DOMAIN_SHORT_EN_MAP[raw] || raw;
}

export function localizeExclusionReason(
  term: string,
  rawReason: string,
  lang: Locale
): string {
  if (lang === "zh") return rawReason;
  return EXCLUSION_REASON_EN_MAP[term.toLowerCase()] || rawReason;
}

export function localizeConvergenceTag(
  tagId: keyof typeof CONVERGENCE_TAG_BY_ID,
  lang: Locale
): string {
  const spec = CONVERGENCE_TAG_BY_ID[tagId];
  if (!spec) return tagId;
  return lang === "en" ? spec.labelEn : spec.labelZh;
}
