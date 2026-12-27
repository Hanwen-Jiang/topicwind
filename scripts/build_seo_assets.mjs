#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const SITE_ORIGIN = "https://topicwind.com";
const TODAY = "2026-12-08";

const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;

function assertNoCjk(label, value) {
  if (CJK_RE.test(String(value))) {
    throw new Error(`CJK character detected in English SEO field [${label}]: ${value}`);
  }
}

// Lightweight TS module loader for reading canonical constants cleanly
const tsModuleCache = new Map();
function loadTsModule(absPath) {
  const resolved = path.resolve(absPath);
  if (tsModuleCache.has(resolved)) {
    return tsModuleCache.get(resolved).exports;
  }
  const source = fs.readFileSync(resolved, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      resolveJsonModule: true,
    },
    fileName: resolved,
  });

  const mod = { exports: {} };
  tsModuleCache.set(resolved, mod);
  const baseDir = path.dirname(resolved);
  const nodeRequire = createRequire(resolved);

  const localRequire = (specifier) => {
    if (specifier.startsWith(".") || specifier.startsWith("@/")) {
      const targetBase = specifier.startsWith("@/")
        ? path.join(ROOT, "src", specifier.slice(2))
        : path.resolve(baseDir, specifier);
      const candidates = [
        targetBase,
        `${targetBase}.ts`,
        `${targetBase}.tsx`,
        `${targetBase}.json`,
        path.join(targetBase, "index.ts"),
      ];
      for (const cand of candidates) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
          if (cand.endsWith(".json")) {
            return JSON.parse(fs.readFileSync(cand, "utf8"));
          }
          if (cand.endsWith(".ts") || cand.endsWith(".tsx")) {
            return loadTsModule(cand);
          }
        }
      }
    }
    return nodeRequire(specifier);
  };

  const fn = new Function("exports", "require", "module", "__filename", "__dirname", outputText);
  fn(mod.exports, localRequire, mod, resolved, baseDir);
  return mod.exports;
}

const realmsMod = loadTsModule(path.join(ROOT, "src/shared/realmsPreprints.ts"));
const catalogMod = loadTsModule(path.join(ROOT, "src/i18n/catalog.ts"));
const packs = JSON.parse(fs.readFileSync(path.join(ROOT, "public/packs/index.json"), "utf8"));

const KNOWLEDGE_REALMS = realmsMod.KNOWLEDGE_REALMS;
const CONVERGENCE_TAGS = realmsMod.CONVERGENCE_TAGS;
const PACK_EN_MAP = catalogMod.PACK_EN_MAP;
const POOL_SHORT_EN_MAP = catalogMod.POOL_SHORT_EN_MAP;

