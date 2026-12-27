import type { AcademicDomainId } from "../types/lens";
import { focusedTerms } from "./paperPlan";
import { classifyAcademicDomain } from "./domainClassifier";

export interface PlannerSubVariant {
  labelZh: string;
  labelEn: string;
  query: string;
  poolId?: string;
  excludeTerms?: string[];
  packId?: string;
}

export interface AcademicConceptPlanEntry {
  id: string;
  realmRoman: "I" | "II" | "III" | "IV" | "V" | "VI" | "VII" | "VIII";
  domainId: AcademicDomainId;
  titleZh: string;
  titleEn: string;
  triggers: string[];
  booleanQuery: string;
  coreClause?: string; // Short core clause used when composing 2 concepts with AND
  recommendedPoolId: string;
  excludeTerms?: string[];
  overlayMethodId?: string;
  packId?: string;
  tipZh: string;
  tipEn: string;
  subVariants?: PlannerSubVariant[];
}

export type SmartSuggestKind =
  | "instant_pack"
  | "curated_plan"
  | "composed_plan"
  | "bilingual_bridge"
  | "oa_keyword"
  | "oa_topic";

export interface SmartSuggestItem {
  id: string;
  kind: SmartSuggestKind;
  titleZh: string;
  titleEn: string;
  displayName: string;
  query: string;
  worksCount?: number;
  hintZh?: string;
  hintEn?: string;
  hint?: string;
  recommendedPoolId?: string;
  excludeTerms?: string[];
  overlayMethodId?: string;
  packId?: string;
  realmRoman?: string;
}

export interface SmartQueryPlan {
  originalInput: string;
  wasTranslated: boolean;
  isOptimizedExpansion: boolean;
  titleZh: string;
  titleEn: string;
  booleanQuery: string;
  recommendedPoolId: string;
  excludeTerms: string[];
  overlayMethodId?: string;
  packId?: string;
  reasonZh: string;
  reasonEn: string;
  subVariants?: PlannerSubVariant[];
}

export interface SuggestApiResponse {
  plan: SmartQueryPlan | null;
  results: SmartSuggestItem[];
}

export const CJK_CHAR_REGEX = /[\u3400-\u9FFF]/;

export function hasCjk(text: string): boolean {
  return CJK_CHAR_REGEX.test(text);
}

export const POOL_ZH_SHORT_FALLBACK: Record<string, string> = {
  "field-all-global": "全球全学科总库",
  "cns-flagship": "CNS 与综合科学顶刊",
  "field-math-formal": "I · 数学与形式系统",
  "math-stats-flagship": "数学、统计与运筹顶刊全集",
  "math-pure-alg": "基础数学与代数几何顶刊",
  "math-prob-stats": "概率论与数理统计顶刊",
  "math-opt-applied": "计算数学、运筹与形式逻辑顶刊",
  "field-cs-eng": "II · 计算机与智能科学",
  "ccf-a": "计算机顶会与期刊全集 (CCF-A)",
  "ai-core": "AI 核心顶会与顶刊",
  "cv-cg-mm": "视觉、图形与多媒体顶会",
  "nlp-ir-web": "语言、检索与 Web 顶会",
  "sys-sec-db": "系统、网络、安全与数据库顶会",
  "cs-se-hci-theory": "软件工程、人机交互与理论顶会",
  "field-phys-earth": "III · 物理、化学与地球科学",
  "phys-earth-flagship": "物理、化学与地球科学顶刊全集",
  "phys-astro-flagship": "物理学、量子与天体物理顶刊",
  "phys-mat-chem": "化学、催化与分子科学顶刊",
  "earth-climate-flagship": "地球科学、大气海洋与气候顶刊",
  "field-eng-traditional": "IV · 工程、材料与能源系统",
  "eng-mat-energy-flagship": "工程、芯片、材料与能源顶刊全集",
  "eng-mfg-ic-flagship": "芯片半导体、集成电路与光电子顶刊",
  "eng-robotics-control": "机器人、自动化控制与机械航空顶刊",
  "eng-materials-flagship": "先进材料、纳米科技与结构冶金顶刊",
  "eng-energy-civil": "清洁能源、电力储能与化工土木顶刊",
  "field-agri-ecology": "V · 生命、农林与生态科学",
  "life-agri-flagship": "生命科学、农林与生态顶刊全集",
  "life-mol-cell-gen": "分子细胞、遗传学与合成生物顶刊",
  "life-micro-evo-eco": "微生物、进化与宏观生态顶刊",
  "agri-eco-flagship": "农林作物、植物、食品与土壤顶刊",
  "field-med-life": "VI · 医药、临床与脑科学",
  "biomed-neuro": "临床医学、药学与脑心理顶刊全集",
  "med-clinical-general": "综合临床、肿瘤与心血管内科顶刊",
  "med-immuno-pharma-pub": "免疫学、新药研发与公共卫生顶刊",
  "med-neuro-flagship": "神经科学、脑成像与精神医学顶刊",
  "med-psych-cognitive": "心理学、认知与行为科学顶刊",
  "field-econ-soc-hum": "VII · 经济、法政与社会科学",
  "econ-law-soc-flagship": "经济、管理、法政与社科顶刊全集",
  "econ-mgmt-soc": "经济学与金融学顶刊",
  "mgmt-mkt-is-flagship": "工商管理、运筹与信息系统顶刊",
  "law-policy-flagship": "法学评论、政治学与公共治理顶刊",
  "soc-comm-edu-flagship": "社会学、人口、传播与教育学顶刊",
  "field-humanities-arts": "VIII · 人文、历史与艺术哲学",
  "humanities-arts-flagship": "文史哲、语言、考古与艺术顶刊全集",
  "hum-phil-ethics": "哲学、逻辑、伦理与科学哲学顶刊",
  "hum-hist-arch": "历史学、考古学与科学史顶刊",
  "hum-lit-ling": "语言学、文学批评与比较文学顶刊",
  "hum-art-design-dh": "数字人文、艺术史、建筑与设计顶刊",
};

export interface StarterColloquialExample {
  queryZh: string;
  queryEn: string;
  targetZh: string;
  targetEn: string;
  realmRoman: string;
}

export const STARTER_COLLOQUIAL_EXAMPLES: StarterColloquialExample[] = [
  {
    queryZh: "减肥神药",
    queryEn: "weight loss drug",
    targetZh: "GLP-1 / 司美格鲁肽",
    targetEn: "GLP-1 / Semaglutide",
    realmRoman: "VI",
  },
  {
    queryZh: "AI胡说八道",
    queryEn: "AI making things up",
    targetZh: "大模型幻觉与事实校验",
    targetEn: "LLM Hallucination",
    realmRoman: "II",
  },
  {
    queryZh: "常温超导",
    queryEn: "room-temp superconductor",
    targetZh: "室温/氢化物超导",
    targetEn: "Hydride Superconductivity",
    realmRoman: "III",
  },
  {
    queryZh: "具身智能",
    queryEn: "humanoid robot AI",
    targetZh: "VLA / 人形机器人",
    targetEn: "Embodied VLA",
    realmRoman: "II",
  },
  {
    queryZh: "刷短视频上瘾",
    queryEn: "short video addiction",
    targetZh: "数字成瘾与问题性使用",
    targetEn: "Social Media Addiction",
    realmRoman: "VII",
  },
  {
    queryZh: "芯片卡脖子",
    queryEn: "chiplet EUV",
    targetZh: "芯粒与先进光刻",
    targetEn: "Chiplet & CFET",
    realmRoman: "IV",
  },
  {
    queryZh: "抗衰老",
    queryEn: "anti-aging senolytics",
    targetZh: "细胞衰老与长寿机制",
    targetEn: "Senolytics & Epigenetic Clock",
    realmRoman: "V",
  },
  {
    queryZh: "脑机接口",
    queryEn: "brain chip",
    targetZh: "神经解码与皮层接口",
    targetEn: "Intracortical BCI",
    realmRoman: "VI",
  },
];

