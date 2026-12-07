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

export const POOL_EN_MAP: Record<
  string,
  { shortName: string; name: string; disciplineTag: string; description: string }
> = {
  "ccf-a": {
    shortName: "CCF-A Full",
    name: "CCF-A Full Catalog (2026 7th Ed. · 10 Subfields)",
    disciplineTag: "All CS Subfields",
    description:
      "95 CCF-A flagship conferences & journals (100 deduplicated OpenAlex Source IDs) across 10 CS subfields.",
  },
  "ai-core": {
    shortName: "AI Core Venues",
    name: "Core AI Conferences & Journals (NeurIPS / ICLR / ICML / TPAMI / AAAI / IJCAI)",
    disciplineTag: "Artificial Intelligence",
    description:
      "Flagship AI & machine learning conferences and journals including ICLR, NeurIPS, ICML, CVPR, ACL, and TPAMI.",
  },
  "cv-cg-mm": {
    shortName: "Vision & Graphics",
    name: "Vision, Graphics & Multimedia Top Venues (CVPR / ICCV / SIGGRAPH / TIP / TVCG)",
    disciplineTag: "Vision & Graphics",
    description:
      "Premier venues in computer vision, computer graphics, multimedia, and spatial computing.",
  },
  "nlp-ir-web": {
    shortName: "NLP, IR & Web",
    name: "Language, IR & Web Top Venues (ACL / SIGIR / WWW / TKDE / TOIS)",
    disciplineTag: "NLP & Retrieval",
    description:
      "Flagship conferences and journals in natural language processing, information retrieval, and web science.",
  },
  "sys-sec-db": {
    shortName: "Sys / Sec / DB",
    name: "Systems, Networking, Security & DB Top Venues (OSDI / SIGCOMM / CCS / SIGMOD)",
    disciplineTag: "Systems & Security",
    description:
      "43 CCF-A core infrastructure venues spanning architecture, systems, networking, security, and databases.",
  },
  "cns-flagship": {
    shortName: "CNS Flagship",
    name: "CNS & Multidisciplinary Science Flagships (Nature / Science / Cell / PNAS / Nat Commun / Sci Adv / NSR)",
    disciplineTag: "Multidisciplinary",
    description:
      "World's premier multidisciplinary science journals tracking breakthroughs in AI4Science, biology, and physics.",
  },
  "biomed-neuro": {
    shortName: "BioMed & Neuro",
    name: "Medicine, Life Sciences & Neuroscience Top Journals (NEJM / Lancet / Nat Med / Nat Neurosci / Neuron / TMI)",
    disciplineTag: "Medicine & Neuro",
    description:
      "Top clinical medicine journals, neuroscience flagships, and premier IEEE/Elsevier medical imaging venues.",
  },
  "phys-mat-chem": {
    shortName: "Phys, Chem & Mat",
    name: "Physics, Chemistry, Materials & Energy Top Journals (PRL / Nat Mater / Adv Mater / JACS / Angew / Nat Energy / Joule)",
    disciplineTag: "Phys / Chem / Mat",
    description:
      "Premier international journals across physics, chemistry, advanced materials, catalysis, and clean energy.",
  },
  "econ-mgmt-soc": {
    shortName: "Econ, Mgmt & Soc",
    name: "Economics, Management, Psychology & Social Science Flagships (AER / QJE / Econometrica / JF / Mgmt Sci / NHB / ASR)",
    disciplineTag: "Econ & Social Sci",
    description:
      "Top-5 economics, management science, behavioral science, and sociology flagship journals.",
  },
  "field-cs-eng": {
    shortName: "Global · CS & Eng",
    name: "OpenAlex Global Field · Computer Science & Engineering",
    disciplineTag: "CS & Engineering",
    description:
      "All DOI-indexed works in Computer Science (17) and Engineering (22) beyond selective venue lists.",
  },
  "field-neuro-psych": {
    shortName: "Global · Neuro & Psych",
    name: "OpenAlex Global Field · Neuroscience & Psychology",
    disciplineTag: "Neuro & Psych",
    description:
      "Global corpus across Neuroscience (28) and Psychology (32) for BCI, affective, and cognitive research.",
  },
  "field-med-life": {
    shortName: "Global · Med & Life",
    name: "OpenAlex Global Field · Clinical Medicine & Life Sciences",
    disciplineTag: "Med & Life Sciences",
    description:
      "Global corpus across Medicine (27), Biochemistry (13), Immunology (24), and Pharmacology (30).",
  },
  "field-phys-math": {
    shortName: "Global · Phys & Math",
    name: "OpenAlex Global Field · Physics, Astronomy & Mathematics",
    disciplineTag: "Physics & Math",
    description:
      "Global corpus across Physics & Astronomy (31) and Mathematics (26), tracking quantum & theoretical advances.",
  },
  "field-chem-mat-energy": {
    shortName: "Global · Chem & Energy",
    name: "OpenAlex Global Field · Chemistry, Materials & Energy",
    disciplineTag: "Chem, Mat & Energy",
    description:
      "Global corpus across Chemistry (16), Materials (25), Energy (21), and Environmental Science (23).",
  },
  "field-econ-soc-hum": {
    shortName: "Global · Econ & Social",
    name: "OpenAlex Global Field · Economics, Social Sciences & Humanities",
    disciplineTag: "Econ & Social Sci",
    description:
      "Global corpus across Economics (20), Business (14), Social Sciences (33), and Arts & Humanities (12).",
  },
};