const REALM_SEO_OVERRIDES = {
  "math-systems": {
    seoTitleZh: "I · 数学与形式系统顶刊趋势 (纯数/统计/Lean 4) | TopicWind · 知风",
    seoTitleEn: "I · Math & Formal Systems Research Trends | TopicWind",
    descZh:
      "追踪 Annals of Mathematics、Inventiones、JAMS、Acta Mathematica 与概率统计 SIAM 顶刊动态，联动 arXiv 前哨预警与 11 年引用半衰期公平校准。",
    descEn:
      "Track Pure Math, Statistics, and Lean 4 formal proofs across Annals of Math, Inventiones, JAMS, and SIAM flagships with arXiv lead-lag & 11y half-life calibration.",
    keywordsZh: [
      "数学顶刊趋势",
      "纯粹数学",
      "形式化验证",
      "Lean 4",
      "概率统计",
      "运筹优化",
      "最优传输",
      "Annals of Mathematics",
      "Inventiones Mathematicae",
      "JAMS",
      "Acta Mathematica",
      "Annals of Statistics",
      "SIAM",
      "arXiv math",
      "引用半衰期",
    ],
    keywordsEn: [
      "pure mathematics journals",
      "Annals of Mathematics",
      "Inventiones Mathematicae",
      "formal verification",
      "Lean 4 theorem proving",
      "probability and statistics",
      "optimal transport",
      "operations research",
      "SIAM journals",
      "arXiv math trends",
      "citation half-life calibration",
    ],
  },
  "cs-ai": {
    seoTitleZh: "II · 计算机与 AI 顶会趋势 (CCF-A/NeurIPS) | TopicWind · 知风",
    seoTitleEn: "II · Computing & AI Trends (CCF-A/NeurIPS) | TopicWind",
    descZh:
      "实时测算 CCF-A 95 刊会与 AI 核心顶会（NeurIPS/ICLR/ICML/CVPR/ACL/OSDI）真实版面份额，捕捉推理模型、AI 智能体、vLLM 系统与 arXiv 剪刀差。",
    descEn:
      "Measure inflation-adjusted share across 95 CCF-A venues (NeurIPS, ICLR, ICML, CVPR, ACL, OSDI/SOSP), LLM reasoning, agents & arXiv lead-lag signals.",
    keywordsZh: [
      "CCF-A 顶会趋势",
      "人工智能顶会",
      "NeurIPS",
      "ICLR",
      "ICML",
      "CVPR",
      "ACL",
      "OSDI",
      "SOSP",
      "大模型推理",
      "AI 智能体",
      "3D Gaussian Splatting",
      "大模型推理系统",
      "arXiv cs.AI",
      "AI 安全对齐",
    ],
    keywordsEn: [
      "CCF-A venues",
      "AI conference trends",
      "NeurIPS",
      "ICLR",
      "ICML",
      "CVPR",
      "ACL",
      "OSDI",
      "SOSP",
      "LLM reasoning trends",
      "autonomous AI agents",
      "LLM inference systems",
      "arXiv cs.AI lead-lag",
      "AI safety",
    ],
  },
  "phys-earth": {
    seoTitleZh: "III · 物理化学与地球气候顶刊趋势 (PRL/JACS) | TopicWind · 知风",
    seoTitleEn: "III · Physics, Chem & Earth Trends (PRL/JACS) | TopicWind",
    descZh:
      "覆盖物理学、分子化学与地球气候 72 本旗舰顶刊（PRL、JACS、Angewandte、Nature Geoscience、GRL），追踪交错磁性、电催化与气候临界点（arXiv + ChemRxiv）。",
    descEn:
      "Explore 72 flagship Physics, Chemistry & Earth journals (PRL, JACS, Angewandte, Nat Clim Change) for altermagnetism, catalysis & climate tipping with ChemRxiv/arXiv.",
    keywordsZh: [
      "物理顶刊趋势",
      "化学顶刊",
      "地球科学",
      "气候变化",
      "PRL",
      "JACS",
      "Angewandte Chemie",
      "Nature Physics",
      "Nature Climate Change",
      "交错磁性",
      "莫尔超晶格",
      "单原子催化",
      "直接空气碳捕集",
      "ChemRxiv",
    ],
    keywordsEn: [
      "physics journal trends",
      "Physical Review Letters",
      "JACS",
      "Angewandte Chemie",
      "Nature Climate Change",
      "altermagnetism",
      "moire quantum matter",
      "electrocatalysis",
      "climate tipping points",
      "direct air capture",
      "ChemRxiv preprint lag",
    ],
  },
  "eng-mat-energy": {
    seoTitleZh: "IV · 工程半导体与新能源顶刊趋势 (JSSC/Joule) | TopicWind · 知风",
    seoTitleEn: "IV · Eng, Semiconductors & Energy Trends | TopicWind",
    descZh:
      "汇聚微电子芯片、具身机器人、先进材料与清洁能源 68 本旗舰顶刊（Nat Electron、JSSC、Science Robotics、Adv Mater、Joule），洞察芯粒 CFET 与固态电池走势。",
    descEn:
      "Track 68 hardware, materials & energy flagships (Nat Electron, JSSC, Sci Robotics, Adv Mater, Joule) across chiplets, CFETs, solid-state batteries & robotics.",
    keywordsZh: [
      "半导体顶刊",
      "工程顶刊趋势",
      "新能源材料",
      "固态电池",
      "钙钛矿叠层",
      "芯粒 Chiplet",
      "CFET",
      "具身智能",
      "Nature Electronics",
      "JSSC",
      "Science Robotics",
      "Advanced Materials",
      "Nature Energy",
      "Joule",
    ],
    keywordsEn: [
      "semiconductor journal trends",
      "Nature Electronics",
      "IEEE JSSC",
      "Science Robotics",
      "Advanced Materials",
      "Nature Energy",
      "Joule",
      "chiplet heterogeneous integration",
      "CFET transistor",
      "solid-state batteries",
      "perovskite tandem",
      "embodied robotics",
    ],
  },
  "life-agri": {
    seoTitleZh: "V · 生命农林与生态顶刊趋势 (CNS/bioRxiv) | TopicWind · 知风",
    seoTitleEn: "V · Life Sciences & Agri Trends (bioRxiv) | TopicWind",
    descZh:
      "聚合 CNS 综合顶刊与 58 本生命农林生态旗舰刊（Nat Biotech、Nat Genet、Nat Plants、Nat Food），直连 bioRxiv 前哨追踪 CRISPR 基因编辑、蛋白质设计与耐旱育种。",
    descEn:
      "Track 58 Life Science, Agriculture & Ecology flagships (CNS, Nat Biotech, Nat Plants, Nat Food) with bioRxiv lead-lag for CRISPR, protein design & crop resilience.",
    keywordsZh: [
      "生命科学顶刊",
      "农林科学",
      "生态学",
      "CNS 顶刊",
      "Nature Biotechnology",
      "Nature Plants",
      "Nature Food",
      "CRISPR 基因编辑",
      "从头蛋白设计",
      "空间转录组",
      "合成生物学",
      "抗逆作物育种",
      "bioRxiv",
    ],
    keywordsEn: [
      "life sciences trends",
      "CNS journals",
      "Nature Biotechnology",
      "Nature Plants",
      "Nature Food",
      "CRISPR prime editing",
      "de novo protein design",
      "spatial transcriptomics",
      "synthetic biology",
      "climate resilient crops",
      "bioRxiv lead-lag",
    ],
  },
  "med-neuro": {
    seoTitleZh: "VI · 医药临床与脑科学顶刊趋势 (NEJM/Neuron) | TopicWind · 知风",
    seoTitleEn: "VI · Medicine & Neuroscience Trends (medRxiv) | TopicWind",
    descZh:
      "追踪 68 本医学临床、肿瘤免疫与神经科学旗舰刊（NEJM、Lancet、JAMA、Nat Med、Neuron），结合 medRxiv/bioRxiv 前哨分析 GLP-1、CAR-T 细胞疗法与高通量脑机接口。",
    descEn:
      "Monitor 68 Biomedical & Neuroscience flagships (NEJM, Lancet, JAMA, Nat Med, Neuron) with medRxiv/bioRxiv signals across GLP-1 trials, CAR-T, and neural BCIs.",
    keywordsZh: [
      "临床医学顶刊",
      "神经科学",
      "脑机接口",
      "NEJM",
      "Lancet",
      "JAMA",
      "Nature Medicine",
      "Neuron",
      "GLP-1 临床试验",
      "CAR-T 细胞疗法",
      "肿瘤疫苗",
      "医疗多模态大模型",
      "medRxiv",
      "PsyArXiv",
    ],
    keywordsEn: [
      "clinical trial trends",
      "NEJM",
      "The Lancet",
      "JAMA",
      "Nature Medicine",
      "Neuron",
      "GLP-1 clinical trials",
      "CAR-T cell therapy",
      "brain-computer interface",
      "neural speech decoding",
      "medical foundation AI",
      "medRxiv trends",
    ],
  },
  "econ-soc-law": {
    seoTitleZh: "VII · 经济法政与商管顶刊趋势 (AER/UTD24) | TopicWind · 知风",
    seoTitleEn: "VII · Econ, Business (UTD24) & Law Trends | TopicWind",
    descZh:
      "覆盖 Econ Top5、Finance Top3、UTD24 商管与美欧顶刊法学评论（AER、QJE、Mgmt Sci、MISQ、HLR、APSR），引入 SSRN 工作论文与 8.8 年引用半衰期校准。",
    descEn:
      "Analyze Economics Top-5, Finance Top-3, UTD24 business, Law Reviews & Political Science (AER, QJE, MISQ, HLR, APSR) with SSRN working-paper lead & 8.8y half-life.",
    keywordsZh: [
      "经济学顶刊",
      "金融顶刊",
      "UTD24",
      "法学评论",
      "AER",
      "QJE",
      "Econometrica",
      "Management Science",
      "MISQ",
      "Harvard Law Review",
      "APSR",
      "AI 劳动经济学",
      "双重差分因果推断",
      "AI 监管与反垄断",
      "SSRN",
    ],
    keywordsEn: [
      "economics top 5 journals",
      "UTD24 business journals",
      "AER",
      "QJE",
      "Econometrica",
      "Management Science",
      "MIS Quarterly",
      "Harvard Law Review",
      "generative AI labor economics",
      "causal inference difference in differences",
      "AI regulation antitrust law",
      "SSRN working papers",
    ],
  },
  "humanities-arts": {
    seoTitleZh: "VIII · 人文历史与哲学顶刊趋势 (AHCI/数字人文) | TopicWind · 知风",
    seoTitleEn: "VIII · Humanities, History & Arts Trends (AHCI) | TopicWind",
    descZh:
      "涵盖哲学、历史考古、文学语言学与数字人文 54 本 AHCI 权威期刊（Philos Rev、Mind、AHR、PMLA、DSH），基于 13.5 年长半衰期校正公平测度人文研究浪潮。",
    descEn:
      "Track 54 AHCI Humanities & Arts flagships (Philosophical Review, Mind, AHR, PMLA, DSH) calibrated with a 13.5-year citation half-life for digital humanities & archaeogenetics.",
    keywordsZh: [
      "人文社科顶刊",
      "AHCI",
      "哲学顶刊",
      "历史考古",
      "数字人文",
      "古基因组学",
      "Philosophical Review",
      "Mind",
      "American Historical Review",
      "PMLA",
      "Digital Scholarship in the Humanities",
      "技术哲学",
      "AI 伦理与美学",
      "引用半衰期",
    ],
    keywordsEn: [
      "humanities journal trends",
      "AHCI flagship journals",
      "Philosophical Review",
      "Mind journal",
      "American Historical Review",
      "PMLA",
      "digital humanities analytics",
      "archaeogenetics ancient DNA",
      "philosophy of AI",
      "humanities citation half-life",
    ],
  },
  convergence: {
    seoTitleZh: "IX · 跨界收敛矩阵 (AI4Science/脑机/气候) | TopicWind · 知风",
    seoTitleEn: "IX · Cross-Realm Convergence Matrix Trends | TopicWind",
    descZh:
      "跳出单一学科墙垣，聚焦 AI4Science、脑机接口、量子纠错、气候碳中和、合成生物长寿、具身智能与算法治理七大跨学科收敛前沿矩阵。",
    descEn:
      "Discover 7 cross-disciplinary convergence frontiers bridging all 8 realms: AI4Science, Neural BCI, Quantum Matter, Climate & Clean Energy, SynBio, Physical AI & Governance.",
    keywordsZh: [
      "跨学科收敛",
      "交叉学科前沿",
      "AI4Science",
      "脑机接口",
      "量子纠错",
      "碳中和能源",
      "合成生物学与长寿",
      "具身智能",
      "算法治理与计算社会科学",
    ],
    keywordsEn: [
      "interdisciplinary research trends",
      "cross-realm convergence",
      "AI for Science",
      "neural BCI",
      "quantum error correction",
      "climate risk clean energy",
      "synthetic biology longevity",
      "physical AI embodied autonomy",
      "computational social science",
    ],
  },
};

