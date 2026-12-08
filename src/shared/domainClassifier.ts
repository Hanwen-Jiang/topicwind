import type {
  AcademicDomainId,
  AnyAcademicDomainId,
  DomainClassificationResult,
  ImpactWeightPreset,
  KnowledgeRealmId,
  PreprintServerId,
} from "../types/lens";

export interface AcademicDomainSpec {
  id: AcademicDomainId;
  realmId: KnowledgeRealmId;
  roman: "I" | "II" | "III" | "IV" | "V" | "VI" | "VII" | "VIII";
  labelEn: string;
  labelZh: string;
  nameEn: string;
  nameZh: string;
  shortEn: string;
  shortZh: string;
  descriptionEn: string;
  descriptionZh: string;
  openAlexFields: string[];
  recommendedPoolId: string;
  poolIds: string[];
  recommendedPreset: ImpactWeightPreset;
  defaultPreprint: PreprintServerId;
  citedHalfLifeYears: number;
  halfLifeMultiplier: number;
  accentHex: string;
  colorHex: string;
  pillClass: string;
  badgeClass: string;
  accentClass: string;
  barClass: string;
  keywords: string[];
  venueRegex: RegExp;
}

export const ACADEMIC_DOMAIN_IDS: AcademicDomainId[] = [
  "math_formal",
  "cs_ai",
  "phys_earth",
  "eng_mat_energy",
  "life_agri",
  "med_neuro",
  "econ_law_soc",
  "humanities_arts",
];

export const LEGACY_DOMAIN_ALIAS_MAP: Record<AnyAcademicDomainId, AcademicDomainId> = {
  math_formal: "math_formal",
  cs_ai: "cs_ai",
  phys_earth: "phys_earth",
  eng_mat_energy: "eng_mat_energy",
  life_agri: "life_agri",
  med_neuro: "med_neuro",
  econ_law_soc: "econ_law_soc",
  humanities_arts: "humanities_arts",
  ai_ml: "cs_ai",
  cs_sys: "cs_ai",
  robotics_eng: "eng_mat_energy",
  life_bio: "life_agri",
  phys_chem_energy: "phys_earth",
  econ_soc: "econ_law_soc",
};

export function normalizeAcademicDomainId(
  domainId?: string | null
): AcademicDomainId {
  if (!domainId) return "cs_ai";
  const cleaned = domainId.trim() as AnyAcademicDomainId;
  return LEGACY_DOMAIN_ALIAS_MAP[cleaned] ?? "cs_ai";
}

