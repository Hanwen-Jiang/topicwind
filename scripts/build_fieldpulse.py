#!/usr/bin/env python3
"""
Build FieldPulse multi-discipline baseline catalog & 16 curated static packs.
Outputs:
  - public/catalog/venue_pools_baseline.json
  - worker/baseline_data.json
  - public/packs/<packId>.json (16 packs across CS/AI, Bio/Med/Neuro, NatSci/Phys/Chem, Econ/Soc)
  - public/packs/index.json
Caches all OpenAlex REST responses under scripts/cache/fieldpulse_v1/.
"""

from __future__ import annotations

import hashlib
import json
import math
import re
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
CACHE_DIR = Path(__file__).resolve().parent / "cache" / "fieldpulse_v1"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

PUBLIC_CATALOG_PATH = ROOT_DIR / "public" / "catalog" / "venue_pools_baseline.json"
WORKER_BASELINE_PATH = ROOT_DIR / "worker" / "baseline_data.json"
PACKS_DIR = ROOT_DIR / "public" / "packs"

PUBLIC_CATALOG_PATH.parent.mkdir(parents=True, exist_ok=True)
WORKER_BASELINE_PATH.parent.mkdir(parents=True, exist_ok=True)
PACKS_DIR.mkdir(parents=True, exist_ok=True)

YEARS = ["2021", "2022", "2023", "2024", "2025", "2026"]
WINDOW_YEARS = {
    "2022-2026": ["2022", "2023", "2024", "2025", "2026"],
    "2021-2025": ["2021", "2022", "2023", "2024", "2025"],
}
WINDOW_FULL_YEARS = {
    "2022-2026": ["2022", "2023", "2024", "2025"],
    "2021-2025": ["2021", "2022", "2023", "2024", "2025"],
}
ARXIV_SID = "S4306400194"
USER_AGENT = "FieldPulse/2.0 (mailto:root@nsnzd.com)"

# Additional non-CCF-A & cross-disciplinary flagship venues (with ISSN for deterministic resolution)
EXTRA_VENUES_SPEC = [
    # Extra CS
    {"abbr": "ICLR", "full": "International Conference on Learning Representations", "pool": "ai-core", "domain": "ai", "domainShort": "人工智能", "type": "conference", "search": "International Conference on Learning Representations"},
    # CNS Flagship
    {"abbr": "Nature", "full": "Nature", "pool": "cns-flagship", "domain": "cross", "domainShort": "综合顶刊", "type": "journal", "issn": "0028-0836"},
    {"abbr": "Science", "full": "Science", "pool": "cns-flagship", "domain": "cross", "domainShort": "综合顶刊", "type": "journal", "issn": "0036-8075"},
    {"abbr": "Cell", "full": "Cell", "pool": "cns-flagship", "domain": "cross", "domainShort": "生命综合", "type": "journal", "issn": "0092-8674"},
    {"abbr": "PNAS", "full": "Proceedings of the National Academy of Sciences", "pool": "cns-flagship", "domain": "cross", "domainShort": "综合顶刊", "type": "journal", "issn": "0027-8424"},
    {"abbr": "Nat Commun", "full": "Nature Communications", "pool": "cns-flagship", "domain": "cross", "domainShort": "综合顶刊", "type": "journal", "issn": "2041-1723"},
    {"abbr": "Sci Adv", "full": "Science Advances", "pool": "cns-flagship", "domain": "cross", "domainShort": "综合顶刊", "type": "journal", "issn": "2375-2548"},
    {"abbr": "Natl Sci Rev", "full": "National Science Review", "pool": "cns-flagship", "domain": "cross", "domainShort": "综合顶刊", "type": "journal", "issn": "2095-5138"},
    # Biomed & Neuro
    {"abbr": "NEJM", "full": "New England Journal of Medicine", "pool": "biomed-neuro", "domain": "med", "domainShort": "临床医学", "type": "journal", "issn": "0028-4793"},
    {"abbr": "Lancet", "full": "The Lancet", "pool": "biomed-neuro", "domain": "med", "domainShort": "临床医学", "type": "journal", "issn": "0140-6736"},
    {"abbr": "JAMA", "full": "JAMA", "pool": "biomed-neuro", "domain": "med", "domainShort": "临床医学", "type": "journal", "issn": "0098-7484"},
    {"abbr": "Nat Med", "full": "Nature Medicine", "pool": "biomed-neuro", "domain": "med", "domainShort": "临床医学", "type": "journal", "issn": "1078-8956"},
    {"abbr": "Nat Neurosci", "full": "Nature Neuroscience", "pool": "biomed-neuro", "domain": "neuro", "domainShort": "神经科学", "type": "journal", "issn": "1097-6256"},
    {"abbr": "Neuron", "full": "Neuron", "pool": "biomed-neuro", "domain": "neuro", "domainShort": "神经科学", "type": "journal", "issn": "0896-6273"},
    {"abbr": "Nat Biotechnol", "full": "Nature Biotechnology", "pool": "biomed-neuro", "domain": "bio", "domainShort": "生物技术", "type": "journal", "issn": "1087-0156"},
    {"abbr": "IEEE TMI", "full": "IEEE Transactions on Medical Imaging", "pool": "biomed-neuro", "domain": "med_img", "domainShort": "医学影像", "type": "journal", "issn": "0278-0062"},
    {"abbr": "MedIA", "full": "Medical Image Analysis", "pool": "biomed-neuro", "domain": "med_img", "domainShort": "医学影像", "type": "journal", "issn": "1361-8415"},
    {"abbr": "NeuroImage", "full": "NeuroImage", "pool": "biomed-neuro", "domain": "neuro", "domainShort": "神经科学", "type": "journal", "issn": "1053-8119"},
    {"abbr": "Bioinformatics", "full": "Bioinformatics", "pool": "biomed-neuro", "domain": "bio", "domainShort": "生物信息", "type": "journal", "issn": "1367-4803"},
    # Phys, Mat & Chem
    {"abbr": "PRL", "full": "Physical Review Letters", "pool": "phys-mat-chem", "domain": "phys", "domainShort": "物理科学", "type": "journal", "issn": "0031-9007"},
    {"abbr": "Nat Phys", "full": "Nature Physics", "pool": "phys-mat-chem", "domain": "phys", "domainShort": "物理科学", "type": "journal", "issn": "1745-2473"},
    {"abbr": "Nat Mater", "full": "Nature Materials", "pool": "phys-mat-chem", "domain": "mat", "domainShort": "材料科学", "type": "journal", "issn": "1476-1122"},
    {"abbr": "Adv Mater", "full": "Advanced Materials", "pool": "phys-mat-chem", "domain": "mat", "domainShort": "材料科学", "type": "journal", "issn": "0935-9648"},
    {"abbr": "JACS", "full": "Journal of the American Chemical Society", "pool": "phys-mat-chem", "domain": "chem", "domainShort": "化学科学", "type": "journal", "issn": "0002-7863"},
    {"abbr": "Angew Chem", "full": "Angewandte Chemie International Edition", "pool": "phys-mat-chem", "domain": "chem", "domainShort": "化学科学", "type": "journal", "issn": "1433-7851"},
    {"abbr": "Nat Energy", "full": "Nature Energy", "pool": "phys-mat-chem", "domain": "energy", "domainShort": "能源材料", "type": "journal", "issn": "2058-7546"},
    {"abbr": "Joule", "full": "Joule", "pool": "phys-mat-chem", "domain": "energy", "domainShort": "能源材料", "type": "journal", "issn": "2542-4351"},
    {"abbr": "Nat Chem", "full": "Nature Chemistry", "pool": "phys-mat-chem", "domain": "chem", "domainShort": "化学科学", "type": "journal", "issn": "1755-4330"},
    {"abbr": "Nat Catal", "full": "Nature Catalysis", "pool": "phys-mat-chem", "domain": "chem", "domainShort": "催化化学", "type": "journal", "issn": "2520-1158"},
    # Econ, Mgmt & Soc
    {"abbr": "AER", "full": "American Economic Review", "pool": "econ-mgmt-soc", "domain": "econ", "domainShort": "经济学", "type": "journal", "issn": "0002-8282"},
    {"abbr": "QJE", "full": "Quarterly Journal of Economics", "pool": "econ-mgmt-soc", "domain": "econ", "domainShort": "经济学", "type": "journal", "issn": "0033-5533"},
    {"abbr": "Econometrica", "full": "Econometrica", "pool": "econ-mgmt-soc", "domain": "econ", "domainShort": "经济学", "type": "journal", "issn": "0012-9682"},
    {"abbr": "JPE", "full": "Journal of Political Economy", "pool": "econ-mgmt-soc", "domain": "econ", "domainShort": "经济学", "type": "journal", "issn": "0022-3808"},
    {"abbr": "JF", "full": "Journal of Finance", "pool": "econ-mgmt-soc", "domain": "econ", "domainShort": "金融经济", "type": "journal", "issn": "0022-1082"},
    {"abbr": "Mgmt Sci", "full": "Management Science", "pool": "econ-mgmt-soc", "domain": "mgmt", "domainShort": "管理科学", "type": "journal", "issn": "0025-1909"},
    {"abbr": "MISQ", "full": "MIS Quarterly", "pool": "econ-mgmt-soc", "domain": "mgmt", "domainShort": "信息管理", "type": "journal", "issn": "0276-7783"},
    {"abbr": "Nat Hum Behav", "full": "Nature Human Behaviour", "pool": "econ-mgmt-soc", "domain": "psych", "domainShort": "行为科学", "type": "journal", "issn": "2397-3374"},
    {"abbr": "Psychol Sci", "full": "Psychological Science", "pool": "econ-mgmt-soc", "domain": "psych", "domainShort": "心理学", "type": "journal", "issn": "0956-7976"},
    {"abbr": "ASR", "full": "American Sociological Review", "pool": "econ-mgmt-soc", "domain": "soc", "domainShort": "社会学", "type": "journal", "issn": "0003-1224"},
]