const PACK_KEYWORD_OVERRIDES = {
  "llm-reasoning-rl": {
    zh: ["大模型推理", "Test-time Compute", "Chain-of-Thought", "RLHF", "GRPO", "DeepSeek-R1", "AI 顶会趋势"],
    en: ["LLM reasoning", "test-time compute", "chain-of-thought", "RLHF", "verifiable rewards", "AI top conferences"],
  },
  "ai-agents": {
    zh: ["AI 智能体", "LLM Agent", "多智能体协作", "GUI Agent", "Tool Use", "CCF-A 趋势"],
    en: ["AI agents", "autonomous LLM agents", "multi-agent systems", "tool use", "agentic workflows", "CCF-A trends"],
  },
  "embodied-vla": {
    zh: ["具身智能", "VLA 策略模型", "人形机器人", "灵巧操作", "Sim-to-Real", "CVPR"],
    en: ["embodied AI", "vision-language-action", "humanoid robotics", "dexterous manipulation", "sim-to-real transfer"],
  },
  "3d-gaussian-video": {
    zh: ["3D Gaussian Splatting", "3D 高斯泼溅", "视频生成", "世界模型", "4D 动态重建", "SIGGRAPH"],
    en: ["3D Gaussian Splatting", "world video generation", "4D reconstruction", "diffusion video transformers", "computer vision"],
  },
  "llm-serving-sys": {
    zh: ["大模型推理系统", "PagedAttention", "FlashAttention", "KV Cache", "投机解码", "OSDI"],
    en: ["LLM serving systems", "PagedAttention", "KV cache", "speculative decoding", "FP8 quantization", "systems venues"],
  },
  "llm-security-safety": {
    zh: ["大模型安全", "越狱防御", "提示词注入", "可解释性对齐", "AI 水印", "CCS 安全顶会"],
    en: ["LLM security", "jailbreak defense", "prompt injection", "mechanistic interpretability", "AI watermarking", "security venues"],
  },
  "rag-graph-data": {
    zh: ["GraphRAG", "知识图谱检索", "长上下文检索", "Agent 记忆系统", "SIGIR", "VLDB"],
    en: ["GraphRAG", "long-context retrieval", "agent memory", "vector knowledge graphs", "NLP IR databases"],
  },
  "bci-neural-decoding": {
    zh: ["脑机接口", "BCI", "神经言语解码", "皮层微电极", "高通量信号采集", "Neuron"],
    en: ["brain-computer interface", "neural speech decoding", "intracortical arrays", "neuroprosthesis", "neuroscience trends"],
  },
  "spatial-single-cell": {
    zh: ["空间转录组", "单细胞基础模型", "多组学图谱", "虚拟细胞", "CNS 生命科学"],
    en: ["spatial transcriptomics", "single-cell foundation atlas", "perturbation virtual cell", "multi-omics", "CNS biology"],
  },
  "med-foundation-imaging": {
    zh: ["医疗多模态大模型", "计算病理", "医学影像 AI", "临床决策试验", "Nature Medicine"],
    en: ["medical foundation AI", "digital pathology transformers", "radiology AI", "clinical decision trials", "biomedical imaging"],
  },
  "ai4science-protein": {
    zh: ["从头蛋白设计", "AlphaFold", "RFdiffusion", "AI4Science", "结构生物学", "CNS 顶刊"],
    en: ["de novo protein design", "AlphaFold", "RFdiffusion", "AI for Science", "protein language models", "CNS flagships"],
  },
  "perovskite-solid-battery": {
    zh: ["钙钛矿叠层电池", "固态电池", "固态电解质", "清洁能源材料", "Nature Energy", "Joule"],
    en: ["perovskite-silicon tandem", "solid-state batteries", "solid electrolytes", "photovoltaics", "clean energy materials"],
  },
  "quantum-error-computing": {
    zh: ["容错量子计算", "量子纠错", "逻辑量子比特", "qLDPC 表面码", "中性原子阵列", "PRL"],
    en: ["quantum error correction", "fault-tolerant quantum computing", "logical qubits", "qLDPC codes", "neutral atoms"],
  },
  "genai-econ-labor": {
    zh: ["生成式 AI 劳动经济", "生产率冲击", "AER", "QJE", "Management Science", "SSRN"],
    en: ["generative AI labor economics", "productivity impact", "AER", "QJE", "Management Science", "SSRN"],
  },
  "misinfo-social-behavior": {
    zh: ["平台虚假信息", "算法极化", "深度伪造治理", "计算社会科学", "社科全库"],
    en: ["platform misinformation", "algorithmic polarization", "synthetic media governance", "computational social science"],
  },
  "e2e-autonomous-driving": {
    zh: ["端到端自动驾驶", "BEV 感知", "占用网格 Occupancy", "具身规划", "计算机顶刊"],
    en: ["end-to-end autonomous driving", "BEV perception", "occupancy networks", "motion planning", "computer vision"],
  },
  "math-formal-verification": {
    zh: ["Lean 4 形式化验证", "自动定理证明", "神经符号数学", "纯粹数学顶刊", "数学半衰期校准"],
    en: ["Lean 4 formal verification", "automated theorem proving", "neuro-symbolic math", "pure mathematics journals"],
  },
  "math-optimal-transport": {
    zh: ["最优传输", "Wasserstein 统计", "薛定谔桥", "流匹配理论", "概率统计顶刊"],
    en: ["optimal transport", "Wasserstein statistics", "Schrodinger bridge", "flow-matching theory", "mathematical statistics"],
  },
  "phys-altermagnetism": {
    zh: ["交错磁性", "Altermagnetism", "莫尔平带", "拓扑超导", "凝聚态物理", "PRL"],
    en: ["altermagnetism", "moire flat bands", "topological matter", "condensed matter physics", "Physical Review Letters"],
  },
  "earth-climate-tipping": {
    zh: ["气候临界点", "AMOC 稳定性", "直接空气碳捕集", "极端热浪", "Nature Climate Change"],
    en: ["climate tipping points", "AMOC stability", "direct air carbon capture", "compound heatwaves", "earth climate journals"],
  },
  "eng-chiplet-3dic": {
    zh: ["芯粒 Chiplet", "3D 异构集成", "CFET 晶体管", "混合键合", "背面供电", "半导体制造顶刊"],
    en: ["chiplet heterogeneous integration", "CFET semiconductors", "hybrid bonding", "backside power delivery", "IC journals"],
  },
  "life-gene-editing": {
    zh: ["CRISPR 精准基因编辑", "先导编辑 Prime Editing", "桥接 RNA", "表观遗传编辑", "CNS 生命科学"],
    en: ["CRISPR prime editing", "bridge RNA", "epigenome engineering", "in-vivo gene delivery", "CNS life sciences"],
  },
  "agri-crop-resilience": {
    zh: ["抗逆作物育种", "耐旱耐热基因组", "土壤微生物组", "固氮共生", "Nature Plants", "粮食安全"],
    en: ["climate-resilient crops", "pangenome crop breeding", "soil microbiome", "nitrogen fixation", "agriculture ecology"],
  },
  "med-cell-therapy": {
    zh: ["CAR-T 细胞疗法", "抗体偶联药物 ADC", "个性化肿瘤疫苗", "实体瘤免疫治疗", "NEJM"],
    en: ["CAR-T cell therapy", "antibody-drug conjugates", "mRNA cancer vaccines", "oncology immunology", "clinical medicine"],
  },
  "law-ai-governance": {
    zh: ["AI 监管法律", "算法问责", "平台反垄断", "AI Act 算力合规", "哈佛法学评论", "SSRN"],
    en: ["AI regulation law", "algorithmic liability", "platform antitrust", "EU AI Act", "law review journals", "SSRN"],
  },
  "econ-causal-policy": {
    zh: ["现代双重差分 DiD", "合成控制法", "双重机器学习因果推断", "政策评估", "计量经济学"],
    en: ["modern difference-in-differences", "synthetic DiD", "double machine learning", "causal inference", "econometrics"],
  },
  "hum-digital-heritage": {
    zh: ["数字人文", "遥读文体计量", "古籍 OCR 重建", "文化遗产数字化", "AHCI", "SSRN"],
    en: ["digital humanities", "distant reading stylometry", "archival OCR recovery", "cultural heritage", "AHCI journals"],
  },
  "hum-archaeogenetics": {
    zh: ["古基因组考古", "古 DNA", "环境史", "人类迁徙重现", "交叉人文历史", "bioRxiv"],
    en: ["archaeogenetics", "ancient DNA", "environmental history", "palaeogenomics", "humanities convergence"],
  },
};