export const ACADEMIC_CONCEPT_LEXICON: readonly AcademicConceptPlanEntry[] = [
  // ==================== I · Math, Stats & Formal Systems ====================
  {
    id: "math-formal-lean",
    realmRoman: "I",
    domainId: "math_formal",
    titleZh: "Lean 4 形式化证明与 AI 数学推理",
    titleEn: "Formal Verification & Lean 4 Theorem Proving",
    triggers: [
      "形式化验证",
      "形式化证明",
      "自动定理证明",
      "定理证明",
      "ai做数学题",
      "数学形式化",
      "lean",
      "lean 4",
      "lean4",
      "theorem proving",
      "formal verification",
      "coq",
      "isabelle",
    ],
    booleanQuery: '("Lean 4" OR "theorem proving" OR "proof assistant" OR "formal verification")',
    coreClause: '("Lean 4" OR "theorem proving" OR "formal verification")',
    recommendedPoolId: "math-opt-applied",
    packId: "math-formal-verification",
    tipZh: "涵盖 Lean 4、Coq/Rocq 与神经定理证明，比搜单个工具名更全。",
    tipEn: "Unifies Lean 4, proof assistants, and neural theorem proving without hardware-verification noise.",
    subVariants: [
      {
        labelZh: "大模型自动证明",
        labelEn: "LLM Theorem Proving",
        query: '(("Lean 4" OR "theorem proving") AND ("language model" OR LLM))',
        poolId: "ai-core",
      },
      {
        labelZh: "纯数形式化库 (Mathlib)",
        labelEn: "Math Formalization (Mathlib)",
        query: '("Lean 4" OR Mathlib OR "formalized mathematics")',
        poolId: "math-opt-applied",
      },
    ],
  },
  {
    id: "math-optimal-transport",
    realmRoman: "I",
    domainId: "math_formal",
    titleZh: "随机最优传输与 Wasserstein 统计",
    titleEn: "Stochastic Optimal Transport & Wasserstein Statistics",
    triggers: [
      "最优传输",
      "随机最优传输",
      "wasserstein",
      "optimal transport",
      "schrodinger bridge",
      "薛定谔桥",
    ],
    booleanQuery: '("optimal transport" OR "Wasserstein distance" OR "Schrodinger bridge")',
    coreClause: '("optimal transport" OR Wasserstein)',
    recommendedPoolId: "math-prob-stats",
    packId: "math-optimal-transport",
    tipZh: "联动经典最优传输、Wasserstein 距离与薛定谔桥，适配概率统计顶刊。",
    tipEn: "Combines Optimal Transport, Wasserstein geometry, and Schrodinger bridges.",
  },
  {
    id: "math-pde-fluid",
    realmRoman: "I",
    domainId: "math_formal",
    titleZh: "偏微分方程与流体正则性 (PDE / Navier-Stokes)",
    titleEn: "Partial Differential Equations & Fluid Regularity",
    triggers: [
      "偏微分方程",
      "流体方程",
      "navier-stokes",
      "pde",
      "partial differential equation",
      "pinn",
      "neural operator",
      "神经算子",
    ],
    booleanQuery: '("Navier-Stokes" OR "partial differential equation" OR "neural operator")',
    coreClause: '("partial differential equation" OR "neural operator")',
    recommendedPoolId: "math-pure-alg",
    tipZh: "将经典分析方程与神经算子求解并用 OR 聚合，减少缩写歧义。",
    tipEn: "Groups PDE regularity theory and neural operator PDE solvers.",
  },
  {
    id: "math-conformal-stats",
    realmRoman: "I",
    domainId: "math_formal",
    titleZh: "共形预测与高维不确定性量化",
    titleEn: "Conformal Prediction & Uncertainty Quantification",
    triggers: [
      "共形预测",
      "不确定性量化",
      "高维统计",
      "贝叶斯推断",
      "mcmc",
      "conformal prediction",
      "bayesian inference",
      "uncertainty quantification",
    ],
    booleanQuery: '("conformal prediction" OR "high-dimensional statistics" OR "uncertainty quantification")',
    coreClause: '("conformal prediction" OR "uncertainty quantification")',
    recommendedPoolId: "math-prob-stats",
    tipZh: "近年统计与机器学习交叉大热方向，推荐放在概率论与数理统计顶刊池观察。",
    tipEn: "Tracks distribution-free uncertainty quantification across stats and ML.",
  },
  {
    id: "math-algebra-number",
    realmRoman: "I",
    domainId: "math_formal",
    titleZh: "代数几何、数论与朗兰兹纲领",
    titleEn: "Algebraic Geometry, Number Theory & Langlands",
    triggers: [
      "代数几何",
      "数论",
      "朗兰兹",
      "拓扑学",
      "范畴论",
      "algebraic geometry",
      "number theory",
      "langlands",
      "category theory",
    ],
    booleanQuery: '("algebraic geometry" OR "number theory" OR "Langlands program" OR "category theory")',
    coreClause: '("algebraic geometry" OR "number theory")',
    recommendedPoolId: "math-pure-alg",
    tipZh: "基础数学核心方向，建议搭配基础数学顶刊池并开启 10–50 年长周期回溯。",
    tipEn: "Best explored inside Pure Math & Algebraic Geometry flagships over longer horizons.",
  },

  // ==================== II · Computing, AI & Systems ====================
  {
    id: "ai-macro-llm",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "大语言模型与基础模型全景 (LLM)",
    titleEn: "Large Language Models & Foundation Models",
    triggers: [
      "大模型",
      "大语言模型",
      "基座模型",
      "基础模型",
      "chatgpt",
      "gpt",
      "llm",
      "large language model",
      "foundation model",
      "人工智能",
    ],
    booleanQuery: '("large language model" OR LLM OR "foundation model")',
    coreClause: '("large language model" OR LLM)',
    recommendedPoolId: "ccf-a",
    tipZh: "由于宽泛检索会包含全领域综述，推荐直接切入推理、智能体、幻觉或省显存加速等高成长子赛道。",
    tipEn: "Expands LLM acronym with full phrase; click a sub-track below to isolate fast-rising frontiers.",
    subVariants: [
      {
        labelZh: "慢思考与推理 RL",
        labelEn: "Reasoning & RL",
        query: '("chain-of-thought" OR "test-time compute" OR "reasoning model" OR RLHF)',
        poolId: "ai-core",
        packId: "llm-reasoning-rl",
      },
      {
        labelZh: "自主智能体 Agent",
        labelEn: "AI Agents",
        query: '("LLM agent" OR "autonomous agent" OR "multi-agent" OR "tool use")',
        poolId: "ccf-a",
        excludeTerms: ["chemical agent", "contrast agent"],
        packId: "ai-agents",
      },
      {
        labelZh: "幻觉与事实性",
        labelEn: "Hallucination",
        query: '(("hallucination" OR "factual consistency") AND ("large language model" OR LLM))',
        poolId: "nlp-ir-web",
        excludeTerms: ["schizophrenia", "auditory hallucination"],
      },
      {
        labelZh: "推理引擎与降本",
        labelEn: "Serving & KV Cache",
        query: '("KV cache" OR "speculative decoding" OR PagedAttention OR "LLM serving")',
        poolId: "sys-sec-db",
        packId: "llm-serving-sys",
      },
    ],
  },
  {
    id: "ai-reasoning-rl",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "大模型推理、思维链与强化微调 (CoT / RLHF)",
    titleEn: "Test-Time Compute, CoT & Reasoning RL",
    triggers: [
      "推理大模型",
      "大模型推理",
      "慢思考",
      "思维链",
      "深度思考",
      "强化微调",
      "推理时计算",
      "rlhf",
      "dpo",
      "grpo",
      "cot",
      "chain of thought",
      "chain-of-thought",
      "test-time compute",
      "reasoning model",
      "deepseek",
      "o1",
    ],
    booleanQuery: '("chain-of-thought" OR "test-time compute" OR "reasoning model" OR RLHF OR "direct preference optimization")',
    coreClause: '("chain-of-thought" OR "test-time compute" OR RLHF)',
    recommendedPoolId: "ai-core",
    packId: "llm-reasoning-rl",
    overlayMethodId: "reinforcement-learning",
    tipZh: "聚合思维链 CoT、测试时算力扩展及 RLHF/DPO 对齐，直接路由 AI 核心顶会与 arXiv。",
    tipEn: "Unifies CoT, test-time scaling, and RL alignment inside AI Core Venues + arXiv.",
  },
  {
    id: "ai-hallucination",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "大模型幻觉、事实性校验与胡说抑制",
    titleEn: "LLM Hallucination Mitigation & Factual Grounding",
    triggers: [
      "大模型幻觉",
      "ai幻觉",
      "模型幻觉",
      "幻觉",
      "ai胡说",
      "ai胡说八道",
      "胡说八道",
      "一本正经胡说",
      "ai造假",
      "事实性",
      "hallucination",
      "hallucinations",
      "llm hallucination",
      "factual consistency",
      "ai making things up",
    ],
    booleanQuery: '(("hallucination" OR "factual consistency" OR "faithfulness") AND ("large language model" OR LLM OR "foundation model"))',
    coreClause: '("hallucination" AND ("large language model" OR LLM))',
    recommendedPoolId: "nlp-ir-web",
    excludeTerms: ["schizophrenia", "auditory hallucination", "psychosis", "visual hallucination"],
    tipZh: "关键消歧：单搜 hallucination 会混入精神医学幻觉论文，已自动限定与大模型共现并排除医学噪词！",
    tipEn: "Critical disambiguation: scopes hallucination to LLMs and excludes clinical/psychiatric papers.",
    subVariants: [
      {
        labelZh: "RAG 溯源抑制幻觉",
        labelEn: "RAG Grounding",
        query: '(("hallucination" OR "faithfulness") AND ("retrieval-augmented" OR RAG))',
        poolId: "nlp-ir-web",
      },
      {
        labelZh: "多模态视觉幻觉 (VLM)",
        labelEn: "Multimodal Hallucination",
        query: '("object hallucination" OR ("hallucination" AND "vision-language"))',
        poolId: "cv-cg-mm",
      },
    ],
  },
  {
    id: "ai-agents",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "自主智能体、AI员工与工具调用 (AI Agents)",
    titleEn: "Autonomous AI Agents & Tool-Use Orchestration",
    triggers: [
      "智能体",
      "多智能体",
      "ai智能体",
      "ai员工",
      "数字员工",
      "自动操作电脑",
      "工具调用",
      "agent",
      "ai agent",
      "llm agent",
      "multi-agent",
      "agentic",
      "tool use",
      "computer use",
    ],
    booleanQuery: '("LLM agent" OR "autonomous agent" OR "multi-agent" OR "tool use" OR "agentic workflow")',
    coreClause: '("LLM agent" OR "multi-agent" OR agentic)',
    recommendedPoolId: "ccf-a",
    excludeTerms: ["chemical agent", "contrast agent", "antimicrobial agent", "infectious agent"],
    packId: "ai-agents",
    overlayMethodId: "llm-foundation",
    tipZh: "已排除医学/化学试剂 (chemical/contrast agent) 干扰，只保留计算机自主智能体论文。",
    tipEn: "Filters out chemical/medical agents while capturing LLM, GUI, and multi-agent systems.",
  },
  {
    id: "ai-moe",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "混合专家模型与稀疏激活架构 (MoE)",
    titleEn: "Mixture-of-Experts (MoE) & Sparse Routing",
    triggers: [
      "混合专家",
      "稀疏专家",
      "专家模型",
      "moe",
      "mixture of experts",
      "mixture-of-experts",
      "sparse moe",
    ],
    booleanQuery: '("mixture of experts" OR "mixture-of-experts" OR "sparse MoE")',
    coreClause: '("mixture of experts" OR "sparse MoE")',
    recommendedPoolId: "ai-core",
    excludeTerms: ["ministry of education", "margin of exposure"],
    tipZh: "已自动展开完整英文词组并排除教育部 (Ministry of Education) 等 MoE 同缩写噪声。",
    tipEn: "Expands MoE to full phrase and excludes non-AI acronyms like Ministry of Education.",
  },
  {
    id: "ai-rag-memory",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "检索增强生成、知识库问答与智能体记忆 (RAG)",
    titleEn: "GraphRAG, Long-Context Retrieval & Agent Memory",
    triggers: [
      "检索增强生成",
      "检索增强",
      "知识库问答",
      "企业知识库",
      "图谱问答",
      "长上下文",
      "长期记忆",
      "rag",
      "graphrag",
      "retrieval-augmented",
      "agent memory",
      "long-context",
    ],
    booleanQuery: '("retrieval-augmented generation" OR GraphRAG OR "agent memory" OR "hybrid retrieval")',
    coreClause: '("retrieval-augmented" OR GraphRAG)',
    recommendedPoolId: "nlp-ir-web",
    excludeTerms: ["rag-1", "recombination activating gene"],
    packId: "rag-graph-data",
    tipZh: "排除生物学 RAG-1 基因同名干扰，精准锁定检索增强、GraphRAG 与 Agent 记忆。",
    tipEn: "Excludes biological RAG-1 gene noise and focuses on RAG, GraphRAG, and long-context memory.",
  },
  {
    id: "ai-embodied-vla",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "具身智能、人形机器人与 VLA 动作策略",
    titleEn: "Embodied Intelligence & Vision-Language-Action (VLA)",
    triggers: [
      "具身智能",
      "人形机器人",
      "机器保姆",
      "家务机器人",
      "机器人大模型",
      "灵巧手",
      "视觉语言动作",
      "vla",
      "embodied ai",
      "embodied intelligence",
      "humanoid robot",
      "vision-language-action",
      "dexterous manipulation",
      "机器人",
    ],
    booleanQuery: '("embodied AI" OR "vision-language-action" OR "robotic manipulation" OR "humanoid robot")',
    coreClause: '("embodied AI" OR "vision-language-action" OR "humanoid robot")',
    recommendedPoolId: "ai-core",
    packId: "embodied-vla",
    tipZh: "涵盖视觉-语言-动作大模型 (VLA)、双足/人形控制与灵巧手操作，AI 与机器人交叉风口。",
    tipEn: "Combines VLA foundation models, humanoid locomotion, and dexterous manipulation.",
  },
  {
    id: "ai-3dgs-video",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "3D高斯泼溅、AI视频生成与世界模型",
    titleEn: "3D Gaussian Splatting & World Video Generation",
    triggers: [
      "高斯泼溅",
      "3d高斯",
      "世界模型",
      "ai生视频",
      "文生视频",
      "图生视频",
      "视频生成",
      "sora",
      "3dgs",
      "gaussian splatting",
      "world model",
      "video generation",
      "neural radiance field",
      "nerf",
    ],
    booleanQuery: '("Gaussian splatting" OR "world model" OR "video generation" OR "video diffusion")',
    coreClause: '("Gaussian splatting" OR "world model" OR "video generation")',
    recommendedPoolId: "cv-cg-mm",
    packId: "3d-gaussian-video",
    tipZh: "视觉与多媒体顶会池观察最精准，一次打通 3DGS、扩散视频生成与物理世界模拟器。",
    tipEn: "Tracks 3DGS, diffusion video transformers, and world simulators in CV/Graphics flagships.",
  },
  {
    id: "ai-diffusion-art",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "扩散生成模型、流匹配与 AI 图像生成",
    titleEn: "Diffusion Models, Flow Matching & Text-to-Image",
    triggers: [
      "扩散模型",
      "流匹配",
      "文生图",
      "ai画画",
      "ai绘画",
      "ai作图",
      "stable diffusion",
      "diffusion",
      "diffusion model",
      "flow matching",
      "text-to-image",
      "generative image",
    ],
    booleanQuery: '("diffusion model" OR "flow matching" OR "text-to-image" OR "latent diffusion")',
    coreClause: '("diffusion model" OR "flow matching")',
    recommendedPoolId: "cv-cg-mm",
    excludeTerms: ["heat diffusion", "molecular diffusion", "reaction-diffusion", "thermal diffusion"],
    tipZh: "已排除物理/化学“热扩散、分子扩散”论文，仅统计生成式扩散与 Flow Matching。",
    tipEn: "Excludes physical heat/molecular diffusion to isolate generative modeling.",
  },
  {
    id: "ai-e2e-driving",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "端到端自动驾驶与 BEV 感知规划",
    titleEn: "End-to-End Autonomous Driving & BEV Planning",
    triggers: [
      "自动驾驶",
      "无人驾驶",
      "智能驾驶",
      "智驾",
      "端到端智驾",
      "端到端自动驾驶",
      "occupancy network",
      "autonomous driving",
      "self-driving",
      "bev",
      "bird's eye view",
    ],
    booleanQuery: '("end-to-end autonomous driving" OR "autonomous driving" OR "occupancy network")',
    coreClause: '("autonomous driving" OR "self-driving")',
    recommendedPoolId: "cv-cg-mm",
    packId: "e2e-autonomous-driving",
    tipZh: "同步追踪端到端规划、BEV 与占用网络，覆盖视觉顶会与工程前沿。",
    tipEn: "Captures vision-based E2E planning, BEV perception, and occupancy networks.",
  },
  {
    id: "ai-serving-sys",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "大模型推理加速、KV Cache 与省显存部署",
    titleEn: "LLM Serving Systems, KV Cache & Speculative Decoding",
    triggers: [
      "大模型加速",
      "推理加速",
      "省显存",
      "显存优化",
      "大模型量化",
      "大模型部署",
      "投机解码",
      "kv cache",
      "flashattention",
      "pagedattention",
      "speculative decoding",
      "vllm",
      "llm serving",
      "model quantization",
    ],
    booleanQuery: '("KV cache" OR "speculative decoding" OR "FlashAttention" OR "LLM serving" OR "LLM quantization")',
    coreClause: '("KV cache" OR "speculative decoding" OR "LLM serving")',
    recommendedPoolId: "sys-sec-db",
    packId: "llm-serving-sys",
    tipZh: "定位到系统/体系结构顶会池（OSDI/SOSP/ASPLOS/ISCA）最能看清推理系统真走势。",
    tipEn: "Routes into Systems & Architecture flagships to track KV cache, quantization, and serving kernels.",
  },
  {
    id: "ai-safety-jailbreak",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "大模型安全、越狱攻防与提示词注入",
    titleEn: "LLM Security, Jailbreak Defense & Red-Teaming",
    triggers: [
      "大模型安全",
      "大模型越狱",
      "越狱攻击",
      "提示词注入",
      "ai安全",
      "红队测试",
      "ai对齐",
      "水印",
      "jailbreak",
      "prompt injection",
      "red teaming",
      "llm safety",
      "ai alignment",
      "machine unlearning",
    ],
    booleanQuery: '(("jailbreak" OR "prompt injection" OR "red teaming" OR "machine unlearning") AND ("language model" OR LLM))',
    coreClause: '("jailbreak" OR "prompt injection" OR "machine unlearning")',
    recommendedPoolId: "ccf-a",
    packId: "llm-security-safety",
    tipZh: "整合提示词注入、越狱防御与机器遗忘，避开普通网络安全或监狱词汇。",
    tipEn: "Scopes jailbreak, prompt injection, and unlearning to LLMs across AI and security venues.",
  },
  {
    id: "ai-deepfake",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "深度伪造、AI换脸与语音鉴伪",
    titleEn: "Deepfake Detection & Synthetic Media Forensics",
    triggers: [
      "深度伪造",
      "ai换脸",
      "ai合成鉴伪",
      "伪造检测",
      "语音克隆",
      "deepfake",
      "face forgery",
      "audio spoofing",
      "ai-generated image detection",
    ],
    booleanQuery: '(deepfake OR "face forgery detection" OR "AI-generated image detection" OR "audio spoofing")',
    coreClause: '(deepfake OR "face forgery detection")',
    recommendedPoolId: "sys-sec-db",
    tipZh: "同时覆盖换脸、语音合成欺骗检测与 AIGC 鉴伪，推荐系统与安全顶会池。",
    tipEn: "Tracks video, audio spoofing, and AIGC forensic detection across security & multimedia.",
  },
  {
    id: "ai-code-se",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "AI自动编程、代码大模型与智能修 Bug",
    titleEn: "Code LLMs, Automated Program Repair & SE Agents",
    triggers: [
      "ai写代码",
      "ai编程",
      "代码大模型",
      "自动修bug",
      "软件工程大模型",
      "code generation",
      "code llm",
      "automated program repair",
      "swe-bench",
    ],
    booleanQuery: '("code generation" OR "code LLM" OR "automated program repair" OR "SWE-bench")',
    coreClause: '("code LLM" OR "program repair" OR "code generation")',
    recommendedPoolId: "cs-se-hci-theory",
    tipZh: "精准路由软件工程/编程语言顶会池（ICSE/FSE/ASE/PLDI），直观观测 AI 编程渗透度。",
    tipEn: "Analyzes Code LLMs and automated repair inside SE & PL flagship venues.",
  },
  {
    id: "cs-privacy-zkp",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "零知识证明、同态加密与隐私计算",
    titleEn: "Zero-Knowledge Proofs, FHE & Privacy Computing",
    triggers: [
      "零知识证明",
      "同态加密",
      "隐私计算",
      "联邦学习",
      "差分隐私",
      "多方安全计算",
      "zkp",
      "zero-knowledge",
      "homomorphic encryption",
      "federated learning",
      "differential privacy",
    ],
    booleanQuery: '("zero-knowledge proof" OR "homomorphic encryption" OR "differential privacy" OR "federated learning")',
    coreClause: '("zero-knowledge" OR "federated learning" OR "differential privacy")',
    recommendedPoolId: "sys-sec-db",
    tipZh: "涵盖密码安全与隐私机器学习四大核心支柱，建议对比 CCF 安全顶会与 arXiv。",
    tipEn: "Brings together ZKP, FHE, differential privacy, and federated learning in Security/Sys venues.",
  },
  {
    id: "cs-multimodal-vlm",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "多模态大模型与视觉语言模型 (VLM)",
    titleEn: "Multimodal Large Language Models & Vision-Language (VLM)",
    triggers: [
      "多模态",
      "多模态大模型",
      "视觉语言模型",
      "看图说话",
      "vlm",
      "mllm",
      "vision-language model",
      "multimodal large language model",
    ],
    booleanQuery: '("vision-language model" OR "multimodal large language model" OR MLLM OR VLM)',
    coreClause: '("vision-language model" OR "multimodal large language model")',
    recommendedPoolId: "cv-cg-mm",
    tipZh: "联合检索全称与简称 MLLM/VLM，追踪视觉顶会核心多模态浪潮。",
    tipEn: "Unifies VLM and MLLM terminology inside Vision & Multimedia venues.",
  },
  {
    id: "cs-gnn-geometric",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "图神经网络与几何深度学习",
    titleEn: "Graph Neural Networks & Geometric Deep Learning",
    triggers: [
      "图神经网络",
      "图学习",
      "几何深度学习",
      "gnn",
      "graph neural network",
      "graph transformer",
      "geometric deep learning",
    ],
    booleanQuery: '("graph neural network" OR "graph transformer" OR "geometric deep learning")',
    coreClause: '("graph neural network" OR "geometric deep learning")',
    recommendedPoolId: "ai-core",
    tipZh: "串联 GNN 与 Graph Transformer，支持和药物发现/材料预测方法叠加查看。",
    tipEn: "Tracks GNNs and geometric deep learning across AI Core and AI4Science.",
  },

  // ==================== III · Physical, Chemical & Earth Sciences ====================
  {
    id: "phys-room-supercond",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "室温/常温超导与高温超导材料",
    titleEn: "Room-Temperature & High-Tc Superconductivity",
    triggers: [
      "常温超导",
      "室温超导",
      "超导",
      "超导体",
      "高温超导",
      "氢化物超导",
      "lk-99",
      "superconductor",
      "superconductivity",
      "room-temperature superconductor",
      "room-temp superconductor",
      "high-tc superconductor",
    ],
    booleanQuery: '("room-temperature superconductor" OR "room-temperature superconductivity" OR "hydride superconductor" OR "high-Tc superconductor")',
    coreClause: '(superconductor OR superconductivity)',
    recommendedPoolId: "phys-astro-flagship",
    tipZh: "覆盖室温超导、高压氢化物与铜/铁/镍基高温超导，定位物理旗舰池可看出实锤期热潮。",
    tipEn: "Combines room-Tc, hydride, and high-Tc superconductivity inside Physics flagships.",
  },
  {
    id: "phys-quantum-qec",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "容错量子纠错与逻辑量子比特",
    titleEn: "Fault-Tolerant Quantum Error Correction & Logical Qubits",
    triggers: [
      "量子",
      "量子计算",
      "量子计算机",
      "量子纠错",
      "逻辑量子比特",
      "量子霸权",
      "quantum computing",
      "quantum error correction",
      "logical qubit",
      "qldpc",
    ],
    booleanQuery: '("quantum error correction" OR "logical qubit" OR "fault-tolerant quantum" OR qLDPC)',
    coreClause: '("quantum error correction" OR "quantum computing")',
    recommendedPoolId: "phys-astro-flagship",
    packId: "quantum-error-computing",
    tipZh: "聚焦真正决定算力落地的量子纠错/逻辑比特赛道（避开泛量子化学干扰）。",
    tipEn: "Focuses on fault-tolerant QEC and logical qubits rather than broad quantum chemistry.",
  },
  {
    id: "phys-altermagnetism",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "交错磁性、莫尔平带与拓扑量子物态",
    titleEn: "Altermagnetism, Moire Flat Bands & Topological Matter",
    triggers: [
      "交错磁",
      "交错磁性",
      "莫尔超晶格",
      "转角石墨烯",
      "拓扑材料",
      "altermagnetism",
      "altermagnet",
      "moire",
      "flat band",
    ],
    booleanQuery: '(altermagnetism OR altermagnet OR "moire superlattice" OR "magic-angle graphene")',
    coreClause: '(altermagnetism OR "moire superlattice")',
    recommendedPoolId: "phys-astro-flagship",
    packId: "phys-altermagnetism",
    tipZh: "凝聚态物理近年爆发最猛的前沿物态，适合在 PRL/Nature Physics 等旗舰池追踪。",
    tipEn: "Captures altermagnetism and moire quantum matter inside Physics flagships.",
  },
  {
    id: "phys-fusion",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "可控核聚变、人造太阳与磁约束等离子体",
    titleEn: "Nuclear Fusion, Tokamak & Inertial Confinement",
    triggers: [
      "核聚变",
      "可控核聚变",
      "人造太阳",
      "托卡马克",
      "nuclear fusion",
      "tokamak",
      "stellarator",
      "inertial confinement fusion",
    ],
    booleanQuery: '("nuclear fusion" OR "magnetic confinement fusion" OR tokamak OR stellarator)',
    coreClause: '("nuclear fusion" OR tokamak)',
    recommendedPoolId: "phys-astro-flagship",
    excludeTerms: ["cold fusion", "sensor fusion", "image fusion", "membrane fusion"],
    tipZh: "关键消歧：已排除“传感器融合、图像融合、细胞膜融合”等高频歧义论文。",
    tipEn: "Excludes sensor/image/membrane fusion noise to isolate fusion energy physics.",
  },
  {
    id: "phys-chem-catalysis",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "电催化碳中和、人工光合作用与单原子催化",
    titleEn: "Electrocatalysis CO2RR, Single-Atom Catalysis & Green H2",
    triggers: [
      "人工光合作用",
      "单原子催化",
      "二氧化碳还原",
      "电催化",
      "绿氢",
      "电解水制氢",
      "single-atom catalyst",
      "co2 reduction",
      "electrocatalysis",
      "artificial photosynthesis",
    ],
    booleanQuery: '("single-atom catalyst" OR "CO2 reduction" OR electrocatalysis OR "water splitting")',
    coreClause: '(electrocatalysis OR "single-atom catalyst" OR "CO2 reduction")',
    recommendedPoolId: "phys-mat-chem",
    tipZh: "适配化学/催化旗舰池 (JACS/Angewandte)，一键打通双碳催化主流方向。",
    tipEn: "Grouped across JACS & Angewandte catalysis flagships.",
  },
  {
    id: "phys-climate-dac",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "气候临界点、极端热浪与直接空气碳捕集",
    titleEn: "Climate Tipping Points & Direct Air Capture",
    triggers: [
      "气候",
      "气候变化",
      "全球变暖",
      "气候临界点",
      "极端天气",
      "碳捕集",
      "碳中和",
      "climate change",
      "climate tipping",
      "direct air capture",
      "heatwave",
    ],
    booleanQuery: '("climate tipping" OR "direct air capture" OR "extreme heat" OR "carbon removal")',
    coreClause: '("climate change" OR "climate tipping" OR "carbon removal")',
    recommendedPoolId: "earth-climate-flagship",
    packId: "earth-climate-tipping",
    tipZh: "聚焦高影响气候临界点、碳移除与极端热浪归因研究。",
    tipEn: "Focuses on high-signal tipping elements, extreme heat attribution, and DAC.",
  },
  {
    id: "phys-microplastics",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "微塑料、纳米塑料与体内富集毒性",
    titleEn: "Microplastics, Nanoplastics & Human Exposure",
    triggers: [
      "微塑料",
      "纳米塑料",
      "体内微塑料",
      "塑料微粒",
      "microplastic",
      "microplastics",
      "nanoplastics",
    ],
    booleanQuery: '(microplastic OR microplastics OR nanoplastic OR nanoplastics)',
    coreClause: '(microplastics OR nanoplastics)',
    recommendedPoolId: "earth-climate-flagship",
    tipZh: "涵盖环境监测与人体血液/器官微塑料富集跨学科浪潮。",
    tipEn: "Captures both environmental microplastics and human bioaccumulation.",
  },
  {
    id: "phys-pfas",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "永久化学品 PFAS 全氟化合物与环境治理",
    titleEn: "PFAS Forever Chemicals & Remediation",
    triggers: [
      "永久化学品",
      "全氟化合物",
      "含氟表面活性剂",
      "forever chemicals",
      "pfas",
      "perfluoroalkyl",
    ],
    booleanQuery: '(PFAS OR "forever chemicals" OR perfluoroalkyl OR polyfluoroalkyl)',
    coreClause: '(PFAS OR "forever chemicals")',
    recommendedPoolId: "earth-climate-flagship",
    tipZh: "环境健康与化学顶刊近年关注极高的“永久化学品”污染治理议题。",
    tipEn: "Resolves forever chemicals to PFAS/polyfluoroalkyl literature.",
  },

  // ==================== IV · Engineering, Materials & Energy ====================
  {
    id: "eng-chiplet-euv",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "芯片卡脖子核心：芯粒 Chiplet、3D封装与 CFET",
    titleEn: "Chiplets, 3D Heterogeneous Integration, CFET & EUV",
    triggers: [
      "芯片",
      "芯片卡脖子",
      "卡脖子芯片",
      "国产芯片",
      "先进封装",
      "光刻机",
      "光刻",
      "芯粒",
      "半导体",
      "chiplet",
      "3d ic",
      "cfet",
      "gate-all-around",
      "euv lithography",
    ],
    booleanQuery: '(chiplet OR "3D integration" OR CFET OR "gate-all-around" OR "EUV lithography")',
    coreClause: '(chiplet OR "EUV lithography" OR semiconductor)',
    recommendedPoolId: "eng-mfg-ic-flagship",
    packId: "eng-chiplet-3dic",
    tipZh: "将泛称“芯片/光刻机”精准转为后摩尔时代半导体顶会与器件顶刊核心术语。",
    tipEn: "Maps semiconductor breakthroughs onto chiplets, 3D packaging, CFET, and EUV.",
  },
  {
    id: "eng-compute-in-memory",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "存算一体、类脑芯片与硅光互连",
    titleEn: "Compute-in-Memory, Neuromorphic & Silicon Photonics",
    triggers: [
      "存算一体",
      "类脑芯片",
      "神经形态计算",
      "忆阻器",
      "硅光芯片",
      "compute-in-memory",
      "in-memory computing",
      "neuromorphic",
      "memristor",
      "silicon photonics",
    ],
    booleanQuery: '("compute-in-memory" OR "in-memory computing" OR neuromorphic OR memristor OR "silicon photonics")',
    coreClause: '("in-memory computing" OR neuromorphic OR "silicon photonics")',
    recommendedPoolId: "eng-mfg-ic-flagship",
    tipZh: "聚焦打破“存储墙”的新型计算架构与光互连前沿。",
    tipEn: "Tracks compute-in-memory, memristors, and optical interconnects.",
  },
  {
    id: "eng-perovskite-battery",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "固态电池、钙钛矿光伏与新能源储能",
    titleEn: "Solid-State Batteries & Perovskite Tandem Photovoltaics",
    triggers: [
      "电池",
      "新能源电池",
      "固态电池",
      "全固态电池",
      "钠离子电池",
      "钙钛矿",
      "钙钛矿电池",
      "钙钛矿太阳能电池",
      "锂枝晶",
      "solid-state battery",
      "solid state battery",
      "perovskite",
      "perovskite solar",
    ],
    booleanQuery: '("solid-state battery" OR "solid electrolyte" OR "perovskite solar" OR "perovskite tandem")',
    coreClause: '("solid-state battery" OR "perovskite solar")',
    recommendedPoolId: "eng-energy-civil",
    packId: "perovskite-solid-battery",
    tipZh: "清洁能源与储能顶刊池最热门的两条新能源路线，可点击细分角度单独查看。",
    tipEn: "Tracks next-gen solid-state batteries and perovskite tandem solar cells.",
    subVariants: [
      {
        labelZh: "只看全固态电池",
        labelEn: "Solid-State Batteries",
        query: '("solid-state battery" OR "solid electrolyte" OR "lithium dendrite")',
        poolId: "eng-energy-civil",
      },
      {
        labelZh: "只看钙钛矿光伏",
        labelEn: "Perovskite Photovoltaics",
        query: '("perovskite solar cell" OR "perovskite-silicon tandem")',
        poolId: "eng-energy-civil",
      },
    ],
  },
  {
    id: "eng-sponge-city",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "海绵城市、城市内涝防治与低影响开发",
    titleEn: "Sponge City & Urban Stormwater Resilience",
    triggers: [
      "海绵城市",
      "城市内涝",
      "内涝治理",
      "雨洪管理",
      "sponge city",
      "urban flooding",
      "stormwater management",
      "low-impact development",
    ],
    booleanQuery: '("sponge city" OR "urban stormwater" OR "urban flood resilience" OR "low-impact development")',
    coreClause: '("sponge city" OR "urban flooding")',
    recommendedPoolId: "eng-energy-civil",
    tipZh: "涵盖“海绵城市”及国际对应词 Low-Impact Development / Urban Stormwater。",
    tipEn: "Combines Sponge City with international stormwater & urban flood terms.",
  },
  {
    id: "eng-soft-robotics",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "软体机器人、外骨骼与低空无人机",
    titleEn: "Soft Robotics, Exoskeletons & Autonomous Drones",
    triggers: [
      "软体机器人",
      "外骨骼",
      "四足机器人",
      "机器狗",
      "无人机",
      "低空经济",
      "soft robot",
      "exoskeleton",
      "quadruped robot",
      "autonomous drone",
    ],
    booleanQuery: '("soft robotics" OR exoskeleton OR "quadruped robot" OR "autonomous UAV")',
    coreClause: '("soft robotics" OR exoskeleton OR "autonomous UAV")',
    recommendedPoolId: "eng-robotics-control",
    tipZh: "定位在机器人、控制与航空顶刊池，避开泛机械结构无关噪声。",
    tipEn: "Tracks physical robotics platforms in Robotics, Control & Aerospace flagships.",
  },
  {
    id: "eng-metamaterials-hea",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "超材料、高熵合金与金属增材制造",
    titleEn: "Metamaterials, High-Entropy Alloys & Additive Mfg",
    triggers: [
      "超材料",
      "高熵合金",
      "3d打印",
      "增材制造",
      "metamaterial",
      "high-entropy alloy",
      "additive manufacturing",
    ],
    booleanQuery: '(metamaterial OR "high-entropy alloy" OR "additive manufacturing")',
    coreClause: '(metamaterial OR "high-entropy alloy")',
    recommendedPoolId: "eng-materials-flagship",
    tipZh: "材料与先进制造顶刊三大代表性前沿方向。",
    tipEn: "Highlights structural/functional metamaterials, HEAs, and additive manufacturing.",
  },

  // ==================== V · Life Sciences, Agriculture & Ecology ====================
  {
    id: "life-protein-design",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "AI 蛋白质设计、结构预测与酶工程",
    titleEn: "De Novo Protein Design & Structure Prediction",
    triggers: [
      "蛋白质设计",
      "ai制药",
      "蛋白结构预测",
      "ai蛋白质",
      "alphafold",
      "protein design",
      "protein structure prediction",
      "rfdiffusion",
      "ai drug discovery",
    ],
    booleanQuery: '("protein design" OR AlphaFold OR RFdiffusion OR "inverse folding")',
    coreClause: '("protein design" OR AlphaFold)',
    recommendedPoolId: "life-mol-cell-gen",
    packId: "ai4science-protein",
    tipZh: "2024 诺贝尔化学奖同款浪潮：AI 制药与蛋白质从头设计，交叉 bioRxiv 抢跑显著。",
    tipEn: "Captures AlphaFold, RFdiffusion, and AI-driven protein & enzyme engineering.",
  },
  {
    id: "life-crispr",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "CRISPR 基因编辑、碱基编辑与先导编辑",
    titleEn: "CRISPR, Base Editing & Prime Editing Gene Therapies",
    triggers: [
      "基因编辑",
      "基因剪刀",
      "基因治疗",
      "基因",
      "基因敲除",
      "crispr",
      "gene editing",
      "base editing",
      "prime editing",
    ],
    booleanQuery: '(CRISPR OR "gene editing" OR "base editing" OR "prime editing")',
    coreClause: '(CRISPR OR "gene editing")',
    recommendedPoolId: "life-mol-cell-gen",
    packId: "life-gene-editing",
    tipZh: "覆盖第一代 CRISPR-Cas9 至新一代先导/碱基编辑体内疗法。",
    tipEn: "Traces CRISPR evolution into in-vivo base and prime editing.",
  },
  {
    id: "life-spatial-singlecell",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "空间转录组与单细胞基础模型图谱",
    titleEn: "Spatial Transcriptomics & Single-Cell Foundation Atlas",
    triggers: [
      "空间转录组",
      "单细胞",
      "单细胞测序",
      "空间组学",
      "虚拟细胞",
      "spatial transcriptomics",
      "single-cell",
      "scrna-seq",
      "virtual cell",
    ],
    booleanQuery: '("spatial transcriptomics" OR "single-cell RNA" OR "virtual cell" OR "spatial proteomics")',
    coreClause: '("spatial transcriptomics" OR "single-cell")',
    recommendedPoolId: "life-mol-cell-gen",
    packId: "spatial-single-cell",
    tipZh: "精准追踪单细胞与空间多组学标准化演进及虚拟细胞基础模型。",
    tipEn: "Tracks spatial multi-omics and perturbation-aware single-cell foundation models.",
  },
  {
    id: "life-longevity-senolytics",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "抗衰老、长寿机制、清除衰老细胞与表观遗传时钟",
    titleEn: "Cellular Senescence, Senolytics & Longevity Reprogramming",
    triggers: [
      "抗衰老",
      "抗衰",
      "长寿药",
      "逆转衰老",
      "长生不老",
      "长寿",
      "细胞衰老",
      "表观遗传时钟",
      "anti-aging",
      "anti aging",
      "senolytics",
      "cellular senescence",
      "epigenetic clock",
      "longevity",
    ],
    booleanQuery: '("cellular senescence" OR senolytics OR "epigenetic clock" OR "partial reprogramming")',
    coreClause: '("cellular senescence" OR senolytics OR "epigenetic clock")',
    recommendedPoolId: "life-mol-cell-gen",
    excludeTerms: ["anti-aging concrete", "asphalt aging", "battery aging"],
    tipZh: "已排除建材/电池“材料老化”干扰，将大众说的“抗衰老/长寿药”精准映射为生物医学学术词！",
    tipEn: "Maps anti-aging to senescence/senolytics/reprogramming and excludes battery/material aging.",
  },
  {
    id: "life-microbiome-gut",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "肠道菌群、人类微生物组与噬菌体疗法",
    titleEn: "Gut Microbiome & Phage Therapy",
    triggers: [
      "肠道菌群",
      "肠道微生物",
      "益生菌",
      "微生物组",
      "噬菌体",
      "gut microbiome",
      "gut microbiota",
      "microbiome",
      "phage therapy",
    ],
    booleanQuery: '("gut microbiome" OR "gut microbiota" OR "fecal microbiota" OR "phage therapy")',
    coreClause: '("gut microbiome" OR "gut microbiota")',
    recommendedPoolId: "life-micro-evo-eco",
    tipZh: "支持和“抑郁症/免疫治疗/大模型”等方向直接在框内空格拼接组合检索！",
    tipEn: "Works standalone or combined with clinical/neuro topics via boolean AND.",
  },
  {
    id: "life-crop-climate",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "气候韧性作物、粮食安全与智慧育种",
    titleEn: "Climate-Resilient Crops, Drought Tolerance & Food Security",
    triggers: [
      "粮食安全",
      "抗旱作物",
      "智慧育种",
      "转基因作物",
      "农业生物技术",
      "crop resilience",
      "drought tolerance",
      "food security",
      "genomic selection",
    ],
    booleanQuery: '(("drought tolerance" OR "crop resilience" OR "heat stress") AND (rice OR wheat OR maize OR crop))',
    coreClause: '("crop resilience" OR "drought tolerance")',
    recommendedPoolId: "agri-eco-flagship",
    packId: "agri-crop-resilience",
    tipZh: "定位在农林植物与土壤顶刊池，透视极端气候下的粮食安全科研风向。",
    tipEn: "Tracks genomics & stress resilience inside Agriculture & Ecology flagships.",
  },

  // ==================== VI · Medicine, Clinical Health & Neuroscience ====================
  {
    id: "med-glp1-obesity",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "GLP-1 减重代谢药物（司美格鲁肽 / 替尔泊肽）",
    titleEn: "GLP-1 Agonists (Semaglutide / Tirzepatide) & Cardiometabolic Trials",
    triggers: [
      "减肥神药",
      "打针减肥",
      "减肥针",
      "减肥药",
      "司美格鲁肽",
      "替尔泊肽",
      "减重药",
      "降糖减肥",
      "ozempic",
      "wegovy",
      "glp-1",
      "semaglutide",
      "tirzepatide",
      "weight loss drug",
      "obesity drug",
    ],
    booleanQuery: '("GLP-1 receptor agonist" OR semaglutide OR tirzepatide OR "anti-obesity medication")',
    coreClause: '(semaglutide OR tirzepatide OR "GLP-1")',
    recommendedPoolId: "med-clinical-general",
    tipZh: "把俗称“减肥神药/打针减肥”转为临床三期试验金标准关键词，路由 NEJM/Lancet/JAMA 临床顶刊池。",
    tipEn: "Translates colloquial weight-loss shot queries into Semaglutide/Tirzepatide/GLP-1 clinical trial terms.",
  },
  {
    id: "med-cancer-cart-adc",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "CAR-T 细胞疗法、ADC 药物与癌症免疫治疗",
    titleEn: "CAR-T Therapies, Antibody-Drug Conjugates & Cancer Immunotherapy",
    triggers: [
      "癌症",
      "肿瘤",
      "抗癌",
      "靶向药",
      "car-t",
      "cart",
      "adc",
      "抗体偶联",
      "免疫疗法",
      "肿瘤疫苗",
      "cancer immunotherapy",
      "car-t",
      "antibody-drug conjugate",
    ],
    booleanQuery: '("CAR-T" OR "antibody-drug conjugate" OR "cancer vaccine" OR "checkpoint blockade")',
    coreClause: '("CAR-T" OR "antibody-drug conjugate" OR "immunotherapy")',
    recommendedPoolId: "med-clinical-general",
    packId: "med-cell-therapy",
    tipZh: "聚拢临床肿瘤学三大突破路线，亦可切到免疫学/新药研发池对照预印本。",
    tipEn: "Tracks CAR-T, ADCs, and mRNA cancer vaccines across NEJM/Lancet/Nature Medicine.",
  },
  {
    id: "med-bci-neural",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "高通量脑机接口与神经语音解码 (BCI)",
    titleEn: "High-Bandwidth BCIs & Neural Speech Decoding",
    triggers: [
      "脑机接口",
      "脑机",
      "意念打字",
      "意念控制",
      "大脑芯片",
      "读取思维",
      "neuralink",
      "bci",
      "brain-computer interface",
      "brain computer interface",
      "brain chip",
      "neural decoding",
      "speech neuroprosthesis",
    ],
    booleanQuery: '("brain-computer interface" OR "neural decoding" OR "speech neuroprosthesis" OR "intracortical")',
    coreClause: '("brain-computer interface" OR "neural decoding")',
    recommendedPoolId: "med-neuro-flagship",
    packId: "bci-neural-decoding",
    tipZh: "同步捕获脑机接口、侵入式神经解码与语言神经假体前沿。",
    tipEn: "Unifies BCI, intracortical arrays, and real-time neural speech decoding.",
  },
  {
    id: "med-eeg-emotion",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "脑电情感计算、脑电识别与神经状态感知",
    titleEn: "EEG Emotion Recognition & Affective Neuro-Computing",
    triggers: [
      "脑电",
      "脑电情绪",
      "情感计算",
      "脑电信号",
      "eeg",
      "emotion recognition",
      "affective computing",
    ],
    booleanQuery: '(("emotion recognition" OR "affective computing") AND (EEG OR electroencephalogram))',
    coreClause: '(EEG AND "emotion recognition")',
    recommendedPoolId: "ccf-a",
    packId: "eeg-emotion",
    tipZh: "已内置 EEG + 情绪共现限定，推荐对照 CCF-A 与神经科学池观察。",
    tipEn: "Co-occurs EEG and emotion/affective signals.",
  },
  {
    id: "med-ai-imaging",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "医疗多模态大模型、AI看片子与数字病理",
    titleEn: "Clinical Multimodal Foundation Models & Radiology AI",
    triggers: [
      "医疗大模型",
      "医学大模型",
      "ai看片",
      "ai看片子",
      "数字病理",
      "医学影像",
      "医学影像ai",
      "电子病历",
      "medical foundation model",
      "digital pathology",
      "radiology ai",
      "clinical llm",
    ],
    booleanQuery: '("medical foundation model" OR "computational pathology" OR "clinical language model" OR "radiology AI")',
    coreClause: '("computational pathology" OR "medical foundation model")',
    recommendedPoolId: "med-clinical-general",
    packId: "med-foundation-imaging",
    tipZh: "连接病理切片基础模型、临床影像与大模型诊疗试验。",
    tipEn: "Bridges pathology foundation models, radiology AI, and clinical trials.",
  },
  {
    id: "med-neurodegen",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "阿尔茨海默病、渐冻症与神经退行性疾病",
    titleEn: "Alzheimer's, ALS & Neurodegenerative Therapeutics",
    triggers: [
      "老年痴呆",
      "阿尔茨海默",
      "帕金森",
      "渐冻症",
      "运动神经元病",
      "大脑退化",
      "alzheimer",
      "parkinson",
      "als",
      "amyotrophic lateral sclerosis",
      "neurodegeneration",
    ],
    booleanQuery: '("Alzheimer\'s disease" OR "amyotrophic lateral sclerosis" OR "Parkinson\'s disease" OR tauopathy)',
    coreClause: '("Alzheimer\'s disease" OR neurodegeneration OR "Parkinson\'s disease")',
    recommendedPoolId: "med-neuro-flagship",
    tipZh: "把大众俗称“老年痴呆/渐冻症”精确转为标准医学词，避免 ALS 缩写误命中激光雷达。",
    tipEn: "Avoids ALS acronym collisions (e.g., airborne laser scanning) by using full disease names.",
  },
  {
    id: "med-depression-mental",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "抑郁症、焦虑障碍与快速抗抑郁机理",
    titleEn: "Depression, Anxiety Disorders & Rapid Antidepressants",
    triggers: [
      "抑郁",
      "抑郁症",
      "焦虑",
      "焦虑症",
      "心理健康",
      "精神疾病",
      "depression",
      "major depressive disorder",
      "anxiety disorder",
      "antidepressant",
    ],
    booleanQuery: '("major depressive disorder" OR "depressive symptoms" OR "anxiety disorder" OR "rapid antidepressant")',
    coreClause: '("major depressive disorder" OR "depressive")',
    recommendedPoolId: "med-neuro-flagship",
    excludeTerms: ["economic depression", "great depression", "freezing point depression"],
    tipZh: "关键消歧：已排除经济学“大萧条/衰退”与物理“凝固点降低 (depression)”。",
    tipEn: "Excludes economic depression and freezing-point depression noise.",
  },
  {
    id: "med-sleep-glymphatic",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "熬夜伤脑、失眠、昼夜节律与脑类淋巴清除",
    titleEn: "Sleep Deprivation, Circadian Rhythm & Glymphatic Clearance",
    triggers: [
      "熬夜",
      "熬夜伤脑",
      "失眠",
      "睡眠障碍",
      "生物钟",
      "昼夜节律",
      "insomnia",
      "sleep deprivation",
      "circadian rhythm",
      "glymphatic",
    ],
    booleanQuery: '("sleep deprivation" OR insomnia OR "glymphatic system" OR "circadian rhythm")',
    coreClause: '("sleep deprivation" OR insomnia OR circadian)',
    recommendedPoolId: "med-neuro-flagship",
    tipZh: "把日常口语“熬夜伤脑/失眠”拆解为神经科学与类淋巴系统清理研究热点。",
    tipEn: "Bridges staying up late / insomnia onto sleep deprivation and glymphatic research.",
  },
  {
    id: "med-alopecia",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "脱发防治、毛囊再生与雄激素性脱发",
    titleEn: "Androgenetic Alopecia, Hair Follicle Regeneration & Minoxidil",
    triggers: [
      "防脱发",
      "脱发",
      "秃头",
      "生发",
      "斑秃",
      "植发",
      "alopecia",
      "hair loss",
      "hair follicle regeneration",
      "minoxidil",
    ],
    booleanQuery: '("androgenetic alopecia" OR "alopecia areata" OR "hair follicle regeneration" OR minoxidil)',
    coreClause: '(alopecia OR "hair follicle regeneration")',
    recommendedPoolId: "med-clinical-general",
    tipZh: "涵盖毛囊干细胞再生与临床防脱药物机制，推荐医学与免疫药学池。",
    tipEn: "Maps hair loss remedies onto alopecia clinical trials and follicle stem-cell studies.",
  },

  // ==================== VII · Economics, Management, Law & Social Sciences ====================
  {
    id: "econ-ai-labor",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "AI抢工作？生成式 AI 对就业与生产率的实证冲击",
    titleEn: "Generative AI Impact on Labor Economics & Productivity",
    triggers: [
      "ai抢工作",
      "ai失业",
      "ai替代人工",
      "人工智能就业",
      "ai生产力",
      "生成式ai经济",
      "ai job loss",
      "labor market ai",
      "ai productivity",
      "automation employment",
    ],
    booleanQuery: '(("generative AI" OR "large language model" OR ChatGPT) AND (employment OR wage OR productivity OR labor))',
    coreClause: '(("generative AI" OR LLM) AND (employment OR productivity))',
    recommendedPoolId: "econ-mgmt-soc",
    packId: "genai-econ-labor",
    tipZh: "路由至经管 Top5 + Finance Top3 顶刊池并自动启用 8.8 年半衰期公平校准。",
    tipEn: "Tracks GenAI productivity and employment effects in Econ/Finance flagships.",
  },
  {
    id: "econ-causal-did",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "因果推断、现代双重差分法 (DID) 与合成控制",
    titleEn: "Modern Difference-in-Differences & Causal Inference",
    triggers: [
      "因果推断",
      "双重差分",
      "断点回归",
      "合成控制",
      "工具变量",
      "计量经济学",
      "did",
      "difference-in-differences",
      "causal inference",
      "synthetic control",
      "econometrics",
    ],
    booleanQuery: '("difference-in-differences" OR "synthetic control" OR "regression discontinuity" OR "double machine learning")',
    coreClause: '("difference-in-differences" OR "causal inference")',
    recommendedPoolId: "econ-mgmt-soc",
    excludeTerms: ["dissociative identity disorder"],
    packId: "econ-causal-policy",
    tipZh: "避开心理医学“解离性身份障碍 (DID)”同名干扰，精准锁定现代计量因果推断。",
    tipEn: "Excludes dissociative identity disorder noise while grouping modern causal methods.",
  },
  {
    id: "law-ai-governance",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "AI监管、算法侵权责任与平台反垄断法",
    titleEn: "AI Regulation, Algorithmic Liability & Platform Antitrust",
    triggers: [
      "ai监管",
      "人工智能立法",
      "ai版权",
      "算法侵权",
      "数据隐私法",
      "平台反垄断",
      "法律",
      "法学",
      "ai regulation",
      "ai act",
      "algorithmic liability",
      "platform antitrust",
    ],
    booleanQuery: '("AI regulation" OR "EU AI Act" OR "algorithmic accountability" OR "platform antitrust")',
    coreClause: '("AI regulation" OR "algorithmic governance")',
    recommendedPoolId: "law-policy-flagship",
    packId: "law-ai-governance",
    tipZh: "路由哈佛/耶鲁等顶尖法学评论与公共治理池，直接对接 SSRN 前哨信号。",
    tipEn: "Routes into top Law Reviews & Public Policy venues with SSRN lead-lag.",
  },
  {
    id: "soc-misinfo-echo",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "虚假信息、信息茧房与算法极化",
    titleEn: "Platform Misinformation, Echo Chambers & Polarization",
    triggers: [
      "信息茧房",
      "算法推荐极化",
      "虚假信息",
      "假新闻",
      "网络谣言",
      "回音室效应",
      "misinformation",
      "disinformation",
      "echo chamber",
      "affective polarization",
    ],
    booleanQuery: '(misinformation OR disinformation OR "echo chamber" OR "affective polarization")',
    coreClause: '(misinformation OR "echo chamber")',
    recommendedPoolId: "soc-comm-edu-flagship",
    packId: "misinfo-social-behavior",
    tipZh: "计算社会科学与传播学高热议题，串联假新闻传播与算法极化效应。",
    tipEn: "Tracks online misinformation, echo chambers, and polarization in Social Sciences.",
  },
  {
    id: "soc-short-video-addiction",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "刷短视频上瘾、手机依赖与数字成瘾机制",
    titleEn: "Short-Video Addiction & Problematic Smartphone Use",
    triggers: [
      "刷短视频上瘾",
      "短视频上瘾",
      "短视频成瘾",
      "刷手机上瘾",
      "手机成瘾",
      "电子海洛因",
      "网瘾",
      "多巴胺陷阱",
      "short video addiction",
      "short-video addiction",
      "tiktok addiction",
      "smartphone addiction",
      "doomscrolling",
    ],
    booleanQuery: '("short-video addiction" OR "problematic smartphone use" OR "social media addiction" OR doomscrolling)',
    coreClause: '("social media addiction" OR "problematic smartphone use")',
    recommendedPoolId: "soc-comm-edu-flagship",
    tipZh: "把口语“刷短视频上瘾/刷手机停不下来”转化为心理学与传播学标准检索词。",
    tipEn: "Translates colloquial scrolling addiction queries into psychology & comm terminology.",
  },
  {
    id: "soc-gig-economy",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "外卖骑手算法困在系统里：零工经济与平台劳动",
    titleEn: "Gig Economy, Algorithmic Management & Platform Labor",
    triggers: [
      "外卖骑手",
      "骑手算法",
      "零工经济",
      "平台用工",
      "困在系统里",
      "网约车司机",
      "gig economy",
      "algorithmic management",
      "platform labor",
      "food delivery worker",
    ],
    booleanQuery: '("gig economy" OR "algorithmic management" OR "platform work" OR "platform labor")',
    coreClause: '("gig economy" OR "algorithmic management")',
    recommendedPoolId: "soc-comm-edu-flagship",
    tipZh: "涵盖零工经济、算法管理、灵活用工劳动权益的社会学与管理学前沿。",
    tipEn: "Maps gig worker conditions onto gig economy and algorithmic management.",
  },
  {
    id: "econ-aging-pension",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "人口老龄化、养老金改革与少子化冲击",
    titleEn: "Population Aging, Pension Reform & Fertility Decline",
    triggers: [
      "养老",
      "老龄化",
      "人口老龄化",
      "养老金",
      "延迟退休",
      "银发经济",
      "少子化",
      "生孩子意愿",
      "生育率",
      "aging",
      "population aging",
      "pension reform",
      "fertility decline",
    ],
    booleanQuery: '("population aging" OR "pension reform" OR "fertility decline" OR "elderly care")',
    coreClause: '("population aging" OR "pension reform" OR "fertility decline")',
    recommendedPoolId: "econ-mgmt-soc",
    excludeTerms: ["battery aging", "aging steel", "brain aging", "cellular aging"],
    tipZh: "关键消歧：单搜 aging 会混入大量电池/材料/生物老化论文，已锁定社会人口与养老经济学！",
    tipEn: "Disambiguates socioeconomic population aging from biological/battery aging.",
  },
  {
    id: "econ-esg-green",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "ESG 绿色金融、碳税政策与供应链韧性",
    titleEn: "ESG Investing, Carbon Pricing & Supply Chain Resilience",
    triggers: [
      "绿色金融",
      "碳税",
      "碳交易",
      "供应链韧性",
      "esg",
      "green finance",
      "carbon pricing",
      "supply chain resilience",
    ],
    booleanQuery: '(("ESG" OR "green finance") OR "carbon pricing" OR "supply chain resilience")',
    coreClause: '("green finance" OR "carbon pricing" OR ESG)',
    recommendedPoolId: "mgmt-mkt-is-flagship",
    tipZh: "工商管理与金融顶刊关注度极高的低碳转型与企业风险议题。",
    tipEn: "Tracks ESG, carbon pricing, and resilient supply chains in UTD24/Econ.",
  },

  // ==================== VIII · Humanities, History, Philosophy & Arts ====================
  {
    id: "hum-digital-humanities",
    realmRoman: "VIII",
    domainId: "humanities_arts",
    titleZh: "数字人文、远读计算与文化遗产数字化",
    titleEn: "Digital Humanities, Distant Reading & Cultural Heritage",
    triggers: [
      "数字人文",
      "远读",
      "古籍数字化",
      "文化遗产",
      "博物馆数字化",
      "digital humanities",
      "distant reading",
      "cultural analytics",
    ],
    booleanQuery: '("digital humanities" OR "distant reading" OR "cultural analytics" OR "computational literary")',
    coreClause: '("digital humanities" OR "cultural analytics")',
    recommendedPoolId: "hum-art-design-dh",
    packId: "hum-digital-heritage",
    tipZh: "连接人文史料计算与艺术设计顶刊（已计入人文 14 年半衰期公平校准）。",
    tipEn: "Connects computational literary studies and digital cultural heritage.",
  },
  {
    id: "hum-ancient-dna",
    realmRoman: "VIII",
    domainId: "humanities_arts",
    titleZh: "古DNA 分子考古与人类早期迁徙史",
    titleEn: "Archaeogenetics, Ancient DNA & Human Migration",
    triggers: [
      "古dna",
      "分子考古",
      "人类起源",
      "人类迁徙",
      "考古",
      "考古学",
      "ancient dna",
      "archaeogenetics",
      "paleogenomics",
    ],
    booleanQuery: '("ancient DNA" OR archaeogenetics OR paleogenomics OR "human migration history")',
    coreClause: '("ancient DNA" OR archaeogenetics)',
    recommendedPoolId: "hum-hist-arch",
    packId: "hum-archaeogenetics",
    tipZh: "历史、考古与古基因组学的跨界爆发极，近年来 Nature/Science 封面常客。",
    tipEn: "Fuses archaeology and paleogenomics in History & Archaeology flagships.",
  },
  {
    id: "hum-ai-ethics",
    realmRoman: "VIII",
    domainId: "humanities_arts",
    titleZh: "AI伦理、机器意识与算法正义哲学",
    titleEn: "AI Ethics, Machine Consciousness & Philosophy of AI",
    triggers: [
      "ai伦理",
      "机器意识",
      "ai意识",
      "心灵哲学",
      "算法正义",
      "科技伦理",
      "ai ethics",
      "machine consciousness",
      "philosophy of ai",
      "moral agency",
    ],
    booleanQuery: '("AI ethics" OR "machine consciousness" OR "moral agency" OR "epistemic injustice")',
    coreClause: '("AI ethics" OR "machine consciousness")',
    recommendedPoolId: "hum-phil-ethics",
    tipZh: "进入哲学/伦理顶尖刊池观测关于智能体道德主体性与意识的学术争鸣。",
    tipEn: "Analyzes ethics, moral agency, and consciousness in Philosophy flagships.",
  },
  {
    id: "hum-linguistics-ancient",
    realmRoman: "VIII",
    domainId: "humanities_arts",
    titleZh: "濒危语言、古文字破译与历时语言学",
    titleEn: "Historical Linguistics, Decipherment & Language Evolution",
    triggers: [
      "甲骨文",
      "古文字",
      "濒危语言",
      "语言演化",
      "语言学",
      "historical linguistics",
      "ancient script",
      "endangered language",
      "language evolution",
    ],
    booleanQuery: '("historical linguistics" OR "endangered languages" OR "ancient script" OR "language evolution")',
    coreClause: '("historical linguistics" OR "endangered languages")',
    recommendedPoolId: "hum-lit-ling",
    tipZh: "匹配语言学与比较文学顶刊池，包含濒危语言保护与 AI 辅助古文字破译。",
    tipEn: "Matches Literature & Linguistics flagships, including computational decipherment.",
  },
  // ==================== Additional Cross-Disciplinary Coverage (64..96) ====================
  {
    id: "math-convex-or",
    realmRoman: "I",
    domainId: "math_formal",
    titleZh: "凸优化、随机优化与运筹调度算法",
    titleEn: "Convex & Stochastic Optimization and Operations Research",
    triggers: [
      "凸优化",
      "运筹学",
      "运筹优化",
      "随机优化",
      "组合优化",
      "近似算法",
      "convex optimization",
      "stochastic optimization",
      "combinatorial optimization",
      "operations research",
    ],
    booleanQuery: '("convex optimization" OR "stochastic optimization" OR "combinatorial optimization")',
    coreClause: '("convex optimization" OR "combinatorial optimization")',
    recommendedPoolId: "math-opt-applied",
    tipZh: "汇集连续与离散运筹优化主流英文短语，路由计算数学与运筹顶刊池。",
    tipEn: "Unifies convex, stochastic, and combinatorial optimization in Applied Math & OR.",
  },
  {
    id: "math-graph-spectrum",
    realmRoman: "I",
    domainId: "math_formal",
    titleZh: "极值组合、图极限理论与谱图论",
    titleEn: "Extremal Combinatorics, Graphons & Spectral Graph Theory",
    triggers: [
      "组合数学",
      "谱图论",
      "图极限",
      "拉姆齐",
      "combinatorics",
      "spectral graph",
      "graphon",
      "ramsey",
    ],
    booleanQuery: '("extremal combinatorics" OR "spectral graph theory" OR graphon OR "Ramsey theory")',
    coreClause: '("extremal combinatorics" OR "spectral graph")',
    recommendedPoolId: "math-pure-alg",
    tipZh: "纯数离散分支核心词组，适合在基础数学顶刊池追踪突破。",
    tipEn: "Captures discrete math & spectral graph theory in Pure Math venues.",
  },
  {
    id: "ai-rl-generic",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "强化学习、策略优化与多智能体博弈",
    titleEn: "Reinforcement Learning, Policy Optimization & Game AI",
    triggers: [
      "强化学习",
      "深度强化学习",
      "离线强化学习",
      "策略梯度",
      "博弈ai",
      "reinforcement learning",
      "policy gradient",
      "offline rl",
      "marl",
    ],
    booleanQuery: '("reinforcement learning" OR "policy optimization" OR "offline reinforcement learning")',
    coreClause: '("reinforcement learning" OR "policy optimization")',
    recommendedPoolId: "ai-core",
    tipZh: "可单独监测强化学习大盘，也可和机器人/大模型/自动驾驶叠加检索。",
    tipEn: "Tracks RL standalone or composed with robotics, LLMs, or control.",
  },
  {
    id: "ai-mech-interp",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "可解释 AI、机械可解释性与稀疏自编码器 (XAI)",
    titleEn: "Mechanistic Interpretability, XAI & Sparse Autoencoders",
    triggers: [
      "可解释性",
      "可解释ai",
      "机械可解释",
      "黑盒解释",
      "稀疏自编码器",
      "interpretability",
      "explainable ai",
      "mechanistic interpretability",
      "sparse autoencoder",
      "xai",
    ],
    booleanQuery: '("mechanistic interpretability" OR "explainable AI" OR "sparse autoencoder")',
    coreClause: '("mechanistic interpretability" OR "explainable AI")',
    recommendedPoolId: "ai-core",
    tipZh: "追踪从传统特征归因 (SHAP) 向大模型内部神经元/电路解析演进的新浪潮。",
    tipEn: "Follows the shift from post-hoc XAI toward mechanistic circuits and SAEs.",
  },
  {
    id: "ai-synthetic-data",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "合成数据、模型崩溃与自博弈数据飞轮",
    titleEn: "Synthetic Data, Model Collapse & Self-Play Curricula",
    triggers: [
      "合成数据",
      "模型崩溃",
      "ai数据枯竭",
      "数据飞轮",
      "synthetic data",
      "model collapse",
      "self-play",
      "data curation",
    ],
    booleanQuery: '("synthetic data" AND ("large language model" OR "model collapse" OR "self-play"))',
    coreClause: '("synthetic data" OR "model collapse")',
    recommendedPoolId: "ai-core",
    tipZh: "聚焦大模型训练语料枯竭背景下备受关注的合成数据质量与 Model Collapse 理论。",
    tipEn: "Tracks synthetic training corpora and model collapse risk in AI Core.",
  },
  {
    id: "cs-edge-cloud",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "端侧大模型、边缘计算与移动 AI 部署",
    titleEn: "On-Device AI, Edge Intelligence & Mobile Inference",
    triggers: [
      "端侧ai",
      "端侧大模型",
      "手机大模型",
      "边缘计算",
      "物联网ai",
      "on-device ai",
      "edge intelligence",
      "edge computing",
      "tinyml",
    ],
    booleanQuery: '("edge intelligence" OR "on-device AI" OR "mobile LLM" OR TinyML)',
    coreClause: '("on-device" OR "edge intelligence" OR TinyML)',
    recommendedPoolId: "sys-sec-db",
    tipZh: "路由至网络与移动系统顶会池（MobiCom/INFOCOM/OSDI），看端云协同真走势。",
    tipEn: "Routes on-device & edge AI into Networking and Mobile Systems flagships.",
  },
  {
    id: "cs-blockchain-web3",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "区块链共识、智能合约安全与去中心化账本",
    titleEn: "Blockchain Consensus, Smart Contract Security & DeFi",
    triggers: [
      "区块链",
      "智能合约",
      "web3",
      "共识算法",
      "加密货",
      "blockchain",
      "smart contract",
      "consensus protocol",
    ],
    booleanQuery: '(blockchain OR "smart contract" OR "Byzantine fault tolerance")',
    coreClause: '(blockchain OR "smart contract")',
    recommendedPoolId: "sys-sec-db",
    tipZh: "聚焦分布式系统共识协议与智能合约形式化漏洞审计。",
    tipEn: "Tracks BFT consensus protocols and smart contract security in Sys/Sec venues.",
  },
  {
    id: "cs-hci-collab",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "人智协同交互、HCI 界面与可信人机合作",
    titleEn: "Human-AI Collaboration & Interactive HCI Systems",
    triggers: [
      "人机交互",
      "人智协同",
      "人机共融",
      "human-ai",
      "human-computer interaction",
      "hci",
      "human-in-the-loop",
    ],
    booleanQuery: '("human-AI interaction" OR "human-AI collaboration" OR "human-in-the-loop")',
    coreClause: '("human-AI interaction" OR "human-AI collaboration")',
    recommendedPoolId: "cs-se-hci-theory",
    tipZh: "命中 CHI/CSCW/UIST 人机交互顶会核心词，适合观察 Copilot 类交互范式。",
    tipEn: "Follows CHI/UIST human-AI copilot and collaborative systems research.",
  },
  {
    id: "cs-database-vector",
    realmRoman: "II",
    domainId: "cs_ai",
    titleZh: "向量数据库、大模型数据管理与 LAKEHOUSE",
    titleEn: "Vector Databases, Approximate NN & AI Data Systems",
    triggers: [
      "向量数据库",
      "向量检索",
      "数据库系统",
      "知识图谱",
      "vector database",
      "vector search",
      "approximate nearest neighbor",
      "knowledge graph",
    ],
    booleanQuery: '("vector database" OR "vector search" OR "approximate nearest neighbor" OR "lakehouse")',
    coreClause: '("vector search" OR "vector database")',
    recommendedPoolId: "sys-sec-db",
    tipZh: "观察 RAG 与多模态时代底层数据库架构（SIGMOD/VLDB/ICDE）演化。",
    tipEn: "Monitors vector indexing and AI data management across SIGMOD & VLDB.",
  },
  {
    id: "phys-astro-blackhole",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "引力波、黑洞成像、暗物质与系外行星",
    titleEn: "Gravitational Waves, Dark Matter & Exoplanet Atmospheres",
    triggers: [
      "引力波",
      "黑洞",
      "暗物质",
      "暗能量",
      "系外行星",
      "韦伯望远镜",
      "宇宙学",
      "gravitational wave",
      "black hole",
      "dark matter",
      "exoplanet",
      "jwst",
    ],
    booleanQuery: '("gravitational wave" OR "dark matter" OR "black hole" OR exoplanet)',
    coreClause: '("gravitational wave" OR "dark matter" OR exoplanet)',
    recommendedPoolId: "phys-astro-flagship",
    tipZh: "集结天体物理与高能宇宙学主流词组，覆盖 JWST 与 LIGO 新发现。",
    tipEn: "Tracks gravitational-wave, dark-matter, and exoplanet astrophysics.",
  },
  {
    id: "phys-mof-cof",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "金属有机框架 (MOF) 与共价有机框架 (COF) 膜材料",
    titleEn: "Metal-Organic Frameworks (MOF) & Covalent Organic Frameworks (COF)",
    triggers: [
      "金属有机框架",
      "共价有机框架",
      "多孔材料",
      "网状化学",
      "mof",
      "cof",
      "metal-organic framework",
      "covalent organic framework",
    ],
    booleanQuery: '("metal-organic framework" OR "covalent organic framework" OR "reticular chemistry")',
    coreClause: '("metal-organic framework" OR "covalent organic framework")',
    recommendedPoolId: "phys-mat-chem",
    tipZh: "已展开全称避免 3 字母缩写误伤，追踪气体吸附、集水与膜分离化学前沿。",
    tipEn: "Avoids short MOF/COF acronym noise using full reticular chemistry phrases.",
  },
  {
    id: "phys-quantum-metrology",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "量子精密测量、量子传感与量子通信密钥分发",
    titleEn: "Quantum Sensing, Quantum Key Distribution & Metrology",
    triggers: [
      "量子通信",
      "量子密钥",
      "量子传感",
      "量子精密测量",
      "原子钟",
      "quantum sensing",
      "quantum key distribution",
      "quantum metrology",
      "qkd",
    ],
    booleanQuery: '("quantum sensing" OR "quantum metrology" OR "quantum key distribution")',
    coreClause: '("quantum sensing" OR "quantum metrology")',
    recommendedPoolId: "phys-astro-flagship",
    tipZh: "覆盖 NV 色心磁测、光钟与量子通信三大实用量子技术支柱。",
    tipEn: "Follows practical quantum metrology, clocks, and QKD communication.",
  },
  {
    id: "phys-ocean-carbon",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "极地冰盖消融、海洋热浪与大西洋经向翻转环流 (AMOC)",
    titleEn: "Antarctic Ice Loss, Marine Heatwaves & AMOC Slowdown",
    triggers: [
      "冰川融化",
      "海平面上升",
      "海洋热浪",
      "洋流停滞",
      "极地",
      "marine heatwave",
      "sea level rise",
      "ice sheet",
      "amoc",
    ],
    booleanQuery: '("marine heatwave" OR "ice sheet" OR "sea level rise" OR "AMOC")',
    coreClause: '("marine heatwave" OR "sea level rise" OR "ice sheet")',
    recommendedPoolId: "earth-climate-flagship",
    tipZh: "高影响地学与海洋旗舰刊物焦点，直观跟踪极地与海洋临界突变趋势。",
    tipEn: "Monitors ocean warming and cryosphere tipping in Earth & Climate journals.",
  },
  {
    id: "eng-sodium-hydrogen",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "钠离子电池、液流储能与绿氢燃料电池",
    titleEn: "Sodium-Ion Batteries, Flow Storage & Green Hydrogen",
    triggers: [
      "钠离子电池",
      "钠电",
      "储能",
      "抽水蓄能",
      "氢燃料电池",
      "液流电池",
      "sodium-ion battery",
      "flow battery",
      "hydrogen fuel cell",
      "grid storage",
    ],
    booleanQuery: '("sodium-ion battery" OR "flow battery" OR "PEM fuel cell" OR "grid-scale storage")',
    coreClause: '("sodium-ion battery" OR "flow battery" OR "hydrogen")',
    recommendedPoolId: "eng-energy-civil",
    tipZh: "避开消费锂电旧赛道，聚焦大规模电网储能与无锂新电池方案。",
    tipEn: "Isolates post-lithium grid storage and hydrogen fuel cell advancements.",
  },
  {
    id: "eng-evtol-aerospace",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "低空经济、eVTOL 电动飞行器与可回收火箭",
    titleEn: "eVTOL Urban Air Mobility & Aerospace Propulsion",
    triggers: [
      "电动飞机",
      "飞行汽车",
      "城市空中交通",
      "火箭回收",
      "商业航天",
      "evtol",
      "urban air mobility",
      "electric aviation",
    ],
    booleanQuery: '(eVTOL OR "urban air mobility" OR "electric aviation" OR "reusable launch")',
    coreClause: '(eVTOL OR "urban air mobility")',
    recommendedPoolId: "eng-robotics-control",
    tipZh: "对应当前热门“低空经济/电动飞行器”在控制、航空航天工程顶刊中的学术形态。",
    tipEn: "Maps flying-car / urban aviation interest onto eVTOL and UAM journals.",
  },
  {
    id: "eng-digital-twin",
    realmRoman: "IV",
    domainId: "eng_mat_energy",
    titleZh: "数字孪生、工业大模型与智能制造",
    titleEn: "Digital Twins & Smart Industrial Manufacturing",
    triggers: [
      "数字孪生",
      "工业互联网",
      "智能制造",
      "预测性维护",
      "digital twin",
      "smart manufacturing",
      "predictive maintenance",
    ],
    booleanQuery: '("digital twin" OR "smart manufacturing" OR "predictive maintenance")',
    coreClause: '("digital twin" OR "smart manufacturing")',
    recommendedPoolId: "eng-materials-flagship",
    tipZh: "汇集制造工程与自动化核心议题，适合结合工程全集池观察产学落地。",
    tipEn: "Unifies industrial digital twins and predictive maintenance studies.",
  },
  {
    id: "life-cultivate-meat",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "细胞培养肉、精准发酵蛋白与替代食品",
    titleEn: "Cultivated Meat, Precision Fermentation & Alternative Proteins",
    triggers: [
      "人造肉",
      "细胞培养肉",
      "植物肉",
      "替代蛋白",
      "cultivated meat",
      "cultured meat",
      "precision fermentation",
      "alternative protein",
    ],
    booleanQuery: '("cultivated meat" OR "cultured meat" OR "precision fermentation" OR "alternative protein")',
    coreClause: '("cultivated meat" OR "cultured meat")',
    recommendedPoolId: "agri-eco-flagship",
    tipZh: "把俗称“人造肉”转为细胞农业与食品科学标准术语，精准追踪合成食品潮。",
    tipEn: "Tracks cellular agriculture and sustainable food protein research.",
  },
  {
    id: "life-bioplastics",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "生物降解塑料、酶法解聚与塑料生物回收",
    titleEn: "Biodegradable Plastics & Enzymatic Plastic Depolymerization",
    triggers: [
      "可降解塑料",
      "生物降解塑料",
      "吃塑料的酶",
      "塑料回收",
      "biodegradable plastic",
      "plastic degradation",
      "pet hydrolase",
      "petase",
    ],
    booleanQuery: '("biodegradable polymer" OR "enzymatic depolymerization" OR PETase OR "plastic biodegradation")',
    coreClause: '("plastic biodegradation" OR PETase OR "biodegradable polymer")',
    recommendedPoolId: "life-micro-evo-eco",
    tipZh: "涵盖“吃塑料的超级酶”与环境可持续高分子降解路线。",
    tipEn: "Follows PETase plastic-eating enzymes and biodegradable polymers.",
  },
  {
    id: "life-synbio",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "合成生物学、细胞工厂与无细胞生物制造",
    titleEn: "Synthetic Biology, Cell Factories & Cell-Free Biomanufacturing",
    triggers: [
      "合成生物学",
      "合成生物",
      "人工生命",
      "细胞工厂",
      "生物制造",
      "synthetic biology",
      "cell-free",
      "metabolic engineering",
    ],
    booleanQuery: '("synthetic biology" OR "metabolic engineering" OR "cell-free protein synthesis")',
    coreClause: '("synthetic biology" OR "metabolic engineering")',
    recommendedPoolId: "life-mol-cell-gen",
    tipZh: "路由分子细胞与合成生物顶刊池，透视人工智能设计生物回路新动向。",
    tipEn: "Analyzes engineered gene circuits and cell-free biomanufacturing.",
  },
  {
    id: "life-biodiversity-edna",
    realmRoman: "V",
    domainId: "life_agri",
    titleZh: "生物多样性保护、环境 DNA (eDNA) 与再野化生态",
    titleEn: "Biodiversity Conservation, Environmental DNA & Rewilding",
    triggers: [
      "生物多样性",
      "物种灭绝",
      "环境dna",
      "生态修复",
      "生态保护",
      "biodiversity",
      "environmental dna",
      "conservation ecology",
    ],
    booleanQuery: '("biodiversity conservation" OR "environmental DNA" OR "ecosystem restoration")',
    coreClause: '("biodiversity" OR "environmental DNA")',
    recommendedPoolId: "life-micro-evo-eco",
    tipZh: "生态与演化生物学顶刊热门方法，追踪宏观物种保护监测革新。",
    tipEn: "Follows eDNA biodiversity monitoring and ecosystem restoration.",
  },
  {
    id: "med-amr-phage",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "超级细菌、抗生素耐药性 (AMR) 与 AI 发现新抗生素",
    titleEn: "Antimicrobial Resistance (AMR) & AI Antibiotic Discovery",
    triggers: [
      "超级细菌",
      "抗生素耐药",
      "细菌耐药",
      "新型抗生素",
      "超级病毒",
      "antimicrobial resistance",
      "antibiotic resistance",
      "superbug",
    ],
    booleanQuery: '("antimicrobial resistance" OR "antibiotic resistance" OR "new antibiotic")',
    coreClause: '("antimicrobial resistance" OR "antibiotic resistance")',
    recommendedPoolId: "med-immuno-pharma-pub",
    tipZh: "涵盖全球公共卫生大敌 AMR 及 AI 筛选新型抗菌分子热点。",
    tipEn: "Tracks global AMR burden and AI-discovered antibiotic candidates.",
  },
  {
    id: "med-organoid",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "类器官、器官芯片与人类微生理模型",
    titleEn: "Organoids, Organ-on-a-Chip & Microphysiological Systems",
    triggers: [
      "类器官",
      "器官芯片",
      "脑类器官",
      "肿瘤类器官",
      "organoid",
      "organ-on-a-chip",
      "assembloid",
    ],
    booleanQuery: '(organoid OR "organ-on-a-chip" OR assembloid OR "brain organoid")',
    coreClause: '(organoid OR "organ-on-a-chip")',
    recommendedPoolId: "life-mol-cell-gen",
    tipZh: "体外替代动物实验的新兴金标准平台，横跨干细胞、新药筛选与脑发育。",
    tipEn: "Captures organoid and organ-chip breakthroughs replacing animal models.",
  },
  {
    id: "med-long-covid",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "长新冠、病毒后综合征与慢性疲劳免疫机理",
    titleEn: "Long COVID, Post-Acute Sequelae & ME/CFS Immunology",
    triggers: [
      "长新冠",
      "新冠后遗症",
      "慢性疲劳",
      "long covid",
      "post-acute covid",
      "post-viral syndrome",
    ],
    booleanQuery: '("long COVID" OR "post-acute sequelae of SARS-CoV-2" OR "post-COVID")',
    coreClause: '("long COVID" OR "post-COVID")',
    recommendedPoolId: "med-clinical-general",
    tipZh: "同时包含临床命名 PASC 与科普常用词 Long COVID。",
    tipEn: "Combines Long COVID and clinical PASC nomenclature.",
  },
  {
    id: "med-mrna-vaccine",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "mRNA 疗法、脂质纳米粒 (LNP) 递送与体内治疗",
    titleEn: "mRNA Therapeutics & Lipid Nanoparticle (LNP) Delivery",
    triggers: [
      "mrna疫苗",
      "mrna",
      "纳米递送",
      "lnp",
      "核酸药物",
      "mrna vaccine",
      "lipid nanoparticle",
      "sirna",
    ],
    booleanQuery: '("mRNA vaccine" OR "mRNA therapy" OR "lipid nanoparticle")',
    coreClause: '("mRNA" AND ("lipid nanoparticle" OR therapy OR vaccine))',
    recommendedPoolId: "med-immuno-pharma-pub",
    tipZh: "透视 mRNA 从传染病疫苗走向肿瘤治疗疫苗、基因递送载体的全轨迹。",
    tipEn: "Traces mRNA + LNP platforms across infectious disease and oncology.",
  },
  {
    id: "med-cardio-metabolic",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "糖尿病、心血管代谢综合征与无创血糖监测",
    titleEn: "Type 2 Diabetes, Cardiometabolic Disease & Continuous Glucose",
    triggers: [
      "糖尿病",
      "血糖",
      "高血压",
      "心血管",
      "冠心病",
      "脂肪肝",
      "diabetes",
      "hypertension",
      "cardiovascular disease",
      "fatty liver",
    ],
    booleanQuery: '("type 2 diabetes" OR "cardiovascular risk" OR "metabolic dysfunction" OR MASLD)',
    coreClause: '("type 2 diabetes" OR "cardiovascular" OR metabolic)',
    recommendedPoolId: "med-clinical-general",
    tipZh: "路由综合临床医学顶刊池，包含近年医学界最新更名的代谢性脂肪肝 (MASLD)。",
    tipEn: "Groups cardiometabolic conditions including MASLD and T2D.",
  },
  {
    id: "med-autism-adhd",
    realmRoman: "VI",
    domainId: "med_neuro",
    titleZh: "孤独症谱系 (自闭症) 与 ADHD 注意缺陷神经机制",
    titleEn: "Autism Spectrum Disorder (ASD) & ADHD Neurodevelopment",
    triggers: [
      "自闭症",
      "孤独症",
      "多动症",
      "注意缺陷",
      "神经发育",
      "autism",
      "asd",
      "adhd",
    ],
    booleanQuery: '("autism spectrum disorder" OR "attention-deficit/hyperactivity" OR ADHD)',
    coreClause: '("autism spectrum" OR ADHD)',
    recommendedPoolId: "med-psych-cognitive",
    excludeTerms: ["allowable stress design", "atrial septal defect"],
    tipZh: "排除了建筑/心脏医学同缩写 ASD 噪声，精准聚焦心理与发育神经科学。",
    tipEn: "Avoids structural/cardiac ASD acronyms to isolate neurodevelopment.",
  },
  {
    id: "econ-inflation-monetary",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "通胀预期、央行利率货币政策与金融稳定性",
    titleEn: "Inflation Dynamics, Monetary Policy & Central Bank Digital Currency",
    triggers: [
      "通货膨胀",
      "通胀",
      "美联储加息",
      "降息",
      "货币政策",
      "数字货币",
      "经济学",
      "金融危机",
      "inflation",
      "monetary policy",
      "interest rate",
      "central bank",
      "cbdc",
    ],
    booleanQuery: '("monetary policy" OR "inflation expectation" OR "central bank" OR "systemic risk")',
    coreClause: '("monetary policy" OR inflation OR "central bank")',
    recommendedPoolId: "econ-mgmt-soc",
    excludeTerms: ["cosmic inflation", "data inflation", "grade inflation"],
    tipZh: "关键消歧：已排除宇宙物理学“暴胀 (cosmic inflation)”与成绩/分数膨胀噪声。",
    tipEn: "Excludes cosmic/grade inflation while tracking monetary economics.",
  },
  {
    id: "econ-house-inequality",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "贫富差距、收入不平等、社会流动与住房可负担性",
    titleEn: "Wealth Inequality, Social Mobility & Housing Affordability",
    triggers: [
      "贫富差距",
      "收入不平等",
      "阶层固化",
      "社会流动",
      "房价",
      "房地产",
      "买房难",
      "inequality",
      "wealth inequality",
      "social mobility",
      "housing affordability",
    ],
    booleanQuery: '("wealth inequality" OR "income inequality" OR "social mobility" OR "housing affordability")',
    coreClause: '("wealth inequality" OR "social mobility" OR "housing")',
    recommendedPoolId: "econ-mgmt-soc",
    tipZh: "聚合经管与社会学长半衰期热点：阶层流动、代际财富与住房可负担性。",
    tipEn: "Connects inequality, intergenerational mobility, and housing economics.",
  },
  {
    id: "soc-ai-education",
    realmRoman: "VII",
    domainId: "econ_law_soc",
    titleZh: "AI 赋能教育、智能辅导系统与教学评估变革",
    titleEn: "Generative AI in Education & Intelligent Tutoring Systems",
    triggers: [
      "ai教育",
      "智慧教育",
      "教育",
      "ai老师",
      "智能辅导",
      "大学作弊",
      "education ai",
      "generative ai in education",
      "intelligent tutoring",
    ],
    booleanQuery: '(("generative AI" OR ChatGPT OR LLM) AND ("higher education" OR tutoring OR pedagogy OR students))',
    coreClause: '(("generative AI" OR LLM) AND education)',
    recommendedPoolId: "soc-comm-edu-flagship",
    tipZh: "避开泛“教育”大海捞针，锁定大模型重塑课堂、个性辅导与学术诚信前沿。",
    tipEn: "Focuses on LLM impact on pedagogy, tutoring, and higher education.",
  },
  {
    id: "hum-urban-history",
    realmRoman: "VIII",
    domainId: "humanities_arts",
    titleZh: "全球史、丝绸之路跨文化交流与环境历史",
    titleEn: "Global History, Silk Road Exchange & Environmental History",
    triggers: [
      "全球史",
      "丝绸之路",
      "环境史",
      "历史学",
      "历史",
      "冷战",
      "global history",
      "silk road",
      "environmental history",
    ],
    booleanQuery: '("global history" OR "environmental history" OR "Silk Road" OR transnational)',
    coreClause: '("global history" OR "environmental history")',
    recommendedPoolId: "hum-hist-arch",
    tipZh: "推荐进入历史与科学史顶刊池，观测近年环境史与全球史强势升势。",
    tipEn: "Tracks global and environmental history methodologies in History flagships.",
  },
  {
    id: "hum-art-aesthetic-ai",
    realmRoman: "VIII",
    domainId: "humanities_arts",
    titleZh: "AI 艺术创作、生成美学与媒介视觉文化",
    titleEn: "Generative Art, AI Aesthetics & Visual Media Studies",
    triggers: [
      "ai艺术",
      "生成艺术",
      "数字艺术",
      "美学",
      "艺术史",
      "建筑设计",
      "generative art",
      "computational aesthetics",
      "digital art",
    ],
    booleanQuery: '("generative art" OR "AI art" OR "computational aesthetics" OR "visual culture")',
    coreClause: '("generative art" OR "computational aesthetics")',
    recommendedPoolId: "hum-art-design-dh",
    tipZh: "观察人文艺术界如何回应 AIGC、生成艺术与数字媒介审美变革。",
    tipEn: "Follows aesthetics, museum curation, and generative art discourse.",
  },
  {
    id: "math-game-theory",
    realmRoman: "I",
    domainId: "math_formal",
    titleZh: "算法博弈论、机制设计与拍卖均衡",
    titleEn: "Algorithmic Game Theory, Mechanism Design & Equilibria",
    triggers: [
      "博弈论",
      "纳什均衡",
      "机制设计",
      "拍卖",
      "game theory",
      "nash equilibrium",
      "mechanism design",
    ],
    booleanQuery: '("mechanism design" OR "Nash equilibrium" OR "algorithmic game theory")',
    coreClause: '("mechanism design" OR "Nash equilibrium")',
    recommendedPoolId: "cs-se-hci-theory",
    tipZh: "连接理论计算机 (STOC/FOCS/EC) 与微观经济学机制设计顶刊。",
    tipEn: "Spans algorithmic game theory, auctions, and equilibrium computation.",
  },
  {
    id: "life-ocean-eco-carbon",
    realmRoman: "III",
    domainId: "phys_earth",
    titleZh: "蓝碳生态、红树林碳汇与森林野火遥感",
    titleEn: "Blue Carbon Ecosystems, Wildfire Regimes & Remote Sensing",
    triggers: [
      "森林大火",
      "山火",
      "蓝碳",
      "碳汇",
      "遥感",
      "wildfire",
      "blue carbon",
      "carbon sink",
      "remote sensing",
    ],
    booleanQuery: '("blue carbon" OR "wildfire" OR "forest carbon sink" OR "methane emission")',
    coreClause: '("wildfire" OR "blue carbon" OR "carbon sink")',
    recommendedPoolId: "earth-climate-flagship",
    tipZh: "聚焦地球气候系统中的极端林火生态与自然碳汇测量前沿。",
    tipEn: "Tracks natural carbon sinks, methane, and global wildfire dynamics.",
  },
];

function stripPunctuationForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[()[\]"{}.,:;!?/\\|+-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolvePoolZhLabel(poolId: string): string {
  return POOL_ZH_SHORT_FALLBACK[poolId] || poolId;
}

/**
 * Convert an OpenAlex keyword or synthetic 5-word topic cluster displayName
 * into a safe, accurate OpenAlex `title_and_abstract.search` boolean query.
 * Avoids wrapping long descriptive cluster names in quotes (which yield 0 hits!).
 */
export function formatOpenAlexTermAsQuery(
  displayName: string,
  kind: "keyword" | "topic" = "keyword"
): string {
  let clean = (displayName || "")
    .replace(/[,:;\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return "";

  // Extract Wikipedia/OpenAlex parenthetical disambiguation e.g. "Hallucination (artificial intelligence)"
  const parenMatch = clean.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    const head = parenMatch[1].trim();
    const qual = parenMatch[2].trim();
    const qHead = head.includes(" ") ? `"${head}"` : head;
    const qQual = qual.includes(" ") ? `"${qual}"` : qual;
    const combined = `(${qHead} AND ${qQual})`;
    if (combined.length <= 130) return combined;
  }

  clean = clean.replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
  const words = clean.split(" ").filter(Boolean);
  if (words.length <= 1) {
    return words[0] || "";
  }
  if (words.length <= 3) {
    return `"${words.join(" ")}"`;
  }

  // Long topic cluster labels (e.g. "Hallucinations in medical conditions and visual disorders"):
  // split on English prepositions/conjunctions and join first two substantive noun phrases with AND.
  const connectorSet = new Set(["in", "of", "and", "or", "for", "with", "on", "to", "by", "from", "across", "via"]);
  const segments: string[] = [];
  let buf: string[] = [];
  for (const w of words) {
    if (connectorSet.has(w.toLowerCase())) {
      if (buf.length > 0) {
        segments.push(buf.join(" "));
        buf = [];
      }
    } else {
      buf.push(w);
    }
  }
  if (buf.length > 0) segments.push(buf.join(" "));

  const usable = segments
    .map((seg) => {
      const segWords = seg.split(" ").filter(Boolean);
      if (segWords.length > 3) return `"${segWords.slice(0, 3).join(" ")}"`;
      if (segWords.length >= 2) return `"${segWords.join(" ")}"`;
      return segWords[0] || "";
    })
    .filter(Boolean);

  if (kind === "topic" && usable.length >= 2) {
    return `(${usable[0]} AND ${usable[1]})`;
  }
  if (usable.length >= 1 && words.length > 4) {
    return usable[0];
  }
  return `"${words.slice(0, 3).join(" ")}"`;
}

function scoreEntry(
  entry: AcademicConceptPlanEntry,
  normalizedInput: string,
  noSpaceInput: string
): { score: number; matchedTrigger: string } {
  let best = 0;
  let matchedTrigger = "";

  for (const trig of entry.triggers) {
    const tNorm = stripPunctuationForMatch(trig);
    if (!tNorm) continue;
    const tCompact = tNorm.replace(/\s+/g, "");
    let s = 0;

    if (normalizedInput === tNorm || noSpaceInput === tCompact) {
      s = 120 + Math.min(20, tCompact.length);
    } else if (
      tNorm.startsWith(normalizedInput) &&
      (hasCjk(normalizedInput) ? normalizedInput.length >= 1 : normalizedInput.length >= 2)
    ) {
      s = 82 + Math.min(18, Math.round((normalizedInput.length / tNorm.length) * 18));
    } else if (
      normalizedInput.includes(tNorm) &&
      (hasCjk(tNorm) ? tNorm.length >= 2 : tNorm.length >= 3)
    ) {
      s = 76 + Math.min(20, tNorm.length * 2);
    } else if (
      noSpaceInput.includes(tCompact) &&
      (hasCjk(tCompact) ? tCompact.length >= 2 : tCompact.length >= 3)
    ) {
      s = 72 + Math.min(18, tCompact.length * 2);
    } else if (tNorm.includes(normalizedInput) && normalizedInput.length >= 2) {
      s = 58 + Math.min(15, normalizedInput.length * 2);
    }

    if (s > best) {
      best = s;
      matchedTrigger = trig;
    }
  }

  // Also check Chinese/English title containment as fallback
  if (best === 0 && normalizedInput.length >= 2) {
    const titleZhLow = entry.titleZh.toLowerCase();
    const titleEnLow = entry.titleEn.toLowerCase();
    if (titleZhLow.includes(normalizedInput) || titleEnLow.includes(normalizedInput)) {
      best = 48;
      matchedTrigger = entry.titleZh;
    }
  }

  return { score: best, matchedTrigger };
}

function mergeExclusions(a?: string[], b?: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of [...(a || []), ...(b || [])]) {
    const clean = t.trim();
    if (!clean) continue;
    const k = clean.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(clean);
    }
    if (out.length >= 6) break;
  }
  return out;
}