export const ACADEMIC_DOMAINS: readonly AcademicDomainSpec[] = [
  {
    id: "math_formal",
    realmId: "math-systems",
    roman: "I",
    labelEn: "Mathematics, Statistics & Formal Systems",
    labelZh: "数学、统计与形式系统",
    nameEn: "Mathematics, Statistics & Formal Systems",
    nameZh: "数学、统计与形式系统",
    shortEn: "Math & Formal",
    shortZh: "数学/形式",
    descriptionEn:
      "Pure mathematics, probability, mathematical statistics, formal theorem proving, and operations research.",
    descriptionZh:
      "纯粹数学、概率统计、形式化定理证明、随机最优传输与运筹优化理论。",
    openAlexFields: [
      "https://openalex.org/fields/26",
      "https://openalex.org/fields/18",
      "mathematics",
      "decision sciences",
    ],
    recommendedPoolId: "math-stats-flagship",
    poolIds: [
      "field-math-formal",
      "math-stats-flagship",
      "math-pure-alg",
      "math-prob-stats",
      "math-opt-applied",
    ],
    recommendedPreset: "venue_if",
    defaultPreprint: "arxiv",
    citedHalfLifeYears: 11.0,
    halfLifeMultiplier: 1.85,
    accentHex: "#0284C7",
    colorHex: "#0284C7",
    pillClass:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
    badgeClass:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
    accentClass: "text-sky-600 dark:text-sky-400",
    barClass: "bg-sky-500",
    keywords: [
      "formal verification",
      "lean 4",
      "theorem proving",
      "proof assistant",
      "optimal transport",
      "wasserstein",
      "stochastic calculus",
      "differential geometry",
      "algebraic geometry",
      "number theory",
      "partial differential equation",
      "pde",
      "manifold",
      "combinatorics",
      "spectral graph",
      "graphon",
      "mean field game",
      "martingale",
      "markov chain",
      "high-dimensional statistics",
      "minimax",
      "bayesian",
      "convex optimization",
      "category theory",
      "homotopy",
    ],
    venueRegex:
      /annals of math|inventiones|j\. am\. math|annals of statistics|annals of probability|siam j\.|j\. eur\. math|biometrika|bernoulli|math\. program|found\. comput\. math|poincare/i,
  },
  {
    id: "cs_ai",
    realmId: "cs-ai",
    roman: "II",
    labelEn: "Computing, AI & Systems",
    labelZh: "计算机、人工智能与系统",
    nameEn: "Computing, AI & Systems",
    nameZh: "计算机、人工智能与系统",
    shortEn: "CS & AI",
    shortZh: "计算机/AI",
    descriptionEn:
      "Foundation models, reasoning, multimodal intelligence, distributed systems, compilers, security, and HCI.",
    descriptionZh:
      "基础大模型、推理时计算、多模态智能体、分布式内核、编译器与可信系统安全。",
    openAlexFields: [
      "https://openalex.org/fields/17",
      "computer science",
      "artificial intelligence",
      "computer networks and communications",
      "software",
    ],
    recommendedPoolId: "ccf-a",
    poolIds: [
      "field-cs-eng",
      "ccf-a",
      "ai-core",
      "cv-cg-mm",
      "nlp-ir-web",
      "sys-sec-db",
      "cs-se-hci-theory",
    ],
    recommendedPreset: "balanced",
    defaultPreprint: "arxiv",
    citedHalfLifeYears: 3.2,
    halfLifeMultiplier: 1.0,
    accentHex: "#0D9488",
    colorHex: "#0D9488",
    pillClass:
      "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
    badgeClass:
      "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
    accentClass: "text-teal-600 dark:text-teal-400",
    barClass: "bg-teal-500",
    keywords: [
      "llm",
      "large language model",
      "foundation model",
      "transformer",
      "diffusion",
      "multimodal",
      "vision-language",
      "vlm",
      "rag",
      "retrieval augmented",
      "agentic",
      "ai agent",
      "reinforcement learning",
      "rlhf",
      "dpo",
      "grpo",
      "reasoning",
      "test-time",
      "lora",
      "moe",
      "mixture of experts",
      "world model",
      "kv cache",
      "flashattention",
      "speculative decoding",
      "inference engine",
      "vllm",
      "distributed system",
      "compiler",
      "cuda",
      "gpu kernel",
      "federated learning",
      "cryptography",
      "zero-knowledge",
      "operating system",
      "database",
      "software engineering",
    ],
    venueRegex:
      /neurips|icml|iclr|cvpr|iccv|eccv|acl|emnlp|naacl|aaai|ijcai|osdi|sosp|nsdi|sigcomm|micro|isca|asplos|pldi|popl|sigmod|vldb|icse|fse|ccs|oakland|usenix|ieee tpami|jmlr/i,
  },
  {
    id: "phys_earth",
    realmId: "phys-earth",
    roman: "III",
    labelEn: "Physical Sciences, Chemistry & Earth",
    labelZh: "物理、化学与地球科学",
    nameEn: "Physical Sciences, Chemistry & Earth",
    nameZh: "物理、化学与地球科学",
    shortEn: "Phys/Chem/Earth",
    shortZh: "物化/地学",
    descriptionEn:
      "Condensed matter, quantum matter, catalysis, organic synthesis, astrophysics, oceanography, and climate dynamics.",
    descriptionZh:
      "凝聚态物理、量子多体、分子催化与化学合成、天文天体以及地球系统与气候科学。",
    openAlexFields: [
      "https://openalex.org/fields/31",
      "https://openalex.org/fields/16",
      "https://openalex.org/fields/19",
      "physics and astronomy",
      "chemistry",
      "earth and planetary sciences",
    ],
    recommendedPoolId: "phys-earth-flagship",
    poolIds: [
      "field-phys-earth",
      "phys-earth-flagship",
      "phys-astro-flagship",
      "phys-mat-chem",
      "earth-climate-flagship",
    ],
    recommendedPreset: "venue_if",
    defaultPreprint: "chemrxiv",
    citedHalfLifeYears: 5.8,
    halfLifeMultiplier: 1.35,
    accentHex: "#0891B2",
    colorHex: "#0891B2",
    pillClass:
      "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300",
    badgeClass:
      "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300",
    accentClass: "text-cyan-600 dark:text-cyan-400",
    barClass: "bg-cyan-500",
    keywords: [
      "quantum",
      "qubit",
      "altermagnet",
      "altermagnetism",
      "moire",
      "topological",
      "superconductor",
      "condensed matter",
      "photonics",
      "spintronics",
      "exoplanet",
      "cosmology",
      "dark matter",
      "astrophysics",
      "catalysis",
      "electrocatal",
      "photocatal",
      "co2 reduction",
      "direct air capture",
      "mof",
      "covalent organic",
      "organic synthesis",
      "climate",
      "tipping point",
      "amoc",
      "permafrost",
      "earth system",
      "geophysics",
      "seismology",
      "atmospheric",
      "oceanography",
    ],
    venueRegex:
      /phys\. rev\. lett|physical review|nature physics|nature chemistry|nature geoscience|nature climate|j\. am\. chem\. soc|jacs|angew\. chem|chem\. sci|astrophys\. j|geophys\. res\. lett|earth planet|rev\. mod\. phys/i,
  },
  {
    id: "eng_mat_energy",
    realmId: "eng-mat-energy",
    roman: "IV",
    labelEn: "Engineering, Materials & Energy",
    labelZh: "工程、材料与能源系统",
    nameEn: "Engineering, Materials & Energy",
    nameZh: "工程、材料与能源系统",
    shortEn: "Eng & Energy",
    shortZh: "工科/材料",
    descriptionEn:
      "Semiconductors & chiplets, robotics, aerospace & mechanical systems, batteries, photovoltaics & smart grids.",
    descriptionZh:
      "半导体芯粒与先进封装、具身机器人、航空机械控制、固态电池、光伏能源与工业制造。",
    openAlexFields: [
      "https://openalex.org/fields/22",
      "https://openalex.org/fields/21",
      "https://openalex.org/fields/25",
      "engineering",
      "energy",
      "materials science",
    ],
    recommendedPoolId: "eng-mat-energy-flagship",
    poolIds: [
      "field-eng-traditional",
      "eng-mat-energy-flagship",
      "eng-mfg-ic-flagship",
      "eng-robotics-control",
      "eng-materials-flagship",
      "eng-energy-civil",
    ],
    recommendedPreset: "yoy_surge",
    defaultPreprint: "arxiv",
    citedHalfLifeYears: 6.8,
    halfLifeMultiplier: 1.46,
    accentHex: "#D97706",
    colorHex: "#D97706",
    pillClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    badgeClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    accentClass: "text-amber-600 dark:text-amber-400",
    barClass: "bg-amber-500",
    keywords: [
      "chiplet",
      "3d ic",
      "heterogeneous integration",
      "cfet",
      "gaa",
      "semiconductor",
      "cmos",
      "lithography",
      "hardware accelerator",
      "robot",
      "humanoid",
      "embodied",
      "manipulation",
      "visuomotor",
      "sim-to-real",
      "autonomous driving",
      "lidar",
      "control",
      "aerospace",
      "turbomachinery",
      "additive manufacturing",
      "solid-state electrolyte",
      "lithium",
      "sodium-ion",
      "battery",
      "perovskite",
      "solar cell",
      "electrolyzer",
      "green hydrogen",
      "power grid",
      "metamaterial",
      "joule",
    ],
    venueRegex:
      /icra|iros|rss|corl|isscc|iedm|vlsi|dac|ieee trans\. robot|nature electronics|nature energy|nature materials|adv\. mater|adv\. energy|joule|energy environ\. sci|aiaa|asme|ieee trans\. power|acta mater/i,
  },
  {
    id: "life_agri",
    realmId: "life-agri",
    roman: "V",
    labelEn: "Life Sciences, Agriculture & Ecology",
    labelZh: "生命科学、农林与生态",
    nameEn: "Life Sciences, Agriculture & Ecology",
    nameZh: "生命科学、农林与生态",
    shortEn: "Life & Agri",
    shortZh: "生物/农林",
    descriptionEn:
      "Gene editing, protein design, spatial omics, crop breeding, soil microbiomes, forestry & biodiversity ecology.",
    descriptionZh:
      "CRISPR 基因编辑、蛋白质从头设计、空间转录组学、抗逆作物育种、林学与生物多样性生态。",
    openAlexFields: [
      "https://openalex.org/fields/13",
      "https://openalex.org/fields/11",
      "https://openalex.org/fields/23",
      "biochemistry, genetics and molecular biology",
      "agricultural and biological sciences",
      "environmental science",
    ],
    recommendedPoolId: "life-agri-flagship",
    poolIds: [
      "cns-flagship",
      "field-agri-ecology",
      "life-agri-flagship",
      "life-mol-cell-gen",
      "life-micro-evo-eco",
      "agri-eco-flagship",
    ],
    recommendedPreset: "cite_fwci",
    defaultPreprint: "biorxiv",
    citedHalfLifeYears: 4.6,
    halfLifeMultiplier: 1.2,
    accentHex: "#059669",
    colorHex: "#059669",
    pillClass:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    badgeClass:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    accentClass: "text-emerald-600 dark:text-emerald-400",
    barClass: "bg-emerald-500",
    keywords: [
      "crispr",
      "prime editing",
      "base editing",
      "gene editing",
      "alphafold",
      "protein folding",
      "protein design",
      "single-cell",
      "spatial transcriptomics",
      "genomics",
      "epigenome",
      "organoid",
      "synthetic biology",
      "microbiome",
      "metabolism",
      "crop resilience",
      "drought tolerance",
      "plant breeding",
      "agronomy",
      "soil microbiome",
      "agroforestry",
      "regenerative agriculture",
      "biodiversity",
      "ecology",
      "conservation biology",
      "aquaculture",
      "food security",
    ],
    venueRegex:
      /cell|nature biotechnology|nature genetics|nature methods|nature plants|nature ecology|plant cell|new phytol|mol\. plant|pnas|nucleic acids|elife|genome|biorxiv|trends ecol|global change biol/i,
  },
  {
    id: "med_neuro",
    realmId: "med-neuro",
    roman: "VI",
    labelEn: "Medicine, Clinical Health & Neuroscience",
    labelZh: "医药、临床健康与神经科学",
    nameEn: "Medicine, Clinical Health & Neuroscience",
    nameZh: "医药、临床健康与神经科学",
    shortEn: "Med & Neuro",
    shortZh: "医药/脑科学",
    descriptionEn:
      "Clinical trials, GLP-1 metabolic therapies, cancer immunotherapy, neurology, psychiatry & brain-computer interfaces.",
    descriptionZh:
      "临床医学试验、GLP-1 代谢新药、CAR-T/ADC 肿瘤免疫疗法、神经科学及脑机接口解码。",
    openAlexFields: [
      "https://openalex.org/fields/27",
      "https://openalex.org/fields/28",
      "https://openalex.org/fields/30",
      "medicine",
      "neuroscience",
      "pharmacology, toxicology and pharmaceutics",
    ],
    recommendedPoolId: "biomed-neuro",
    poolIds: [
      "field-med-life",
      "biomed-neuro",
      "med-clinical-general",
      "med-immuno-pharma-pub",
      "med-neuro-flagship",
      "med-psych-cognitive",
    ],
    recommendedPreset: "venue_if",
    defaultPreprint: "medrxiv",
    citedHalfLifeYears: 4.4,
    halfLifeMultiplier: 1.17,
    accentHex: "#E11D48",
    colorHex: "#E11D48",
    pillClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    badgeClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    accentClass: "text-rose-600 dark:text-rose-400",
    barClass: "bg-rose-500",
    keywords: [
      "glp-1",
      "semaglutide",
      "tirzepatide",
      "obesity",
      "clinical trial",
      "immunotherapy",
      "car-t",
      "antibody-drug conjugate",
      "adc",
      "mrna vaccine",
      "oncology",
      "alzheimer",
      "parkinson",
      "amyloid",
      "brain-computer interface",
      "bci",
      "neural decoding",
      "intracortical",
      "neuroscience",
      "synaptic",
      "connectome",
      "psychiatry",
      "public health",
      "epidemiology",
      "radiology",
      "pharmacokinetics",
    ],
    venueRegex:
      /new engl\. j\. med|nejm|lancet|jama|bmj|nature medicine|nature neuroscience|neuron|brain|ann\. neurol|j\. clin\. oncol|medrxiv|cell stem cell|biol\. psychiatr|pharmacol/i,
  },
  {
    id: "econ_law_soc",
    realmId: "econ-soc-law",
    roman: "VII",
    labelEn: "Economics, Law, Politics & Social Sciences",
    labelZh: "经济、法政、管理与社会科学",
    nameEn: "Economics, Law, Politics & Social Sciences",
    nameZh: "经济、法政、管理与社会科学",
    shortEn: "Econ/Law/Soc",
    shortZh: "经济/法政",
    descriptionEn:
      "Econometrics, causal inference, labor & macro policy, AI regulation, antitrust law, management & education.",
    descriptionZh:
      "现代因果推断计量、宏观与劳动经济学、AI 监管法学、反垄断政策、组织管理与教育心理。",
    openAlexFields: [
      "https://openalex.org/fields/20",
      "https://openalex.org/fields/33",
      "https://openalex.org/fields/14",
      "https://openalex.org/fields/32",
      "economics, econometrics and finance",
      "social sciences",
      "business, management and accounting",
      "psychology",
    ],
    recommendedPoolId: "econ-law-soc-flagship",
    poolIds: [
      "field-econ-soc-hum",
      "econ-law-soc-flagship",
      "econ-mgmt-soc",
      "mgmt-mkt-is-flagship",
      "law-policy-flagship",
      "soc-comm-edu-flagship",
    ],
    recommendedPreset: "cite_fwci",
    defaultPreprint: "ssrn",
    citedHalfLifeYears: 8.8,
    halfLifeMultiplier: 1.66,
    accentHex: "#EA580C",
    colorHex: "#EA580C",
    pillClass:
      "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
    badgeClass:
      "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
    accentClass: "text-orange-600 dark:text-orange-400",
    barClass: "bg-orange-500",
    keywords: [
      "economics",
      "econometrics",
      "causal inference",
      "difference-in-differences",
      "synthetic control",
      "inflation",
      "monetary policy",
      "labor market",
      "productivity",
      "industrial policy",
      "fintech",
      "asset pricing",
      "corporate finance",
      "law",
      "regulation",
      "antitrust",
      "algorithmic accountability",
      "ai governance",
      "constitutional",
      "privacy",
      "intellectual property",
      "political science",
      "sociology",
      "public policy",
      "management",
      "psychology",
      "education",
    ],
    venueRegex:
      /american economic review|econometrica|quarterly journal of economics|j\. political economy|rev\. econ\. stud|j\. finance|harvard law rev|yale law j|stanford law rev|columbia law rev|am\. polit\. sci|am\. j\. sociol|manage\. sci|ssrn|psyarxiv/i,
  },
  {
    id: "humanities_arts",
    realmId: "humanities-arts",
    roman: "VIII",
    labelEn: "Humanities, History, Philosophy & Arts",
    labelZh: "人文、历史、哲学与艺术设计",
    nameEn: "Humanities, History, Philosophy & Arts",
    nameZh: "人文、历史、哲学与艺术设计",
    shortEn: "Humanities & Arts",
    shortZh: "文史哲与艺术",
    descriptionEn:
      "Digital humanities, global & environmental history, archaeogenetics, philosophy of AI, literature, arts & architecture.",
    descriptionZh:
      "数字人文远读计算、全球环境史料、古基因组考古、技术伦理哲学、文学文艺与设计美学。",
    openAlexFields: ["https://openalex.org/fields/12", "arts and humanities"],
    recommendedPoolId: "humanities-arts-flagship",
    poolIds: [
      "field-humanities-arts",
      "humanities-arts-flagship",
      "hum-phil-ethics",
      "hum-hist-arch",
      "hum-lit-ling",
      "hum-art-design-dh",
    ],
    recommendedPreset: "venue_if",
    defaultPreprint: "ssrn",
    citedHalfLifeYears: 13.5,
    halfLifeMultiplier: 2.05,
    accentHex: "#2563EB",
    colorHex: "#2563EB",
    pillClass:
      "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    badgeClass:
      "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    accentClass: "text-blue-600 dark:text-blue-400",
    barClass: "bg-blue-500",
    keywords: [
      "digital humanities",
      "cultural analytics",
      "cultural heritage",
      "computational literary",
      "distant reading",
      "archaeogenetics",
      "ancient dna",
      "archaeology",
      "environmental history",
      "historiography",
      "archive",
      "epistemology",
      "philosophy of ai",
      "posthuman",
      "ethics",
      "aesthetics",
      "phenomenology",
      "hermeneutics",
      "literature",
      "linguistics",
      "philology",
      "art history",
      "musicology",
      "architecture",
      "generative design",
    ],
    venueRegex:
      /pmla|philosophical review|mind|nous|journal of philosophy|american historical review|past & present|past and present|antiquity|digital scholarship|critical inquiry|art bulletin|october|ethics|philos\. stud|renaissance/i,
  },
] as const;