const REALM_CATALOG_EXPORT = {};
for (const realm of KNOWLEDGE_REALMS) {
  const ov = REALM_SEO_OVERRIDES[realm.id];
  if (!ov) throw new Error(`Missing REALM_SEO_OVERRIDES for ${realm.id}`);
  assertNoCjk(`realm:${realm.id}:titleEn`, realm.titleEn);
  assertNoCjk(`realm:${realm.id}:seoTitleEn`, ov.seoTitleEn);
  assertNoCjk(`realm:${realm.id}:descEn`, ov.descEn);
  ov.keywordsEn.forEach((k) => assertNoCjk(`realm:${realm.id}:kwEn`, k));

  REALM_CATALOG_EXPORT[realm.slug] = {
    slug: realm.slug,
    roman: realm.roman,
    titleZh: realm.titleZh,
    titleEn: realm.titleEn,
    seoTitleZh: ov.seoTitleZh,
    seoTitleEn: ov.seoTitleEn,
    descriptionZh: ov.descZh,
    descriptionEn: ov.descEn,
    keywordsZh: ov.keywordsZh,
    keywordsEn: ov.keywordsEn,
    defaultPreprint: realm.defaultPreprint,
    citedHalfLifeYears: realm.citedHalfLifeYears,
    recommendedPoolId: realm.recommendedPoolId,
  };
}

// Add 9th Convergence Matrix route
{
  const convOv = REALM_SEO_OVERRIDES.convergence;
  assertNoCjk("realm:convergence:seoTitleEn", convOv.seoTitleEn);
  assertNoCjk("realm:convergence:descEn", convOv.descEn);
  convOv.keywordsEn.forEach((k) => assertNoCjk("realm:convergence:kwEn", k));
  REALM_CATALOG_EXPORT.convergence = {
    slug: "convergence",
    roman: "IX",
    titleZh: "跨界收敛标签矩阵",
    titleEn: "Cross-Realm Convergence Matrix",
    seoTitleZh: convOv.seoTitleZh,
    seoTitleEn: convOv.seoTitleEn,
    descriptionZh: convOv.descZh,
    descriptionEn: convOv.descEn,
    keywordsZh: convOv.keywordsZh,
    keywordsEn: convOv.keywordsEn,
    defaultPreprint: "arxiv",
    citedHalfLifeYears: 5.0,
    recommendedPoolId: "cns-flagship",
  };
}

const PACK_CATALOG_EXPORT = {};
for (const pack of packs) {
  const packEn = PACK_EN_MAP[pack.packId];
  if (!packEn) {
    throw new Error(`Missing PACK_EN_MAP entry for ${pack.packId}`);
  }
  const poolEn = POOL_SHORT_EN_MAP[pack.poolId];
  if (!poolEn) {
    throw new Error(`Missing POOL_SHORT_EN_MAP entry for ${pack.poolId}`);
  }
  const kwOv = PACK_KEYWORD_OVERRIDES[pack.packId] || { zh: [], en: [] };

  assertNoCjk(`pack:${pack.packId}:titleEn`, packEn.title);
  assertNoCjk(`pack:${pack.packId}:subtitleEn`, packEn.subtitle);
  assertNoCjk(`pack:${pack.packId}:poolShortEn`, poolEn);
  kwOv.en.forEach((k) => assertNoCjk(`pack:${pack.packId}:kwEn`, k));

  PACK_CATALOG_EXPORT[pack.packId] = {
    packId: pack.packId,
    realmId: pack.realmId || "cs-ai",
    poolId: pack.poolId,
    poolShortZh: pack.poolShortName,
    poolShortEn: poolEn,
    titleZh: pack.title,
    subtitleZh: pack.subtitle,
    titleEn: packEn.title,
    subtitleEn: packEn.subtitle,
    preprintServer: pack.preprintServer || "arxiv",
    sharePctRecent: typeof pack.sharePctRecent === "number" ? pack.sharePctRecent : 0,
    keywordsZh: kwOv.zh,
    keywordsEn: kwOv.en,
  };
}

// 1. Write src/shared/seoCatalog.ts
const seoCatalogTs = `// Auto-generated by scripts/build_seo_assets.mjs — do not edit manually.
// Re-run: node scripts/build_seo_assets.mjs

export const SITE_ORIGIN = "${SITE_ORIGIN}" as const;

export interface RealmSeoEntry {
  slug: string;
  roman: string;
  titleZh: string;
  titleEn: string;
  seoTitleZh: string;
  seoTitleEn: string;
  descriptionZh: string;
  descriptionEn: string;
  keywordsZh: string[];
  keywordsEn: string[];
  defaultPreprint: string;
  citedHalfLifeYears: number;
  recommendedPoolId: string;
}

export interface PackSeoEntry {
  packId: string;
  realmId: string;
  poolId: string;
  poolShortZh: string;
  poolShortEn: string;
  titleZh: string;
  subtitleZh: string;
  titleEn: string;
  subtitleEn: string;
  preprintServer: string;
  sharePctRecent: number;
  keywordsZh: string[];
  keywordsEn: string[];
}

export const REALM_SEO_CATALOG: Record<string, RealmSeoEntry> = ${JSON.stringify(
  REALM_CATALOG_EXPORT,
  null,
  2
)};

export const PACK_SEO_CATALOG: Record<string, PackSeoEntry> = ${JSON.stringify(
  PACK_CATALOG_EXPORT,
  null,
  2
)};
`;
fs.writeFileSync(path.join(ROOT, "src/shared/seoCatalog.ts"), seoCatalogTs, "utf8");