GLOBAL_FIELD_POOLS = [
    {
        "id": "field-cs-eng",
        "name": "OpenAlex 全学科域 · 计算机科学与工程",
        "shortName": "全库·计算机与工程",
        "disciplineTag": "CS & Engineering",
        "description": "覆盖计算机科学(17)与工程学(22)全量带 DOI 论文，观察不受 CCF 目录限制的全局工程趋势。",
        "edition": "OpenAlex Field 17|22",
        "fieldIds": ["17", "22"],
    },
    {
        "id": "field-neuro-psych",
        "name": "OpenAlex 全学科域 · 神经科学与心理学",
        "shortName": "全库·脑科学与心理",
        "disciplineTag": "Neuro & Psych",
        "description": "覆盖神经科学(28)与心理学(32)全量文献，适合脑机接口、情感认知与认知神经机制研究。",
        "edition": "OpenAlex Field 28|32",
        "fieldIds": ["28", "32"],
    },
    {
        "id": "field-med-life",
        "name": "OpenAlex 全学科域 · 临床医学与生命科学",
        "shortName": "全库·医学与生科",
        "disciplineTag": "Med & Life Sciences",
        "description": "覆盖临床医学(27)、生化分子(13)、免疫微生物(24)与药学(30)全局发文与转化态势。",
        "edition": "OpenAlex Field 27|13|24|30",
        "fieldIds": ["27", "13", "24", "30"],
    },
    {
        "id": "field-phys-math",
        "name": "OpenAlex 全学科域 · 物理、天文与数学",
        "shortName": "全库·数理与天文",
        "disciplineTag": "Physics & Math",
        "description": "覆盖物理与天文(31)及数学(26)全局文献，观察量子计算、复杂网络与物理理论演进。",
        "edition": "OpenAlex Field 31|26",
        "fieldIds": ["31", "26"],
    },
    {
        "id": "field-chem-mat-energy",
        "name": "OpenAlex 全学科域 · 化学、材料与能源环境",
        "shortName": "全库·化材与能源",
        "disciplineTag": "Chem, Mat & Energy",
        "description": "覆盖化学(16)、材料科学(25)、能源(21)与环境科学(23)，洞察新能源、催化与新材料波段。",
        "edition": "OpenAlex Field 16|25|21|23",
        "fieldIds": ["16", "25", "21", "23"],
    },
    {
        "id": "field-econ-soc-hum",
        "name": "OpenAlex 全学科域 · 经管、社科与人文",
        "shortName": "全库·经管与社科",
        "disciplineTag": "Econ & Social Sciences",
        "description": "覆盖经济学(20)、商科管理(14)、社会科学(33)与人文艺术(12)，追踪社会技术交叉议题。",
        "edition": "OpenAlex Field 20|14|33|12",
        "fieldIds": ["20", "14", "33", "12"],
    },
]

METHOD_PRESETS = [
    {"id": "llm-foundation", "label": "LLM / Foundation", "query": '("large language model" OR LLM OR "foundation model")', "patterns": ["large language model", "llm", "foundation model", "gpt", "pre-trained model"]},
    {"id": "ai-agent", "label": "AI Agent", "query": '("AI agent" OR "autonomous agent" OR "multi-agent" OR "tool use")', "patterns": ["agent", "multi-agent", "tool use", "agentic", "planning"]},
    {"id": "diffusion-flow", "label": "Diffusion / Flow", "query": '("diffusion model" OR "flow matching" OR "score-based generative")', "patterns": ["diffusion", "flow matching", "denoising", "score-based"]},
    {"id": "transformer-ssm", "label": "Transformer / Mamba", "query": '(transformer OR "state space model" OR mamba)', "patterns": ["transformer", "attention", "mamba", "state space"]},
    {"id": "gnn-topology", "label": "GNN / Topology", "query": '("graph neural" OR GNN OR "persistent homology" OR "hodge")', "patterns": ["graph neural", "gnn", "gcn", "topolog", "manifold", "hypergraph"]},
    {"id": "reinforcement-learning", "label": "RL / Alignment", "query": '("reinforcement learning" OR RLHF OR "direct preference optimization")', "patterns": ["reinforcement learning", "rlhf", "policy optimization", "q-learning", "reward model"]},
    {"id": "causal-econometrics", "label": "Causal / DiD", "query": '("causal inference" OR "difference-in-differences" OR "instrumental variable")', "patterns": ["causal", "difference-in-differences", "instrumental variable", "counterfactual", "propensity"]},
    {"id": "single-cell-spatial", "label": "Single-Cell / Spatial", "query": '("single-cell" OR "spatial transcriptomics" OR scRNA-seq)', "patterns": ["single-cell", "scrna", "spatial transcriptomics", "multi-omics", "cell atlas"]},
    {"id": "crispr-gene", "label": "CRISPR / Gene", "query": '(CRISPR OR "gene editing" OR "base editing")', "patterns": ["crispr", "cas9", "gene editing", "prime editing", "base editing"]},
    {"id": "dft-md-simulation", "label": "DFT / MD", "query": '("density functional theory" OR "molecular dynamics" OR "ab initio")', "patterns": ["density functional theory", "dft", "molecular dynamics", "ab initio", "force field"]},
    {"id": "clinical-rct-meta", "label": "RCT / Meta", "query": '("randomized controlled trial" OR "meta-analysis" OR "cohort study")', "patterns": ["randomized controlled", "meta-analysis", "cohort", "double-blind", "clinical trial"]},
    {"id": "explainable-mechanistic", "label": "XAI / Mechanistic", "query": '("explainable" OR "interpretability" OR "mechanistic")', "patterns": ["explainable", "interpretab", "mechanistic", "shap", "saliency"]},
]

KNOWN_BENCHMARKS = [
    ("ImageNet", re.compile(r"\bimagenet(?:-1k|-22k)?\b", re.I)),
    ("COCO", re.compile(r"\b(?:ms-?)?coco\b", re.I)),
    ("MMLU", re.compile(r"\bmmlu(?:-pro)?\b", re.I)),
    ("GSM8K", re.compile(r"\bgsm8k\b", re.I)),
    ("MATH", re.compile(r"\bmath(?:-500)?\s+benchmark\b", re.I)),
    ("HumanEval", re.compile(r"\bhumaneval(?:\+)?\b", re.I)),
    ("SWE-bench", re.compile(r"\bswe-?bench\b", re.I)),
    ("GPQA", re.compile(r"\bgpqa\b", re.I)),
    ("SEED / SEED-IV / VII", re.compile(r"\bseed(?:-(?:iv|v|vii))?\b", re.I)),
    ("DEAP", re.compile(r"\bdeap\b", re.I)),
    ("DREAMER", re.compile(r"\bdreamer\b", re.I)),
    ("BCI Competition IV", re.compile(r"\bbci\s+competition\b", re.I)),
    ("TUH EEG", re.compile(r"\btuh(?:\s+eeg)?\b", re.I)),
    ("UK Biobank", re.compile(r"\buk\s+biobank\b", re.I)),
    ("MIMIC-III / IV", re.compile(r"\bmimic-(?:iii|iv)\b", re.I)),
    ("TCGA", re.compile(r"\btcga\b", re.I)),
    ("BraTS", re.compile(r"\bbrats\b", re.I)),
    ("PDB / AlphaFoldDB", re.compile(r"\b(?:pdb|alphafold|protein data bank)\b", re.I)),
    ("QM9", re.compile(r"\bqm9\b", re.I)),
    ("Materials Project", re.compile(r"\bmaterials project\b", re.I)),
    ("Open Catalyst (OC20/22)", re.compile(r"\boc2[02]\b|\bopen catalyst\b", re.I)),
    ("RLBench", re.compile(r"\brlbench\b", re.I)),
    ("Open X-Embodiment", re.compile(r"\bopen x-?embodiment\b", re.I)),
    ("LIBERO", re.compile(r"\blibero\b", re.I)),
    ("ScanNet", re.compile(r"\bscannet\b", re.I)),
    ("ShapeNet", re.compile(r"\bshapenet\b", re.I)),
    ("WebArena", re.compile(r"\bwebarena\b", re.I)),
    ("OSWorld", re.compile(r"\bosworld\b", re.I)),
    ("BEIR", re.compile(r"\bbeir\b", re.I)),
    ("MS MARCO", re.compile(r"\bms\s*marco\b", re.I)),
]

