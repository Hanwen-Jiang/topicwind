import type {
  AcademicDomainId,
  AnyAcademicDomainId,
  ConvergenceTagId,
  CuratedPackCardMeta,
  KnowledgeRealmId,
  PreprintServerId,
  RealmFilterKey,
} from "../types/lens";

export interface PreprintServerSpec {
  id: PreprintServerId;
  label: string;
  labelZh: string;
  sourceId: string;
  issn?: string;
  searchQuery?: string;
  homepage: string;
  shortDescEn: string;
  shortDescZh: string;
  textClass: string;
  pillClass: string;
  dotClass: string;
}

export const PREPRINT_SERVER_IDS: readonly PreprintServerId[] = [
  "arxiv",
  "biorxiv",
  "medrxiv",
  "chemrxiv",
  "ssrn",
  "psyarxiv",
] as const;

export const PREPRINT_SERVERS: Record<PreprintServerId, PreprintServerSpec> = {
  arxiv: {
    id: "arxiv",
    label: "arXiv",
    labelZh: "arXiv",
    sourceId: "S4306400194",
    homepage: "https://arxiv.org",
    shortDescEn: "Mathematics, Physics, Computer Science & Quantitative Systems",
    shortDescZh: "数学、物理、计算机、工程与量化计算预印本",
    textClass: "text-sky-600 dark:text-sky-400",
    pillClass:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
    dotClass: "bg-sky-500",
  },
  biorxiv: {
    id: "biorxiv",
    label: "bioRxiv",
    labelZh: "bioRxiv",
    sourceId: "S4306402567",
    homepage: "https://www.biorxiv.org",
    shortDescEn: "Biology, Genomics, Ecology, Agriculture & Bioengineering",
    shortDescZh: "生命科学、基因组、生态农林与生物工程预印本",
    textClass: "text-emerald-600 dark:text-emerald-400",
    pillClass:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    dotClass: "bg-emerald-500",
  },
  medrxiv: {
    id: "medrxiv",
    label: "medRxiv",
    labelZh: "medRxiv",
    sourceId: "S4306400573",
    homepage: "https://www.medrxiv.org",
    shortDescEn: "Clinical Medicine, Epidemiology, Public Health & Therapeutics",
    shortDescZh: "临床医学、流行病学、公共卫生与疗法预印本",
    textClass: "text-rose-600 dark:text-rose-400",
    pillClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    dotClass: "bg-rose-500",
  },
  chemrxiv: {
    id: "chemrxiv",
    label: "ChemRxiv",
    labelZh: "ChemRxiv",
    sourceId: "",
    issn: "2573-2293",
    searchQuery: "ChemRxiv",
    homepage: "https://chemrxiv.org",
    shortDescEn: "Chemistry, Catalysis, Electrochemistry & Molecular Materials",
    shortDescZh: "化学、催化、电化学能源与分子材料预印本",
    textClass: "text-amber-600 dark:text-amber-400",
    pillClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    dotClass: "bg-amber-500",
  },
  ssrn: {
    id: "ssrn",
    label: "SSRN",
    labelZh: "SSRN",
    sourceId: "S4210172589",
    issn: "1556-5068",
    homepage: "https://www.ssrn.com",
    shortDescEn: "Economics, Law, Finance, Governance & Humanities Working Papers",
    shortDescZh: "经济、法政、金融、治理与人文社科工作论文",
    textClass: "text-teal-600 dark:text-teal-400",
    pillClass:
      "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
    dotClass: "bg-teal-500",
  },
  psyarxiv: {
    id: "psyarxiv",
    label: "PsyArXiv",
    labelZh: "PsyArXiv",
    sourceId: "S4306401687|S3005725775",
    searchQuery: "PsyArXiv",
    homepage: "https://osf.io/preprints/psyarxiv",
    shortDescEn: "Psychology, Cognitive Neuroscience, Education & Behavioral Science",
    shortDescZh: "心理学、认知神经、教育与行为科学预印本",
    textClass: "text-cyan-600 dark:text-cyan-400",
    pillClass:
      "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300",
    dotClass: "bg-cyan-500",
  },
};

export interface RealmFrontierProbe {
  query: string;
  labelZh: string;
  labelEn: string;
  poolId: string;
  preprintServer: PreprintServerId;
  packId?: string;
}

export interface KnowledgeRealmSpec {
  id: KnowledgeRealmId;
  roman: "I" | "II" | "III" | "IV" | "V" | "VI" | "VII" | "VIII";
  slug: KnowledgeRealmId;
  titleZh: string;
  titleEn: string;
  shortZh: string;
  shortEn: string;
  descriptionZh: string;
  descriptionEn: string;
  domainId: AcademicDomainId;
  recommendedPoolId: string;
  poolIds: string[];
  defaultPreprint: PreprintServerId;
  citedHalfLifeYears: number;
  halfLifeMultiplier: number;
  accentTextClass: string;
  pillClass: string;
  borderClass: string;
  dotClass: string;
  frontierProbes: RealmFrontierProbe[];
}