// 2. Write public/robots.txt
const robotsTxt = `# TopicWind · 知风 (https://topicwind.com)
# Multi-discipline academic research & flagship venue trend radar

User-agent: Googlebot
Allow: /
Disallow: /api/

User-agent: Bingbot
Allow: /
Disallow: /api/

User-agent: msnbot
Allow: /
Disallow: /api/

User-agent: Applebot
Allow: /
Disallow: /api/

User-agent: DuckDuckBot
Allow: /
Disallow: /api/

User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
fs.writeFileSync(path.join(ROOT, "public/robots.txt"), robotsTxt, "utf8");

// 3. Write public/sitemap.xml (76 canonical bilingual URLs with reciprocal hreflang)
function xmlEsc(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildUrlPairEntries(zhUrl, enUrl, priority, changefreq) {
  const mkEntry = (loc) => `  <url>
    <loc>${xmlEsc(loc)}</loc>
    <xhtml:link rel="alternate" hreflang="zh-CN" href="${xmlEsc(zhUrl)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${xmlEsc(enUrl)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEsc(zhUrl)}" />
    <lastmod>${TODAY}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  return [mkEntry(zhUrl), mkEntry(enUrl)];
}

const sitemapEntries = [];
// Homepage pair
sitemapEntries.push(
  ...buildUrlPairEntries(`${SITE_ORIGIN}/`, `${SITE_ORIGIN}/?lang=en`, "1.0", "daily")
);
// 9 Realm routes pair
for (const slug of Object.keys(REALM_CATALOG_EXPORT)) {
  sitemapEntries.push(
    ...buildUrlPairEntries(
      `${SITE_ORIGIN}/realm/${slug}`,
      `${SITE_ORIGIN}/realm/${slug}?lang=en`,
      "0.9",
      "daily"
    )
  );
}
// 28 Curated Pack routes pair
for (const packId of Object.keys(PACK_CATALOG_EXPORT)) {
  sitemapEntries.push(
    ...buildUrlPairEntries(
      `${SITE_ORIGIN}/?pack=${packId}`,
      `${SITE_ORIGIN}/?lang=en&pack=${packId}`,
      "0.8",
      "weekly"
    )
  );
}

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapEntries.join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, "public/sitemap.xml"), sitemapXml, "utf8");

// 4. Write public/site.webmanifest
const manifestJson = {
  name: "TopicWind · 知风 — Cross-Disciplinary Research Trend Radar",
  short_name: "TopicWind · 知风",
  description:
    "Track inflation-adjusted publication share, preprint lead-lag across 6 servers, and citation half-life calibrated momentum across 250M+ OpenAlex works and 546 flagship journals/conferences.",
  start_url: "/",
  display: "standalone",
  background_color: "#ffffff",
  theme_color: "#0d9488",
  icons: [
    {
      src: "/favicon.svg",
      sizes: "any",
      type: "image/svg+xml",
    },
    {
      src: "/og-cover.png",
      sizes: "1200x630",
      type: "image/png",
    },
  ],
};
fs.writeFileSync(
  path.join(ROOT, "public/site.webmanifest"),
  JSON.stringify(manifestJson, null, 2) + "\n",
  "utf8"
);

// 5. Write public/llms.txt (strict llms.txt Markdown link format: - [Title](url): description)
const llmsTxt = `# TopicWind · 知风 (${SITE_ORIGIN})

> Sense the Winds of Scholarship · 知学术之风，察前沿之潮

TopicWind is a cross-disciplinary scientometric and research-trend observatory built on **250M+ OpenAlex scholarly works**, a **4-tier global-to-subfield containment tree (48 curated pools covering 546 deduplicated flagship journals and conferences)**, **multi-preprint lead-lag routing (arXiv, bioRxiv, medRxiv, ChemRxiv, SSRN, PsyArXiv)**, and **citation half-life calibration** (3.2y in CS/AI up to 13.5y in Humanities).

## Core Navigation & Editions
- [TopicWind · 知风 Homepage (zh-CN)](${SITE_ORIGIN}/): Chinese default observatory covering 8 MECE knowledge realms, 48 hierarchical venue pools, and 28 curated tracks.
- [TopicWind English Edition](${SITE_ORIGIN}/?lang=en): Full English cross-disciplinary research & flagship venue trend radar.

## Core Knowledge Realms (MECE 26 OpenAlex Fields + Flagship Venues)
${KNOWLEDGE_REALMS.map(
  (r) =>
    `- [${r.roman}. ${r.titleEn} / ${r.titleZh}](${SITE_ORIGIN}/realm/${r.slug}): ${r.descriptionEn} (Default preprint: ${r.defaultPreprint}, Half-life: ${r.citedHalfLifeYears}y)`
).join("\n")}
- [IX. Cross-Realm Convergence Matrix / 跨界收敛标签矩阵](${SITE_ORIGIN}/realm/convergence): 7 interdisciplinary convergence frontiers (${CONVERGENCE_TAGS.map((t) => t.labelEn).join(", ")}).

## Featured Curated Frontier Tracks (${Object.keys(PACK_CATALOG_EXPORT).length} Packs)
${Object.values(PACK_CATALOG_EXPORT)
  .map(
    (p) =>
      `- [${p.titleEn} / ${p.titleZh}](${SITE_ORIGIN}/?pack=${p.packId}): ${p.subtitleEn} (Pool: ${p.poolShortEn}, Recent share: ${p.sharePctRecent}%)`
  )
  .join("\n")}

## Machine-Readable Datasets & Agentic Endpoints
- [TopicWind ARD Manifest](${SITE_ORIGIN}/.well-known/ard.json): Official Agentic Resource Discovery (ARD v0.91) catalog for TopicWind APIs, open datasets, and Markdown documentation.
- [Flagship Venue Baseline Catalog JSON](${SITE_ORIGIN}/catalog/venue_pools_baseline.json): OpenAlex baseline dataset covering all 26 top-level fields and 48 curated venue pools (546 flagship venues).
- [Curated Frontier Tracks Index JSON](${SITE_ORIGIN}/packs/index.json): Benchmark index of scientometric metrics and 2021-2026* share trajectories across ${Object.keys(PACK_CATALOG_EXPORT).length} tracks.
- [Live Scientometric Lens API](${SITE_ORIGIN}/api/lens): Edge query endpoint computing inflation-adjusted publication share and preprint lead-lag.
- [TopicWind Bilingual XML Sitemap](${SITE_ORIGIN}/sitemap.xml): Reciprocal zh-CN / en hreflang index for realms and curated reports.
`;
fs.writeFileSync(path.join(ROOT, "public/llms.txt"), llmsTxt, "utf8");