CURATED_PACKS_SPEC = [
    # cs_ai (8)
    {
        "packId": "eeg-emotion",
        "category": "cs_ai",
        "categoryLabel": "计算机与 AI",
        "poolId": "ccf-a",
        "title": "EEG 脑电 × 情绪识别与深度学习",
        "subtitle": "CCF-A 顶会标杆深度包（含完整 R11 正交家族与数据集审计入口）",
        "topicQuery": '(EEG OR electroencephalogram OR electroencephalography) AND (emotion OR affective OR valence OR arousal OR SEED OR DEAP)',
        "excludeTerms": ["seizure", "epilepsy"],
        "overlayMethodId": "transformer-ssm",
        "includeArxiv": True,
        "highlightTag": "标杆深度包 · 含 R11 8Tab",
        "hasLegacyEegDeepDive": True,
    },
    {
        "packId": "llm-reasoning-rl",
        "category": "cs_ai",
        "categoryLabel": "计算机与 AI",
        "poolId": "ai-core",
        "title": "大模型推理与强化微调 (Reasoning & RLHF)",
        "subtitle": "Chain-of-Thought、Test-time Compute 与偏好对齐在 AI 顶会走势",
        "topicQuery": '("chain-of-thought" OR "reasoning model" OR "test-time compute" OR "verifiable reward" OR RLHF OR "direct preference optimization")',
        "excludeTerms": [],
        "overlayMethodId": "reinforcement-learning",
        "includeArxiv": True,
        "highlightTag": "AI 核心热潮",
    },
    {
        "packId": "ai-agents",
        "category": "cs_ai",
        "categoryLabel": "计算机与 AI",
        "poolId": "ccf-a",
        "title": "大模型智能体与自主工具调用 (AI Agents)",
        "subtitle": "LLM Agent、GUI 操作、代码智能体与多智能体协作渗透率",
        "topicQuery": '("LLM agent" OR "autonomous agent" OR "multi-agent" OR "tool use" OR "agentic workflow")',
        "excludeTerms": ["chemical agent", "contrast agent"],
        "overlayMethodId": "llm-foundation",
        "includeArxiv": True,
        "highlightTag": "跨领域 Agent 爆发",
    },
    {
        "packId": "embodied-vla",
        "category": "cs_ai",
        "categoryLabel": "计算机与 AI",
        "poolId": "ai-core",
        "title": "具身智能与视觉-语言-动作模型 (Embodied VLA)",
        "subtitle": "机器操作、双臂策略与多模态具身基座模型演进",
        "topicQuery": '("embodied AI" OR "vision-language-action" OR "robotic manipulation" OR "visuomotor policy")',
        "excludeTerms": ["survey"],
        "overlayMethodId": "diffusion-flow",
        "includeArxiv": True,
        "highlightTag": "机器人×大模型前沿",
    },
    {
        "packId": "3d-gaussian-video",
        "category": "cs_ai",
        "categoryLabel": "计算机与 AI",
        "poolId": "cv-cg-mm",
        "title": "3D 高斯溅射与空间重建 (3DGS / NeRF)",
        "subtitle": "CVPR / SIGGRAPH / TIP 等视觉图形顶会中的三维表达迁徙",
        "topicQuery": '("gaussian splatting" OR "3D reconstruction" OR "neural radiance field" OR 4DGS)',
        "excludeTerms": [],
        "overlayMethodId": "diffusion-flow",
        "includeArxiv": True,
        "highlightTag": "CV/图形范式替换",
    },
    {
        "packId": "llm-serving-sys",
        "category": "cs_ai",
        "categoryLabel": "计算机与 AI",
        "poolId": "sys-sec-db",
        "title": "大模型推理系统与高效服务 (LLM Serving & KV Cache)",
        "subtitle": "OSDI / SOSP / ASPLOS / SIGMOD 中的 KV-Cache、投机采样与异构调度",
        "topicQuery": '("LLM serving" OR "KV cache" OR "speculative decoding" OR "model quantization" OR "inference system")',
        "excludeTerms": [],
        "overlayMethodId": "llm-foundation",
        "includeArxiv": True,
        "highlightTag": "MLSys 系统硬核向",
    },
    {
        "packId": "llm-security-safety",
        "category": "cs_ai",
        "categoryLabel": "计算机与 AI",
        "poolId": "ccf-a",
        "title": "大模型安全、越狱与对齐防御 (LLM Safety)",
        "subtitle": "提示词注入、红队越狱、机器遗忘与水印溯源在安全与 AI 顶会交汇",
        "topicQuery": '("jailbreak" OR "prompt injection" OR "machine unlearning" OR "LLM safety" OR "red teaming")',
        "excludeTerms": [],
        "overlayMethodId": "llm-foundation",
        "includeArxiv": True,
        "highlightTag": "安全×AI 强交叉",
    },
    {
        "packId": "rag-graph-data",
        "category": "cs_ai",
        "categoryLabel": "计算机与 AI",
        "poolId": "nlp-ir-web",
        "title": "检索增强生成与 GraphRAG (RAG & Vector Retrieval)",
        "subtitle": "ACL / EMNLP / SIGIR / WWW 中检索增强、知识图谱融合与幻觉抑制",
        "topicQuery": '("retrieval-augmented generation" OR GraphRAG OR "dense retrieval" OR "vector database")',
        "excludeTerms": [],
        "overlayMethodId": "gnn-topology",
        "includeArxiv": True,
        "highlightTag": "NLP/IR 工业热点",
    },
    # bio_med_neuro (3)
    {
        "packId": "bci-neural-decoding",
        "category": "bio_med_neuro",
        "categoryLabel": "生命医学与脑科学",
        "poolId": "biomed-neuro",
        "title": "脑机接口与神经语音/视觉解码 (BCI Decoding)",
        "subtitle": "跨 Nature Neuroscience / Neuron / IEEE TMI / NeuroImage 的神经信号解码趋势",
        "topicQuery": '("brain-computer interface" OR "neural decoding" OR "speech neuroprosthesis" OR "intracortical")',
        "excludeTerms": ["survey"],
        "overlayMethodId": "transformer-ssm",
        "includeArxiv": True,
        "highlightTag": "神经科学×AI 标杆",
    },
    {
        "packId": "spatial-single-cell",
        "category": "bio_med_neuro",
        "categoryLabel": "生命医学与脑科学",
        "poolId": "cns-flagship",
        "title": "空间转录组与单细胞多组学图谱 (Spatial Omics)",
        "subtitle": "CNS 主刊与顶刊（Nature/Science/Cell/PNAS/Nat Commun）生信主力波段",
        "topicQuery": '("spatial transcriptomics" OR "single-cell RNA" OR "single-cell multi-omics")',
        "excludeTerms": [],
        "overlayMethodId": "single-cell-spatial",
        "includeArxiv": False,
        "highlightTag": "CNS 生科顶刊主力",
    },
    {
        "packId": "med-foundation-imaging",
        "category": "bio_med_neuro",
        "categoryLabel": "生命医学与脑科学",
        "poolId": "biomed-neuro",
        "title": "医学影像与计算病理基础模型 (Medical Foundation AI)",
        "subtitle": "Nature Medicine / IEEE TMI / MedIA 中的病理切片与放射多模态大模型",
        "topicQuery": '("computational pathology" OR "whole slide image" OR "medical image segmentation")',
        "excludeTerms": [],
        "overlayMethodId": "llm-foundation",
        "includeArxiv": True,
        "highlightTag": "医工交叉高增长",
    },
    # nat_phys_mat_chem (3)
    {
        "packId": "ai4science-protein",
        "category": "nat_phys_mat_chem",
        "categoryLabel": "物理、化学与材料",
        "poolId": "cns-flagship",
        "title": "AI 驱动蛋白设计与分子生成 (AI4Science Protein)",
        "subtitle": "从 AlphaFold 到扩散生成蛋白从头设计在 CNS 顶刊的爆发曲线",
        "topicQuery": '("protein design" OR "protein structure prediction" OR "de novo protein" OR "molecular generation")',
        "excludeTerms": [],
        "overlayMethodId": "diffusion-flow",
        "includeArxiv": True,
        "highlightTag": "AI4Science 皇冠赛道",
    },
    {
        "packId": "perovskite-solid-battery",
        "category": "nat_phys_mat_chem",
        "categoryLabel": "物理、化学与材料",
        "poolId": "phys-mat-chem",
        "title": "钙钛矿光伏与固态电池材料 (Perovskite & Solid-State)",
        "subtitle": "PRL / Nat Mater / Adv Mater / Nat Energy / Joule 核心新能源材料动态",
        "topicQuery": '("perovskite solar" OR "solid-state battery" OR "solid electrolyte")',
        "excludeTerms": [],
        "overlayMethodId": "dft-md-simulation",
        "includeArxiv": False,
        "highlightTag": "物理化学能源主线",
    },
    {
        "packId": "quantum-error-computing",
        "category": "nat_phys_mat_chem",
        "categoryLabel": "物理、化学与材料",
        "poolId": "field-phys-math",
        "title": "量子纠错与容错量子计算 (Quantum Error Correction)",
        "subtitle": "OpenAlex 全物理与数学库域下的量子纠错码与超导/中性原子实验态势",
        "topicQuery": '("quantum error correction" OR "fault-tolerant quantum" OR "surface code")',
        "excludeTerms": [],
        "overlayMethodId": "gnn-topology",
        "includeArxiv": True,
        "highlightTag": "全库·数理前沿",
    },
    # econ_soc (2)
    {
        "packId": "genai-econ-labor",
        "category": "econ_soc",
        "categoryLabel": "经管、社科与行为",
        "poolId": "econ-mgmt-soc",
        "title": "生成式 AI 的劳动经济与生产率冲击 (GenAI Economics)",
        "subtitle": "AER / QJE / Management Science / MISQ / NHB 实证经济学前沿议题",
        "topicQuery": '("generative AI" OR "large language model" OR ChatGPT) AND (productivity OR labor OR employment OR firm)',
        "excludeTerms": [],
        "overlayMethodId": "causal-econometrics",
        "includeArxiv": True,
        "highlightTag": "顶刊经管热议",
    },
    {
        "packId": "misinfo-social-behavior",
        "category": "econ_soc",
        "categoryLabel": "经管、社科与行为",
        "poolId": "field-econ-soc-hum",
        "title": "数字平台虚假信息与算法极化 (Misinformation & Polarization)",
        "subtitle": "OpenAlex 全经管社科库域下舆论动力学与合成媒体治理研究",
        "topicQuery": '(misinformation OR disinformation OR "affective polarization" OR deepfake)',
        "excludeTerms": [],
        "overlayMethodId": "causal-econometrics",
        "includeArxiv": False,
        "highlightTag": "全库·社科量化",
    },
]