export const KNOWLEDGE_REALMS: readonly KnowledgeRealmSpec[] = [
  {
    id: "math-systems",
    roman: "I",
    slug: "math-systems",
    titleZh: "数学与形式系统",
    titleEn: "Mathematics & Formal Systems",
    shortZh: "纯数/统计/形式化",
    shortEn: "Math & Stats",
    descriptionZh: "涵盖纯粹数学、概率统计、形式化定理证明、信息论与运筹优化底座。",
    descriptionEn:
      "Pure mathematics, probability & statistics, formal verification, and operations research.",
    domainId: "math_formal",
    recommendedPoolId: "math-stats-flagship",
    poolIds: [
      "field-math-formal",
      "math-stats-flagship",
      "math-pure-alg",
      "math-prob-stats",
      "math-opt-applied",
    ],
    defaultPreprint: "arxiv",
    citedHalfLifeYears: 11.0,
    halfLifeMultiplier: 1.85,
    accentTextClass: "text-sky-600 dark:text-sky-400",
    pillClass:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
    borderClass: "border-sky-300/80 dark:border-sky-800/80",
    dotClass: "bg-sky-500",
    frontierProbes: [
      {
        query: '"formal verification" OR "Lean 4" OR "theorem proving"',
        labelZh: "Lean 4 形式化验证与自动证明",
        labelEn: "Lean 4 Formal Verification & Proofs",
        poolId: "math-stats-flagship",
        preprintServer: "arxiv",
        packId: "math-formal-verification",
      },
      {
        query: '"optimal transport" OR "Wasserstein" OR "diffusion theory"',
        labelZh: "最优传输与高维概率统计",
        labelEn: "Optimal Transport & High-Dim Statistics",
        poolId: "math-stats-flagship",
        preprintServer: "arxiv",
        packId: "math-optimal-transport",
      },
      {
        query: '"mean field" OR "stochastic control" OR "spectral graph"',
        labelZh: "均值场博弈与谱图离散结构",
        labelEn: "Mean-Field Games & Spectral Graphs",
        poolId: "field-math-formal",
        preprintServer: "arxiv",
      },
    ],
  },
  {
    id: "cs-ai",
    roman: "II",
    slug: "cs-ai",
    titleZh: "计算机与智能科学",
    titleEn: "Computing & Intelligence",
    shortZh: "AI/系统/软件",
    shortEn: "CS & AI",
    descriptionZh: "基础模型推理、底层分布式系统、多智能体与安全可信计算。",
    descriptionEn:
      "Foundation models, test-time reasoning, systems architecture, security, and agentic computing.",
    domainId: "cs_ai",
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
    defaultPreprint: "arxiv",
    citedHalfLifeYears: 3.2,
    halfLifeMultiplier: 1.0,
    accentTextClass: "text-teal-600 dark:text-teal-400",
    pillClass:
      "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
    borderClass: "border-teal-300/80 dark:border-teal-800/80",
    dotClass: "bg-teal-500",
    frontierProbes: [
      {
        query: '"test-time compute" OR "inference-time scaling" OR "reasoning model"',
        labelZh: "推理时扩展与慢思考智能体",
        labelEn: "Test-Time Compute & Reasoning Models",
        poolId: "ai-core",
        preprintServer: "arxiv",
        packId: "llm-reasoning-rl",
      },
      {
        query: '"FlashAttention" OR "Speculative Decoding" OR "KV cache"',
        labelZh: "大模型高效推理系统与架构",
        labelEn: "LLM Inference Systems & Speculative Decoding",
        poolId: "sys-sec-db",
        preprintServer: "arxiv",
        packId: "llm-serving-sys",
      },
      {
        query: '"verifiable rewards" OR "agentic workflow" OR "tool use"',
        labelZh: "自主智能体规划与可验证强化学习",
        labelEn: "Agentic Planning & Verifiable RL",
        poolId: "ccf-a",
        preprintServer: "arxiv",
        packId: "ai-agents",
      },
    ],
  },
  {
    id: "phys-earth",
    roman: "III",
    slug: "phys-earth",
    titleZh: "物质科学、物理与地球",
    titleEn: "Physical Sciences, Chemistry & Earth",
    shortZh: "物理/化学/地学",
    shortEn: "Phys/Chem/Earth",
    descriptionZh: "凝聚态量子物态、催化分子化学、天体物理、地球系统与气候变化。",
    descriptionEn:
      "Condensed matter, quantum systems, molecular chemistry, astrophysics, Earth & climate sciences.",
    domainId: "phys_earth",
    recommendedPoolId: "phys-earth-flagship",
    poolIds: [
      "field-phys-earth",
      "phys-earth-flagship",
      "phys-astro-flagship",
      "phys-mat-chem",
      "earth-climate-flagship",
    ],
    defaultPreprint: "chemrxiv",
    citedHalfLifeYears: 5.8,
    halfLifeMultiplier: 1.35,
    accentTextClass: "text-cyan-600 dark:text-cyan-400",
    pillClass:
      "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300",
    borderClass: "border-cyan-300/80 dark:border-cyan-800/80",
    dotClass: "bg-cyan-500",
    frontierProbes: [
      {
        query: '"altermagnetism" OR "moire" OR "topological superconductor"',
        labelZh: "交错磁性与莫尔拓扑量子物态",
        labelEn: "Altermagnetism & Moire Quantum Phases",
        poolId: "field-phys-math",
        preprintServer: "arxiv",
        packId: "phys-altermagnetism",
      },
      {
        query: '"tipping points" OR "climate extremes" OR "direct air capture"',
        labelZh: "气候临界点与直接大气碳捕集",
        labelEn: "Climate Tipping Points & Carbon Capture",
        poolId: "earth-climate-flagship",
        preprintServer: "arxiv",
        packId: "earth-climate-tipping",
      },
      {
        query: '"single-atom catalyst" OR "CO2 reduction" OR "photocatalysis"',
        labelZh: "单原子电催化与人工光合反应",
        labelEn: "Single-Atom Electrocatalysis & CO2 Reduction",
        poolId: "phys-mat-chem",
        preprintServer: "chemrxiv",
      },
    ],
  },
  {
    id: "eng-mat-energy",
    roman: "IV",
    slug: "eng-mat-energy",
    titleZh: "工程、材料与能源系统",
    titleEn: "Engineering, Materials & Energy",
    shortZh: "工科/芯片/新能源",
    shortEn: "Eng & Energy",
    descriptionZh: "半导体芯粒制造、机械航空控制、具身机器人、储能电池与电网能源。",
    descriptionEn:
      "Semiconductor chiplets, mechanical & aerospace engineering, robotics, batteries, and energy grids.",
    domainId: "eng_mat_energy",
    recommendedPoolId: "eng-mat-energy-flagship",
    poolIds: [
      "field-eng-traditional",
      "eng-mat-energy-flagship",
      "eng-mfg-ic-flagship",
      "eng-robotics-control",
      "eng-materials-flagship",
      "eng-energy-civil",
    ],
    defaultPreprint: "arxiv",
    citedHalfLifeYears: 6.8,
    halfLifeMultiplier: 1.46,
    accentTextClass: "text-amber-600 dark:text-amber-400",
    pillClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    borderClass: "border-amber-300/80 dark:border-amber-800/80",
    dotClass: "bg-amber-500",
    frontierProbes: [
      {
        query: '"chiplet" OR "heterogeneous integration" OR "CFET"',
        labelZh: "先进芯粒封装与 CFET 器件集成",
        labelEn: "Chiplet Packaging & CFET Semiconductors",
        poolId: "eng-mfg-ic-flagship",
        preprintServer: "arxiv",
        packId: "eng-chiplet-3dic",
      },
      {
        query: '"humanoid robot" OR "whole-body control" OR "visuomotor policy"',
        labelZh: "具身人形机器人全身协同控制",
        labelEn: "Humanoid Whole-Body Control & Visuomotor",
        poolId: "field-eng-traditional",
        preprintServer: "arxiv",
        packId: "embodied-vla",
      },
      {
        query: '"solid-state electrolyte" OR "sodium-ion battery" OR "perovskite tandem"',
        labelZh: "固态电解质、钠电与钙钛矿叠层",
        labelEn: "Solid-State Batteries & Perovskite Tandems",
        poolId: "phys-mat-chem",
        preprintServer: "chemrxiv",
        packId: "perovskite-solid-battery",
      },
    ],
  },
  {
    id: "life-agri",
    roman: "V",
    slug: "life-agri",
    titleZh: "生命、农林与生态科学",
    titleEn: "Life Sciences, Agriculture & Ecology",
    shortZh: "生物/农林/生态",
    shortEn: "Life & Agri",
    descriptionZh: "分子细胞、合成生物学、动植物基因组育种、农林食品与生物多样性生态。",
    descriptionEn:
      "Molecular & synthetic biology, protein design, crop genetics, forestry, food systems & ecology.",
    domainId: "life_agri",
    recommendedPoolId: "life-agri-flagship",
    poolIds: [
      "cns-flagship",
      "field-agri-ecology",
      "life-agri-flagship",
      "life-mol-cell-gen",
      "life-micro-evo-eco",
      "agri-eco-flagship",
    ],
    defaultPreprint: "biorxiv",
    citedHalfLifeYears: 4.6,
    halfLifeMultiplier: 1.2,
    accentTextClass: "text-emerald-600 dark:text-emerald-400",
    pillClass:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    borderClass: "border-emerald-300/80 dark:border-emerald-800/80",
    dotClass: "bg-emerald-500",
    frontierProbes: [
      {
        query: '"CRISPR" OR "prime editing" OR "epigenome editing"',
        labelZh: "CRISPR 精准编辑与表观遗传调控",
        labelEn: "CRISPR Prime Editing & Epigenome",
        poolId: "cns-flagship",
        preprintServer: "biorxiv",
        packId: "life-gene-editing",
      },
      {
        query: '"de novo protein design" OR "spatial transcriptomics" OR "protein language model"',
        labelZh: "从头蛋白设计与空间转录多组学",
        labelEn: "De Novo Protein Design & Spatial Omics",
        poolId: "cns-flagship",
        preprintServer: "biorxiv",
        packId: "ai4science-protein",
      },
      {
        query: '"drought tolerance" OR "crop resilience" OR "soil microbiome"',
        labelZh: "耐旱韧性作物育种与土壤微生态",
        labelEn: "Climate-Resilient Crops & Soil Microbiome",
        poolId: "agri-eco-flagship",
        preprintServer: "biorxiv",
        packId: "agri-crop-resilience",
      },
    ],
  },
  {
    id: "med-neuro",
    roman: "VI",
    slug: "med-neuro",
    titleZh: "医药、临床与神经科学",
    titleEn: "Medicine, Health & Neuroscience",
    shortZh: "临床/药学/脑科学",
    shortEn: "Med & Neuro",
    descriptionZh: "临床医学、代谢与肿瘤新药、免疫疗法、公共卫生与认知神经科学。",
    descriptionEn:
      "Clinical trials, oncology & metabolic therapeutics, immunology, public health & neuroscience.",
    domainId: "med_neuro",
    recommendedPoolId: "biomed-neuro",
    poolIds: [
      "field-med-life",
      "biomed-neuro",
      "med-clinical-general",
      "med-immuno-pharma-pub",
      "med-neuro-flagship",
      "med-psych-cognitive",
    ],
    defaultPreprint: "medrxiv",
    citedHalfLifeYears: 4.4,
    halfLifeMultiplier: 1.17,
    accentTextClass: "text-rose-600 dark:text-rose-400",
    pillClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    borderClass: "border-rose-300/80 dark:border-rose-800/80",
    dotClass: "bg-rose-500",
    frontierProbes: [
      {
        query: '"GLP-1" OR "tirzepatide" OR "semaglutide"',
        labelZh: "GLP-1 代谢重塑与临床多适应症",
        labelEn: "GLP-1 Agonists & Metabolic Remodeling",
        poolId: "biomed-neuro",
        preprintServer: "medrxiv",
      },
      {
        query: '"brain-computer interface" OR "neural decoding" OR "speech neuroprosthesis"',
        labelZh: "高通量脑机接口与神经言语解码",
        labelEn: "High-Bandwidth BCIs & Neural Decoding",
        poolId: "biomed-neuro",
        preprintServer: "biorxiv",
        packId: "bci-neural-decoding",
      },
      {
        query: '"CAR-T" OR "antibody-drug conjugate" OR "mRNA cancer vaccine"',
        labelZh: "细胞免疫疗法、ADC 与肿瘤疫苗",
        labelEn: "CAR-T Therapies, ADCs & Cancer Vaccines",
        poolId: "biomed-neuro",
        preprintServer: "medrxiv",
        packId: "med-cell-therapy",
      },
    ],
  },
  {
    id: "econ-soc-law",
    roman: "VII",
    slug: "econ-soc-law",
    titleZh: "经济、社科、法政与管理",
    titleEn: "Economics, Social Sciences & Law",
    shortZh: "经济/法政/社管",
    shortEn: "Econ/Law/Soc",
    descriptionZh: "宏观金融、计量因果推断、AI 劳动经济、法学治理、公共政策与教育心理。",
    descriptionEn:
      "Economics, finance, causal inference, law & regulation, public policy, sociology & education.",
    domainId: "econ_law_soc",
    recommendedPoolId: "econ-law-soc-flagship",
    poolIds: [
      "field-econ-soc-hum",
      "econ-law-soc-flagship",
      "econ-mgmt-soc",
      "mgmt-mkt-is-flagship",
      "law-policy-flagship",
      "soc-comm-edu-flagship",
    ],
    defaultPreprint: "ssrn",
    citedHalfLifeYears: 8.8,
    halfLifeMultiplier: 1.66,
    accentTextClass: "text-orange-600 dark:text-orange-400",
    pillClass:
      "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
    borderClass: "border-orange-300/80 dark:border-orange-800/80",
    dotClass: "bg-orange-500",
    frontierProbes: [
      {
        query: '"AI regulation" OR "algorithmic accountability" OR "antitrust"',
        labelZh: "人工智能监管、算法问责与反垄断",
        labelEn: "AI Governance, Liability & Platform Antitrust",
        poolId: "law-policy-flagship",
        preprintServer: "ssrn",
        packId: "law-ai-governance",
      },
      {
        query: '"generative AI" AND ("labor" OR "productivity" OR "wages")',
        labelZh: "生成式 AI 对劳动力与生产率冲击",
        labelEn: "Generative AI Labor & Productivity Impacts",
        poolId: "econ-mgmt-soc",
        preprintServer: "ssrn",
        packId: "genai-econ-labor",
      },
      {
        query: '"difference-in-differences" OR "synthetic control" OR "causal forest"',
        labelZh: "现代双重差分与机器学习因果推断",
        labelEn: "Modern DiD & Machine Learning Causal Inference",
        poolId: "econ-mgmt-soc",
        preprintServer: "ssrn",
        packId: "econ-causal-policy",
      },
    ],
  },
  {
    id: "humanities-arts",
    roman: "VIII",
    slug: "humanities-arts",
    titleZh: "人文、历史、哲学与艺术设计",
    titleEn: "Humanities, History & Arts",
    shortZh: "文史哲与艺术",
    shortEn: "Humanities & Arts",
    descriptionZh: "数字人文、全球历史与考古基因、技术哲学与伦理、文学艺术与计算设计。",
    descriptionEn:
      "Digital humanities, global history & archaeogenetics, philosophy of technology, ethics, arts & design.",
    domainId: "humanities_arts",
    recommendedPoolId: "humanities-arts-flagship",
    poolIds: [
      "field-humanities-arts",
      "humanities-arts-flagship",
      "hum-phil-ethics",
      "hum-hist-arch",
      "hum-lit-ling",
      "hum-art-design-dh",
    ],
    defaultPreprint: "ssrn",
    citedHalfLifeYears: 13.5,
    halfLifeMultiplier: 2.05,
    accentTextClass: "text-blue-600 dark:text-blue-400",
    pillClass:
      "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    borderClass: "border-blue-300/80 dark:border-blue-800/80",
    dotClass: "bg-blue-500",
    frontierProbes: [
      {
        query: '"digital humanities" OR "computational literary" OR "cultural heritage"',
        labelZh: "数字人文计算与文化遗产重现",
        labelEn: "Digital Humanities & Cultural Analytics",
        poolId: "humanities-arts-flagship",
        preprintServer: "ssrn",
        packId: "hum-digital-heritage",
      },
      {
        query: '"archaeogenetics" OR "ancient DNA" OR "environmental history"',
        labelZh: "古基因组考古与全球环境史料",
        labelEn: "Archaeogenetics & Environmental History",
        poolId: "humanities-arts-flagship",
        preprintServer: "biorxiv",
        packId: "hum-archaeogenetics",
      },
      {
        query: '"philosophy of AI" OR "moral agency" OR "generative aesthetics"',
        labelZh: "技术哲学、机器伦理与计算美学",
        labelEn: "Philosophy of AI, Ethics & Aesthetics",
        poolId: "field-humanities-arts",
        preprintServer: "ssrn",
        packId: "hum-tech-philosophy",
      },
    ],
  },
] as const;