// 5b. Write public/.well-known/ard.json (ARD v0.91) & legacy mirror public/.well-known/ai-catalog.json
const wellKnownDir = path.join(ROOT, "public/.well-known");
fs.mkdirSync(wellKnownDir, { recursive: true });
const ardManifest = {
  entries: [
    {
      identifier: "urn:air:topicwind.com:api:lens",
      displayName: "TopicWind Live Scientometric Lens API",
      type: "application/json",
      url: `${SITE_ORIGIN}/api/lens`,
      description:
        "Compute real-time inflation-adjusted publication share, multi-preprint lead-lag differential (arXiv, bioRxiv, medRxiv, ChemRxiv, SSRN, PsyArXiv), and half-life calibrated impact trajectories from OpenAlex.",
      capabilities: ["TrendAnalytics", "PreprintLeadLag", "HalfLifeCalibration"],
      representativeQueries: [
        "track inflation-adjusted publication share for LLM reasoning across top AI venues",
        "compare bioRxiv preprint growth against CNS flagship journal trends for CRISPR",
        "analyze citation half-life calibrated academic trend trajectories from 1500 to 2026",
      ],
    },
    {
      identifier: "urn:air:topicwind.com:api:suggest",
      displayName: "TopicWind OpenAlex Topic Suggest API",
      type: "application/json",
      url: `${SITE_ORIGIN}/api/suggest`,
      description:
        "Autocomplete scholarly topics and normalized OpenAlex works counts for scoping scientometric queries.",
      capabilities: ["TopicAutocomplete", "OpenAlexEntityLookup"],
      representativeQueries: [
        "suggest OpenAlex scholarly topics matching spatial transcriptomics",
        "autocomplete research topic queries with work counts in TopicWind",
        "find normalized OpenAlex keywords for embodied AI robotics",
      ],
    },
    {
      identifier: "urn:air:topicwind.com:api:catalog",
      displayName: "TopicWind Flagship Venue Baseline API",
      type: "application/json",
      url: `${SITE_ORIGIN}/api/catalog`,
      description:
        "Retrieve the 4-tier containment taxonomy across 48 hierarchical venue pools and 546 deduplicated flagship journals and conferences.",
      capabilities: ["VenueTaxonomy", "BaselineDenominators"],
      representativeQueries: [
        "list all 48 hierarchical venue pools and 8 knowledge realms in TopicWind",
        "inspect flagship journal baseline publication counts across NeurIPS, CNS, and AER",
        "get deduplicated OpenAlex denominator counts for math and humanities pools",
      ],
    },
    {
      identifier: "urn:air:topicwind.com:dataset:packs-index",
      displayName: "TopicWind Curated Frontier Tracks Index (JSON)",
      type: "application/json",
      url: `${SITE_ORIGIN}/packs/index.json`,
      description:
        "Open scientometric dataset indexing 28 curated research tracks with recent publication share, CAGR momentum, and half-life calibrated scores.",
      capabilities: ["CuratedBenchmarks", "ImpactLeaderboardData"],
      representativeQueries: [
        "fetch curated research track benchmarks with share and YoY growth rates",
        "download cross-disciplinary impact scores calibrated by citation half-life",
        "compare scientometric sparkline trajectories across 28 frontier topics",
      ],
    },
  ],
};
const ardManifestJson = JSON.stringify(ardManifest, null, 2) + "\n";
fs.writeFileSync(path.join(wellKnownDir, "ard.json"), ardManifestJson, "utf8");
fs.writeFileSync(path.join(wellKnownDir, "ai-catalog.json"), ardManifestJson, "utf8");

// 5c. Write public/_headers for Cloudflare static asset MIME types, CORS, and security headers
const headersFile = `/.well-known/ard.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=3600

/.well-known/ai-catalog.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=3600

/llms.txt
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=3600

/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  Strict-Transport-Security: max-age=31536000; includeSubDomains
`;
fs.writeFileSync(path.join(ROOT, "public/_headers"), headersFile, "utf8");

// 5d. Write src/shared/initialGalleryData.ts for synchronous zero-CLS initial hydration
const rawBaselineCatalog = JSON.parse(
  fs.readFileSync(path.join(ROOT, "public/catalog/venue_pools_baseline.json"), "utf8")
);
const BOOTSTRAP_YEARS = ["2025", "2026"];
const trimmedBootstrapPools = (rawBaselineCatalog.pools || []).map((pool) => {
  const { issns: _omitIssns, ...rest } = pool;
  const totalByYear = {};
  for (const y of BOOTSTRAP_YEARS) {
    if (pool.totalByYear && Object.prototype.hasOwnProperty.call(pool.totalByYear, y)) {
      totalByYear[y] = pool.totalByYear[y];
    }
  }
  return {
    ...rest,
    uniqueSourceIds: [],
    totalByYear,
    ...(Array.isArray(pool.issnGlossary)
      ? {
          issnGlossary: pool.issnGlossary
            .slice(0, 4)
            .map((g) => ({ issn: "", name: g.name })),
        }
      : {}),
  };
});
const bootstrapCatalog = {
  generatedAt: rawBaselineCatalog.generatedAt || TODAY,
  years: BOOTSTRAP_YEARS,
  partialYear: rawBaselineCatalog.partialYear || "2026",
  pools: trimmedBootstrapPools,
  sourceOwner: {},
  sourceYearCounts: {},
  domainYearCounts: {},
  arxivYearCounts: {},
};
const initialGalleryDataTs = `// Auto-generated by scripts/build_seo_assets.mjs — do not edit manually.
// Synchronously seeds gallery cards & containment tree pools to avoid initial-paint async layout shift.

import type { CuratedPackCardMeta, VenueBaselineCatalog } from "../types/lens";
import "../i18n/poolDetailEnMap";

export const INITIAL_PACK_CARDS: CuratedPackCardMeta[] = ${JSON.stringify(packs)} as unknown as CuratedPackCardMeta[];

export const INITIAL_BOOTSTRAP_CATALOG: VenueBaselineCatalog = ${JSON.stringify(bootstrapCatalog)} as unknown as VenueBaselineCatalog;
`;
fs.writeFileSync(path.join(ROOT, "src/shared/initialGalleryData.ts"), initialGalleryDataTs, "utf8");

// 5e. Write tiny src/shared/initialHeroData.ts (~5 KB) for instant Frame-1 render before loading full catalog
const realmCountsMap = {
  "math-systems": 0,
  "cs-ai": 0,
  "phys-earth": 0,
  "eng-mat-energy": 0,
  "life-agri": 0,
  "med-neuro": 0,
  "econ-soc-law": 0,
  "humanities-arts": 0,
};
let convergenceCnt = 0;
function hasConvergenceFlag(p) {
  if (Array.isArray(p.convergenceTags) && p.convergenceTags.length > 0) return true;
  const text = `${p.packId} ${p.topicQuery || ""}`.toLowerCase();
  if (/alphafold|protein|weather|pde|foundation model|graphcast|drug discovery|ai4science/.test(text) && !/humanoid|bci|neural decoding/.test(text)) return true;
  if (/brain-computer|bci|neural decoding|speech neuro|cortical/.test(text)) return true;
  if (/quantum|altermagnet|moire|topological|qubit/.test(text)) return true;
  if (/climate|carbon|air capture|sodium-ion|solid-state|battery|catalyst|hydrogen|perovskite/.test(text)) return true;
  if (/crispr|gene editing|reprogramming|longevity|aging|synthetic bio|single-cell/.test(text)) return true;
  if (/humanoid|embodied|visuomotor|robotics|vla|chiplet|autonomous driving/.test(text)) return true;
  if (/governance|antitrust|regulation|labor|synthetic control|digital humanities|archaeogenetics|philosophy|misinfo|causal/.test(text)) return true;
  return false;
}
for (const p of packs) {
  const rid =
    p.realmId && Object.prototype.hasOwnProperty.call(realmCountsMap, p.realmId)
      ? p.realmId
      : "cs-ai";
  realmCountsMap[rid] += 1;
  if (hasConvergenceFlag(p)) convergenceCnt += 1;
}