export function buildLocalQueryPlanAndSuggestions(
  rawInput: string,
  _currentPoolId?: string
): SuggestApiResponse {
  const trimmed = (rawInput || "").trim();
  if (!trimmed) {
    return { plan: null, results: [] };
  }

  const normalizedInput = stripPunctuationForMatch(trimmed);
  const noSpaceInput = normalizedInput.replace(/\s+/g, "");
  const inputHasCjk = hasCjk(trimmed);

  // Score all curated concepts
  const scored = ACADEMIC_CONCEPT_LEXICON.map((entry) => {
    const { score, matchedTrigger } = scoreEntry(entry, normalizedInput, noSpaceInput);
    return { entry, score, matchedTrigger };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const results: SmartSuggestItem[] = [];
  const seenQueries = new Set<string>();

  const pushItem = (item: SmartSuggestItem) => {
    const key = item.query.toLowerCase().replace(/\s+/g, " ").trim();
    if (!key || seenQueries.has(key)) return;
    seenQueries.add(key);
    results.push(item);
  };

  // Detect multi-concept compositional input (e.g. "抑郁症 肠道菌群" or "大模型 医学影像" or "RL robotics")
  let composedPlan: SmartQueryPlan | null = null;
  if (scored.length >= 2) {
    const contained = scored.filter((cand) => {
      if (cand.score < 72 || !cand.matchedTrigger) return false;
      const trigCompact = stripPunctuationForMatch(cand.matchedTrigger).replace(/\s+/g, "");
      if (hasCjk(trigCompact) ? trigCompact.length < 2 : trigCompact.length < 2) return false;
      return noSpaceInput.includes(trigCompact);
    });

    if (contained.length >= 2) {
      const topA = contained[0];
      const trigA = stripPunctuationForMatch(topA.matchedTrigger).replace(/\s+/g, "");
      const idxA = noSpaceInput.indexOf(trigA);
      const topB = contained.find((cand) => {
        if (cand.entry.id === topA.entry.id) return false;
        const trigB = stripPunctuationForMatch(cand.matchedTrigger).replace(/\s+/g, "");
        if (!trigB || trigA === trigB || trigA.includes(trigB) || trigB.includes(trigA)) {
          return false;
        }
        // Check whether there is a non-overlapping occurrence of trigB around trigA
        const idxBFirst = noSpaceInput.indexOf(trigB);
        const idxBLast = noSpaceInput.lastIndexOf(trigB);
        const nonOverlapFirst =
          idxBFirst >= 0 && (idxBFirst + trigB.length <= idxA || idxA + trigA.length <= idxBFirst);
        const nonOverlapLast =
          idxBLast >= 0 && (idxBLast + trigB.length <= idxA || idxA + trigA.length <= idxBLast);
        return nonOverlapFirst || nonOverlapLast;
      });

      if (topB) {
        const clauseA = topA.entry.coreClause || topA.entry.booleanQuery;
        const clauseB = topB.entry.coreClause || topB.entry.booleanQuery;
        const combinedQuery = `(${clauseA} AND ${clauseB})`;
        if (combinedQuery.length <= 210) {
          const mergedEx = mergeExclusions(topA.entry.excludeTerms, topB.entry.excludeTerms);
          const preferredPool =
            topA.entry.domainId === "cs_ai" && topB.entry.domainId !== "cs_ai"
              ? topB.entry.recommendedPoolId
              : topA.entry.recommendedPoolId;
          composedPlan = {
            originalInput: trimmed,
            wasTranslated: inputHasCjk,
            isOptimizedExpansion: true,
            titleZh: `${topA.entry.titleZh.split("（")[0].split("：")[0]} × ${topB.entry.titleZh.split("（")[0].split("：")[0]}`,
            titleEn: `${topA.entry.titleEn} × ${topB.entry.titleEn}`,
            booleanQuery: combinedQuery,
            recommendedPoolId: preferredPool,
            excludeTerms: mergedEx,
            reasonZh: `识别到跨主题组合意图，已自动通过 AND 交集组合两项英文学术检索式${
              mergedEx.length > 0 ? "并附带同名消歧排除词" : ""
            }。`,
            reasonEn: `Composed a cross-topic AND intersection combining both concepts${
              mergedEx.length > 0 ? " with disambiguation exclusions" : ""
            }.`,
          };
          pushItem({
            id: `composed-${topA.entry.id}-${topB.entry.id}`,
            kind: "composed_plan",
            titleZh: composedPlan.titleZh,
            titleEn: composedPlan.titleEn,
            displayName: composedPlan.booleanQuery,
            query: composedPlan.booleanQuery,
            hintZh: composedPlan.reasonZh,
            hintEn: composedPlan.reasonEn,
            recommendedPoolId: preferredPool,
            excludeTerms: mergedEx,
            realmRoman: topA.entry.realmRoman,
          });
        }
      }
    }
  }

  let primaryPlan: SmartQueryPlan | null = composedPlan;

  if (!primaryPlan && scored.length > 0) {
    const top = scored[0].entry;
    const isExactSameQuery =
      !inputHasCjk &&
      top.booleanQuery.toLowerCase().trim() === trimmed.toLowerCase();
    primaryPlan = {
      originalInput: trimmed,
      wasTranslated: inputHasCjk || trimmed.length > 3 && !top.triggers.some((t) => !hasCjk(t) && t === trimmed.toLowerCase()),
      isOptimizedExpansion: !isExactSameQuery,
      titleZh: top.titleZh,
      titleEn: top.titleEn,
      booleanQuery: top.booleanQuery,
      recommendedPoolId: top.recommendedPoolId,
      excludeTerms: [...(top.excludeTerms || [])],
      overlayMethodId: top.overlayMethodId,
      packId: top.packId,
      reasonZh: top.tipZh,
      reasonEn: top.tipEn,
      subVariants: top.subVariants,
    };
  }

  // Fallback smart plan for un-indexed Chinese or colloquial English query when input already has >1 CJK or >= 4 ascii chars
  if (!primaryPlan && !inputHasCjk && normalizedInput.length >= 3) {
    const cls = classifyAcademicDomain({ text: trimmed });
    const hasBool = /\b(?:AND|OR|NOT)\b/.test(trimmed) || trimmed.includes('"');
    const formatted = hasBool ? trimmed : formatOpenAlexTermAsQuery(trimmed, "keyword");
    if (formatted && formatted !== trimmed) {
      primaryPlan = {
        originalInput: trimmed,
        wasTranslated: false,
        isOptimizedExpansion: true,
        titleZh: `精确短语检索优化：${formatted}`,
        titleEn: `Phrase-Locked Query: ${formatted}`,
        booleanQuery: formatted,
        recommendedPoolId: cls.recommendedPoolId,
        excludeTerms: [],
        reasonZh: `多词检索建议用英文双引号锁定短语，避免单词散落误匹配；已按学科特征推荐「${resolvePoolZhLabel(cls.recommendedPoolId)}」。`,
        reasonEn: `Wrapping multi-word terms in quotes avoids scattered token false positives; routed to recommended domain venues.`,
      };
    }
  }

  // A broad track may contain several unrelated topics. Keep it available as
  // a suggestion, but never use a prefix match as a translation on submit.
  const focused = focusedTerms(trimmed);
  if (focused && focused.query.length <= 220 && (inputHasCjk || focused.groups.length > 1)) {
    const titleEn = focused.groups.map(g => g[0]).join(" × ");
    const recommendedPoolId = focused.groups.length > 1
      ? "field-all-global"
      : scored[0]?.entry.recommendedPoolId || "field-all-global";
    primaryPlan = {
      originalInput: trimmed, wasTranslated: inputHasCjk, isOptimizedExpansion: true,
      titleZh: trimmed, titleEn, booleanQuery: focused.query, recommendedPoolId, excludeTerms: [],
      reasonZh: "只合并同一概念的近义词。不同概念用 AND 连接，可编辑检索式。",
      reasonEn: "Synonyms are grouped together. Each concept must match.",
      subVariants: focused.relatedQuery ? [{
        labelZh: "相邻研究方向", labelEn: "Related concepts", query: focused.relatedQuery,
      }] : undefined,
    };
  } else if (inputHasCjk && !composedPlan && (scored[0]?.score || 0) < 120) {
    primaryPlan = null;
  }

  // Populate suggestion list from matched lexicon entries
  for (const { entry } of scored.slice(0, 6)) {
    pushItem({
      id: entry.id,
      kind: entry.packId ? "instant_pack" : "curated_plan",
      titleZh: entry.titleZh,
      titleEn: entry.titleEn,
      displayName: entry.booleanQuery,
      query: entry.booleanQuery,
      hintZh: entry.tipZh,
      hintEn: entry.tipEn,
      recommendedPoolId: entry.recommendedPoolId,
      excludeTerms: entry.excludeTerms ? [...entry.excludeTerms] : [],
      overlayMethodId: entry.overlayMethodId,
      packId: entry.packId,
      realmRoman: entry.realmRoman,
    });

    if (entry.subVariants) {
      for (let i = 0; i < entry.subVariants.length; i++) {
        const sv = entry.subVariants[i];
        pushItem({
          id: `${entry.id}-sub-${i}`,
          kind: sv.packId ? "instant_pack" : "curated_plan",
          titleZh: `${entry.realmRoman} · ${sv.labelZh}`,
          titleEn: `${entry.realmRoman} · ${sv.labelEn}`,
          displayName: sv.query,
          query: sv.query,
          hintZh: `细分子方向 · 推荐底座「${resolvePoolZhLabel(sv.poolId || entry.recommendedPoolId)}」`,
          hintEn: `Focused sub-angle in recommended pool`,
          recommendedPoolId: sv.poolId || entry.recommendedPoolId,
          excludeTerms: sv.excludeTerms || entry.excludeTerms || [],
          packId: sv.packId,
          realmRoman: entry.realmRoman,
        });
      }
    }
  }

  return {
    plan: primaryPlan,
    results: results.slice(0, 10),
  };
}