export const PACK_EN_MAP: Record<
  string,
  { title: string; shortPill: string; subtitle: string; highlightTag: string }
> = {
  "eeg-emotion": {
    title: "EEG Affective Computing & Deep Learning",
    shortPill: "EEG Affective AI",
    subtitle: "Physiological emotion recognition & multimodal affective decoding across CCF-A venues",
    highlightTag: "Affective BCI",
  },
  "llm-reasoning-rl": {
    title: "LLM Reasoning & RL Fine-Tuning (CoT & RLHF)",
    shortPill: "LLM Reasoning · RL",
    subtitle: "Chain-of-Thought, test-time compute, and preference alignment across core AI venues",
    highlightTag: "Core AI Surge",
  },
  "ai-agents": {
    title: "Autonomous LLM Agents & Tool Use",
    shortPill: "AI Agents",
    subtitle: "LLM agents, GUI automation, coding agents, and multi-agent collaboration across CCF-A",
    highlightTag: "Cross-Field Agent Surge",
  },
  "embodied-vla": {
    title: "Embodied AI & Vision-Language-Action (VLA)",
    shortPill: "Embodied VLA",
    subtitle: "Robotic manipulation, bimanual policies, and multimodal embodied foundation models",
    highlightTag: "Robotics × Foundation AI",
  },
  "3d-gaussian-video": {
    title: "3D Gaussian Splatting & Spatial Reconstruction",
    shortPill: "3DGS & Spatial",
    subtitle: "3DGS, NeRF, and neural scene representation shifts across CVPR, SIGGRAPH & TIP",
    highlightTag: "CV / Graphics Paradigm Shift",
  },
  "llm-serving-sys": {
    title: "LLM Inference Systems & Efficient Serving (KV Cache)",
    shortPill: "LLM Serving Systems",
    subtitle: "KV-cache, speculative decoding, quantization & scheduling in OSDI, SOSP, ASPLOS & SIGMOD",
    highlightTag: "MLSys Infrastructure",
  },
  "llm-security-safety": {
    title: "LLM Safety, Jailbreaks & Alignment Defense",
    shortPill: "LLM Safety & Defense",
    subtitle: "Prompt injection, red-teaming, machine unlearning & watermarking across Security & AI venues",
    highlightTag: "Security × AI Convergence",
  },
  "rag-graph-data": {
    title: "Retrieval-Augmented Generation & GraphRAG",
    shortPill: "RAG & GraphRAG",
    subtitle: "Dense retrieval, knowledge-graph grounding, and hallucination mitigation in ACL, SIGIR & WWW",
    highlightTag: "NLP / IR Frontier",
  },
  "bci-neural-decoding": {
    title: "Brain-Computer Interfaces & Neural Speech/Visual Decoding",
    shortPill: "BCI Neural Decoding",
    subtitle: "Intracortical & non-invasive neural decoding across Nat Neurosci, Neuron, IEEE TMI & NeuroImage",
    highlightTag: "Neuroscience × AI",
  },
  "spatial-single-cell": {
    title: "Spatial Transcriptomics & Single-Cell Multi-Omics",
    shortPill: "Spatial Single-Cell",
    subtitle: "High-resolution cellular atlases across Nature, Science, Cell, PNAS & Nature Communications",
    highlightTag: "CNS Genomics Mainstay",
  },
  "med-foundation-imaging": {
    title: "Medical Imaging & Computational Pathology Foundation AI",
    shortPill: "Medical Foundation AI",
    subtitle: "Whole-slide pathology and radiology multimodal foundation models in Nat Med, IEEE TMI & MedIA",
    highlightTag: "Med-AI Fast Growth",
  },
  "ai4science-protein": {
    title: "AI-Driven Protein Design & Molecular Generation",
    shortPill: "AI Protein Design",
    subtitle: "From AlphaFold structure prediction to diffusion-based de novo protein design in CNS flagships",
    highlightTag: "AI4Science Crown",
  },
  "perovskite-solid-battery": {
    title: "Perovskite Photovoltaics & Solid-State Batteries",
    shortPill: "Perovskite & Batteries",
    subtitle: "Clean-energy materials breakthroughs across PRL, Nat Mater, Adv Mater, Nat Energy & Joule",
    highlightTag: "Clean Energy Flagship",
  },
  "quantum-error-computing": {
    title: "Quantum Error Correction & Fault-Tolerant Quantum Computing",
    shortPill: "Quantum Error Correction",
    subtitle: "Surface codes and superconducting / neutral-atom QEC across global Physics & Mathematics",
    highlightTag: "Quantum Physics Frontier",
  },
  "genai-econ-labor": {
    title: "Generative AI Impact on Labor Economics & Productivity",
    shortPill: "GenAI Economics",
    subtitle: "Empirical productivity, employment & firm dynamics in AER, QJE, Management Science, MISQ & NHB",
    highlightTag: "Econ Flagship Debate",
  },
  "misinfo-social-behavior": {
    title: "Platform Misinformation & Algorithmic Polarization",
    shortPill: "Misinfo & Polarization",
    subtitle: "Opinion dynamics, synthetic media governance & affective polarization across global Social Sciences",
    highlightTag: "Computational Social Sci",
  },
  "e2e-autonomous-driving": {
    title: "End-to-End Autonomous Driving & BEV Planning",
    shortPill: "E2E Driving · BEV",
    subtitle: "Vision-based end-to-end driving policies, Occupancy Networks & trajectory planning across CS & Eng",
    highlightTag: "Robotics & Autonomy",
  },
  "crispr-gene-editing": {
    title: "CRISPR & Prime Editing Gene Therapies",
    shortPill: "CRISPR · Gene Editing",
    subtitle: "In-vivo base editing, prime editing & CRISPR delivery breakthroughs across Nature, Science & Cell",
    highlightTag: "CNS Life Sciences",
  },
  "glp1-clinical-trials": {
    title: "GLP-1 Agonists & Cardiometabolic Phase-3 Trials",
    shortPill: "GLP-1 Trials",
    subtitle: "Semaglutide, tirzepatide & multi-system clinical outcomes across NEJM, Lancet & JAMA",
    highlightTag: "Premier Clinical Trials",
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
};

export const EXCLUSION_REASON_EN_MAP: Record<string, string> = {
  "power grid": "Exclude electrical transformer / power grid papers across engineering venues",
  seizure: "Optional exclusion when focusing on affective/general EEG rather than clinical epilepsy",
  "chemical agent": "Exclude chemistry & biomedical reagent papers unrelated to autonomous agents",
  survey: "Optional exclusion to isolate original empirical & methodological papers",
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
    zh: "跨学科旗舰顶刊",
    en: "Cross-Disciplinary Flagship Journals",
    badgeZh: "CNS · Bio · Phys · Econ",
    badgeEn: "CNS · Bio · Phys · Econ",
  },
  global_fields: {
    zh: "OpenAlex 开放全学科域",
    en: "OpenAlex Global Field Corpora",
    badgeZh: "全库域对比",
    badgeEn: "All-Field Baseline",
  },
};