const CANONICAL_DOMAIN_BY_ID: Record<AcademicDomainId, AcademicDomainSpec> =
  Object.fromEntries(ACADEMIC_DOMAINS.map((d) => [d.id, d])) as Record<
    AcademicDomainId,
    AcademicDomainSpec
  >;

const DOMAIN_BY_ID_INTERNAL = {
  ...CANONICAL_DOMAIN_BY_ID,
} as Record<AnyAcademicDomainId, AcademicDomainSpec>;

for (const [legacyKey, canonicalKey] of Object.entries(LEGACY_DOMAIN_ALIAS_MAP)) {
  if (!(legacyKey in CANONICAL_DOMAIN_BY_ID)) {
    Object.defineProperty(DOMAIN_BY_ID_INTERNAL, legacyKey, {
      value: CANONICAL_DOMAIN_BY_ID[canonicalKey],
      enumerable: false,
      configurable: true,
    });
  }
}

export const DOMAIN_BY_ID: Record<AnyAcademicDomainId, AcademicDomainSpec> =
  DOMAIN_BY_ID_INTERNAL;

export function resolveDomainSpec(
  domainId?: string | null
): AcademicDomainSpec {
  return CANONICAL_DOMAIN_BY_ID[normalizeAcademicDomainId(domainId)];
}

