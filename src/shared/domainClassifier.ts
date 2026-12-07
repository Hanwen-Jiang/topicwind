import type {
  AcademicDomainId,
  DomainClassificationResult,
} from "../types/lens";

export interface AcademicDomainSpec {
  id: AcademicDomainId;
  labelZh: string;
  labelEn: string;
  shortZh: string;
  shortEn: string;
  descriptionZh: string;
  descriptionEn: string;
  recommendedPoolId: string;
  accentHex: string;
  barClass: string;
  pillClass: string;
  openAlexFields: string[];
  poolIds: string[];
  keywords: Array<{ term: string; weight: number }>;
}

export const ACADEMIC_DOMAINS: AcademicDomainSpec[] = [
  {
    id: "ai_ml",
    labelZh: "AI 与机器学习",
    labelEn: "AI & Machine Learning",
    shortZh: "AI/大模型",
    shortEn: "AI & ML",
    descriptionZh: "大语言模型、强化微调、推理、多模态、检索增强与安全对齐",
    descriptionEn:
      "Foundation models, RL reasoning, multimodal learning, RAG, and AI alignment",
    recommendedPoolId: "ai-core",
    accentHex: "#0d9488",
    barClass: "bg-teal-600",
    pillClass: "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300",
    openAlexFields: [
      "artificial intelligence",
      "computer vision and pattern recognition",
      "computational theory and mathematics",
      "signal processing",
    ],
    poolIds: ["ai-core", "nlp-ir-web", "cv-cg-mm"],
    keywords: [
      { term: "large language model", weight: 1.8 },
      { term: "llm", weight: 1.4 },
      { term: "reasoning", weight: 1.5 },
      { term: "reinforcement learning", weight: 2.0 },
      { term: "grpo", weight: 2.1 },
      { term: "rlhf", weight: 2.0 },
      { term: "dpo", weight: 1.7 },
      { term: "chain-of-thought", weight: 2.0 },
      { term: "graphrag", weight: 2.1 },
      { term: "retrieval-augmented", weight: 2.0 },
      { term: "rag", weight: 1.6 },
      { term: "multimodal", weight: 1.7 },
      { term: "vision-language", weight: 1.8 },
      { term: "diffusion", weight: 1.6 },
      { term: "gaussian splatting", weight: 2.0 },
      { term: "3dgs", weight: 1.9 },
      { term: "neural radiance", weight: 1.8 },
      { term: "transformer", weight: 1.5 },
      { term: "alignment", weight: 1.3 },
      { term: "agentic", weight: 1.8 },
      { term: "agent", weight: 1.2 },
      { term: "fine-tuning", weight: 1.5 },
      { term: "foundation model", weight: 1.9 },
      { term: "generative ai", weight: 1.7 },
      { term: "deep learning", weight: 1.6 },
      { term: "machine learning", weight: 1.7 },
      { term: "大模型", weight: 2.2 },
      { term: "强化微调", weight: 2.1 },
      { term: "推理", weight: 1.3 },
      { term: "检索增强", weight: 2.1 },
      { term: "对齐", weight: 1.4 },
      { term: "多模态", weight: 1.9 },
      { term: "高斯溅射", weight: 2.0 },
      { term: "智能体", weight: 1.9 },
    ],
  },
  {
    id: "cs_sys",
    labelZh: "系统、架构与安全",
    labelEn: "Systems, Arch & Security",
    shortZh: "系统/安全",
    shortEn: "Systems/Sec",
    descriptionZh: "大模型服务引擎、KV-Cache、编译器、数据库、网络与系统安全",
    descriptionEn:
      "LLM serving engines, KV-cache, compilers, databases, distributed systems, and security",
    recommendedPoolId: "sys-sec-db",
    accentHex: "#2563eb",
    barClass: "bg-blue-600",
    pillClass: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300",
    openAlexFields: [
      "computer networks and communications",
      "hardware and architecture",
      "software",
      "information systems",
    ],
    poolIds: ["sys-sec-db", "ccf-a"],
    keywords: [
      { term: "kv-cache", weight: 2.3 },
      { term: "kv cache", weight: 2.3 },
      { term: "pagedattention", weight: 2.2 },
      { term: "vllm", weight: 2.1 },
      { term: "speculative decoding", weight: 2.1 },
      { term: "llm serving", weight: 2.2 },
      { term: "inference serving", weight: 2.1 },
      { term: "distributed system", weight: 2.0 },
      { term: "operating system", weight: 2.0 },
      { term: "compiler", weight: 1.9 },
      { term: "cuda", weight: 1.8 },
      { term: "gpu kernel", weight: 1.9 },
      { term: "flashattention", weight: 2.0 },
      { term: "quantization", weight: 1.6 },
      { term: "throughput", weight: 1.4 },
      { term: "latency", weight: 1.3 },
      { term: "database", weight: 1.8 },
      { term: "storage", weight: 1.5 },
      { term: "cryptography", weight: 2.0 },
      { term: "zero-knowledge", weight: 2.0 },
      { term: "cybersecurity", weight: 2.0 },
      { term: "vulnerability", weight: 1.8 },
      { term: "jailbreak", weight: 3.4 },
      { term: "prompt injection", weight: 3.4 },
      { term: "machine unlearning", weight: 3.1 },
      { term: "red-teaming", weight: 3.0 },
      { term: "red teaming", weight: 3.0 },
      { term: "llm safety", weight: 3.2 },
      { term: "software engineering", weight: 1.9 },
      { term: "microarchitecture", weight: 2.0 },
      { term: "chiplet", weight: 1.9 },
      { term: "推理系统", weight: 2.3 },
      { term: "高效服务", weight: 2.1 },
      { term: "投机解码", weight: 2.1 },
      { term: "编译器", weight: 2.0 },
      { term: "分布式", weight: 1.9 },
      { term: "数据库", weight: 1.9 },
      { term: "系统安全", weight: 2.0 },
      { term: "越狱", weight: 3.2 },
      { term: "大模型安全", weight: 3.4 },
    ],
  },
  {
    id: "robotics_eng",
    labelZh: "机器人与工程控制",
    labelEn: "Robotics & Engineering",
    shortZh: "机器人/控制",
    shortEn: "Robotics/Eng",
    descriptionZh: "具身智能、VLA 动作策略、端到端自动驾驶、人形机器人与智能控制",
    descriptionEn:
      "Embodied AI, VLA policies, end-to-end autonomous driving, humanoids, and control",
    recommendedPoolId: "field-cs-eng",
    accentHex: "#7c3aed",
    barClass: "bg-violet-600",
    pillClass: "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300",
    openAlexFields: [
      "control and systems engineering",
      "mechanical engineering",
      "aerospace engineering",
      "automotive engineering",
      "industrial and manufacturing engineering",
      "electrical and electronic engineering",
    ],
    poolIds: ["field-cs-eng", "cv-cg-mm", "ai-core"],
    keywords: [
      { term: "embodied ai", weight: 3.4 },
      { term: "vision-language-action", weight: 3.4 },
      { term: "vla", weight: 2.8 },
      { term: "robotic manipulation", weight: 3.4 },
      { term: "visuomotor", weight: 3.2 },
      { term: "robotics", weight: 2.5 },
      { term: "robot", weight: 2.1 },
      { term: "humanoid", weight: 2.1 },
      { term: "dexterous manipulation", weight: 2.2 },
      { term: "manipulation", weight: 1.5 },
      { term: "locomotion", weight: 1.9 },
      { term: "autonomous driving", weight: 2.3 },
      { term: "end-to-end driving", weight: 2.3 },
      { term: "self-driving", weight: 2.2 },
      { term: "occupancy network", weight: 2.0 },
      { term: "trajectory planning", weight: 1.9 },
      { term: "motion planning", weight: 1.9 },
      { term: "slam", weight: 1.8 },
      { term: "sim-to-real", weight: 2.0 },
      { term: "teleoperation", weight: 1.9 },
      { term: "actuator", weight: 1.7 },
      { term: "lidar", weight: 1.7 },
      { term: "quadruped", weight: 2.0 },
      { term: "uav", weight: 1.8 },
      { term: "具身智能", weight: 3.4 },
      { term: "动作模型", weight: 2.8 },
      { term: "机器人", weight: 2.2 },
      { term: "自动驾驶", weight: 2.3 },
      { term: "端到端驾驶", weight: 2.3 },
      { term: "轨迹规划", weight: 2.0 },
      { term: "机械臂", weight: 2.1 },
    ],
  },
  {
    id: "life_bio",
    labelZh: "生命科学、基因与生物",
    labelEn: "Life Sciences & Genomics",
    shortZh: "生命/基因",
    shortEn: "Life & Bio",
    descriptionZh: "单细胞与空间转录组、CRISPR 基因编辑、AlphaFold 蛋白质结构与合成生物",
    descriptionEn:
      "Single-cell spatial transcriptomics, CRISPR gene editing, protein folding, and bioengineering",
    recommendedPoolId: "cns-flagship",
    accentHex: "#16a34a",
    barClass: "bg-emerald-600",
    pillClass: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    openAlexFields: [
      "biochemistry, genetics and molecular biology",
      "immunology and microbiology",
      "agricultural and biological sciences",
      "biotechnology",
    ],
    poolIds: ["cns-flagship", "biomed-neuro", "field-med-life"],
    keywords: [
      { term: "crispr", weight: 2.4 },
      { term: "gene editing", weight: 2.3 },
      { term: "prime editing", weight: 2.3 },
      { term: "base editing", weight: 2.2 },
      { term: "cas9", weight: 2.1 },
      { term: "single-cell", weight: 2.2 },
      { term: "spatial transcriptomics", weight: 2.3 },
      { term: "transcriptomics", weight: 2.1 },
      { term: "rna-seq", weight: 2.1 },
      { term: "genomics", weight: 2.1 },
      { term: "genome", weight: 1.8 },
      { term: "alphafold", weight: 2.2 },
      { term: "protein structure", weight: 2.1 },
      { term: "protein design", weight: 2.1 },
      { term: "protein", weight: 1.5 },
      { term: "synthetic biology", weight: 2.2 },
      { term: "molecular biology", weight: 1.9 },
      { term: "bioinformatics", weight: 1.8 },
      { term: "microbiome", weight: 2.0 },
      { term: "epigenetics", weight: 2.0 },
      { term: "单细胞", weight: 2.3 },
      { term: "空间转录组", weight: 2.3 },
      { term: "基因编辑", weight: 2.3 },
      { term: "蛋白质", weight: 2.0 },
      { term: "基因组", weight: 2.1 },
      { term: "合成生物", weight: 2.2 },
    ],
  },
  {
    id: "med_neuro",
    labelZh: "临床医学与神经科学",
    labelEn: "Clinical Med & Neuro",
    shortZh: "医学/神经",
    shortEn: "Med & Neuro",
    descriptionZh: "GLP-1 代谢临床试验、肿瘤免疫、医学多模态大模型与脑机接口神经解码",
    descriptionEn:
      "GLP-1 clinical trials, oncology immunotherapy, medical AI, and brain-computer interfaces",
    recommendedPoolId: "biomed-neuro",
    accentHex: "#e11d48",
    barClass: "bg-rose-600",
    pillClass: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
    openAlexFields: [
      "medicine",
      "neuroscience",
      "pharmacology, toxicology and pharmaceutics",
      "health professions",
      "nursing",
    ],
    poolIds: ["biomed-neuro", "field-neuro-psych", "field-med-life"],
    keywords: [
      { term: "clinical trial", weight: 2.3 },
      { term: "phase 3", weight: 2.2 },
      { term: "glp-1", weight: 2.4 },
      { term: "semaglutide", weight: 2.4 },
      { term: "tirzepatide", weight: 2.4 },
      { term: "cardiometabolic", weight: 2.1 },
      { term: "obesity", weight: 1.8 },
      { term: "diabetes", weight: 1.8 },
      { term: "oncology", weight: 2.1 },
      { term: "immunotherapy", weight: 2.1 },
      { term: "car-t", weight: 2.1 },
      { term: "brain-computer interface", weight: 2.3 },
      { term: "bci", weight: 1.9 },
      { term: "neural decoding", weight: 2.1 },
      { term: "neuroimaging", weight: 2.0 },
      { term: "eeg", weight: 1.9 },
      { term: "fmri", weight: 1.9 },
      { term: "neuroscience", weight: 2.0 },
      { term: "psychiatry", weight: 1.9 },
      { term: "radiology", weight: 1.9 },
      { term: "medical", weight: 1.6 },
      { term: "patient", weight: 1.5 },
      { term: "randomized", weight: 1.7 },
      { term: "临床试验", weight: 2.3 },
      { term: "脑机接口", weight: 2.3 },
      { term: "神经解码", weight: 2.2 },
      { term: "神经科学", weight: 2.1 },
      { term: "肿瘤", weight: 2.0 },
      { term: "医学", weight: 1.7 },
      { term: "药物", weight: 1.7 },
    ],
  },
  {
    id: "phys_chem_energy",
    labelZh: "物理、化学、材料与能源",
    labelEn: "Physics, Chem & Energy",
    shortZh: "物化/能源",
    shortEn: "Phys/Mat/Energy",
    descriptionZh: "钙钛矿光伏、固态电池、量子纠错与计算、催化材料及地球气候系统",
    descriptionEn:
      "Perovskite solar cells, solid-state batteries, quantum error correction, catalysis, and climate",
    recommendedPoolId: "phys-mat-chem",
    accentHex: "#d97706",
    barClass: "bg-amber-500",
    pillClass: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
    openAlexFields: [
      "physics and astronomy",
      "chemistry",
      "materials science",
      "chemical engineering",
      "energy",
      "earth and planetary sciences",
      "environmental science",
    ],
    poolIds: ["phys-mat-chem", "field-phys-math", "field-chem-mat-energy"],
    keywords: [
      { term: "perovskite", weight: 2.4 },
      { term: "solar cell", weight: 2.2 },
      { term: "tandem solar", weight: 2.2 },
      { term: "solid-state battery", weight: 2.4 },
      { term: "solid electrolyte", weight: 2.2 },
      { term: "lithium", weight: 1.9 },
      { term: "battery", weight: 1.8 },
      { term: "electrocatalysis", weight: 2.2 },
      { term: "catalyst", weight: 1.9 },
      { term: "quantum error correction", weight: 2.4 },
      { term: "fault-tolerant quantum", weight: 2.3 },
      { term: "qubit", weight: 2.1 },
      { term: "surface code", weight: 2.0 },
      { term: "superconductor", weight: 2.1 },
      { term: "condensed matter", weight: 2.0 },
      { term: "photonics", weight: 1.9 },
      { term: "climate change", weight: 2.0 },
      { term: "earth system", weight: 2.0 },
      { term: "materials", weight: 1.5 },
      { term: "钙钛矿", weight: 2.4 },
      { term: "固态电池", weight: 2.4 },
      { term: "量子纠错", weight: 2.4 },
      { term: "量子计算", weight: 2.2 },
      { term: "电催化", weight: 2.1 },
      { term: "气候", weight: 1.9 },
      { term: "材料", weight: 1.6 },
    ],
  },
  {
    id: "econ_soc",
    labelZh: "经济、金融、法学与社科",
    labelEn: "Economics, Policy & Social",
    shortZh: "经管/社科",
    shortEn: "Econ & Social",
    descriptionZh: "生成式 AI 劳动经济与生产率冲击、资产定价、因果推断、公共政策与平台治理",
    descriptionEn:
      "AI labor productivity shocks, finance, causal inference, antitrust governance, and policy",
    recommendedPoolId: "econ-mgmt-soc",
    accentHex: "#4f46e5",
    barClass: "bg-indigo-600",
    pillClass: "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300",
    openAlexFields: [
      "economics, econometrics and finance",
      "business, management and accounting",
      "social sciences",
      "psychology",
      "decision sciences",
      "arts and humanities",
    ],
    poolIds: ["econ-mgmt-soc", "field-econ-soc-hum"],
    keywords: [
      { term: "labor market", weight: 2.3 },
      { term: "labour market", weight: 2.3 },
      { term: "productivity", weight: 2.0 },
      { term: "economics", weight: 2.1 },
      { term: "econometrics", weight: 2.1 },
      { term: "finance", weight: 1.9 },
      { term: "asset pricing", weight: 2.2 },
      { term: "macroeconomics", weight: 2.2 },
      { term: "causal inference", weight: 1.9 },
      { term: "difference-in-differences", weight: 2.1 },
      { term: "antitrust", weight: 2.1 },
      { term: "regulation", weight: 1.7 },
      { term: "governance", weight: 1.7 },
      { term: "welfare", weight: 1.8 },
      { term: "inequality", weight: 1.9 },
      { term: "wage", weight: 1.9 },
      { term: "workforce", weight: 1.9 },
      { term: "firm performance", weight: 1.9 },
      { term: "behavioral economics", weight: 2.1 },
      { term: "劳动经济", weight: 2.4 },
      { term: "生产率", weight: 2.2 },
      { term: "经济学", weight: 2.1 },
      { term: "金融", weight: 2.0 },
      { term: "资产定价", weight: 2.1 },
      { term: "因果推断", weight: 1.9 },
      { term: "社科", weight: 1.9 },
    ],
  },
];

