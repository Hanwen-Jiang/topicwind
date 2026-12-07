#!/usr/bin/env python3
"""
Harvest real CCF-A (7th Edition / 2026) bibliometric data from OpenAlex via openalex_cli.py.
Caches every CLI response under scripts/cache/ so reruns cost $0.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
CACHE_DIR = Path(__file__).resolve().parent / "cache"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

OPENALEX_CLI = Path(
    "/Users/haven/.gemini/config/plugins/scientific-literature/skills/"
    "literature_search_openalex/scripts/openalex_cli.py"
)

# Official CCF 10 Domains
CCF_DOMAINS: dict[str, dict[str, str]] = {
    "arch": {"name": "计算机体系结构/并行与分布计算/存储系统", "short": "体系结构与系统"},
    "net": {"name": "计算机网络", "short": "计算机网络"},
    "sec": {"name": "网络与信息安全", "short": "网络与安全"},
    "se": {"name": "软件工程/系统软件/程序设计语言", "short": "软件与语言"},
    "db": {"name": "数据库/数据挖掘/内容检索", "short": "数据库与挖掘"},
    "theory": {"name": "计算机科学理论", "short": "计算机理论"},
    "cg": {"name": "计算机图形学与多媒体", "short": "图形与多媒体"},
    "ai": {"name": "人工智能", "short": "人工智能"},
    "hci": {"name": "人机交互与普适计算", "short": "人机交互与普适"},
    "cross": {"name": "交叉/综合/新兴", "short": "交叉与综合"},
}

# Map dblpKey -> CCF domain key
DBLP_TO_DOMAIN: dict[str, str] = {
    # 1. arch
    "/journals/tocs": "arch",
    "/journals/tos": "arch",
    "/journals/tcad": "arch",
    "/journals/tc": "arch",
    "/journals/tpds": "arch",
    "/journals/taco": "arch",
    "/conf/ppopp": "arch",
    "/conf/fast": "arch",
    "/conf/dac": "arch",
    "/conf/hpca": "arch",
    "/conf/micro": "arch",
    "/conf/sc": "arch",
    "/conf/asplos": "arch",
    "/conf/isca": "arch",
    "/conf/usenix": "arch",
    "/conf/eurosys": "arch",
    "/conf/hpdc": "arch",
    # 2. net
    "/journals/jsac": "net",
    "/journals/tmc": "net",
    "/journals/ton": "net",
    "/conf/sigcomm": "net",
    "/conf/mobicom": "net",
    "/conf/infocom": "net",
    "/conf/nsdi": "net",
    # 3. sec
    "/journals/tdsc": "sec",
    "/journals/tifs": "sec",
    "/journals/joc": "sec",
    "/conf/ccs": "sec",
    "/conf/eurocrypt": "sec",
    "/conf/sp": "sec",
    "/conf/crypto": "sec",
    "/conf/uss": "sec",
    "/conf/ndss": "sec",
    # 4. se
    "/journals/toplas": "se",
    "/journals/tosem": "se",
    "/journals/tse": "se",
    "/journals/tsc": "se",
    "/conf/pldi": "se",
    "/conf/popl": "se",
    "/conf/sigsoft": "se",
    "/conf/sosp": "se",
    "/conf/oopsla": "se",
    "/conf/kbse": "se",
    "/conf/icse": "se",
    "/conf/issta": "se",
    "/conf/osdi": "se",
    "/conf/fm": "se",
    # 5. db
    "/journals/tods": "db",
    "/journals/tois": "db",
    "/journals/tkde": "db",
    "/journals/vldb": "db",
    "/conf/sigmod": "db",
    "/conf/kdd": "db",
    "/conf/icde": "db",
    "/conf/sigir": "db",
    "/conf/vldb": "db",
    "/journals/pvldb": "db",
    # 6. theory
    "/journals/tit": "theory",
    "/journals/iandc": "theory",
    "/journals/siamcomp": "theory",
    "/conf/stoc": "theory",
    "/conf/soda": "theory",
    "/conf/cav": "theory",
    "/conf/focs": "theory",
    "/conf/lics": "theory",
    # 7. cg
    "/journals/tog": "cg",
    "/journals/tip": "cg",
    "/journals/tvcg": "cg",
    "/journals/tmm": "cg",
    "/conf/mm": "cg",
    "/conf/siggraph": "cg",
    "/conf/vr": "cg",
    "/conf/visualization": "cg",
    # 8. ai
    "/journals/ai": "ai",
    "/journals/pami": "ai",
    "/journals/ijcv": "ai",
    "/journals/jmlr": "ai",
    "/conf/aaai": "ai",
    "/conf/nips": "ai",
    "/conf/acl": "ai",
    "/conf/cvpr": "ai",
    "/conf/iccv": "ai",
    "/conf/icml": "ai",
    "/conf/iclr": "ai",
    # 9. hci
    "/journals/tochi": "hci",
    "/journals/ijmms": "hci",
    "/conf/cscw": "hci",
    "/conf/chi": "hci",
    "/conf/huc": "hci",
    "/journals/imwut": "hci",
    "/conf/uist": "hci",
    # 10. cross
    "/journals/jacm": "cross",
    "/journals/pieee": "cross",
    "/journals/chinaf": "cross",
    "/journals/bioinformatics": "cross",
    "/conf/www": "cross",
    "/conf/rtss": "cross",
}

# Authoritative ISSNs for CCF-A journals & modern ACM/IEEE journal-proceedings
KNOWN_VENUE_ISSNS: dict[str, list[str]] = {
    "/journals/tocs": ["0734-2071"],
    "/journals/tos": ["1553-3077"],
    "/journals/tcad": ["0278-0070"],
    "/journals/tc": ["0018-9340"],
    "/journals/tpds": ["1045-9219"],
    "/journals/taco": ["1544-3566"],
    "/journals/jsac": ["0733-8716"],
    "/journals/tmc": ["1536-1233"],
    "/journals/ton": ["1063-6692"],
    "/journals/tdsc": ["1545-5971"],
    "/journals/tifs": ["1556-6013"],
    "/journals/joc": ["0933-2790"],
    "/journals/toplas": ["0164-0925"],
    "/journals/tosem": ["1049-331X"],
    "/journals/tse": ["0098-5589"],
    "/journals/tsc": ["1939-1374"],
    "/journals/tods": ["0362-5915"],
    "/journals/tois": ["1046-8188"],
    "/journals/tkde": ["1041-4347"],
    "/journals/vldb": ["1066-8888"],
    "/journals/pvldb": ["2150-8097"],
    "/journals/tit": ["0018-9448"],
    "/journals/iandc": ["0890-5401"],
    "/journals/siamcomp": ["0097-5397"],
    "/journals/tog": ["0730-0301"],
    "/journals/tip": ["1057-7149"],
    "/journals/tvcg": ["1077-2626"],
    "/journals/tmm": ["1520-9210"],
    "/journals/ai": ["0004-3702"],
    "/journals/pami": ["0162-8828"],
    "/journals/ijcv": ["0920-5691"],
    "/journals/jmlr": ["1532-4435"],
    "/journals/tochi": ["1073-0516"],
    "/journals/ijmms": ["1071-5819"],
    "/journals/imwut": ["2474-9567"],
    "/journals/jacm": ["0004-5411"],
    "/journals/pieee": ["0018-9219"],
    "/journals/chinaf": ["1674-733X", "1869-1919"],
    "/journals/bioinformatics": ["1367-4803"],
    # ACM PACM journal-proceedings mappings
    "/conf/pldi": ["2475-1421"],  # PACMPL (shared w/ POPL, OOPSLA - handled via canonical dedup)
    "/conf/sigmod": ["2836-6573"],  # PACMMOD
    "/conf/sigsoft": ["2994-970X"],  # PACMSE
    "/conf/cscw": ["2573-0142"],  # PACMHCI
}

# Conference alternate search phrases for better matching in OpenAlex
CONF_ALIASES: dict[str, list[str]] = {
    "/conf/nips": ["neural information processing systems", "advances in neural information processing systems", "neurips"],
    "/conf/iclr": ["international conference on learning representations", "iclr"],
    "/conf/icml": ["international conference on machine learning", "icml"],
    "/conf/cvpr": ["computer vision and pattern recognition", "ieee/cvf conference on computer vision and pattern recognition"],
    "/conf/iccv": ["international conference on computer vision", "ieee/cvf international conference on computer vision"],
    "/conf/aaai": ["aaai conference on artificial intelligence", "proceedings of the aaai conference on artificial intelligence"],
    "/conf/acl": ["annual meeting of the association for computational linguistics", "proceedings of the conference association for computational linguistics", "association for computational linguistics meeting"],
    "/conf/mm": ["acm international conference on multimedia", "proceedings of the acm international conference on multimedia"],
    "/conf/siggraph": ["siggraph", "acm siggraph conference papers", "special interest group on computer graphics"],
    "/conf/vr": ["ieee conference on virtual reality and 3d user interfaces", "ieee virtual reality"],
    "/conf/visualization": ["ieee visualization conference", "ieee vis", "ieee transactions on visualization"],
    "/conf/chi": ["chi conference on human factors in computing systems", "human factors in computing systems"],
    "/conf/uist": ["user interface software and technology", "acm symposium on user interface software and technology"],
    "/conf/www": ["proceedings of the acm web conference", "the web conference", "world wide web"],
    "/conf/kdd": ["knowledge discovery and data mining", "acm sigkdd"],
    "/conf/sigir": ["research and development in information retrieval", "acm sigir"],
    "/conf/icde": ["international conference on data engineering"],
    "/conf/ccs": ["computer and communications security", "acm sigsac conference on computer and communications security"],
    "/conf/sp": ["ieee symposium on security and privacy"],
    "/conf/uss": ["usenix security symposium"],
    "/conf/ndss": ["network and distributed system security symposium"],
    "/conf/crypto": ["annual international cryptology conference", "advances in cryptology crypto", "international cryptology conference"],
    "/conf/eurocrypt": ["theory and applications of cryptographic techniques", "advances in cryptology eurocrypt"],
    "/conf/sigcomm": ["acm sigcomm", "applications, technologies, architectures, and protocols for computer communication"],
    "/conf/infocom": ["ieee conference on computer communications infocom", "ieee international conference on computer communications", "ieee infocom"],
    "/conf/mobicom": ["mobile computing and networking", "acm mobicom"],
    "/conf/nsdi": ["networked systems design and implementation", "network system design and implementation", "usenix nsdi"],
    "/conf/usenix": ["usenix annual technical conference", "acm sigops annual technical conference"],
    "/conf/asplos": ["architectural support for programming languages and operating systems", "asplos"],
    "/conf/isca": ["international symposium on computer architecture", "isca"],
    "/conf/micro": ["international symposium on microarchitecture", "ieee/acm international symposium on microarchitecture"],
    "/conf/hpca": ["high performance computer architecture", "ieee international symposium on high-performance computer architecture"],
    "/conf/sc": ["high performance computing, networking, storage and analysis", "supercomputing"],
    "/conf/dac": ["design automation conference"],
    "/conf/fast": ["conference on file and storage technologies", "usenix fast"],
    "/conf/ppopp": ["principles and practice of parallel programming", "principles & practice of parallel programming"],
    "/conf/eurosys": ["european conference on computer systems", "eurosys"],
    "/conf/hpdc": ["high-performance parallel and distributed computing", "hpdc"],
    "/conf/icse": ["acm ieee international conference on software engineering icse", "international conference on software engineering icse"],
    "/conf/kbse": ["automated software engineering", "ieee/acm international conference on automated software engineering"],
    "/conf/issta": ["international symposium on software testing and analysis", "issta"],
    "/conf/sosp": ["symposium on operating systems principles", "sosp"],
    "/conf/osdi": ["operating systems design and implementation", "osdi"],
    "/conf/fm": ["international symposium on formal methods", "formal methods"],
    "/conf/stoc": ["symposium on theory of computing", "acm symposium on the theory of computing"],
    "/conf/focs": ["foundations of computer science", "ieee annual symposium on foundations of computer science"],
    "/conf/soda": ["symposium on discrete algorithms", "acm-siam symposium on discrete algorithms"],
    "/conf/cav": ["computer aided verification", "international conference on computer aided verification"],
    "/conf/lics": ["logic in computer science", "acm/ieee symposium on logic in computer science"],
    "/conf/rtss": ["real-time systems symposium", "ieee real-time systems symposium"],
    "/conf/popl": ["principles of programming languages"],
    "/conf/oopsla": ["object-oriented programming systems, languages"],
    "/conf/pldi": ["programming language design and implementation"],
    "/conf/sigmod": ["acm sigmod international conference on management of data", "sigmod conference"],
    "/conf/sigsoft": ["foundations of software engineering"],
    "/conf/cscw": ["computer-supported cooperative work"],
    "/conf/huc": ["pervasive and ubiquitous computing"],
}

# Authoritative verified Source IDs for conferences whose OpenAlex naming is quirky/fragmented
AUTHORITATIVE_SOURCE_OVERRIDES: dict[str, tuple[str, str]] = {
    "/conf/icse": ("S4210203175", "ACM/IEEE International Conference on Software Engineering (ICSE / ISSN 0270-5257)"),
    "/conf/fast": ("S4306418422", "File and Storage Technologies (FAST)"),
    "/conf/nsdi": ("S4306420602", "Networked Systems Design and Implementation (NSDI)"),
    "/conf/eurocrypt": ("S4306421060", "Theory and Application of Cryptographic Techniques (EUROCRYPT)"),
    "/conf/crypto": ("S4306419976", "International Cryptology Conference (CRYPTO)"),
    "/conf/osdi": ("S4306420647", "Operating Systems Design and Implementation (OSDI)"),
    "/conf/fm": ("S4306418431", "Formal Methods (FM)"),
    "/conf/cav": ("S4306417953", "Computer Aided Verification (CAV)"),
}

# 10 Deep Learning categories (search filters scoped to CCF-A sources)
DL_CATEGORY_QUERIES: list[dict[str, str]] = [
    {
        "key": "llm_nlp",
        "name": "大语言模型与自然语言处理",
        "en": "LLMs & NLP",
        "search": '("large language model" OR "large language models" OR "LLM" OR "LLMs" OR "GPT" OR "prompting" OR "retrieval-augmented" OR "language model" OR "instruction tuning" OR "chain-of-thought" OR "machine translation")',
    },
    {
        "key": "cv_multimodal",
        "name": "计算机视觉与多模态学习",
        "en": "Vision & Multimodal",
        "search": '(("computer vision" OR "object detection" OR "semantic segmentation" OR "image classification" OR "vision-language" OR "multimodal" OR "visual question" OR "3D reconstruction" OR "video understanding" OR "point cloud") AND ("neural" OR "transformer" OR "deep learning" OR "vision transformer" OR "ViT" OR "CLIP"))',
    },
    {
        "key": "generative_diffusion",
        "name": "生成模型与扩散架构",
        "en": "Generative & Diffusion",
        "search": '("diffusion model" OR "diffusion models" OR "denoising diffusion" OR "flow matching" OR "generative adversarial" OR "variational autoencoder" OR "text-to-image" OR "text-to-video" OR "image generation" OR "score-based generative")',
    },
    {
        "key": "gnn_geometric",
        "name": "图神经网络与几何深度学习",
        "en": "GNN & Geometric DL",
        "search": '("graph neural network" OR "graph neural networks" OR "graph convolutional" OR "graph attention" OR "graph transformer" OR "hypergraph neural" OR "geometric deep learning" OR "equivariant neural" OR "message passing neural")',
    },
    {
        "key": "ssl_foundation",
        "name": "自监督、表征与基础模型",
        "en": "SSL & Foundation Models",
        "search": '("self-supervised" OR "contrastive learning" OR "masked autoencoder" OR "foundation model" OR "foundation models" OR "representation learning" OR "domain adaptation" OR "domain generalization" OR "few-shot learning" OR "zero-shot")',
    },
    {
        "key": "rl_agents",
        "name": "强化学习、决策与智能体",
        "en": "RL & Autonomous Agents",
        "search": '("reinforcement learning" OR "offline RL" OR "multi-agent" OR "policy gradient" OR "Q-learning" OR "embodied AI" OR "autonomous agent" OR "LLM agent" OR "decision transformer")',
    },
    {
        "key": "efficient_sys",
        "name": "高效深度学习与系统优化",
        "en": "Efficient DL & Systems",
        "search": '(("quantization" OR "pruning" OR "knowledge distillation" OR "mixture of experts" OR "neural architecture search" OR "model compression" OR "inference acceleration" OR "distributed training" OR "LoRA" OR "parameter-efficient") AND ("neural" OR "deep learning" OR "transformer" OR "LLM" OR "model"))',
    },
    {
        "key": "trustworthy_safety",
        "name": "可信AI、安全隐私与对齐",
        "en": "Trustworthy & Safety",
        "search": '(("adversarial attack" OR "adversarial robustness" OR "federated learning" OR "differential privacy" OR "explainable AI" OR "interpretability" OR "jailbreak" OR "alignment" OR "backdoor attack" OR "watermarking" OR "fairness") AND ("neural" OR "deep learning" OR "LLM" OR "transformer" OR "model"))',
    },
    {
        "key": "timeseries_sci",
        "name": "时序、生物信号与科学智能",
        "en": "Time-Series, Bio & AI4Sci",
        "search": '(("time series" OR "time-series" OR "state space model" OR "Mamba" OR "EEG" OR "electroencephalogram" OR "protein" OR "molecular" OR "physics-informed" OR "neural ODE" OR "speech recognition") AND ("neural" OR "deep learning" OR "transformer" OR "network"))',
    },
    {
        "key": "theory_opt",
        "name": "深度学习理论与优化",
        "en": "DL Theory & Optimization",
        "search": '(("generalization bound" OR "neural tangent kernel" OR "scaling law" OR "scaling laws" OR "loss landscape" OR "optimization dynamics" OR "expressivity" OR "stochastic gradient descent" OR "implicit bias" OR "grokking") AND ("neural" OR "deep learning" OR "transformer" OR "network"))',
    },
]

DL_OVERALL_SEARCH = (
    '("deep learning" OR "neural network" OR "neural networks" OR "transformer" OR "transformers" '
    'OR "large language model" OR "large language models" OR "diffusion model" OR "convolutional neural" '
    'OR "graph neural" OR "reinforcement learning" OR "self-supervised" OR "representation learning" '
    'OR "foundation model" OR "generative adversarial" OR "autoencoder" OR "attention mechanism" '
    'OR "fine-tuning" OR "pre-trained" OR "pretrained")'
)

EEG_SEARCH = (
    '(EEG OR electroencephalogram OR electroencephalography OR electroencephalographic '
    'OR "event-related potential" OR "steady-state visual evoked")'
)

TOTAL_SPENT_USD = 0.0


def run_openalex(cache_key: str, cli_args: list[str]) -> dict[str, Any]:
    """Run openalex_cli.py with disk caching."""
    global TOTAL_SPENT_USD
    safe_key = re.sub(r"[^a-zA-Z0-9._-]+", "_", cache_key)[:100]
    digest = hashlib.sha256(json.dumps(cli_args, sort_keys=True).encode()).hexdigest()[:12]
    cache_path = CACHE_DIR / f"{safe_key}_{digest}.json"

    if cache_path.exists():
        return json.loads(cache_path.read_text(encoding="utf-8"))

    cmd = ["uv", "run", str(OPENALEX_CLI), *cli_args]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        print(f"ERROR running OpenAlex CLI ({cache_key}):\nSTDERR: {proc.stderr}\nSTDOUT: {proc.stdout}", file=sys.stderr)
        raise RuntimeError(f"OpenAlex CLI failed for {cache_key} (exit {proc.returncode})")

    # Strip any WARNING lines before JSON payload
    stdout = proc.stdout.strip()
    idx = stdout.find("{")
    idx_arr = stdout.find("[")
    if idx == -1 or (idx_arr != -1 and idx_arr < idx):
        idx = idx_arr
    if idx == -1:
        raise ValueError(f"Unexpected non-JSON output for {cache_key}: {stdout[:300]}")
    data = json.loads(stdout[idx:])

    if isinstance(data, dict) and "meta" in data:
        cost = float(data["meta"].get("cost_usd") or 0.0)
        TOTAL_SPENT_USD += cost
        print(f"  [API] {cache_key}: cost=${cost:.4f} (session total=${TOTAL_SPENT_USD:.4f})")
    else:
        # resolve returns a JSON list ($0.001)
        TOTAL_SPENT_USD += 0.001
        print(f"  [API] {cache_key}: resolve ~$0.0010 (session total=${TOTAL_SPENT_USD:.4f})")

    cache_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    time.sleep(0.12)
    return data


def normalize_title(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r"^proceedings of (the )?", "", s)
    s = re.sub(r"\b(annual|international|conference|symposium|workshop|on|the|and|for|of|in|acm|ieee|cvf|usenix|siam|sigsac|sigplan|sigkdd|sigmod|sigchi|siggraph|sigir|sigsoft|sigcomm|sigops)\b", " ", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def normalize_exact(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def parse_ccf_a_catalog() -> list[dict[str, Any]]:
    """Parse official CCF-A list from cached CCFrank4dblp ccfRanks.js and unify dual-track venues."""
    raw = (CACHE_DIR / "ccfRanks.js").read_text(encoding="utf-8")
    blocks = re.findall(r"\{[^}]+\}", raw)
    seen: set[tuple[str, str]] = set()
    rows: list[dict[str, Any]] = []
    for b in blocks:
        if not re.search(r'rank:\s*"A"', b):
            continue
        abbr_m = re.search(r'abbr:\s*"([^"]*)"', b)
        full_m = re.search(r'full:\s*"([^"]*)"', b)
        dblp_m = re.search(r'dblpKey:\s*"([^"]*)"', b)
        abbr = abbr_m.group(1) if abbr_m else ""
        full = full_m.group(1) if full_m else ""
        dblp = dblp_m.group(1) if dblp_m else ""
        if (abbr, dblp) in seen:
            continue
        seen.add((abbr, dblp))

        # Unify VLDB / PVLDB and UbiComp / IMWUT into canonical entries
        if dblp == "/journals/pvldb":
            continue
        if dblp == "/journals/imwut":
            continue

        domain_key = DBLP_TO_DOMAIN.get(dblp, "cross")
        venue_type = "journal" if dblp.startswith("/journals/") else "conference"
        if not abbr and dblp == "/journals/joc":
            abbr = "JoC"

        extra_issns = list(KNOWN_VENUE_ISSNS.get(dblp, []))
        if dblp == "/conf/vldb":
            abbr = "VLDB / PVLDB"
            extra_issns = KNOWN_VENUE_ISSNS.get("/journals/pvldb", [])
            venue_type = "conference"
        elif dblp == "/conf/huc":
            abbr = "UbiComp / IMWUT"
            extra_issns = KNOWN_VENUE_ISSNS.get("/journals/imwut", [])
            venue_type = "conference"

        rows.append({
            "abbr": abbr,
            "full": full,
            "dblpKey": dblp,
            "domain": domain_key,
            "domainName": CCF_DOMAINS[domain_key]["name"],
            "domainShort": CCF_DOMAINS[domain_key]["short"],
            "type": venue_type,
            "issns": extra_issns,
        })
    return rows


def stage1_resolve_venues(venues: list[dict[str, Any]]) -> dict[str, Any]:
    print("=== Stage 1: Resolving CCF-A Venues to OpenAlex Sources ===")
    out_file = CACHE_DIR / "resolved_venues.json"
    if out_file.exists():
        print("  Using cached resolved_venues.json")
        return json.loads(out_file.read_text(encoding="utf-8"))

    # 1A. Bulk fetch top 1000 CS journals & top 1000 CS conferences ($0.0020 total)
    bulk_sources: list[dict[str, Any]] = []
    for stype in ["journal", "conference"]:
        for page in range(1, 11):
            res = run_openalex(
                f"s1_bulk_{stype}_p{page}",
                [
                    "filter", "sources",
                    "--filter", f"type:{stype},topics.field.id:fields/17,works_count:>150",
                    "--sort", "works_count:desc",
                    "--select", "id,display_name,abbreviated_title,alternate_titles,issn_l,issn,type,works_count",
                    "--per-page", "100",
                    "--page", str(page),
                ],
            )
            bulk_sources.extend(res.get("results", []))

    # 1B. Batch ISSN fetch for all known ISSNs ($0.0002 total)
    all_issns = sorted({issn for v in venues for issn in v.get("issns", [])})
    issn_sources: list[dict[str, Any]] = []
    for i in range(0, len(all_issns), 25):
        chunk = "|".join(all_issns[i : i + 25])
        res = run_openalex(
            f"s1_issn_batch_{i//25}",
            [
                "filter", "sources",
                "--filter", f"issn:{chunk}",
                "--select", "id,display_name,abbreviated_title,alternate_titles,issn_l,issn,type,works_count",
                "--per-page", "50",
            ],
        )
        issn_sources.extend(res.get("results", []))

    # Index sources by ISSN and normalized title
    by_issn: dict[str, dict[str, Any]] = {}
    all_pool: dict[str, dict[str, Any]] = {}
    for src in bulk_sources + issn_sources:
        sid = src["id"].replace("https://openalex.org/", "")
        src["short_id"] = sid
        all_pool[sid] = src
        for issn in (src.get("issn") or []) + ([src.get("issn_l")] if src.get("issn_l") else []):
            if issn:
                by_issn[issn.upper()] = src

    def score_candidate(venue: dict[str, Any], src: dict[str, Any]) -> int:
        v_full_ex = normalize_exact(venue["full"])
        v_abbr_ex = normalize_exact(venue["abbr"].split("/")[0].strip())
        s_name_ex = normalize_exact(src.get("display_name") or "")
        s_abbr_ex = normalize_exact(src.get("abbreviated_title") or "")
        alts = [normalize_exact(a) for a in (src.get("alternate_titles") or []) if normalize_exact(a)]

        if not s_name_ex or len(s_name_ex) < 4:
            return -100

        # Reject obvious mismatched conferences/workshops/companions
        if any(bad in s_name_ex for bad in ["workshop", "companion", "poster", "adjunct", "extended abstracts", "student", "doctoral", "interactive digital entertainment", "service science", "findings of"]):
            return -100

        score = 0
        if s_name_ex == v_full_ex or v_full_ex in alts:
            score += 100
        elif v_full_ex in s_name_ex or (len(s_name_ex) >= 12 and s_name_ex in v_full_ex):
            score += 65

        if v_abbr_ex and len(v_abbr_ex) >= 3:
            if s_abbr_ex == v_abbr_ex or v_abbr_ex in alts:
                score += 60
            elif re.search(rf"\b{re.escape(v_abbr_ex)}\b", s_name_ex):
                score += 45

        for alias in CONF_ALIASES.get(venue["dblpKey"], []):
            an = normalize_exact(alias)
            if not an:
                continue
            if an == s_name_ex or an in alts:
                score += 90
            elif an in s_name_ex:
                score += 65

        # Prefer matching venue type (or PACM journals for ACM conferences)
        if src.get("type") == venue["type"]:
            score += 15
        if (src.get("works_count") or 0) >= 500:
            score += 10
        if (src.get("works_count") or 0) < 50:
            score -= 30
        return score

    # Match each venue
    for v in venues:
        matched_ids: list[str] = []
        matched_names: list[str] = []
        if v["dblpKey"] in AUTHORITATIVE_SOURCE_OVERRIDES:
            ov_id, ov_name = AUTHORITATIVE_SOURCE_OVERRIDES[v["dblpKey"]]
            matched_ids.append(ov_id)
            matched_names.append(ov_name)
        else:
            # 1. ISSN exact match first
            for issn in v.get("issns", []):
                src = by_issn.get(issn.upper())
                if src and src["short_id"] not in matched_ids:
                    matched_ids.append(src["short_id"])
                    matched_names.append(src["display_name"])

            # 2. Match from bulk pool for conferences / missing ISSNs
            if not matched_ids or v["type"] == "conference":
                candidates = []
                for sid, src in all_pool.items():
                    if sid in matched_ids:
                        continue
                    sc = score_candidate(v, src)
                    if sc >= 75:
                        candidates.append((sc, src.get("works_count") or 0, src))
                candidates.sort(key=lambda x: (x[0], x[1]), reverse=True)
                if candidates and (not matched_ids or candidates[0][0] >= 100):
                    top = candidates[0][2]
                    matched_ids.append(top["short_id"])
                    matched_names.append(top["display_name"])

            # 3. Targeted resolve for unmatched venues
            if not matched_ids:
                query_term = v["full"]
                if v["dblpKey"] == "/conf/nips":
                    query_term = "Advances in Neural Information Processing Systems"
                elif v["dblpKey"] == "/conf/www":
                    query_term = "Proceedings of the ACM Web Conference"
                elif v["dblpKey"] == "/conf/mm":
                    query_term = "Proceedings of the ACM International Conference on Multimedia"
                elif v["dblpKey"] == "/conf/usenix":
                    query_term = "USENIX Annual Technical Conference"
                elif v["dblpKey"] == "/conf/visualization":
                    query_term = "IEEE Visualization Conference"
                elif v["dblpKey"] == "/conf/kbse":
                    query_term = "IEEE/ACM International Conference on Automated Software Engineering"
                elif v["dblpKey"] == "/conf/siggraph":
                    query_term = "SIGGRAPH Conference Papers"

                res_list = run_openalex(
                    f"s1_resolve_{v['dblpKey']}",
                    ["resolve", "sources", query_term, "--per-page", "5"],
                )
                v_tokens = set(normalize_title(v["full"]).split())
                v_abbr_low = v["abbr"].split("/")[0].strip().lower()
                best_sid = None
                best_name = None
                best_score = -1
                for cand in res_list:
                    cname = cand.get("display_name") or ""
                    clow = cname.lower()
                    hint = int(cand.get("hint") or 0)
                    if hint <= 0 or any(bad in clow for bad in ["workshop", "companion", "adjunct", "interactive digital entertainment", "service science", "findings of"]):
                        continue
                    c_tokens = set(normalize_title(cname).split())
                    overlap = len(v_tokens & c_tokens) / max(1, len(v_tokens))
                    has_abbr = bool(v_abbr_low and len(v_abbr_low) >= 2 and re.search(rf"\b{re.escape(v_abbr_low)}\b", clow))
                    if overlap >= 0.45 or has_abbr:
                        sc = overlap * 100 + (30 if has_abbr else 0) + min(20, hint / 500)
                        if sc > best_score:
                            best_score = sc
                            best_sid = cand["id"].replace("https://openalex.org/", "")
                            best_name = cname
                if best_sid:
                    matched_ids.append(best_sid)
                    matched_names.append(best_name or query_term)

        v["sourceIds"] = matched_ids
        v["sourceNames"] = matched_names
        v["resolved"] = len(matched_ids) > 0

    # Deduplicate primary ownership of each Source ID so global sums never double-count
    # (e.g., PACMPL is shared across POPL/PLDI/OOPSLA; count it once in SE domain total)
    source_owner: dict[str, dict[str, str]] = {}
    for v in venues:
        for sid in v["sourceIds"]:
            if sid not in source_owner:
                source_owner[sid] = {
                    "abbr": v["abbr"],
                    "domain": v["domain"],
                    "type": v["type"],
                }

    resolved_count = sum(1 for v in venues if v["resolved"])
    print(f"  Resolved {resolved_count}/{len(venues)} CCF-A venues -> {len(source_owner)} unique OpenAlex Source IDs.")
    for v in venues:
        if not v["resolved"]:
            print(f"  [UNRESOLVED] {v['abbr']} ({v['dblpKey']}) - {v['full']}")

    payload = {
        "venues": venues,
        "source_owner": source_owner,
        "unique_source_ids": sorted(source_owner.keys()),
    }
    out_file.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return payload


def chunk_list(items: list[str], size: int) -> list[list[str]]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def stage2_totals(resolved: dict[str, Any]) -> dict[str, Any]:
    print("=== Stage 2: Fetching CCF-A Total Volumes (2021-2026) ===")
    out_file = CACHE_DIR / "stage2_totals.json"
    if out_file.exists():
        print("  Using cached stage2_totals.json")
        return json.loads(out_file.read_text(encoding="utf-8"))

    source_owner = resolved["source_owner"]
    unique_ids = resolved["unique_source_ids"]

    # 2A. Domain x Year totals (10 calls x $0.0001)
    domain_years: dict[str, dict[str, int]] = {}
    for dkey in CCF_DOMAINS:
        d_sids = [sid for sid, meta in source_owner.items() if meta["domain"] == dkey]
        if not d_sids:
            domain_years[dkey] = {}
            continue
        res = run_openalex(
            f"s2_domain_{dkey}",
            [
                "filter", "works",
                "--filter", f"primary_location.source.id:{'|'.join(d_sids)},publication_year:2021-2026",
                "--group-by", "publication_year",
            ],
        )
        domain_years[dkey] = {str(g["key"]): int(g["count"]) for g in res.get("group_by", [])}

    # 2B. Source x Year exact counts (batches of 55 IDs x 6 years = 12 calls x $0.0001)
    batches = chunk_list(unique_ids, 55)
    source_year_counts: dict[str, dict[str, int]] = {sid: {} for sid in unique_ids}
    for year in range(2021, 2027):
        for b_idx, batch in enumerate(batches):
            res = run_openalex(
                f"s2_src_y{year}_b{b_idx}",
                [
                    "filter", "works",
                    "--filter", f"primary_location.source.id:{'|'.join(batch)},publication_year:{year}",
                    "--group-by", "primary_location.source.id",
                ],
            )
            for g in res.get("group_by", []):
                sid = str(g["key"]).replace("https://openalex.org/", "")
                if sid in source_year_counts:
                    source_year_counts[sid][str(year)] = int(g["count"])

    payload = {
        "domain_years": domain_years,
        "source_year_counts": source_year_counts,
        "batches": batches,
    }
    out_file.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return payload


def stage3_deep_learning(resolved: dict[str, Any]) -> dict[str, Any]:
    print("=== Stage 3: Fetching Deep Learning & 10 DL Sub-Categories (2021-2026) ===")
    out_file = CACHE_DIR / "stage3_dl.json"
    if out_file.exists():
        print("  Using cached stage3_dl.json")
        return json.loads(out_file.read_text(encoding="utf-8"))

    unique_ids = resolved["unique_source_ids"]
    batches = chunk_list(unique_ids, 55)

    # 3A. Overall DL by Year
    dl_by_year: dict[str, int] = {str(y): 0 for y in range(2021, 2027)}
    for b_idx, batch in enumerate(batches):
        res = run_openalex(
            f"s3_dl_overall_year_b{b_idx}",
            [
                "filter", "works",
                "--filter", f"primary_location.source.id:{'|'.join(batch)},publication_year:2021-2026,title_and_abstract.search:{DL_OVERALL_SEARCH}",
                "--group-by", "publication_year",
            ],
        )
        for g in res.get("group_by", []):
            yk = str(g["key"])
            if yk in dl_by_year:
                dl_by_year[yk] += int(g["count"])

    # 3B. Overall DL by Source ID (to get exact DL penetration per CCF-A venue and CCF domain!)
    dl_by_source: dict[str, int] = {}
    for b_idx, batch in enumerate(batches):
        res = run_openalex(
            f"s3_dl_overall_src_b{b_idx}",
            [
                "filter", "works",
                "--filter", f"primary_location.source.id:{'|'.join(batch)},publication_year:2022-2026,title_and_abstract.search:{DL_OVERALL_SEARCH}",
                "--group-by", "primary_location.source.id",
            ],
        )
        for g in res.get("group_by", []):
            sid = str(g["key"]).replace("https://openalex.org/", "")
            dl_by_source[sid] = dl_by_source.get(sid, 0) + int(g["count"])

    # Also 2021-2025 DL by domain (by fetching 2021 by source so we have both 2022-2026 and 2021-2025!)
    dl_2021_by_source: dict[str, int] = {}
    for b_idx, batch in enumerate(batches):
        res = run_openalex(
            f"s3_dl_2021_src_b{b_idx}",
            [
                "filter", "works",
                "--filter", f"primary_location.source.id:{'|'.join(batch)},publication_year:2021,title_and_abstract.search:{DL_OVERALL_SEARCH}",
                "--group-by", "primary_location.source.id",
            ],
        )
        for g in res.get("group_by", []):
            sid = str(g["key"]).replace("https://openalex.org/", "")
            dl_2021_by_source[sid] = dl_2021_by_source.get(sid, 0) + int(g["count"])

    dl_2026_by_source: dict[str, int] = {}
    for b_idx, batch in enumerate(batches):
        res = run_openalex(
            f"s3_dl_2026_src_b{b_idx}",
            [
                "filter", "works",
                "--filter", f"primary_location.source.id:{'|'.join(batch)},publication_year:2026,title_and_abstract.search:{DL_OVERALL_SEARCH}",
                "--group-by", "primary_location.source.id",
            ],
        )
        for g in res.get("group_by", []):
            sid = str(g["key"]).replace("https://openalex.org/", "")
            dl_2026_by_source[sid] = dl_2026_by_source.get(sid, 0) + int(g["count"])

    # 3C. OpenAlex native primary_topic breakdown for DL (2022-2026)
    dl_topics: dict[str, dict[str, Any]] = {}
    for b_idx, batch in enumerate(batches):
        res = run_openalex(
            f"s3_dl_topics_b{b_idx}",
            [
                "filter", "works",
                "--filter", f"primary_location.source.id:{'|'.join(batch)},publication_year:2022-2026,title_and_abstract.search:{DL_OVERALL_SEARCH}",
                "--group-by", "primary_topic.id",
            ],
        )
        for g in res.get("group_by", []):
            tid = str(g["key"]).replace("https://openalex.org/", "")
            name = str(g.get("key_display_name") or tid)
            if tid not in dl_topics:
                dl_topics[tid] = {"id": tid, "name": name, "count": 0}
            dl_topics[tid]["count"] += int(g["count"])

    # 3D. 10 DL sub-categories by year (2021-2026)
    dl_categories: dict[str, dict[str, Any]] = {}
    for cat in DL_CATEGORY_QUERIES:
        ckey = cat["key"]
        yearly = {str(y): 0 for y in range(2021, 2027)}
        for b_idx, batch in enumerate(batches):
            res = run_openalex(
                f"s3_dlcat_{ckey}_b{b_idx}",
                [
                    "filter", "works",
                    "--filter", f"primary_location.source.id:{'|'.join(batch)},publication_year:2021-2026,title_and_abstract.search:{cat['search']}",
                    "--group-by", "publication_year",
                ],
            )
            for g in res.get("group_by", []):
                yk = str(g["key"])
                if yk in yearly:
                    yearly[yk] += int(g["count"])
        dl_categories[ckey] = {
            "key": ckey,
            "name": cat["name"],
            "en": cat["en"],
            "byYear": yearly,
        }

    payload = {
        "dl_by_year": dl_by_year,
        "dl_by_source_2022_2026": dl_by_source,
        "dl_by_source_2021": dl_2021_by_source,
        "dl_by_source_2026": dl_2026_by_source,
        "dl_topics": sorted(dl_topics.values(), key=lambda x: x["count"], reverse=True)[:25],
        "dl_categories": dl_categories,
    }
    out_file.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return payload


def stage3b_dl_by_source_yearly(resolved: dict[str, Any], s3: dict[str, Any]) -> dict[str, Any]:
    print("=== Stage 3B: Fetching Per-Year DL Counts by Source (2022-2025) ===")
    out_file = CACHE_DIR / "stage3_dl_by_source_yearly.json"
    if out_file.exists():
        print("  Using cached stage3_dl_by_source_yearly.json")
        return json.loads(out_file.read_text(encoding="utf-8"))

    unique_ids = resolved["unique_source_ids"]
    batches = chunk_list(unique_ids, 55)
    by_year: dict[str, dict[str, int]] = {
        "2021": {k: int(v) for k, v in s3.get("dl_by_source_2021", {}).items()},
        "2026": {k: int(v) for k, v in s3.get("dl_by_source_2026", {}).items()},
    }
    for year in [2022, 2023, 2024, 2025]:
        ys = str(year)
        src_map: dict[str, int] = {}
        for b_idx, batch in enumerate(batches):
            res = run_openalex(
                f"s3b_dl_src_y{ys}_b{b_idx}",
                [
                    "filter", "works",
                    "--filter", f"primary_location.source.id:{'|'.join(batch)},publication_year:{ys},title_and_abstract.search:{DL_OVERALL_SEARCH}",
                    "--group-by", "primary_location.source.id",
                ],
            )
            for g in res.get("group_by", []):
                sid = str(g["key"]).replace("https://openalex.org/", "")
                src_map[sid] = src_map.get(sid, 0) + int(g["count"])
        by_year[ys] = src_map

    payload = {"dl_by_source_by_year": by_year}
    out_file.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return payload


def stage4_eeg_corpus(resolved: dict[str, Any]) -> dict[str, Any]:
    print("=== Stage 4: Downloading Full CCF-A EEG Paper Corpus (2021-2026) ===")
    out_file = CACHE_DIR / "eeg_works_raw.json"
    if out_file.exists():
        print("  Using cached eeg_works_raw.json")
        return json.loads(out_file.read_text(encoding="utf-8"))

    unique_ids = resolved["unique_source_ids"]
    batches = chunk_list(unique_ids, 55)
    all_works: list[dict[str, Any]] = []

    select_fields = (
        "id,doi,display_name,publication_year,cited_by_count,"
        "primary_location,authorships,abstract_inverted_index,"
        "primary_topic,topics,keywords,type"
    )

    for b_idx, batch in enumerate(batches):
        filt = f"primary_location.source.id:{'|'.join(batch)},publication_year:2021-2026,title_and_abstract.search:{EEG_SEARCH}"
        page = 1
        while True:
            res = run_openalex(
                f"s4_eeg_b{b_idx}_p{page}",
                [
                    "filter", "works",
                    "--filter", filt,
                    "--select", select_fields,
                    "--sort", "cited_by_count:desc",
                    "--per-page", "100",
                    "--page", str(page),
                ],
            )
            results = res.get("results", [])
            total = int(res.get("meta", {}).get("count") or 0)
            print(f"    Batch {b_idx} page {page}: got {len(results)} (batch total={total})")
            all_works.extend(results)
            if page * 100 >= total or not results:
                break
            page += 1

    # Deduplicate by OpenAlex Work ID
    dedup: dict[str, dict[str, Any]] = {}
    for w in all_works:
        wid = w.get("id")
        if wid and wid not in dedup:
            dedup[wid] = w

    payload = {
        "total_raw": len(dedup),
        "works": list(dedup.values()),
    }
    out_file.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"  Saved {len(dedup)} unique raw EEG works.")
    return payload


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--stage", default="all", choices=["all", "1", "2", "3", "3b", "4"])
    args = parser.parse_args()

    venues = parse_ccf_a_catalog()
    print(f"Parsed {len(venues)} canonical CCF-A venues from CCFrank4dblp.")

    resolved = stage1_resolve_venues(venues)
    if args.stage == "1":
        return

    stage2_totals(resolved)
    if args.stage == "2":
        return

    s3 = stage3_deep_learning(resolved)
    if args.stage == "3":
        return

    stage3b_dl_by_source_yearly(resolved, s3)
    if args.stage == "3b":
        return

    stage4_eeg_corpus(resolved)
    print(f"\nDONE! Total OpenAlex API spend this run: ${TOTAL_SPENT_USD:.4f}")


if __name__ == "__main__":
    main()