export const POOL_PRIOR_MAP: Record<string, AcademicDomainId> = {
  "field-math-formal": "math_formal",
  "math-stats-flagship": "math_formal",
  "math-pure-alg": "math_formal",
  "math-prob-stats": "math_formal",
  "math-opt-applied": "math_formal",

  "field-cs-eng": "cs_ai",
  "ccf-a": "cs_ai",
  "ai-core": "cs_ai",
  "cv-cg-mm": "cs_ai",
  "nlp-ir-web": "cs_ai",
  "sys-sec-db": "cs_ai",
  "cs-se-hci-theory": "cs_ai",

  "field-phys-earth": "phys_earth",
  "phys-earth-flagship": "phys_earth",
  "phys-astro-flagship": "phys_earth",
  "phys-mat-chem": "phys_earth",
  "earth-climate-flagship": "phys_earth",
  "field-phys-math": "phys_earth",
  "field-earth-climate": "phys_earth",
  "field-chem-mat-energy": "phys_earth",

  "field-eng-traditional": "eng_mat_energy",
  "eng-mat-energy-flagship": "eng_mat_energy",
  "eng-mfg-ic-flagship": "eng_mat_energy",
  "eng-robotics-control": "eng_mat_energy",
  "eng-materials-flagship": "eng_mat_energy",
  "eng-energy-civil": "eng_mat_energy",

  "cns-flagship": "life_agri",
  "field-agri-ecology": "life_agri",
  "life-agri-flagship": "life_agri",
  "life-mol-cell-gen": "life_agri",
  "life-micro-evo-eco": "life_agri",
  "agri-eco-flagship": "life_agri",

  "field-med-life": "med_neuro",
  "biomed-neuro": "med_neuro",
  "med-clinical-general": "med_neuro",
  "med-immuno-pharma-pub": "med_neuro",
  "med-neuro-flagship": "med_neuro",
  "med-psych-cognitive": "med_neuro",
  "field-neuro-psych": "med_neuro",

  "field-econ-soc-hum": "econ_law_soc",
  "econ-law-soc-flagship": "econ_law_soc",
  "econ-mgmt-soc": "econ_law_soc",
  "mgmt-mkt-is-flagship": "econ_law_soc",
  "law-policy-flagship": "econ_law_soc",
  "soc-comm-edu-flagship": "econ_law_soc",

  "field-humanities-arts": "humanities_arts",
  "humanities-arts-flagship": "humanities_arts",
  "hum-phil-ethics": "humanities_arts",
  "hum-hist-arch": "humanities_arts",
  "hum-lit-ling": "humanities_arts",
  "hum-art-design-dh": "humanities_arts",
};