def oa_get(path: str, retries: int = 3) -> dict[str, Any]:
    key = hashlib.sha256(path.encode("utf-8")).hexdigest()[:20]
    cache_file = CACHE_DIR / f"{key}.json"
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))

    url = f"https://api.openalex.org/{path}"
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            cache_file.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
            return data
        except Exception as e:
            last_err = e
            time.sleep(0.8 * (attempt + 1))
    raise RuntimeError(f"OpenAlex GET failed after {retries} attempts: {url} -> {last_err}")


def resolve_extra_source(spec: dict[str, Any]) -> tuple[str, str]:
    if "issn" in spec:
        q = urllib.parse.quote(f"issn:{spec['issn']}", safe=":,|")
        res = oa_get(f"sources?filter={q}&per-page=5").get("results", [])
        if res:
            top = sorted(res, key=lambda x: x.get("works_count") or 0, reverse=True)[0]
            return top["id"].replace("https://openalex.org/", ""), top["display_name"]
    term = urllib.parse.quote(spec.get("search") or spec["full"])
    res = oa_get(f"sources?search={term}&per-page=10").get("results", [])
    best = None
    best_score = -1
    target_low = spec["full"].lower()
    for s in res:
        name = (s.get("display_name") or "").lower()
        if any(bad in name for bad in ["workshop", "companion", "findings", "abstract"]):
            continue
        wc = s.get("works_count") or 0
        sc = wc
        if name == target_low:
            sc += 10_000_000
        elif target_low in name:
            sc += 1_000_000
        if sc > best_score:
            best_score = sc
            best = s
    if not best:
        raise RuntimeError(f"Failed to resolve extra source: {spec}")
    return best["id"].replace("https://openalex.org/", ""), best["display_name"]


def chunk_list(items: list[str], size: int) -> list[list[str]]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def fetch_source_year_counts(source_ids: list[str]) -> dict[str, dict[str, int]]:
    out: dict[str, dict[str, int]] = {sid: {y: 0 for y in YEARS} for sid in source_ids}
    batches = chunk_list(source_ids, 55)
    tasks = [(y, b) for y in YEARS for b in batches]

    def worker(arg: tuple[str, list[str]]) -> tuple[str, dict[str, int]]:
        y, batch = arg
        filt = urllib.parse.quote(
            f"primary_location.source.id:{'|'.join(batch)},publication_year:{y}",
            safe=":,|",
        )
        data = oa_get(f"works?filter={filt}&group_by=primary_location.source.id&per_page=200")
        m: dict[str, int] = {}
        for g in data.get("group_by", []):
            sid = str(g["key"]).replace("https://openalex.org/", "")
            m[sid] = int(g["count"])
        return y, m

    with ThreadPoolExecutor(max_workers=4) as ex:
        for y, m in ex.map(worker, tasks):
            for sid, cnt in m.items():
                if sid in out:
                    out[sid][y] = cnt
    return out


def fetch_year_group_by(filter_expr: str) -> dict[str, int]:
    filt = urllib.parse.quote(filter_expr, safe=":,|")
    data = oa_get(f"works?filter={filt}&group_by=publication_year")
    res = {y: 0 for y in YEARS}
    for g in data.get("group_by", []):
        k = str(g["key"])
        if k in res:
            res[k] = int(g["count"])
    return res