export const DOMAIN_BY_ID: Record<AcademicDomainId, AcademicDomainSpec> =
  Object.fromEntries(ACADEMIC_DOMAINS.map((d) => [d.id, d])) as Record<
    AcademicDomainId,
    AcademicDomainSpec
  >;

export const ACADEMIC_DOMAIN_IDS: AcademicDomainId[] = ACADEMIC_DOMAINS.map(
  (d) => d.id
);

const POOL_PRIOR_MAP: Record<string, Partial<Record<AcademicDomainId, number>>> = {
  "ai-core": { ai_ml: 2.0, robotics_eng: 0.3 },
  "nlp-ir-web": { ai_ml: 2.0, cs_sys: 0.4 },
  "cv-cg-mm": { ai_ml: 1.9, robotics_eng: 0.6 },
  "sys-sec-db": { cs_sys: 2.4, ai_ml: 0.3 },
  "ccf-a": { ai_ml: 0.8, cs_sys: 0.8, robotics_eng: 0.25 },
  "cns-flagship": {
    life_bio: 0.65,
    med_neuro: 0.55,
    phys_chem_energy: 0.5,
    ai_ml: 0.25,
  },
  "biomed-neuro": { med_neuro: 1.8, life_bio: 1.2 },
  "phys-mat-chem": { phys_chem_energy: 2.4 },
  "econ-mgmt-soc": { econ_soc: 2.4 },
  "field-cs-eng": { ai_ml: 0.7, cs_sys: 0.7, robotics_eng: 0.8 },
  "field-neuro-psych": { med_neuro: 2.0, econ_soc: 0.5 },
  "field-med-life": { life_bio: 1.5, med_neuro: 1.5 },
  "field-phys-math": { phys_chem_energy: 2.2, cs_sys: 0.3 },
  "field-chem-mat-energy": { phys_chem_energy: 2.4 },
  "field-econ-soc-hum": { econ_soc: 2.4 },
};