export const REALM_BY_ID: Record<KnowledgeRealmId, KnowledgeRealmSpec> =
  Object.fromEntries(KNOWLEDGE_REALMS.map((r) => [r.id, r])) as Record<
    KnowledgeRealmId,
    KnowledgeRealmSpec
  >;

export interface ConvergenceTagSpec {
  id: ConvergenceTagId;
  code: string;
  labelZh: string;
  labelEn: string;
  descriptionZh: string;
  descriptionEn: string;
  realmIds: KnowledgeRealmId[];
  poolId: string;
  defaultPreprint: PreprintServerId;
  probeQuery: string;
  pillClass: string;
}

export const CONVERGENCE_TAGS: readonly ConvergenceTagSpec[] = [
  {
    id: "ai4science",
    code: "X1",
    labelZh: "AI4Science 与自动科学发现",
    labelEn: "AI for Science & Discovery",
    descriptionZh: "跨越计算机、数学、物化地与生命科学的科学基础模型与自动实验平台。",
    descriptionEn:
      "Scientific foundation models, PDE surrogates, and autonomous discovery across realms.",
    realmIds: ["cs-ai", "math-systems", "phys-earth", "life-agri"],
    poolId: "cns-flagship",
    defaultPreprint: "arxiv",
    probeQuery:
      '"foundation model" AND ("protein" OR "material" OR "weather" OR "molecule" OR "PDE")',
    pillClass:
      "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
  },
  {
    id: "neuro-bci",
    code: "X2",
    labelZh: "神经解码与脑机接口",
    labelEn: "Neural Decoding & BCI",
    descriptionZh: "神经临床、微电子柔性感测与类脑解码算法的交叉爆发矩阵。",
    descriptionEn:
      "Intracortical recording, biocompatible implants, and high-throughput neural decoding.",
    realmIds: ["med-neuro", "eng-mat-energy", "cs-ai"],
    poolId: "biomed-neuro",
    defaultPreprint: "biorxiv",
    probeQuery:
      '"brain-computer interface" OR "neural decoding" OR "speech neuroprosthesis"',
    pillClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
  },
  {
    id: "quantum-matter",
    code: "X3",
    labelZh: "量子计算与奇异物态",
    labelEn: "Quantum Computing & Exotic Matter",
    descriptionZh: "拓扑物理、量子纠错编码与超导低温硬件的系统级收敛。",
    descriptionEn:
      "Fault-tolerant quantum error correction, topological matter, and cryogenic hardware.",
    realmIds: ["phys-earth", "math-systems", "eng-mat-energy"],
    poolId: "field-phys-math",
    defaultPreprint: "arxiv",
    probeQuery: '"quantum error correction" OR "altermagnet" OR "topological qubit"',
    pillClass:
      "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300",
  },
  {
    id: "climate-carbon",
    code: "X4",
    labelZh: "气候碳循环与清洁能源",
    labelEn: "Climate Risk & Clean Energy",
    descriptionZh: "地球气候动力学、固态储能化学、低碳工业与碳定价经济政策交汇处。",
    descriptionEn:
      "Climate extremes, electrocatalytic carbon capture, grids, and decarbonization policy.",
    realmIds: ["phys-earth", "eng-mat-energy", "life-agri", "econ-soc-law"],
    poolId: "earth-climate-flagship",
    defaultPreprint: "chemrxiv",
    probeQuery:
      '"direct air capture" OR "climate tipping" OR "green hydrogen" OR "decarbonization"',
    pillClass:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  {
    id: "synbio-longevity",
    code: "X5",
    labelZh: "合成生物与衰老干预",
    labelEn: "Synthetic Biology & Longevity",
    descriptionZh: "表观重编程、基因线路设计与高通量细胞寿命延长前沿。",
    descriptionEn:
      "Cellular reprogramming, epigenetic clocks, prime editing, and longevity therapeutics.",
    realmIds: ["life-agri", "med-neuro"],
    poolId: "cns-flagship",
    defaultPreprint: "biorxiv",
    probeQuery:
      '"cellular reprogramming" OR "biological aging" OR "synthetic biology"',
    pillClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  {
    id: "physical-ai",
    code: "X6",
    labelZh: "具身智能与自主物理系统",
    labelEn: "Physical AI & Embodied Autonomy",
    descriptionZh: "多模态视觉-语言-动作策略与高精度力控、机电致动器融合。",
    descriptionEn:
      "Vision-language-action policies integrated with humanoid control and tactile sensing.",
    realmIds: ["eng-mat-energy", "cs-ai", "math-systems"],
    poolId: "eng-mfg-ic-flagship",
    defaultPreprint: "arxiv",
    probeQuery:
      '"embodied AI" OR "vision-language-action" OR "humanoid whole-body"',
    pillClass:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
  },
  {
    id: "compsoc-governance",
    code: "X7",
    labelZh: "计算社会、数字人文与治理",
    labelEn: "CompSoc, Digital Humanities & Governance",
    descriptionZh: "大语言模型劳动效应、算法监管法律架构与数字文化档案保护。",
    descriptionEn:
      "AI labor macroeconomics, algorithmic governance law, and computational humanities.",
    realmIds: ["econ-soc-law", "humanities-arts", "cs-ai"],
    poolId: "law-policy-flagship",
    defaultPreprint: "ssrn",
    probeQuery:
      '"AI governance" OR "algorithmic accountability" OR "digital humanities"',
    pillClass:
      "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
  },
] as const;

export const CONVERGENCE_TAG_BY_ID: Record<ConvergenceTagId, ConvergenceTagSpec> =
  Object.fromEntries(CONVERGENCE_TAGS.map((t) => [t.id, t])) as Record<
    ConvergenceTagId,
    ConvergenceTagSpec
  >;

export const DOMAIN_TO_REALM_MAP: Record<AnyAcademicDomainId, KnowledgeRealmId> = {
  math_formal: "math-systems",
  cs_ai: "cs-ai",
  phys_earth: "phys-earth",
  eng_mat_energy: "eng-mat-energy",
  life_agri: "life-agri",
  med_neuro: "med-neuro",
  econ_law_soc: "econ-soc-law",
  humanities_arts: "humanities-arts",
  ai_ml: "cs-ai",
  cs_sys: "cs-ai",
  robotics_eng: "eng-mat-energy",
  life_bio: "life-agri",
  phys_chem_energy: "phys-earth",
  econ_soc: "econ-soc-law",
};

export const POOL_TO_REALM_MAP: Record<string, KnowledgeRealmId> = {
  "field-math-formal": "math-systems",
  "math-stats-flagship": "math-systems",
  "math-pure-alg": "math-systems",
  "math-prob-stats": "math-systems",
  "math-opt-applied": "math-systems",

  "field-cs-eng": "cs-ai",
  "ccf-a": "cs-ai",
  "ai-core": "cs-ai",
  "cv-cg-mm": "cs-ai",
  "nlp-ir-web": "cs-ai",
  "sys-sec-db": "cs-ai",
  "cs-se-hci-theory": "cs-ai",

  "field-phys-earth": "phys-earth",
  "phys-earth-flagship": "phys-earth",
  "phys-astro-flagship": "phys-earth",
  "phys-mat-chem": "phys-earth",
  "earth-climate-flagship": "phys-earth",
  "field-phys-math": "phys-earth",
  "field-earth-climate": "phys-earth",
  "field-chem-mat-energy": "phys-earth",

  "field-eng-traditional": "eng-mat-energy",
  "eng-mat-energy-flagship": "eng-mat-energy",
  "eng-mfg-ic-flagship": "eng-mat-energy",
  "eng-robotics-control": "eng-mat-energy",
  "eng-materials-flagship": "eng-mat-energy",
  "eng-energy-civil": "eng-mat-energy",

  "cns-flagship": "life-agri",
  "field-agri-ecology": "life-agri",
  "life-agri-flagship": "life-agri",
  "life-mol-cell-gen": "life-agri",
  "life-micro-evo-eco": "life-agri",
  "agri-eco-flagship": "life-agri",

  "field-med-life": "med-neuro",
  "biomed-neuro": "med-neuro",
  "med-clinical-general": "med-neuro",
  "med-immuno-pharma-pub": "med-neuro",
  "med-neuro-flagship": "med-neuro",
  "med-psych-cognitive": "med-neuro",
  "field-neuro-psych": "med-neuro",

  "field-econ-soc-hum": "econ-soc-law",
  "econ-law-soc-flagship": "econ-soc-law",
  "econ-mgmt-soc": "econ-soc-law",
  "mgmt-mkt-is-flagship": "econ-soc-law",
  "law-policy-flagship": "econ-soc-law",
  "soc-comm-edu-flagship": "econ-soc-law",

  "field-humanities-arts": "humanities-arts",
  "humanities-arts-flagship": "humanities-arts",
  "hum-phil-ethics": "humanities-arts",
  "hum-hist-arch": "humanities-arts",
  "hum-lit-ling": "humanities-arts",
  "hum-art-design-dh": "humanities-arts",
};

export const POOL_PREPRINT_ROUTE: Record<string, PreprintServerId> = {
  "field-all-global": "arxiv",
  "cns-flagship": "biorxiv",

  "field-math-formal": "arxiv",
  "math-stats-flagship": "arxiv",
  "math-pure-alg": "arxiv",
  "math-prob-stats": "arxiv",
  "math-opt-applied": "arxiv",

  "field-cs-eng": "arxiv",
  "ccf-a": "arxiv",
  "ai-core": "arxiv",
  "cv-cg-mm": "arxiv",
  "nlp-ir-web": "arxiv",
  "sys-sec-db": "arxiv",
  "cs-se-hci-theory": "arxiv",

  "field-phys-earth": "chemrxiv",
  "phys-earth-flagship": "arxiv",
  "phys-astro-flagship": "arxiv",
  "phys-mat-chem": "chemrxiv",
  "earth-climate-flagship": "arxiv",
  "field-phys-math": "arxiv",
  "field-earth-climate": "arxiv",
  "field-chem-mat-energy": "chemrxiv",

  "field-eng-traditional": "arxiv",
  "eng-mat-energy-flagship": "arxiv",
  "eng-mfg-ic-flagship": "arxiv",
  "eng-robotics-control": "arxiv",
  "eng-materials-flagship": "chemrxiv",
  "eng-energy-civil": "chemrxiv",

  "field-agri-ecology": "biorxiv",
  "life-agri-flagship": "biorxiv",
  "life-mol-cell-gen": "biorxiv",
  "life-micro-evo-eco": "biorxiv",
  "agri-eco-flagship": "biorxiv",

  "field-med-life": "medrxiv",
  "biomed-neuro": "medrxiv",
  "med-clinical-general": "medrxiv",
  "med-immuno-pharma-pub": "medrxiv",
  "med-neuro-flagship": "biorxiv",
  "med-psych-cognitive": "psyarxiv",
  "field-neuro-psych": "psyarxiv",

  "field-econ-soc-hum": "ssrn",
  "econ-law-soc-flagship": "ssrn",
  "econ-mgmt-soc": "ssrn",
  "mgmt-mkt-is-flagship": "ssrn",
  "law-policy-flagship": "ssrn",
  "soc-comm-edu-flagship": "ssrn",

  "field-humanities-arts": "ssrn",
  "humanities-arts-flagship": "ssrn",
  "hum-phil-ethics": "ssrn",
  "hum-hist-arch": "ssrn",
  "hum-lit-ling": "ssrn",
  "hum-art-design-dh": "ssrn",
};

export const DOMAIN_PREPRINT_ROUTE: Record<AnyAcademicDomainId, PreprintServerId> = {
  math_formal: "arxiv",
  cs_ai: "arxiv",
  phys_earth: "chemrxiv",
  eng_mat_energy: "arxiv",
  life_agri: "biorxiv",
  med_neuro: "medrxiv",
  econ_law_soc: "ssrn",
  humanities_arts: "ssrn",
  ai_ml: "arxiv",
  cs_sys: "arxiv",
  robotics_eng: "arxiv",
  life_bio: "biorxiv",
  phys_chem_energy: "chemrxiv",
  econ_soc: "ssrn",
};

export function resolvePoolPreprintServer(
  poolId?: string,
  domainId?: AnyAcademicDomainId | null,
  override?: PreprintServerId | "auto" | null
): PreprintServerId {
  if (override && override !== "auto" && override in PREPRINT_SERVERS) {
    return override;
  }
  if (poolId && poolId in POOL_PREPRINT_ROUTE) {
    return POOL_PREPRINT_ROUTE[poolId];
  }
  if (domainId && domainId in DOMAIN_PREPRINT_ROUTE) {
    return DOMAIN_PREPRINT_ROUTE[domainId];
  }
  return "arxiv";
}

export function resolveCardRealm(
  card: Pick<
    CuratedPackCardMeta,
    "packId" | "poolId" | "category" | "classifiedDomain" | "realmId"
  >
): KnowledgeRealmId {
  if (card.realmId && card.realmId in REALM_BY_ID) {
    return card.realmId;
  }
  if (card.packId.startsWith("perovskite")) {
    return "eng-mat-energy";
  }
  if (card.classifiedDomain && card.classifiedDomain in DOMAIN_TO_REALM_MAP) {
    return DOMAIN_TO_REALM_MAP[card.classifiedDomain];
  }
  if (card.poolId in POOL_TO_REALM_MAP) {
    return POOL_TO_REALM_MAP[card.poolId];
  }
  if (card.category in REALM_BY_ID) {
    return card.category as KnowledgeRealmId;
  }
  switch (card.category) {
    case "bio_med_neuro":
      return "med-neuro";
    case "nat_phys_mat_chem":
      return "phys-earth";
    case "econ_soc":
      return "econ-soc-law";
    default:
      return "cs-ai";
  }
}

export function inferCardConvergenceTags(
  card: Pick<
    CuratedPackCardMeta,
    "packId" | "topicQuery" | "classifiedDomain" | "realmId" | "convergenceTags"
  >
): ConvergenceTagId[] {
  if (card.convergenceTags && card.convergenceTags.length > 0) {
    return card.convergenceTags;
  }
  const text = `${card.packId} ${card.topicQuery}`.toLowerCase();
  const tags: ConvergenceTagId[] = [];
  if (
    /alphafold|protein|weather|pde|foundation model|graphcast|drug discovery|ai4science/.test(
      text
    ) &&
    !/humanoid|bci|neural decoding/.test(text)
  ) {
    tags.push("ai4science");
  }
  if (/brain-computer|bci|neural decoding|speech neuro|cortical/.test(text)) {
    tags.push("neuro-bci");
  }
  if (/quantum|altermagnet|moire|topological|qubit/.test(text)) {
    tags.push("quantum-matter");
  }
  if (
    /climate|carbon|air capture|sodium-ion|solid-state|battery|catalyst|hydrogen|perovskite/.test(
      text
    )
  ) {
    tags.push("climate-carbon");
  }
  if (/crispr|gene editing|reprogramming|longevity|aging|synthetic bio|single-cell/.test(text)) {
    tags.push("synbio-longevity");
  }
  if (/humanoid|embodied|visuomotor|robotics|vla|chiplet|autonomous driving/.test(text)) {
    tags.push("physical-ai");
  }
  if (
    /governance|antitrust|regulation|labor|synthetic control|digital humanities|archaeogenetics|philosophy|misinfo|causal/.test(
      text
    )
  ) {
    tags.push("compsoc-governance");
  }
  return tags.slice(0, 3);
}

export function parseRealmFromLocation(
  pathname: string,
  search: string
): RealmFilterKey | null {
  const cleanPath = pathname.replace(/\/+$/, "");
  const match = /^\/realm\/([a-z0-9-]+)$/i.exec(cleanPath);
  const slug = match?.[1]?.toLowerCase();
  if (slug === "convergence") return "convergence";
  if (slug && slug in REALM_BY_ID) return slug as KnowledgeRealmId;

  const params = new URLSearchParams(search);
  const qRealm = (params.get("realm") || "").trim().toLowerCase();
  if (qRealm === "convergence") return "convergence";
  if (qRealm && qRealm in REALM_BY_ID) return qRealm as KnowledgeRealmId;
  return null;
}

export function buildRealmUrlPath(
  realm: RealmFilterKey,
  currentSearch?: string
): string {
  const params = new URLSearchParams(currentSearch || "");
  params.delete("realm");
  params.delete("pack");
  params.delete("q");
  params.delete("pool");
  params.delete("ex");
  params.delete("ov");
  params.delete("pp");
  params.delete("label");
  const qs = params.toString();
  const basePath = realm === "all" ? "/" : `/realm/${realm}`;
  return qs ? `${basePath}?${qs}` : basePath;
}