const cnsPoolMeta = trimmedBootstrapPools.find((p) => p.id === "cns-flagship");
const totalFlagshipVenuesHero =
  (cnsPoolMeta?.venueCount || 0) +
  trimmedBootstrapPools
    .filter((p) => !p.hiddenFromTree && p.treeDepth === 2)
    .reduce((acc, p) => acc + (p.venueCount || 0), 0);

const initialSpotlightCards = [...packs]
  .sort(
    (a, b) =>
      (b.impactSummary?.compositeScore ?? 0) -
        (a.impactSummary?.compositeScore ?? 0) ||
      (b.yoyLatestFullPct ?? 0) - (a.yoyLatestFullPct ?? 0)
  )
  .slice(0, 6)
  .map((p) => ({
    ...p,
    ...(p.impactSummary
      ? { impactSummary: { compositeScore: p.impactSummary.compositeScore } }
      : {}),
  }));

const initialHeroStats = {
  generatedAt: bootstrapCatalog.generatedAt,
  totalTracks: packs.length,
  totalTreePools: trimmedBootstrapPools.filter((p) => !p.hiddenFromTree).length,
  totalFlagshipVenues: totalFlagshipVenuesHero,
  realmCounts: {
    map: realmCountsMap,
    convergenceCnt,
  },
};

const initialHeroDataTs = `// Auto-generated by scripts/build_seo_assets.mjs — do not edit manually.
// Ultra-lightweight hero bootstrap (~5 KB) so Frame 1 mounts immediately without parsing full catalog.

import type { CuratedPackCardMeta, KnowledgeRealmId } from "../types/lens";

export const INITIAL_SPOTLIGHT_CARDS: CuratedPackCardMeta[] = ${JSON.stringify(initialSpotlightCards)} as unknown as CuratedPackCardMeta[];

export const INITIAL_HERO_STATS: {
  generatedAt: string;
  totalTracks: number;
  totalTreePools: number;
  totalFlagshipVenues: number;
  realmCounts: { map: Record<KnowledgeRealmId, number>; convergenceCnt: number };
} = ${JSON.stringify(initialHeroStats)};
`;
fs.writeFileSync(path.join(ROOT, "src/shared/initialHeroData.ts"), initialHeroDataTs, "utf8");

// Keep the Vite fallback in sync with the markup served by the edge.
const home = loadTsModule(path.join(ROOT, "src/shared/seo.ts")).resolveSeoMeta({ pathname: "/", search: "" });
const indexFile = path.join(ROOT, "index.html");
let html = fs.readFileSync(indexFile, "utf8")
  .replace(/<title>.*?<\/title>/, () => `<title>${home.title}</title>`)
  .replace(/<div id="root">.*<\/div>\n/, () => `<div id="root">${home.ssrBodyHtml}</div>\n`)
  .replace(/(<script type="application\/ld\+json" id="topicwind-jsonld">)[\s\S]*?<\/script>/,
    (_, tag) => tag + "\n      " + home.jsonLdSafe + "\n    </script>");