export interface DomainClassifierInput {
  query?: string;
  text?: string;
  poolId?: string;
  venueName?: string;
  topVenues?: string[];
  openAlexField?: string;
  openAlexSubfield?: string;
  openAlexDomain?: string;
  openAlexFields?: Array<{ id: string; name?: string; count?: number }>;
  textSnippets?: string[];
}

export function classifyAcademicDomain(
  input: DomainClassifierInput
): DomainClassificationResult {
  const scores: Record<AcademicDomainId, number> = {
    math_formal: 0,
    cs_ai: 0,
    phys_earth: 0,
    eng_mat_energy: 0,
    life_agri: 0,
    med_neuro: 0,
    econ_law_soc: 0,
    humanities_arts: 0,
  };
  const signals: Record<AcademicDomainId, string[]> = {
    math_formal: [],
    cs_ai: [],
    phys_earth: [],
    eng_mat_energy: [],
    life_agri: [],
    med_neuro: [],
    econ_law_soc: [],
    humanities_arts: [],
  };

  if (input.poolId && input.poolId in POOL_PRIOR_MAP) {
    const prior = POOL_PRIOR_MAP[input.poolId];
    const isFieldPool = input.poolId.startsWith("field-");
    const boost = isFieldPool ? 3.2 : 1.8;
    scores[prior] += boost;
    signals[prior].push(`pool:${input.poolId}(+${boost.toFixed(1)})`);
  }

  if (input.openAlexFields && input.openAlexFields.length > 0) {
    const totalCount =
      input.openAlexFields.reduce((acc, f) => acc + (f.count ?? 1), 0) || 1;
    for (const f of input.openAlexFields) {
      const share = (f.count ?? 1) / totalCount;
      for (const spec of ACADEMIC_DOMAINS) {
        if (spec.openAlexFields.includes(f.id)) {
          const pts = share * 4.5;
          scores[spec.id] += pts;
          if (pts >= 0.4) {
            signals[spec.id].push(
              `oa:${f.name || f.id.split("/").pop()}(+${pts.toFixed(1)})`
            );
          }
        }
      }
    }
  } else {
    const fieldStr = [
      input.openAlexField || "",
      input.openAlexSubfield || "",
      input.openAlexDomain || "",
    ]
      .join(" ")
      .toLowerCase()
      .trim();
    if (fieldStr) {
      for (const spec of ACADEMIC_DOMAINS) {
        if (
          spec.openAlexFields.some(
            (f) => !f.startsWith("http") && fieldStr.includes(f)
          ) ||
          spec.keywords.some((kw) => fieldStr.includes(kw))
        ) {
          scores[spec.id] += 2.6;
          signals[spec.id].push(
            `oa:${input.openAlexField || input.openAlexSubfield}(+2.6)`
          );
        }
      }
    }
  }

  const venuesToTest = [
    ...(input.topVenues ?? []),
    ...(input.venueName ? [input.venueName] : []),
  ];
  if (venuesToTest.length > 0) {
    for (const venue of venuesToTest.slice(0, 8)) {
      for (const spec of ACADEMIC_DOMAINS) {
        if (spec.venueRegex.test(venue)) {
          scores[spec.id] += 1.2;
          signals[spec.id].push(`venue:${venue}`);
        }
      }
    }
  }

  const rawPrimaryText = [input.query || "", input.text || ""].join(" ").trim();
  const queryLower = ` ${rawPrimaryText.toLowerCase()} `;
  const snippetsLower = ` ${(input.textSnippets ?? []).join(" ").toLowerCase()} `;

  for (const spec of ACADEMIC_DOMAINS) {
    let qHits = 0;
    let sHits = 0;
    for (const kw of spec.keywords) {
      if (queryLower.includes(kw)) {
        qHits += 1;
        scores[spec.id] += 2.2;
        if (qHits <= 4) signals[spec.id].push(`q:"${kw}"`);
      } else if (snippetsLower.includes(kw) && sHits < 4) {
        sHits += 1;
        scores[spec.id] += 0.7;
      }
    }
  }

  const sorted = (
    Object.entries(scores) as Array<[AcademicDomainId, number]>
  ).sort((a, b) => b[1] - a[1]);

  let primaryDomain = sorted[0][0];
  let topScore = sorted[0][1];
  const secondScore = sorted[1]?.[1] ?? 0;

  if (topScore <= 0.1) {
    primaryDomain = (input.poolId && POOL_PRIOR_MAP[input.poolId]) || "cs_ai";
    scores[primaryDomain] = 1.0;
    topScore = 1.0;
    signals[primaryDomain].push("fallback:default");
  }

  const totalPos = sorted.reduce((acc, [, v]) => acc + Math.max(0, v), 0) || 1;
  const margin = topScore - secondScore;
  const confidence = Math.min(
    0.99,
    Math.max(0.32, (topScore / totalPos) * 0.72 + Math.min(0.28, margin * 0.08))
  );

  const secondaryDomain =
    sorted[1] &&
    sorted[1][1] >= Math.max(1.8, topScore * 0.42) &&
    sorted[1][1] / totalPos >= 0.2
      ? sorted[1][0]
      : null;

  return {
    primaryDomain,
    secondaryDomain,
    confidence: Number(confidence.toFixed(2)),
    isInterdisciplinary: Boolean(secondaryDomain),
    scores: Object.fromEntries(
      sorted.map(([k, v]) => [k, Number(v.toFixed(2))])
    ) as Record<AcademicDomainId, number>,
    matchedSignals: signals[primaryDomain].slice(0, 6),
    recommendedPoolId: CANONICAL_DOMAIN_BY_ID[primaryDomain].recommendedPoolId,
  };
}