def sanitize_search(raw: str) -> str:
    s = re.sub(r"[\r\n\t]+", " ", raw or "")
    s = re.sub(r"[,:;\\]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s[:160]


def compile_search(topic_query: str, exclude_terms: list[str], overlay_query: str | None = None) -> str:
    base = sanitize_search(topic_query)
    expr = f"({base})" if (" OR " in base and not base.startswith("(")) else base
    if overlay_query:
        ov = sanitize_search(overlay_query)
        ov_expr = f"({ov})" if (" OR " in ov and not ov.startswith("(")) else ov
        expr = f"({expr}) AND ({ov_expr})"
    if exclude_terms:
        ex_joined = " OR ".join(f'"{t}"' if " " in t else t for t in exclude_terms)
        expr = f"({expr}) NOT ({ex_joined})"
    return expr


def reconstruct_abstract(inv_index: dict[str, list[int]] | None, max_words: int = 110) -> str:
    if not inv_index or not isinstance(inv_index, dict):
        return ""
    pairs: list[tuple[int, str]] = []
    for word, positions in inv_index.items():
        if not isinstance(positions, list):
            continue
        for pos in positions:
            if isinstance(pos, int) and pos < max_words * 2:
                pairs.append((pos, word))
    if not pairs:
        return ""
    pairs.sort(key=lambda x: x[0])
    words = [w for _, w in pairs[:max_words]]
    txt = " ".join(words)
    return f"{txt}..." if len(pairs) > max_words else txt


def compute_cagr(start_val: int, end_val: int, n_years: int) -> float | None:
    if start_val <= 0 or end_val <= 0 or n_years <= 0:
        return None
    val = (math.pow(end_val / start_val, 1 / n_years) - 1) * 100
    return round(val, 1)


def compute_full_pct(prev_val: int, curr_val: int) -> float | None:
    if prev_val <= 0:
        return None
    return round(((curr_val - prev_val) / prev_val) * 100, 1)


def build_funnel_layer(
    layer_idx: int,
    lid: str,
    label: str,
    color: str,
    by_year: dict[str, int],
    pool_year_total: dict[str, int],
    parent_by_window: dict[str, int] | None = None,
) -> dict[str, Any]:
    by_year_share = {}
    for y in YEARS:
        denom = pool_year_total.get(y, 0)
        by_year_share[y] = round((by_year.get(y, 0) / denom) * 100, 3) if denom > 0 else 0.0

    total_by_w = {}
    share_pool_w = {}
    share_parent_w = {}
    cagr_w = {}
    base100_w = {}

    for wk in ["2022-2026", "2021-2025"]:
        yrs = WINDOW_YEARS[wk]
        fyrs = WINDOW_FULL_YEARS[wk]
        s_cnt = sum(by_year.get(y, 0) for y in yrs)
        p_cnt = sum(pool_year_total.get(y, 0) for y in yrs)
        total_by_w[wk] = s_cnt
        share_pool_w[wk] = round((s_cnt / p_cnt) * 100, 2) if p_cnt > 0 else 0.0
        par = parent_by_window[wk] if parent_by_window else p_cnt
        share_parent_w[wk] = round((s_cnt / par) * 100, 2) if par > 0 else 0.0
        cagr_w[wk] = compute_cagr(by_year.get(fyrs[0], 0), by_year.get(fyrs[-1], 0), len(fyrs) - 1)
        b0 = by_year.get(fyrs[0], 0)
        base100_w[wk] = {y: round((by_year.get(y, 0) / b0) * 100, 1) if b0 > 0 else 0.0 for y in yrs}

    return {
        "layerIndex": layer_idx,
        "id": lid,
        "label": label,
        "color": color,
        "totalCountByWindow": total_by_w,
        "shareOfPoolPctByWindow": share_pool_w,
        "shareOfParentPctByWindow": share_parent_w,
        "cagrFullYearsPctByWindow": cagr_w,
        "yoyLatestFullPct": compute_full_pct(by_year.get("2024", 0), by_year.get("2025", 0)),
        "shareDeltaLatestPp": round(by_year_share.get("2025", 0.0) - by_year_share.get("2024", 0.0), 3),
        "byYearCount": by_year,
        "byYearSharePct": by_year_share,
        "byYearBase100ByWindow": base100_w,
    }


def query_pool_filter(pool: dict[str, Any]) -> list[str]:
    if pool["kind"] == "venue_curated":
        return [f"primary_location.source.id:{'|'.join(b)}" for b in chunk_list(pool["uniqueSourceIds"], 55)]
    return [f"primary_topic.field.id:{'|'.join(pool['fieldIds'])},has_doi:true"]


def build_pack_report(
    spec: dict[str, Any],
    pools_by_id: dict[str, dict[str, Any]],
    source_owner: dict[str, dict[str, Any]],
    source_year_counts: dict[str, dict[str, int]],
    domain_year_counts: dict[str, dict[str, int]],
    arxiv_year_counts: dict[str, int],
) -> tuple[dict[str, Any], dict[str, Any]]:
    pool = pools_by_id[spec["poolId"]]
    pool_totals = pool["totalByYear"]
    pool_filters = query_pool_filter(pool)

    search_main = compile_search(spec["topicQuery"], spec["excludeTerms"], None)
    overlay_preset = next((m for m in METHOD_PRESETS if m["id"] == spec.get("overlayMethodId")), None)
    search_overlay = (
        compile_search(spec["topicQuery"], spec["excludeTerms"], overlay_preset["query"])
        if overlay_preset
        else None
    )

    # 1. Main topic by year
    topic_by_year = {y: 0 for y in YEARS}
    for pf in pool_filters:
        f = f"{pf},publication_year:2021-2026,title_and_abstract.search:{search_main}"
        d = oa_get(f"works?filter={urllib.parse.quote(f, safe=':,|')}&group_by=publication_year")
        for g in d.get("group_by", []):
            yk = str(g["key"])
            if yk in topic_by_year:
                topic_by_year[yk] += int(g["count"])

    # 2. Overlay by year
    overlay_by_year = {y: 0 for y in YEARS}
    if search_overlay:
        for pf in pool_filters:
            f = f"{pf},publication_year:2021-2026,title_and_abstract.search:{search_overlay}"
            d = oa_get(f"works?filter={urllib.parse.quote(f, safe=':,|')}&group_by=publication_year")
            for g in d.get("group_by", []):
                yk = str(g["key"])
                if yk in overlay_by_year:
                    overlay_by_year[yk] += int(g["count"])

    # 3. Source breakdown (2022-2023 & 2024-2025)
    src_recent: dict[str, int] = defaultdict(int)
    src_prior: dict[str, int] = defaultdict(int)
    for pf in pool_filters:
        f_rec = f"{pf},publication_year:2024-2025,title_and_abstract.search:{search_main}"
        d_rec = oa_get(f"works?filter={urllib.parse.quote(f_rec, safe=':,|')}&group_by=primary_location.source.id&per_page=100")
        for g in d_rec.get("group_by", []):
            sid = str(g["key"]).replace("https://openalex.org/", "")
            src_recent[sid] += int(g["count"])

        f_pri = f"{pf},publication_year:2022-2023,title_and_abstract.search:{search_main}"
        d_pri = oa_get(f"works?filter={urllib.parse.quote(f_pri, safe=':,|')}&group_by=primary_location.source.id&per_page=100")
        for g in d_pri.get("group_by", []):
            sid = str(g["key"]).replace("https://openalex.org/", "")
            src_prior[sid] += int(g["count"])

    # 4. Topics for quadrant (2024-2025 vs 2022-2023)
    top_rec: dict[str, dict[str, Any]] = {}
    top_pri: dict[str, int] = defaultdict(int)
    for pf in pool_filters:
        f_trec = f"{pf},publication_year:2024-2025,title_and_abstract.search:{search_main}"
        d_trec = oa_get(f"works?filter={urllib.parse.quote(f_trec, safe=':,|')}&group_by=primary_topic.id&per_page=20")
        for g in d_trec.get("group_by", []):
            tid = str(g["key"]).replace("https://openalex.org/", "")
            name = str(g.get("key_display_name") or tid)
            if tid not in top_rec:
                top_rec[tid] = {"id": tid, "name": name, "count": 0}
            top_rec[tid]["count"] += int(g["count"])

        f_tpri = f"{pf},publication_year:2022-2023,title_and_abstract.search:{search_main}"
        d_tpri = oa_get(f"works?filter={urllib.parse.quote(f_tpri, safe=':,|')}&group_by=primary_topic.id&per_page=40")
        for g in d_tpri.get("group_by", []):
            tid = str(g["key"]).replace("https://openalex.org/", "")
            top_pri[tid] += int(g["count"])

    recent_list = sorted(top_rec.values(), key=lambda x: x["count"], reverse=True)[:15]
    prior_total_pool = pool_totals["2022"] + pool_totals["2023"]
    recent_total_pool = pool_totals["2024"] + pool_totals["2025"]
    window_pool = max(1, prior_total_pool + recent_total_pool)

    quadrant_raw = []
    for t in recent_list:
        pcnt = top_pri.get(t["id"], 0)
        rcnt = t["count"]
        tot = rcnt + pcnt
        share_pct = round((tot / window_pool) * 100, 4)
        rec_sh = round((rcnt / recent_total_pool) * 100, 4) if recent_total_pool > 0 else 0.0
        pri_sh = round((pcnt / prior_total_pool) * 100, 4) if prior_total_pool > 0 else 0.0
        mom = round(math.log2((rec_sh + 0.001) / (pri_sh + 0.001)), 2)
        quadrant_raw.append({
            "topicId": t["id"],
            "name": t["name"],
            "count": tot,
            "shareOfPoolPct": share_pct,
            "momentumLog2": mom,
            "recentSharePct": rec_sh,
            "priorSharePct": pri_sh,
        })

    if quadrant_raw:
        med_sh = sorted(x["shareOfPoolPct"] for x in quadrant_raw)[len(quadrant_raw) // 2]
        for x in quadrant_raw:
            if x["shareOfPoolPct"] >= med_sh and x["momentumLog2"] >= 0:
                x["quadrant"] = "breakout"
            elif x["shareOfPoolPct"] < med_sh and x["momentumLog2"] >= 0:
                x["quadrant"] = "emerging"
            elif x["shareOfPoolPct"] >= med_sh and x["momentumLog2"] < 0:
                x["quadrant"] = "mainstream"
            else:
                x["quadrant"] = "cooling"

    # 5. arXiv lead-lag
    arxiv_by_year = {y: 0 for y in YEARS}
    if spec.get("includeArxiv"):
        f_ax = f"locations.source.id:{ARXIV_SID},publication_year:2021-2026,title_and_abstract.search:{search_main}"
        d_ax = oa_get(f"works?filter={urllib.parse.quote(f_ax, safe=':,|')}&group_by=publication_year")
        for g in d_ax.get("group_by", []):
            yk = str(g["key"])
            if yk in arxiv_by_year:
                arxiv_by_year[yk] = int(g["count"])

    # 6. Top cited + latest representative works
    select_fields = "id,doi,display_name,publication_year,cited_by_count,primary_location,abstract_inverted_index,primary_topic"
    pf_all = f"{pool_filters[0]}" if len(pool_filters) == 1 else f"primary_location.source.id:{'|'.join(pool['uniqueSourceIds'][:55])}"
    # If 2 batches, query batch 0 and batch 1 and merge by citation/year
    raw_top: list[dict[str, Any]] = []
    raw_lat: list[dict[str, Any]] = []
    for pf in pool_filters:
        f_top = f"{pf},publication_year:2021-2026,title_and_abstract.search:{search_main}"
        d_top = oa_get(f"works?filter={urllib.parse.quote(f_top, safe=':,|')}&select={select_fields}&sort=cited_by_count:desc&per-page=30")
        raw_top.extend(d_top.get("results", []))

        f_lat = f"{pf},publication_year:2025-2026,title_and_abstract.search:{search_main}"
        d_lat = oa_get(f"works?filter={urllib.parse.quote(f_lat, safe=':,|')}&select={select_fields}&sort=publication_year:desc,cited_by_count:desc&per-page=20")
        raw_lat.extend(d_lat.get("results", []))

    tokens = list(dict.fromkeys(
        t for t in re.split(r"\s+", re.sub(r'[()"]', " ", re.sub(r"\b(?:AND|OR|NOT)\b", " ", spec["topicQuery"])))
        if len(t) >= 2
    ))[:8]

    def convert_paper(w: dict[str, Any]) -> dict[str, Any]:
        loc = w.get("primary_location") or {}
        src = loc.get("source") or {}
        sid = (src.get("id") or "").replace("https://openalex.org/", "")
        meta = source_owner.get(sid)
        pt = w.get("primary_topic") or {}
        abs_txt = reconstruct_abstract(w.get("abstract_inverted_index"), 110)
        title = w.get("display_name") or "Untitled"
        low = f"{title} {abs_txt}".lower()
        matched = [tk for tk in tokens if tk.lower() in low]
        ov_matched = bool(overlay_preset and any(p in low for p in overlay_preset["patterns"]))
        doi = w.get("doi")
        return {
            "id": (w.get("id") or "").replace("https://openalex.org/", ""),
            "openAlexUrl": w.get("id") or "",
            "doiUrl": doi if (doi and str(doi).startswith("http")) else (f"https://doi.org/{doi}" if doi else None),
            "title": title,
            "abstractSnippet": abs_txt,
            "matchedTerms": matched,
            "year": int(w.get("publication_year") or 2025),
            "citations": int(w.get("cited_by_count") or 0),
            "venueAbbr": meta["abbr"] if meta else (src.get("display_name") or "Journal/Conf")[:28],
            "domainShort": meta["domainShort"] if meta else ((pt.get("field") or {}).get("display_name") or "跨学科"),
            "primaryTopicName": pt.get("display_name") or "General",
            "primaryFieldName": ((pt.get("field") or {}).get("display_name") or "Multidisciplinary"),
            "isOverlayMatched": ov_matched,
        }

    def dedup_sort(items: list[dict[str, Any]], key_fn) -> list[dict[str, Any]]:
        seen = set()
        out = []
        for x in items:
            wid = x.get("id")
            if wid and wid not in seen:
                seen.add(wid)
                out.append(convert_paper(x))
        out.sort(key=key_fn, reverse=True)
        return out[:35]

    top_papers = dedup_sort(raw_top, lambda p: (p["citations"], p["year"]))
    latest_papers = dedup_sort(raw_lat, lambda p: (p["year"], p["citations"]))

    # Funnel
    layer0 = build_funnel_layer(0, "pool", pool["shortName"], "#334155", pool_totals, pool_totals)
    layer1 = build_funnel_layer(
        1,
        "topic",
        spec["title"].split("×")[0].strip()[:26],
        "#0D9488",
        topic_by_year,
        pool_totals,
        layer0["totalCountByWindow"],
    )
    funnel = [layer0, layer1]
    if overlay_preset:
        funnel.append(
            build_funnel_layer(
                2,
                f"overlay-{overlay_preset['id']}",
                f"交叉 · {overlay_preset['label']}",
                "#4F46E5",
                overlay_by_year,
                pool_totals,
                layer1["totalCountByWindow"],
            )
        )

    # Venue affinity
    venue_affinity = []
    if pool["kind"] == "venue_curated":
        all_sids = set(src_recent.keys()) | set(src_prior.keys())
        for sid in all_sids:
            if sid not in source_owner:
                continue
            rc = src_recent.get(sid, 0)
            pc = src_prior.get(sid, 0)
            tot_hits = rc + pc
            if tot_hits <= 0:
                continue
            sy = source_year_counts.get(sid, {})
            den_pri = sy.get("2022", 0) + sy.get("2023", 0)
            den_rec = sy.get("2024", 0) + sy.get("2025", 0)
            den_tot = max(1, den_pri + den_rec)
            aff_tot = round((tot_hits / den_tot) * 100, 2)
            aff_rec = (rc / den_rec) * 100 if den_rec > 0 else 0.0
            aff_pri = (pc / den_pri) * 100 if den_pri > 0 else 0.0
            meta = source_owner[sid]
            venue_affinity.append({
                "sourceId": sid,
                "abbr": meta["abbr"],
                "full": meta["full"],
                "type": meta["type"],
                "domainShort": meta["domainShort"],
                "topicCount": tot_hits,
                "poolTotalCount": den_tot,
                "affinityPct": aff_tot,
                "recentAffinityDeltaPp": round(aff_rec - aff_pri, 2),
            })
        venue_affinity.sort(key=lambda x: x["topicCount"], reverse=True)
        venue_affinity = venue_affinity[:25]
    else:
        # For openalex_field pools, top source hits discovered directly
        top_sids = sorted(set(src_recent.keys()) | set(src_prior.keys()), key=lambda s: src_recent.get(s, 0) + src_prior.get(s, 0), reverse=True)[:18]
        # Resolve source display names from works metadata or group_by key_display_name
        # Quick lookup map from raw_top + raw_lat + source_owner
        sid_names: dict[str, str] = {}
        for w in raw_top + raw_lat:
            src = (w.get("primary_location") or {}).get("source") or {}
            sid = (src.get("id") or "").replace("https://openalex.org/", "")
            if sid and src.get("display_name"):
                sid_names[sid] = src["display_name"]
        for sid in top_sids:
            rc = src_recent.get(sid, 0)
            pc = src_prior.get(sid, 0)
            tot_hits = rc + pc
            if tot_hits <= 0:
                continue
            meta = source_owner.get(sid)
            name = meta["abbr"] if meta else sid_names.get(sid, sid)
            full_name = meta["full"] if meta else sid_names.get(sid, sid)
            venue_affinity.append({
                "sourceId": sid,
                "abbr": name[:28],
                "full": full_name,
                "type": meta["type"] if meta else "journal",
                "domainShort": meta["domainShort"] if meta else pool["disciplineTag"],
                "topicCount": tot_hits,
                "poolTotalCount": window_pool,
                "affinityPct": round((tot_hits / window_pool) * 100, 3),
                "recentAffinityDeltaPp": None,
            })

    # Domains breakdown (only when pool has CCF domain breakdown)
    domains_breakdown = []
    if pool["hasDomainsBreakdown"]:
        dom_names = {
            "ai": ("人工智能", "人工智能"),
            "cg": ("计算机图形学与多媒体", "图形与多媒体"),
            "hci": ("人机交互与普适计算", "人机交互与普适"),
            "cross": ("交叉/综合/新兴", "交叉与综合"),
            "sec": ("网络与信息安全", "网络与安全"),
            "net": ("计算机网络", "计算机网络"),
            "db": ("数据库/数据挖掘/内容检索", "数据库与挖掘"),
            "arch": ("计算机体系结构/存储系统", "体系结构与系统"),
            "se": ("软件工程与语言", "软件与语言"),
            "theory": ("计算机科学理论", "计算机理论"),
        }
        dom_hits: dict[str, int] = defaultdict(int)
        for sid in set(src_recent.keys()) | set(src_prior.keys()):
            meta = source_owner.get(sid)
            if meta and meta["domain"] in dom_names:
                dom_hits[meta["domain"]] += src_recent.get(sid, 0) + src_prior.get(sid, 0)
        for dk, (dn, ds) in dom_names.items():
            dy = domain_year_counts.get(dk, {})
            p_w1 = sum(dy.get(y, 0) for y in WINDOW_YEARS["2022-2026"])
            p_w2 = sum(dy.get(y, 0) for y in WINDOW_YEARS["2021-2025"])
            p_22_25 = sum(dy.get(y, 0) for y in ["2022", "2023", "2024", "2025"])
            tc = dom_hits.get(dk, 0)
            domains_breakdown.append({
                "domainKey": dk,
                "name": dn,
                "short": ds,
                "poolTotalByWindow": {"2022-2026": p_w1, "2021-2025": p_w2},
                "topicCount": tc,
                "penetrationPct": round((tc / p_22_25) * 100, 2) if p_22_25 > 0 else 0.0,
                "overlayCount": 0,
            })
        domains_breakdown.sort(key=lambda x: x["topicCount"], reverse=True)

    # Preprint Lead-Lag
    if spec.get("includeArxiv"):
        ax_share_y = {y: round((arxiv_by_year[y] / arxiv_year_counts[y]) * 100, 3) if arxiv_year_counts.get(y, 0) > 0 else 0.0 for y in YEARS}
        ax_tot_w = {wk: sum(arxiv_by_year[y] for y in WINDOW_YEARS[wk]) for wk in ["2022-2026", "2021-2025"]}
        ax_sh_w = {}
        ax_b100_w = {}
        vn_b100_w = {}
        for wk in ["2022-2026", "2021-2025"]:
            yrs = WINDOW_YEARS[wk]
            den = sum(arxiv_year_counts.get(y, 0) for y in yrs)
            ax_sh_w[wk] = round((ax_tot_w[wk] / den) * 100, 3) if den > 0 else 0.0
            a0 = arxiv_by_year.get(yrs[0], 0)
            v0 = topic_by_year.get(yrs[0], 0)
            ax_b100_w[wk] = {y: round((arxiv_by_year[y] / a0) * 100, 1) if a0 > 0 else 0.0 for y in yrs}
            vn_b100_w[wk] = {y: round((topic_by_year[y] / v0) * 100, 1) if v0 > 0 else 0.0 for y in yrs}
        ax_g = compute_full_pct(arxiv_by_year["2024"], arxiv_by_year["2025"])
        vn_g = compute_full_pct(topic_by_year["2024"], topic_by_year["2025"])
        psr = None
        sig = "aligned"
        if ax_g is not None and vn_g is not None:
            psr = round(max(0.1, ax_g / 100 + 1) / max(0.1, vn_g / 100 + 1), 2)
            if psr >= 1.25 and ax_g > 5:
                sig = "strong_lead"
            elif psr <= 0.8:
                sig = "venue_dominant"
        preprint = {
            "enabled": True,
            "arxivTotalByWindow": ax_tot_w,
            "arxivSharePctByWindow": ax_sh_w,
            "arxivByYearCount": arxiv_by_year,
            "arxivByYearSharePct": ax_share_y,
            "arxivByYearBase100ByWindow": ax_b100_w,
            "venueByYearBase100ByWindow": vn_b100_w,
            "preprintSurgeRatio": psr,
            "arxivLatestFullGrowthPct": ax_g,
            "venueLatestFullGrowthPct": vn_g,
            "leadSignal": sig,
        }
    else:
        preprint = {
            "enabled": False,
            "arxivTotalByWindow": {"2022-2026": 0, "2021-2025": 0},
            "arxivSharePctByWindow": {"2022-2026": 0.0, "2021-2025": 0.0},
            "arxivByYearCount": {},
            "arxivByYearSharePct": {},
            "arxivByYearBase100ByWindow": {"2022-2026": {}, "2021-2025": {}},
            "venueByYearBase100ByWindow": {"2022-2026": {}, "2021-2025": {}},
            "preprintSurgeRatio": None,
            "arxivLatestFullGrowthPct": None,
            "venueLatestFullGrowthPct": None,
            "leadSignal": "aligned",
        }

    # Methods, Benchmarks & Audit from sampled top_papers + latest_papers
    merged_papers = {p["id"]: p for p in top_papers + latest_papers}.values()
    docs = list(merged_papers)
    n_docs = max(1, len(docs))

    m_stats = []
    for m in METHOD_PRESETS:
        cnt = 0
        samples = []
        for p in docs:
            low = f"{p['title']} {p['abstractSnippet']}".lower()
            if any(pat in low for pat in m["patterns"]):
                cnt += 1
                if len(samples) < 2:
                    samples.append(p["title"])
        if cnt > 0:
            m_stats.append({
                "key": m["id"],
                "label": m["label"],
                "count": cnt,
                "shareOfHitsPct": round((cnt / n_docs) * 100, 1),
                "sampleTitles": samples,
            })
    m_stats.sort(key=lambda x: x["count"], reverse=True)

    b_map: dict[str, dict[str, Any]] = {}
    field_counts: dict[str, int] = defaultdict(int)
    tk_counts: dict[str, int] = {tk: 0 for tk in tokens}
    for p in docs:
        txt = f"{p['title']} {p['abstractSnippet']}"
        low = txt.lower()
        for bname, breg in KNOWN_BENCHMARKS:
            if breg.search(txt):
                entry = b_map.setdefault(bname, {"count": 0, "titles": []})
                entry["count"] += 1
                if len(entry["titles"]) < 2:
                    entry["titles"].append(p["title"])
        for dm in re.findall(r"\b[A-Z][A-Za-z0-9-]{2,14}(?:Bench|Eval|QA|Set|Net)\b", txt):
            if dm in ("ResNet", "EEGNet", "ImageNet"):
                continue
            entry = b_map.setdefault(dm, {"count": 0, "titles": []})
            entry["count"] += 1
            if len(entry["titles"]) < 2:
                entry["titles"].append(p["title"])
        field_counts[p["primaryFieldName"]] += 1
        for tk in tokens:
            if tk.lower() in low:
                tk_counts[tk] += 1

    b_stats = sorted(
        [
            {
                "key": re.sub(r"[^a-z0-9]+", "-", k.lower()),
                "label": k,
                "count": v["count"],
                "shareOfHitsPct": round((v["count"] / n_docs) * 100, 1),
                "sampleTitles": v["titles"],
            }
            for k, v in b_map.items()
        ],
        key=lambda x: x["count"],
        reverse=True,
    )[:12]

    top_fields = sorted(
        [
            {"name": k, "count": v, "sharePct": round((v / n_docs) * 100, 1)}
            for k, v in field_counts.items()
        ],
        key=lambda x: x["count"],
        reverse=True,
    )[:6]

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    report = {
        "schemaVersion": "2.0",
        "mode": "static_pack",
        "generatedAt": now_iso,
        "cacheStatus": "STATIC",
        "query": {
            "packId": spec["packId"],
            "poolId": spec["poolId"],
            "topicQuery": spec["topicQuery"],
            "topicLabel": spec["title"],
            "excludeTerms": spec["excludeTerms"],
            "overlayMethodId": spec.get("overlayMethodId"),
            "overlayQuery": overlay_preset["query"] if overlay_preset else None,
            "includeArxiv": spec["includeArxiv"],
            "windowKey": "2022-2026",
        },
        "poolMeta": pool,
        "years": YEARS,
        "partialYear": "2026",
        "funnel": funnel,
        "domainsBreakdown": domains_breakdown,
        "quadrantTopics": quadrant_raw,
        "preprintLeadLag": preprint,
        "venueAffinity": venue_affinity,
        "methodPenetration": m_stats,
        "extractedBenchmarks": b_stats,
        "topCitedPapers": top_papers,
        "latestPapers": latest_papers,
        "audit": {
            "compiledOpenAlexFilter": f"{pool_filters[0]},title_and_abstract.search:{search_main}",
            "resolvedVenuesCount": pool["venueCount"],
            "uniqueSourceIdsCount": len(pool["uniqueSourceIds"]),
            "poolKind": pool["kind"],
            "primaryDomainPurityPct": top_fields[0]["sharePct"] if top_fields else 100.0,
            "topMatchedTerms": [{"term": k, "docCount": v} for k, v in tk_counts.items()],
            "suggestedExclusions": [],
            "topPrimaryDomains": top_fields,
            "sampledDocsCount": len(docs),
        },
        "hasLegacyEegDeepDive": bool(spec.get("hasLegacyEegDeepDive")),
    }

    # Gallery Card Meta
    q_counts = defaultdict(int)
    for qt in quadrant_raw:
        q_counts[qt["quadrant"]] += 1
    dom_quad = "breakout"
    if (layer1["yoyLatestFullPct"] or 0) >= 15:
        dom_quad = "breakout"
    elif (layer1["cagrFullYearsPctByWindow"]["2022-2026"] or 0) >= 10:
        dom_quad = "emerging"
    elif (layer1["shareOfPoolPctByWindow"]["2022-2026"] or 0) >= 1.0:
        dom_quad = "mainstream"
    else:
        dom_quad = "cooling" if (layer1["yoyLatestFullPct"] or 0) < 0 else "emerging"

    card = {
        "packId": spec["packId"],
        "category": spec["category"],
        "categoryLabel": spec["categoryLabel"],
        "poolId": spec["poolId"],
        "poolShortName": pool["shortName"],
        "title": spec["title"],
        "subtitle": spec["subtitle"],
        "topicQuery": spec["topicQuery"],
        "excludeTerms": spec["excludeTerms"],
        "overlayMethodId": spec.get("overlayMethodId"),
        "includeArxiv": spec["includeArxiv"],
        "totalHitsRecent": layer1["totalCountByWindow"]["2022-2026"],
        "sharePctRecent": layer1["shareOfPoolPctByWindow"]["2022-2026"],
        "cagrFullYearsPct": layer1["cagrFullYearsPctByWindow"]["2022-2026"],
        "yoyLatestFullPct": layer1["yoyLatestFullPct"],
        "quadrantBadge": dom_quad,
        "sparkline": [topic_by_year[y] for y in ["2021", "2022", "2023", "2024", "2025"]],
        "highlightTag": spec["highlightTag"],
        "hasLegacyEegDeepDive": bool(spec.get("hasLegacyEegDeepDive")),
    }
    return report, card


def main() -> None:
    print("=== Step 1: Loading existing CCF-A resolved baseline from ccfa_dataset.json ===")
    ccfa_raw = json.loads((ROOT_DIR / "src" / "data" / "ccfa_dataset.json").read_text(encoding="utf-8"))
    venue_audit = ccfa_raw["venueAudit"]

    source_owner: dict[str, dict[str, Any]] = {}
    source_year_counts: dict[str, dict[str, int]] = {}
    domain_year_counts: dict[str, dict[str, int]] = {d["key"]: {y: 0 for y in YEARS} for d in ccfa_raw["windows"]["2022-2026"]["domains"]}

    ccfa_sids: list[str] = []
    ai_sids: list[str] = []
    cv_sids: list[str] = []
    nlp_sids: list[str] = []
    sys_sids: list[str] = []

    ai_abbrs = {"AIJ", "TPAMI", "IJCV", "JMLR", "AAAI", "NeurIPS", "IJCAI", "CVPR", "ICCV", "ACL", "ICML"}
    cv_abbrs = {"TPAMI", "IJCV", "TIP", "TVCG", "TOG", "TMM", "CVPR", "ICCV", "SIGGRAPH", "ACM MM", "IEEE VR"}
    nlp_abbrs = {"ACL", "SIGIR", "WWW", "TKDE", "TOIS", "TACL", "Computational Linguistics"}
    sys_domains = {"arch", "sec", "db", "net"}

    for row in venue_audit:
        sids = row.get("sourceIds") or []
        by_y = {y: int(row["byYear"].get(y, 0)) for y in YEARS}
        dom = row["domain"]
        for y in YEARS:
            domain_year_counts[dom][y] = domain_year_counts[dom].get(y, 0) + by_y[y] // max(1, len(sids))

        # Distribute source counts using stage2 cache if multi-source, else exact byYear
        for sid in sids:
            if sid not in source_owner:
                source_owner[sid] = {
                    "abbr": row["abbr"],
                    "full": row["full"],
                    "domain": dom,
                    "domainShort": row["domainShort"],
                    "type": row["type"],
                }
                ccfa_sids.append(sid)
            if row["abbr"] in ai_abbrs and sid not in ai_sids:
                ai_sids.append(sid)
            if row["abbr"] in cv_abbrs and sid not in cv_sids:
                cv_sids.append(sid)
            if row["abbr"] in nlp_abbrs and sid not in nlp_sids:
                nlp_sids.append(sid)
            if dom in sys_domains and sid not in sys_sids:
                sys_sids.append(sid)

    # Load exact per-source yearly counts from stage2_totals.json
    stage2 = json.loads((ROOT_DIR / "scripts" / "cache" / "stage2_totals.json").read_text(encoding="utf-8"))
    for sid in ccfa_sids:
        sy = stage2["source_year_counts"].get(sid, {})
        source_year_counts[sid] = {y: int(sy.get(y, 0)) for y in YEARS}
    # Recompute exact domain_year_counts from stage2
    domain_year_counts = {dk: {y: int(v.get(y, 0)) for y in YEARS} for dk, v in stage2["domain_years"].items()}

    print(f"  Loaded {len(ccfa_sids)} unique CCF-A Source IDs.")

    print("=== Step 2: Resolving Cross-Disciplinary Flagship Journals & Extra CS Sources ===")
    extra_pool_sids: dict[str, list[str]] = defaultdict(list)
    extra_sids_to_fetch: list[str] = []
    for spec in EXTRA_VENUES_SPEC:
        sid, resolved_name = resolve_extra_source(spec)
        print(f"  Resolved {spec['abbr']:14s} -> {sid} ({resolved_name})")
        if sid not in source_owner:
            source_owner[sid] = {
                "abbr": spec["abbr"],
                "full": spec["full"],
                "domain": spec["domain"],
                "domainShort": spec["domainShort"],
                "type": spec["type"],
            }
            extra_sids_to_fetch.append(sid)
        if spec["pool"] == "ai-core":
            if sid not in ai_sids:
                ai_sids.append(sid)
        else:
            if sid not in extra_pool_sids[spec["pool"]]:
                extra_pool_sids[spec["pool"]].append(sid)

    if extra_sids_to_fetch:
        fetched_sy = fetch_source_year_counts(extra_sids_to_fetch)
        source_year_counts.update(fetched_sy)

    print("=== Step 3: Fetching arXiv & 6 Global OpenAlex Field Denominators ===")
    arxiv_year_counts = fetch_year_group_by(f"locations.source.id:{ARXIV_SID},publication_year:2021-2026")
    print("  arXiv yearly:", arxiv_year_counts)

    global_field_totals: dict[str, dict[str, int]] = {}
    for gf in GLOBAL_FIELD_POOLS:
        f_expr = f"primary_topic.field.id:{'|'.join(gf['fieldIds'])},has_doi:true,publication_year:2021-2026"
        totals = fetch_year_group_by(f_expr)
        global_field_totals[gf["id"]] = totals
        print(f"  {gf['id']:22s} -> 2025={totals['2025']:,}")

    def sum_sources(sids: list[str]) -> dict[str, int]:
        out = {y: 0 for y in YEARS}
        for sid in sids:
            sy = source_year_counts.get(sid, {})
            for y in YEARS:
                out[y] += sy.get(y, 0)
        return out

    pools: list[dict[str, Any]] = [
        {
            "id": "ccf-a",
            "group": "cs_venues",
            "kind": "venue_curated",
            "name": "CCF-A 全集 (2026 第七版 · 10大领域)",
            "shortName": "CCF-A 全集",
            "disciplineTag": "计算机全领域",
            "description": "CCF 2026 第七版 95 刊会 / 100 规范 Source ID，含 10 大计算机细分领域交叉透视。",
            "edition": "CCF 2026 (7th Ed.)",
            "venueCount": len(venue_audit),
            "uniqueSourceIds": ccfa_sids,
            "fieldIds": [],
            "hasDomainsBreakdown": True,
            "totalByYear": sum_sources(ccfa_sids),
        },
        {
            "id": "ai-core",
            "group": "cs_venues",
            "kind": "venue_curated",
            "name": "AI 核心顶会与顶刊 (NeurIPS / ICLR / ICML / TPAMI / AAAI / IJCAI)",
            "shortName": "AI 核心顶会",
            "disciplineTag": "人工智能",
            "description": "补充收录 ICLR 后的计算机人工智能核心旗舰刊会池。",
            "edition": "AI Top Venues",
            "venueCount": len(ai_sids),
            "uniqueSourceIds": ai_sids,
            "fieldIds": [],
            "hasDomainsBreakdown": False,
            "totalByYear": sum_sources(ai_sids),
        },
        {
            "id": "cv-cg-mm",
            "group": "cs_venues",
            "kind": "venue_curated",
            "name": "视觉、图形与多媒体顶会池 (CVPR / ICCV / SIGGRAPH / TIP / TVCG)",
            "shortName": "视觉与图形顶会",
            "disciplineTag": "视觉与图形",
            "description": "聚焦计算机视觉、图形学与空间计算顶级会议和期刊。",
            "edition": "CV/CG Top Venues",
            "venueCount": len(cv_sids),
            "uniqueSourceIds": cv_sids,
            "fieldIds": [],
            "hasDomainsBreakdown": False,
            "totalByYear": sum_sources(cv_sids),
        },
        {
            "id": "nlp-ir-web",
            "group": "cs_venues",
            "kind": "venue_curated",
            "name": "语言、检索与 Web 顶会池 (ACL / SIGIR / WWW / TKDE / TOIS)",
            "shortName": "NLP与Web顶会",
            "disciplineTag": "语言与检索",
            "description": "聚焦自然语言处理、信息检索与互联网科学顶级刊会。",
            "edition": "NLP/IR Top Venues",
            "venueCount": len(nlp_sids),
            "uniqueSourceIds": nlp_sids,
            "fieldIds": [],
            "hasDomainsBreakdown": False,
            "totalByYear": sum_sources(nlp_sids),
        },
        {
            "id": "sys-sec-db",
            "group": "cs_venues",
            "kind": "venue_curated",
            "name": "系统、网络、安全与数据库顶会池 (OSDI / SIGCOMM / CCS / SIGMOD)",
            "shortName": "系统/安全/DB顶会",
            "disciplineTag": "系统与安全",
            "description": "汇集 CCF-A 体系结构、网络、安全与数据库四大硬核基础设施刊会。",
            "edition": "Sys/Sec/DB Top",
            "venueCount": len(sys_sids),
            "uniqueSourceIds": sys_sids,
            "fieldIds": [],
            "hasDomainsBreakdown": False,
            "totalByYear": sum_sources(sys_sids),
        },
        # Cross-disciplinary flagship pools
        {
            "id": "cns-flagship",
            "group": "cross_flagship",
            "kind": "venue_curated",
            "name": "CNS 与全球综合科学顶刊池 (Nature / Science / Cell / PNAS / Nat Commun / Sci Adv / NSR)",
            "shortName": "CNS 综合顶刊",
            "disciplineTag": "综合科学",
            "description": "跨全学科最顶级综合期刊池，监测 AI4Science、基因编辑、前沿材料等重大突破。",
            "edition": "CNS Flagship 7",
            "venueCount": len(extra_pool_sids["cns-flagship"]),
            "uniqueSourceIds": extra_pool_sids["cns-flagship"],
            "fieldIds": [],
            "hasDomainsBreakdown": False,
            "totalByYear": sum_sources(extra_pool_sids["cns-flagship"]),
        },
        {
            "id": "biomed-neuro",
            "group": "cross_flagship",
            "kind": "venue_curated",
            "name": "医学、生命科学与神经科学顶刊池 (NEJM / Lancet / Nat Med / Nat Neurosci / Neuron / TMI)",
            "shortName": "医学与脑科学顶刊",
            "disciplineTag": "医学与神经科学",
            "description": "覆盖四大临床医学顶刊、神经科学旗舰与医学影像顶级 IEEE/Elsevier 期刊。",
            "edition": "BioMed & Neuro 11",
            "venueCount": len(extra_pool_sids["biomed-neuro"]),
            "uniqueSourceIds": extra_pool_sids["biomed-neuro"],
            "fieldIds": [],
            "hasDomainsBreakdown": False,
            "totalByYear": sum_sources(extra_pool_sids["biomed-neuro"]),
        },
        {
            "id": "phys-mat-chem",
            "group": "cross_flagship",
            "kind": "venue_curated",
            "name": "物理、化学与材料能源顶刊池 (PRL / Nat Mater / Adv Mater / JACS / Angew / Nat Energy / Joule)",
            "shortName": "物化材料能源顶刊",
            "disciplineTag": "物理/化学/材料",
            "description": "覆盖物理学、化学、先进材料、新能源与催化领域国际顶级期刊。",
            "edition": "Phys/Mat/Chem 10",
            "venueCount": len(extra_pool_sids["phys-mat-chem"]),
            "uniqueSourceIds": extra_pool_sids["phys-mat-chem"],
            "fieldIds": [],
            "hasDomainsBreakdown": False,
            "totalByYear": sum_sources(extra_pool_sids["phys-mat-chem"]),
        },
        {
            "id": "econ-mgmt-soc",
            "group": "cross_flagship",
            "kind": "venue_curated",
            "name": "经管、心理与社会科学顶刊池 (AER / QJE / Econometrica / JF / Mgmt Sci / NHB / ASR)",
            "shortName": "经管与社科顶刊",
            "disciplineTag": "经管与社科",
            "description": "覆盖经济学五大/管理科学旗舰/心理与社会学权威期刊，观测 AI 经济与社会行为研究。",
            "edition": "Econ/Mgmt/Soc 10",
            "venueCount": len(extra_pool_sids["econ-mgmt-soc"]),
            "uniqueSourceIds": extra_pool_sids["econ-mgmt-soc"],
            "fieldIds": [],
            "hasDomainsBreakdown": False,
            "totalByYear": sum_sources(extra_pool_sids["econ-mgmt-soc"]),
        },
    ]

    for gf in GLOBAL_FIELD_POOLS:
        pools.append({
            "id": gf["id"],
            "group": "global_fields",
            "kind": "openalex_field",
            "name": gf["name"],
            "shortName": gf["shortName"],
            "disciplineTag": gf["disciplineTag"],
            "description": gf["description"],
            "edition": gf["edition"],
            "venueCount": len(gf["fieldIds"]),
            "uniqueSourceIds": [],
            "fieldIds": gf["fieldIds"],
            "hasDomainsBreakdown": False,
            "totalByYear": global_field_totals[gf["id"]],
        })

    baseline = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "years": YEARS,
        "partialYear": "2026",
        "pools": pools,
        "sourceOwner": source_owner,
        "sourceYearCounts": source_year_counts,
        "domainYearCounts": domain_year_counts,
        "arxivYearCounts": arxiv_year_counts,
    }

    baseline_json = json.dumps(baseline, ensure_ascii=False)
    PUBLIC_CATALOG_PATH.write_text(baseline_json, encoding="utf-8")
    WORKER_BASELINE_PATH.write_text(baseline_json, encoding="utf-8")
    print(f"=== Saved Baseline ({len(pools)} pools, {len(baseline_json)//1024} KB) ===")

    pools_by_id = {p["id"]: p for p in pools}

    print("=== Step 4: Building 16 Multi-Discipline Curated Static Packs ===")
    cards = []
    for idx, spec in enumerate(CURATED_PACKS_SPEC, 1):
        print(f"  [{idx:02d}/{len(CURATED_PACKS_SPEC)}] Building pack: {spec['packId']} ({spec['poolId']})...")
        report, card = build_pack_report(
            spec,
            pools_by_id,
            source_owner,
            source_year_counts,
            domain_year_counts,
            arxiv_year_counts,
        )
        (PACKS_DIR / f"{spec['packId']}.json").write_text(
            json.dumps(report, ensure_ascii=False), encoding="utf-8"
        )
        cards.append(card)
        l1 = report["funnel"][1]
        print(
            f"     hits(22-26)={l1['totalCountByWindow']['2022-2026']:,} "
            f"share={l1['shareOfPoolPctByWindow']['2022-2026']}% "
            f"yoy25={l1['yoyLatestFullPct']}% "
            f"quadrants={len(report['quadrantTopics'])} papers={len(report['topCitedPapers'])}"
        )

    (PACKS_DIR / "index.json").write_text(json.dumps(cards, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nALL DONE! Generated {len(cards)} packs in {PACKS_DIR}")


if __name__ == "__main__":
    main()