export const CATEGORY_I18N: Record<GalleryCategoryKey, { zh: string; en: string }> = {
  all: { zh: "全部赛道", en: "All Topics" },
  cs_ai: { zh: "计算机与 AI", en: "CS & AI" },
  bio_med_neuro: { zh: "生命与脑科学", en: "Bio, Med & Neuro" },
  nat_phys_mat_chem: { zh: "物理化学材料", en: "Phys, Chem & Mat" },
  econ_soc: { zh: "经管与社科", en: "Econ & Social" },
};

export const QUADRANT_I18N: Record<
  QuadrantLabel,
  { zh: string; zhShort: string; en: string; enShort: string }
> = {
  breakout: { zh: "爆发风口", zhShort: "爆发", en: "Breakout", enShort: "Breakout" },
  emerging: { zh: "早期萌芽", zhShort: "萌芽", en: "Emerging", enShort: "Emerging" },
  mainstream: { zh: "主流大盘", zhShort: "主流", en: "Mainstream", enShort: "Core" },
  cooling: { zh: "增速放缓", zhShort: "放缓", en: "Cooling", enShort: "Cooling" },
};

export const METHOD_GROUP_I18N: Record<MethodOverlayPreset["group"], { zh: string; en: string }> = {
  ai_computing: { zh: "AI 与计算范式", en: "AI & Computing Paradigms" },
  science_methods: { zh: "跨学科研究方法", en: "Cross-Disciplinary Methods" },
};