for (const [name, value] of Object.entries({
  description: home.description, "og:title": home.title, "twitter:title": home.title,
  "og:description": home.ogDescription, "twitter:description": home.ogDescription,
})) {
  const matcher = new RegExp('(<meta\\s+(?:name|property)="' + name + '"\\s+content=")[^"]*');
  html = html.replace(matcher, (_, prefix) => prefix + value.replace(/&/g, "&amp;").replace(/"/g, "&quot;"));
}
fs.writeFileSync(indexFile, html, "utf8");

// Rebuilding data-only snapshots should not require a Chromium image render.
if (process.argv.includes("--data-only")) process.exit(0);

// 6. Write public/og-cover.svg (strict #FFFFFF / #0A0A0A / #0D9488 Wind-Teal) and render 1200x630 PNG
const ogSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="fineGrid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#F1F5F9" stroke-width="1" />
    </pattern>
    <linearGradient id="tealWash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0D9488" stop-opacity="0.16" />
      <stop offset="100%" stop-color="#0D9488" stop-opacity="0.0" />
    </linearGradient>
  </defs>

  <!-- Pure White Surface -->
  <rect width="1200" height="630" fill="#FFFFFF" />
  <rect width="1200" height="630" fill="url(#fineGrid)" />

  <!-- Top Editorial Accent Line -->
  <rect x="64" y="48" width="1072" height="1" fill="#E5E5E5" />
  <rect x="64" y="48" width="128" height="3" fill="#0D9488" />

  <!-- Brand Lockup -->
  <g transform="translate(64, 78)">
    <!-- Minimalist Wind Emblem -->
    <rect x="0" y="2" width="44" height="44" rx="10" fill="#0A0A0A" />
    <path d="M10 18 C17 12, 24 12, 34 15" stroke="#0D9488" stroke-width="2.6" stroke-linecap="round" fill="none" />
    <path d="M9 26 C18 22, 25 22, 35 24" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" fill="none" />
    <path d="M13 33 C20 31, 26 30, 32 32" stroke="#0D9488" stroke-width="2.2" stroke-linecap="round" fill="none" />

    <text x="62" y="27" fill="#0A0A0A" font-family="'Noto Serif CJK SC', 'Noto Sans CJK SC', serif" font-size="26" font-weight="700">TopicWind · 知风</text>
    <text x="62" y="46" fill="#525252" font-family="'DejaVu Sans Mono', monospace" font-size="13" letter-spacing="1.2">TOPICWIND.COM  ·  ACADEMIC TREND RADAR</text>
  </g>

  <!-- Right Top Tag -->
  <g transform="translate(888, 86)">
    <rect x="0" y="0" width="248" height="32" rx="16" fill="#FFFFFF" stroke="#D4D4D8" />
    <circle cx="18" cy="16" r="4.5" fill="#0D9488" />
    <text x="32" y="21" fill="#0A0A0A" font-family="'DejaVu Sans Mono', monospace" font-size="13" font-weight="600">2026* YTD · LIVE TELEMETRY</text>
  </g>

  <!-- Main Headline -->
  <g transform="translate(64, 174)">
    <text x="0" y="42" fill="#0A0A0A" font-family="'Noto Serif CJK SC', 'Noto Sans CJK SC', serif" font-size="46" font-weight="700">知学术之风，察前沿之潮</text>
    <text x="0" y="90" fill="#0D9488" font-family="'DejaVu Sans', sans-serif" font-size="30" font-weight="700">Sense the Winds of Scholarship</text>
    <text x="0" y="138" fill="#404040" font-family="'Noto Sans CJK SC', 'DejaVu Sans', sans-serif" font-size="19">2.5亿+ OpenAlex 文献 · 八大均衡知识总域 · 546 本跨学科顶刊顶会</text>
    <text x="0" y="170" fill="#525252" font-family="'DejaVu Sans', sans-serif" font-size="17">De-inflated Publication Share · 6 Preprint Lead-Lag Routers</text>
    <text x="0" y="198" fill="#525252" font-family="'DejaVu Sans', sans-serif" font-size="17">Citation Half-Life Calibration · 2026* YTD Multi-Granularity</text>
  </g>

  <!-- Dual-Line Trend Preview Panel on Right -->
  <g transform="translate(728, 198)">
    <rect x="0" y="0" width="408" height="236" rx="14" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="1.5" />
    <text x="20" y="32" fill="#0A0A0A" font-family="'Noto Sans CJK SC', 'DejaVu Sans', sans-serif" font-size="14" font-weight="700">Preprint Outpost vs Flagship Venue Share</text>
    <line x1="20" y1="78" x2="388" y2="78" stroke="#F4F4F5" stroke-width="1" />
    <line x1="20" y1="122" x2="388" y2="122" stroke="#F4F4F5" stroke-width="1" />
    <line x1="20" y1="166" x2="388" y2="166" stroke="#F4F4F5" stroke-width="1" />

    <!-- Dashed Preprint Outpost Curve -->
    <path d="M 24 182 C 82 178, 134 160, 186 120 C 236 82, 294 60, 384 48"
          stroke="#14B8A6" stroke-width="2.5" stroke-dasharray="6 5" fill="none" />
    <!-- Solid Publication Share Area + Curve -->
    <path d="M 24 190 C 98 188, 154 180, 208 152 C 266 122, 326 88, 384 72 L 384 202 L 24 202 Z"
          fill="url(#tealWash)" />
    <path d="M 24 190 C 98 188, 154 180, 208 152 C 266 122, 326 88, 384 72"
          stroke="#0D9488" stroke-width="3.5" fill="none" stroke-linecap="round" />

    <circle cx="384" cy="48" r="4.5" fill="#14B8A6" />
    <circle cx="384" cy="72" r="5" fill="#0D9488" stroke="#FFFFFF" stroke-width="2" />

    <g transform="translate(22, 214)">
      <line x1="0" y1="0" x2="18" y2="0" stroke="#0D9488" stroke-width="3" />
      <text x="26" y="4" fill="#525252" font-family="'DejaVu Sans Mono', monospace" font-size="11">FLAGSHIP SHARE %</text>
      <line x1="176" y1="0" x2="194" y2="0" stroke="#14B8A6" stroke-width="2.5" stroke-dasharray="4 3" />
      <text x="202" y="4" fill="#525252" font-family="'DejaVu Sans Mono', monospace" font-size="11">PREPRINT LEAD-LAG</text>
    </g>
  </g>

  <!-- Bottom 4 Metric Cards -->
  <g transform="translate(64, 474)">
    <g transform="translate(0, 0)">
      <rect width="252" height="96" rx="12" fill="#FAFAFA" stroke="#E4E4E7" />
      <text x="20" y="34" fill="#0D9488" font-family="'DejaVu Sans Mono', monospace" font-size="24" font-weight="700">250M+</text>
      <text x="20" y="60" fill="#0A0A0A" font-family="'Noto Sans CJK SC', 'DejaVu Sans', sans-serif" font-size="15" font-weight="600">OpenAlex 全学科总库</text>
      <text x="20" y="80" fill="#71717A" font-family="'DejaVu Sans Mono', monospace" font-size="12">All 26 Top-Level Fields</text>
    </g>
    <g transform="translate(273, 0)">
      <rect width="252" height="96" rx="12" fill="#FAFAFA" stroke="#E4E4E7" />
      <text x="20" y="34" fill="#0D9488" font-family="'DejaVu Sans Mono', monospace" font-size="24" font-weight="700">8 Realms · IX</text>
      <text x="20" y="60" fill="#0A0A0A" font-family="'Noto Sans CJK SC', 'DejaVu Sans', sans-serif" font-size="15" font-weight="600">八大知识总域 + 跨界收敛</text>
      <text x="20" y="80" fill="#71717A" font-family="'DejaVu Sans Mono', monospace" font-size="12">Math · CS · Phys · Med · Hum</text>
    </g>
    <g transform="translate(546, 0)">
      <rect width="252" height="96" rx="12" fill="#FAFAFA" stroke="#E4E4E7" />
      <text x="20" y="34" fill="#0D9488" font-family="'DejaVu Sans Mono', monospace" font-size="24" font-weight="700">546 Venues</text>
      <text x="20" y="60" fill="#0A0A0A" font-family="'Noto Sans CJK SC', 'DejaVu Sans', sans-serif" font-size="15" font-weight="600">四级包含树 · 48 权威刊会池</text>
      <text x="20" y="80" fill="#71717A" font-family="'DejaVu Sans Mono', monospace" font-size="12">CNS · CCF-A · NEJM · AER · AHCI</text>
    </g>
    <g transform="translate(819, 0)">
      <rect width="253" height="96" rx="12" fill="#FAFAFA" stroke="#E4E4E7" />
      <text x="20" y="34" fill="#0D9488" font-family="'DejaVu Sans Mono', monospace" font-size="24" font-weight="700">6 Preprints</text>
      <text x="20" y="60" fill="#0A0A0A" font-family="'Noto Sans CJK SC', 'DejaVu Sans', sans-serif" font-size="15" font-weight="600">多预印本时滞 + 半衰期校准</text>
      <text x="20" y="80" fill="#71717A" font-family="'DejaVu Sans Mono', monospace" font-size="12">arXiv·bio·med·Chem·SSRN·Psy</text>
    </g>
  </g>
</svg>
`;
fs.writeFileSync(path.join(ROOT, "public/og-cover.svg"), ogSvg, "utf8");

// Render public/og-cover.png cleanly via headless Chromium at exact 1200x630
const tmpHtml = "/tmp/topicwind_og_render.html";
fs.writeFileSync(
  tmpHtml,
  `<!doctype html><html><body style="margin:0;padding:0;overflow:hidden;background:#fff;"><img src="file://${path.join(
    ROOT,
    "public/og-cover.svg"
  )}" width="1200" height="630" style="display:block;" /></body></html>`,
  "utf8"
);
execFileSync(
  "/usr/bin/google-chrome",
  [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--hide-scrollbars",
    "--window-size=1200,630",
    `--screenshot=${path.join(ROOT, "public/og-cover.png")}`,
    `file://${tmpHtml}`,
  ],
  { stdio: "inherit" }
);
fs.rmSync(tmpHtml, { force: true });

// Validate XML, ARD v0.91 manifest, llms.txt markdown links, & PNG dimensions
execFileSync(
  "python3",
  [
    "-c",
    `import json, re, xml.etree.ElementTree as ET, PIL.Image as I
ET.parse("${path.join(ROOT, "public/sitemap.xml")}")
ard = json.load(open("${path.join(ROOT, "public/.well-known/ard.json")}"))
assert isinstance(ard.get("entries"), list) and len(ard["entries"]) >= 4
for e in ard["entries"]:
  assert re.match(r"^urn:air:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$", e["identifier"])
  assert e.get("displayName") and e.get("type")
  assert bool(e.get("url")) != bool(e.get("data"))
  assert 2 <= len(e.get("representativeQueries", [])) <= 5
llms = open("${path.join(ROOT, "public/llms.txt")}").read()
assert len(re.findall(r"\\[[^\\]]+\\]\\(https://topicwind\\.com[^)]*\\)", llms)) >= 35
im = I.open("${path.join(ROOT, "public/og-cover.png")}")
assert im.size == (1200, 630), f"Unexpected OG size: {im.size}"
print("Validated sitemap.xml, ard.json, llms.txt & og-cover.png:", im.size)
`,
  ],
  { stdio: "inherit" }
);

console.log(
  `Generated SEO catalog (${Object.keys(REALM_CATALOG_EXPORT).length} realms, ${Object.keys(PACK_CATALOG_EXPORT).length} packs), initialGalleryData.ts (${trimmedBootstrapPools.length} pools, ${packs.length} cards), sitemap.xml (${sitemapEntries.length} URLs), robots.txt, site.webmanifest, llms.txt, .well-known/ard.json, _headers, og-cover.svg & og-cover.png.`
);