function matchesKeyword(haystackLower: string, term: string): boolean {
  const clean = term.toLowerCase();
  if (/^[\u4e00-\u9fff]+$/.test(clean)) {
    return haystackLower.includes(clean);
  }
  if (clean.length <= 4 && /^[a-z0-9-]+$/.test(clean)) {
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(
      haystackLower
    );
  }
  return haystackLower.includes(clean);
}

export interface DomainClassifyInput {
  text?: string;
  poolId?: string;
  venueName?: string;
  openAlexField?: string;
  openAlexSubfield?: string;
  openAlexDomain?: string;
}

export function classifyAcademicDomain(
  input: DomainClassifyInput
): DomainClassificationResult {
  const raw: Record<AcademicDomainId, number> = {
    ai_ml: 0.08,
    cs_sys: 0.06,
    robotics_eng: 0.05,
    life_bio: 0.05,
    med_neuro: 0.05,
    phys_chem_energy: 0.05,
    econ_soc: 0.05,
  };
  const signals: string[] = [];

  // 1. Pool prior
  if (input.poolId && POOL_PRIOR_MAP[input.poolId]) {
    const prior = POOL_PRIOR_MAP[input.poolId];
    for (const [domId, bonus] of Object.entries(prior)) {
      if (bonus) {
        raw[domId as AcademicDomainId] += bonus;
      }
    }
    if (Object.keys(prior).length > 0) {
      signals.push(`pool:${input.poolId}`);
    }
  }

  // 2. OpenAlex structured taxonomy
  const fieldBlob = [
    input.openAlexField || "",
    input.openAlexSubfield || "",
    input.openAlexDomain || "",
  ]
    .join(" | ")
    .toLowerCase();

  if (fieldBlob.trim().length > 2) {
    for (const spec of ACADEMIC_DOMAINS) {
      if (spec.openAlexFields.some((f) => fieldBlob.includes(f))) {
        raw[spec.id] += 2.6;
        signals.push(`oa_field:${spec.id}`);
      }
    }
    if (fieldBlob.includes("computer science") && !signals.some((s) => s.startsWith("oa_field:"))) {
      raw.ai_ml += 1.2;
      raw.cs_sys += 1.2;
      signals.push("oa_field:cs_general");
    }
  }

  // 3. Venue short name hints
  const venueLower = (input.venueName || "").toLowerCase();
  if (venueLower) {
    if (/(neurips|icml|iclr|acl|emnlp|cvpr|iccv|eccv|aaai|ijcai|sigir|www)/i.test(venueLower)) {
      raw.ai_ml += 1.4;
      signals.push(`venue:${input.venueName}`);
    } else if (/(osdi|sosp|asplos|isca|micro|hpca|sigcomm|nsdi|sigmod|vldb|usenix|ccs|oakland|ndss|icse|fse)/i.test(venueLower)) {
      raw.cs_sys += 2.2;
      signals.push(`venue:${input.venueName}`);
    } else if (/(icra|iros|rss|corl|ral|tro)/i.test(venueLower)) {
      raw.robotics_eng += 2.4;
      signals.push(`venue:${input.venueName}`);
    } else if (/(cell|nature biotechnology|nature methods|nature genetics|genome|nucleic)/i.test(venueLower)) {
      raw.life_bio += 2.2;
      signals.push(`venue:${input.venueName}`);
    } else if (/(nejm|lancet|jama|bmj|nature medicine|neuron|nature neuroscience|brain)/i.test(venueLower)) {
      raw.med_neuro += 2.4;
      signals.push(`venue:${input.venueName}`);
    } else if (/(nature energy|nature materials|joule|jacs|angewandte|physical review|nature physics|nature chemistry|nature climate)/i.test(venueLower)) {
      raw.phys_chem_energy += 2.4;
      signals.push(`venue:${input.venueName}`);
    } else if (/(american economic|econometrica|quarterly journal of economics|journal of finance|review of financial|management science)/i.test(venueLower)) {
      raw.econ_soc += 2.6;
      signals.push(`venue:${input.venueName}`);
    }
  }

  // 4. Lexical keyword scoring
  const textLower = (input.text || "").toLowerCase();
  if (textLower.trim().length > 0) {
    for (const spec of ACADEMIC_DOMAINS) {
      let domainKeywordGain = 0;
      let hitCount = 0;
      for (const kw of spec.keywords) {
        if (matchesKeyword(textLower, kw.term)) {
          domainKeywordGain += kw.weight;
          hitCount += 1;
          if (signals.length < 10) {
            signals.push(kw.term);
          }
          if (hitCount >= 7) break;
        }
      }
      raw[spec.id] += domainKeywordGain;
    }
  }

  // Normalize probabilities
  const entries = ACADEMIC_DOMAIN_IDS.map((id) => ({ id, score: raw[id] })).sort(
    (a, b) => b.score - a.score
  );
  const totalRaw = entries.reduce((acc, e) => acc + e.score, 0) || 1;
  const scores = Object.fromEntries(
    ACADEMIC_DOMAIN_IDS.map((id) => [
      id,
      Number((raw[id] / totalRaw).toFixed(4)),
    ])
  ) as Record<AcademicDomainId, number>;

  const top = entries[0];
  const second = entries[1];
  const isInterdisciplinary =
    second.score >= 2.0 &&
    scores[second.id] >= 0.21 &&
    top.score - second.score <= top.score * 0.45;

  return {
    primaryDomain: top.id,
    secondaryDomain: isInterdisciplinary ? second.id : null,
    confidence: Number(scores[top.id].toFixed(3)),
    isInterdisciplinary,
    scores,
    matchedSignals: Array.from(new Set(signals)).slice(0, 6),
    recommendedPoolId: DOMAIN_BY_ID[top.id].recommendedPoolId,
  };
}