export function localizePool(pool: VenuePoolMeta, lang: Locale): VenuePoolMeta {
  if (lang === "zh") return pool;
  const tr = POOL_EN_MAP[pool.id];
  if (!tr) return pool;
  return {
    ...pool,
    shortName: tr.shortName,
    name: tr.name,
    disciplineTag: tr.disciplineTag,
    description: tr.description,
  };
}

export function localizePoolShortName(poolId: string, fallback: string, lang: Locale): string {
  if (lang === "zh") return fallback;
  return POOL_EN_MAP[poolId]?.shortName || fallback;
}

export function localizeCard(card: CuratedPackCardMeta, lang: Locale): CuratedPackCardMeta {
  if (lang === "zh") return card;
  const tr = PACK_EN_MAP[card.packId];
  const fallbackCat =
    card.category === ("bio_med" as unknown)
      ? CATEGORY_I18N.bio_med_neuro.en
      : card.categoryLabel;
  return {
    ...card,
    categoryLabel: CATEGORY_I18N[card.category]?.en || fallbackCat,
    poolShortName: localizePoolShortName(card.poolId, card.poolShortName, lang),
    title: tr?.title || card.title,
    subtitle: tr?.subtitle || card.subtitle,
    highlightTag: tr?.highlightTag || card.highlightTag,
  };
}

export function localizeReportTopicTitle(report: UniversalLensReport, lang: Locale): string {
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

export function localizeExclusionReason(term: string, rawReason: string, lang: Locale): string {
  if (lang === "zh") return rawReason;
  return EXCLUSION_REASON_EN_MAP[term.toLowerCase()] || rawReason;
}
