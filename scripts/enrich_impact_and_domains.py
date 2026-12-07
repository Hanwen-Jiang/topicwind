#!/usr/bin/env python3
"""
Enrich TopicWind baseline sources, build 3 non-CS / robotics / biomedical packs,
and compute real OpenAlex scientometric impact weights + 7-domain classifications
across all 18 curated packs and index.json.
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "scripts"))

import build_fieldpulse as bfp  # noqa: E402

PUBLIC_BASELINE_PATH = ROOT_DIR / "public" / "catalog" / "venue_pools_baseline.json"
WORKER_BASELINE_PATH = ROOT_DIR / "worker" / "baseline_data.json"
PACKS_DIR = ROOT_DIR / "public" / "packs"
CACHE_OA_META = ROOT_DIR / "scripts" / "cache" / "fieldpulse_v1" / "impact_meta_cache.json"

OA_HEADERS = {
    "User-Agent": "TopicWind/3.0 (https://topicwind.com; mailto:research@topicwind.com)",
    "Accept": "application/json",
}

NEW_PACKS_SPEC = [
    {
        "packId": "e2e-autonomous-driving",
        "category": "cs_ai",
        "categoryLabel": "机器人与自动驾驶",
        "poolId": "field-cs-eng",
        "title": "端到端自动驾驶与 BEV 决策 (End-to-End Autonomous Driving)",
        "subtitle": "端到端驾驶策略、Occupancy Network 与多传感器轨迹规划走势",
        "topicQuery": '("end-to-end autonomous driving" OR "end-to-end driving" OR "occupancy network" OR "vision-based autonomous driving" OR "BEV perception")',
        "excludeTerms": ["survey"],
        "overlayMethodId": "multimodal-fusion",
        "includeArxiv": True,
        "highlightTag": "机器人与工程焦点",
    },
]

# Mirror of src/shared/domainClassifier.ts
ACADEMIC_DOMAINS = [
    {
        "id": "ai_ml",
        "recommendedPoolId": "ai-core",
        "openAlexFields": [
            "artificial intelligence",
            "computer vision and pattern recognition",
            "computational theory and mathematics",
            "signal processing",
        ],
        "keywords": [
            ("large language model", 1.8), ("llm", 1.4), ("reasoning", 1.5),
            ("reinforcement learning", 2.0), ("grpo", 2.1), ("rlhf", 2.0),
            ("dpo", 1.7), ("chain-of-thought", 2.0), ("graphrag", 2.1),
            ("retrieval-augmented", 2.0), ("rag", 1.6), ("multimodal", 1.7),
            ("vision-language", 1.8), ("diffusion", 1.6), ("gaussian splatting", 2.0),
            ("3dgs", 1.9), ("neural radiance", 1.8), ("transformer", 1.5),
            ("alignment", 1.3),
            ("agentic", 1.8), ("agent", 1.2), ("fine-tuning", 1.5),
            ("foundation model", 1.9), ("generative ai", 1.7), ("deep learning", 1.6),
            ("machine learning", 1.7), ("大模型", 2.2), ("强化微调", 2.1),
            ("推理", 1.3), ("检索增强", 2.1), ("对齐", 1.4),
            ("多模态", 1.9), ("高斯溅射", 2.0), ("智能体", 1.9),
        ],
    },
    {
        "id": "cs_sys",
        "recommendedPoolId": "sys-sec-db",
        "openAlexFields": [
            "computer networks and communications",
            "hardware and architecture",
            "software",
            "information systems",
        ],
        "keywords": [
            ("kv-cache", 2.3), ("kv cache", 2.3), ("pagedattention", 2.2),
            ("vllm", 2.1), ("speculative decoding", 2.1), ("llm serving", 2.2),
            ("inference serving", 2.1), ("distributed system", 2.0),
            ("operating system", 2.0), ("compiler", 1.9), ("cuda", 1.8),
            ("gpu kernel", 1.9), ("flashattention", 2.0), ("quantization", 1.6),
            ("throughput", 1.4), ("latency", 1.3), ("database", 1.8),
            ("storage", 1.5), ("cryptography", 2.0), ("zero-knowledge", 2.0),
            ("cybersecurity", 2.0), ("vulnerability", 1.8),
            ("jailbreak", 3.4), ("prompt injection", 3.4),
            ("machine unlearning", 3.1), ("red-teaming", 3.0),
            ("red teaming", 3.0), ("llm safety", 3.2),
            ("software engineering", 1.9), ("microarchitecture", 2.0),
            ("chiplet", 1.9), ("推理系统", 2.3), ("高效服务", 2.1),
            ("投机解码", 2.1), ("编译器", 2.0), ("分布式", 1.9),
            ("数据库", 1.9), ("系统安全", 2.0),
            ("越狱", 3.2), ("大模型安全", 3.4),
        ],
    },
    {
        "id": "robotics_eng",
        "recommendedPoolId": "field-cs-eng",
        "openAlexFields": [
            "control and systems engineering",
            "mechanical engineering",
            "aerospace engineering",
            "automotive engineering",
            "industrial and manufacturing engineering",
            "electrical and electronic engineering",
        ],
        "keywords": [
            ("embodied ai", 3.4), ("vision-language-action", 3.4), ("vla", 2.8),
            ("robotic manipulation", 3.4), ("visuomotor", 3.2),
            ("robotics", 2.5), ("robot", 2.1), ("humanoid", 2.1),
            ("dexterous manipulation", 2.2), ("manipulation", 1.5),
            ("locomotion", 1.9), ("autonomous driving", 2.3),
            ("end-to-end driving", 2.3), ("self-driving", 2.2),
            ("occupancy network", 2.0), ("trajectory planning", 1.9),
            ("motion planning", 1.9), ("slam", 1.8), ("sim-to-real", 2.0),
            ("teleoperation", 1.9), ("actuator", 1.7), ("lidar", 1.7),
            ("quadruped", 2.0), ("uav", 1.8), ("具身智能", 3.4),
            ("动作模型", 2.8), ("机器人", 2.2), ("自动驾驶", 2.3),
            ("端到端驾驶", 2.3), ("轨迹规划", 2.0), ("机械臂", 2.1),
        ],
    },
    {
        "id": "life_bio",
        "recommendedPoolId": "cns-flagship",
        "openAlexFields": [
            "biochemistry, genetics and molecular biology",
            "immunology and microbiology",
            "agricultural and biological sciences",
            "biotechnology",
        ],
        "keywords": [
            ("crispr", 2.4), ("gene editing", 2.3), ("prime editing", 2.3),
            ("base editing", 2.2), ("cas9", 2.1), ("single-cell", 2.2),
            ("spatial transcriptomics", 2.3), ("transcriptomics", 2.1),
            ("rna-seq", 2.1), ("genomics", 2.1), ("genome", 1.8),
            ("alphafold", 2.2), ("protein structure", 2.1), ("protein design", 2.1),
            ("protein", 1.5), ("synthetic biology", 2.2), ("molecular biology", 1.9),
            ("bioinformatics", 1.8), ("microbiome", 2.0), ("epigenetics", 2.0),
            ("单细胞", 2.3), ("空间转录组", 2.3), ("基因编辑", 2.3),
            ("蛋白质", 2.0), ("基因组", 2.1), ("合成生物", 2.2),
        ],
    },
    {
        "id": "med_neuro",
        "recommendedPoolId": "biomed-neuro",
        "openAlexFields": [
            "medicine",
            "neuroscience",
            "pharmacology, toxicology and pharmaceutics",
            "health professions",
            "nursing",
        ],
        "keywords": [
            ("clinical trial", 2.3), ("phase 3", 2.2), ("glp-1", 2.4),
            ("semaglutide", 2.4), ("tirzepatide", 2.4), ("cardiometabolic", 2.1),
            ("obesity", 1.8), ("diabetes", 1.8), ("oncology", 2.1),
            ("immunotherapy", 2.1), ("car-t", 2.1), ("brain-computer interface", 2.3),
            ("bci", 1.9), ("neural decoding", 2.1), ("neuroimaging", 2.0),
            ("eeg", 1.9), ("fmri", 1.9), ("neuroscience", 2.0),
            ("psychiatry", 1.9), ("radiology", 1.9), ("medical", 1.6),
            ("patient", 1.5), ("randomized", 1.7), ("临床试验", 2.3),
            ("脑机接口", 2.3), ("神经解码", 2.2), ("神经科学", 2.1),
            ("肿瘤", 2.0), ("医学", 1.7), ("药物", 1.7),
        ],
    },
    {
        "id": "phys_chem_energy",
        "recommendedPoolId": "phys-mat-chem",
        "openAlexFields": [
            "physics and astronomy",
            "chemistry",
            "materials science",
            "chemical engineering",
            "energy",
            "earth and planetary sciences",
            "environmental science",
        ],
        "keywords": [
            ("perovskite", 2.4), ("solar cell", 2.2), ("tandem solar", 2.2),
            ("solid-state battery", 2.4), ("solid electrolyte", 2.2),
            ("lithium", 1.9), ("battery", 1.8), ("electrocatalysis", 2.2),
            ("catalyst", 1.9), ("quantum error correction", 2.4),
            ("fault-tolerant quantum", 2.3), ("qubit", 2.1), ("surface code", 2.0),
            ("superconductor", 2.1), ("condensed matter", 2.0), ("photonics", 1.9),
            ("climate change", 2.0), ("earth system", 2.0), ("materials", 1.5),
            ("钙钛矿", 2.4), ("固态电池", 2.4), ("量子纠错", 2.4),
            ("量子计算", 2.2), ("电催化", 2.1), ("气候", 1.9), ("材料", 1.6),
        ],
    },
    {
        "id": "econ_soc",
        "recommendedPoolId": "econ-mgmt-soc",
        "openAlexFields": [
            "economics, econometrics and finance",
            "business, management and accounting",
            "social sciences",
            "psychology",
            "decision sciences",
            "arts and humanities",
        ],
        "keywords": [
            ("labor market", 2.3), ("labour market", 2.3), ("productivity", 2.0),
            ("economics", 2.1), ("econometrics", 2.1), ("finance", 1.9),
            ("asset pricing", 2.2), ("macroeconomics", 2.2), ("causal inference", 1.9),
            ("difference-in-differences", 2.1), ("antitrust", 2.1),
            ("regulation", 1.7), ("governance", 1.7), ("welfare", 1.8),
            ("inequality", 1.9), ("wage", 1.9), ("workforce", 1.9),
            ("firm performance", 1.9), ("behavioral economics", 2.1),
            ("劳动经济", 2.4), ("生产率", 2.2), ("经济学", 2.1),
            ("金融", 2.0), ("资产定价", 2.1), ("因果推断", 1.9), ("社科", 1.9),
        ],
    },
]

DOMAIN_IDS = [d["id"] for d in ACADEMIC_DOMAINS]
DOMAIN_BY_ID = {d["id"]: d for d in ACADEMIC_DOMAINS}

POOL_PRIOR_MAP = {
    "ai-core": {"ai_ml": 2.0, "robotics_eng": 0.3},
    "nlp-ir-web": {"ai_ml": 2.0, "cs_sys": 0.4},
    "cv-cg-mm": {"ai_ml": 1.9, "robotics_eng": 0.6},
    "sys-sec-db": {"cs_sys": 2.4, "ai_ml": 0.3},
    "ccf-a": {"ai_ml": 0.8, "cs_sys": 0.8, "robotics_eng": 0.25},
    "cns-flagship": {"life_bio": 0.65, "med_neuro": 0.55, "phys_chem_energy": 0.5, "ai_ml": 0.25},
    "biomed-neuro": {"med_neuro": 1.8, "life_bio": 1.2},
    "phys-mat-chem": {"phys_chem_energy": 2.4},
    "econ-mgmt-soc": {"econ_soc": 2.4},
    "field-cs-eng": {"ai_ml": 0.7, "cs_sys": 0.7, "robotics_eng": 0.8},
    "field-neuro-psych": {"med_neuro": 2.0, "econ_soc": 0.5},
    "field-med-life": {"life_bio": 1.5, "med_neuro": 1.5},
    "field-phys-math": {"phys_chem_energy": 2.2, "cs_sys": 0.3},
    "field-chem-mat-energy": {"phys_chem_energy": 2.4},
    "field-econ-soc-hum": {"econ_soc": 2.4},
}

PRESETS = {
    "balanced": {"venue": 0.35, "cite": 0.25, "fwci": 0.25, "momentum": 0.15},
    "venue_if": {"venue": 0.55, "cite": 0.15, "fwci": 0.20, "momentum": 0.10},
    "cite_fwci": {"venue": 0.15, "cite": 0.40, "fwci": 0.40, "momentum": 0.05},
    "yoy_surge": {"venue": 0.20, "cite": 0.15, "fwci": 0.20, "momentum": 0.45},
}


def polite_oa_get(path: str, retries: int = 6) -> dict[str, Any]:
    import hashlib
    key = hashlib.sha256(path.encode("utf-8")).hexdigest()[:20]
    cache_file = bfp.CACHE_DIR / f"{key}.json"
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))
    url = f"https://api.openalex.org/{path}"
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            time.sleep(0.45)
            req = urllib.request.Request(url, headers=OA_HEADERS)
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            cache_file.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
            return data
        except Exception as e:
            last_err = e
            wait_s = 3.0 * (attempt + 1) if "429" in str(e) else 1.5 * (attempt + 1)
            time.sleep(wait_s)
    raise RuntimeError(f"OpenAlex GET failed after {retries} attempts: {url} -> {last_err}")


bfp.oa_get = polite_oa_get


def fetch_oa_json(url: str) -> dict[str, Any]:
    req = urllib.request.Request(url, headers=OA_HEADERS)
    for attempt in range(6):
        try:
            time.sleep(0.35)
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as exc:
            if attempt == 5:
                raise exc
            time.sleep(2.5 * (attempt + 1))
    return {}


def load_cache() -> dict[str, Any]:
    if CACHE_OA_META.exists():
        try:
            return json.loads(CACHE_OA_META.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"sources": {}, "works": {}}


def save_cache(cache: dict[str, Any]) -> None:
    CACHE_OA_META.parent.mkdir(parents=True, exist_ok=True)
    CACHE_OA_META.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")


def matches_kw(haystack: str, term: str) -> bool:
    clean = term.lower()
    if re.fullmatch(r"[\u4e00-\u9fff]+", clean):
        return clean in haystack
    if len(clean) <= 4 and re.fullmatch(r"[a-z0-9-]+", clean):
        return bool(re.search(rf"(^|[^a-z0-9]){re.escape(clean)}([^a-z0-9]|$)", haystack))
    return clean in haystack


def classify_domain(
    text: str = "",
    pool_id: str = "",
    venue_name: str = "",
    oa_field: str = "",
) -> dict[str, Any]:
    raw = {
        "ai_ml": 0.08,
        "cs_sys": 0.06,
        "robotics_eng": 0.05,
        "life_bio": 0.05,
        "med_neuro": 0.05,
        "phys_chem_energy": 0.05,
        "econ_soc": 0.05,
    }
    signals: list[str] = []

    if pool_id in POOL_PRIOR_MAP:
        prior = POOL_PRIOR_MAP[pool_id]
        for dk, b in prior.items():
            raw[dk] += b
        if prior:
            signals.append(f"pool:{pool_id}")

    fb = (oa_field or "").lower()
    if len(fb.strip()) > 2:
        for spec in ACADEMIC_DOMAINS:
            if any(f in fb for f in spec["openAlexFields"]):
                raw[spec["id"]] += 2.6
                signals.append(f"oa_field:{spec['id']}")
        if "computer science" in fb and not any(s.startswith("oa_field:") for s in signals):
            raw["ai_ml"] += 1.2
            raw["cs_sys"] += 1.2
            signals.append("oa_field:cs_general")

    vl = (venue_name or "").lower()
    if vl:
        if re.search(r"(neurips|icml|iclr|acl|emnlp|cvpr|iccv|eccv|aaai|ijcai|sigir|www)", vl):
            raw["ai_ml"] += 1.4
            signals.append(f"venue:{venue_name}")
        elif re.search(r"(osdi|sosp|asplos|isca|micro|hpca|sigcomm|nsdi|sigmod|vldb|usenix|ccs|oakland|ndss|icse|fse)", vl):
            raw["cs_sys"] += 2.2
            signals.append(f"venue:{venue_name}")
        elif re.search(r"(icra|iros|rss|corl|ral|tro)", vl):
            raw["robotics_eng"] += 2.4
            signals.append(f"venue:{venue_name}")
        elif re.search(r"(cell|nature biotechnology|nature methods|nature genetics|genome|nucleic)", vl):
            raw["life_bio"] += 2.2
            signals.append(f"venue:{venue_name}")
        elif re.search(r"(nejm|lancet|jama|bmj|nature medicine|neuron|nature neuroscience|brain)", vl):
            raw["med_neuro"] += 2.4
            signals.append(f"venue:{venue_name}")
        elif re.search(r"(nature energy|nature materials|joule|jacs|angewandte|physical review|nature physics|nature chemistry|nature climate)", vl):
            raw["phys_chem_energy"] += 2.4
            signals.append(f"venue:{venue_name}")
        elif re.search(r"(american economic|econometrica|quarterly journal of economics|journal of finance|review of financial|management science)", vl):
            raw["econ_soc"] += 2.6
            signals.append(f"venue:{venue_name}")

    tl = (text or "").lower()
    if tl.strip():
        for spec in ACADEMIC_DOMAINS:
            gain = 0.0
            hits = 0
            for term, wt in spec["keywords"]:
                if matches_kw(tl, term):
                    gain += wt
                    hits += 1
                    if len(signals) < 10:
                        signals.append(term)
                    if hits >= 7:
                        break
            raw[spec["id"]] += gain

    entries = sorted(((d, raw[d]) for d in DOMAIN_IDS), key=lambda x: x[1], reverse=True)
    tot = sum(s for _, s in entries) or 1.0
    scores = {d: round(raw[d] / tot, 4) for d in DOMAIN_IDS}
    top_d, top_s = entries[0]
    sec_d, sec_s = entries[1]
    is_inter = sec_s >= 2.0 and scores[sec_d] >= 0.21 and (top_s - sec_s) <= top_s * 0.45
    return {
        "primaryDomain": top_d,
        "secondaryDomain": sec_d if is_inter else None,
        "confidence": round(scores[top_d], 3),
        "isInterdisciplinary": is_inter,
        "scores": scores,
        "matchedSignals": list(dict.fromkeys(signals))[:6],
        "recommendedPoolId": DOMAIN_BY_ID[top_d]["recommendedPoolId"],
    }


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def venue_sub_score(if2yr: float = 0.0, h_idx: float = 0.0) -> float:
    s_if = 100.0 * min(1.0, math.log1p(max(0.0, if2yr)) / math.log1p(35.0))
    if h_idx <= 0:
        return round(clamp(s_if, 0.0, 100.0), 2)
    s_h = 100.0 * min(1.0, math.log1p(max(0.0, h_idx)) / math.log1p(1200.0))
    return round(clamp(0.72 * s_if + 0.28 * s_h, 0.0, 100.0), 2)


def cite_sub_score(citations: int, year: int, ref_year: int = 2026) -> tuple[float, float]:
    c = max(0, int(citations or 0))
    age = max(0.75, ref_year - int(year or ref_year) + 0.5)
    cpy = c / age
    raw_s = 100.0 * min(1.0, math.log1p(c) / math.log1p(1500.0))
    vel_s = 100.0 * min(1.0, math.log1p(cpy) / math.log1p(350.0))
    return round(clamp(0.45 * raw_s + 0.55 * vel_s, 0.0, 100.0), 2), round(cpy, 1)


def estimate_field_fwci(cpy: float, primary_field: str = "") -> float:
    f = (primary_field or "").lower()
    baseline = 4.5
    if "medicine" in f:
        baseline = 6.5
    elif "biochemistry" in f or "immunology" in f or "neuroscience" in f:
        baseline = 6.0
    elif "materials" in f or "chemistry" in f or "energy" in f:
        baseline = 5.6
    elif "computer science" in f or "artificial intelligence" in f:
        baseline = 5.0
    elif "physics" in f:
        baseline = 4.0
    elif "engineering" in f:
        baseline = 3.8
    elif "economics" in f or "business" in f or "social" in f or "psychology" in f:
        baseline = 2.8
    return round(max(0.0, cpy) / baseline, 2)


def fwci_sub_score(
    fwci: float | None,
    pct: float | None,
    top1: bool,
    top10: bool,
    cpy: float,
    primary_field: str = "",
) -> float:
    eff = max(0.0, float(fwci)) if fwci is not None else estimate_field_fwci(cpy, primary_field)
    base = 100.0 * min(1.0, math.log1p(eff) / math.log1p(45.0))
    score = base
    if pct is not None:
        score = 0.72 * base + 0.28 * clamp(float(pct) * 100.0, 0.0, 100.0)
    elif top1 or eff >= 10.0:
        score = base + 8.0
    elif top10 or eff >= 3.0:
        score = base + 4.0
    return round(clamp(score, 0.0, 100.0), 2)


def recency_sub_score(year: int, ref_year: int = 2026) -> float:
    age = max(0, ref_year - int(year or ref_year))
    return round(clamp(100.0 * math.exp(-0.28 * age), 0.0, 100.0), 2)


def score_paper(paper: dict[str, Any], preset: str = "balanced", fb_if: float = 4.0, fb_h: float = 120.0) -> tuple[float, float, float, dict[str, float]]:
    w = PRESETS[preset]
    vif = paper.get("venueIf2Yr")
    v_sub = venue_sub_score(float(vif) if vif is not None else fb_if, fb_h)
    c_sub, cpy = cite_sub_score(paper.get("citations", 0), paper.get("year", 2025))
    f_sub = fwci_sub_score(
        paper.get("fwci"),
        paper.get("citationPercentile"),
        bool(paper.get("isTop1Pct")),
        bool(paper.get("isTop10Pct")),
        cpy,
        str(paper.get("primaryFieldName") or ""),
    )
    r_sub = recency_sub_score(paper.get("year", 2025))
    sc = clamp(w["venue"] * v_sub + w["cite"] * c_sub + w["fwci"] * f_sub + w["momentum"] * r_sub, 0.0, 100.0)
    wt = 1.0 + 14.0 * math.pow(sc / 100.0, 1.35)
    return round(sc, 1), round(wt, 2), cpy, {
        "venueSub": v_sub,
        "citeSub": c_sub,
        "fwciSub": f_sub,
        "recencySub": r_sub,
    }


def compute_track_metrics(
    papers: list[dict[str, Any]],
    venue_aff: list[dict[str, Any]],
    yoy: float,
    recent_share: float,
    win_count: int,
) -> dict[str, Any]:
    vw = vif = vh = vsub = 0.0
    for v in venue_aff:
        if2 = float(v.get("if2Yr") or 0)
        hi = float(v.get("hIndex") or 0)
        if if2 > 0 or hi > 0:
            wt = max(1.0, float(v.get("topicCount") or 1))
            vw += wt
            vif += wt * if2
            vh += wt * hi
            vsub += wt * venue_sub_score(if2, hi)
    mean_if = vif / vw if vw > 0 else 0.0
    mean_h = vh / vw if vw > 0 else 0.0
    v_imp = vsub / vw if vw > 0 else 0.0

    p_ifs = [float(p["venueIf2Yr"]) for p in papers if p.get("venueIf2Yr")]
    if mean_if <= 0 and p_ifs:
        mean_if = sum(p_ifs) / len(p_ifs)
        v_imp = venue_sub_score(mean_if, mean_h)

    scored = [score_paper(p, "balanced", mean_if or 4.0, mean_h or 120.0) for p in papers]
    n_p = max(1, len(papers))
    mean_cites = sum(max(0, int(p.get("citations") or 0)) for p in papers) / n_p
    top_c_avg = sum(s[3]["citeSub"] for s in scored) / len(scored) if scored else 0.0
    mean_c_sub = 100.0 * min(1.0, math.log1p(mean_cites) / math.log1p(400.0))
    c_imp = clamp(0.65 * top_c_avg + 0.35 * mean_c_sub, 0.0, 100.0)

    fwcis = sorted(
        max(0.0, float(p["fwci"])) if p.get("fwci") is not None else max(0.2, estimate_field_fwci(scored[i][2], str(p.get("primaryFieldName") or "")))
        for i, p in enumerate(papers)
    )
    mean_fwci = sum(fwcis) / len(fwcis) if fwcis else 0.0
    med_fwci = fwcis[len(fwcis) // 2] if fwcis else 0.0

    t10 = sum(1 for p in papers if p.get("isTop10Pct") or (p.get("citationPercentile") or 0) >= 0.9 or (p.get("fwci") or 0) >= 3.0)
    t1 = sum(1 for p in papers if p.get("isTop1Pct") or (p.get("citationPercentile") or 0) >= 0.99 or (p.get("fwci") or 0) >= 10.0)
    t10_rate = (t10 / len(papers)) * 100.0 if papers else 0.0
    t1_rate = (t1 / len(papers)) * 100.0 if papers else 0.0

    f_sub_avg = sum(s[3]["fwciSub"] for s in scored) / len(scored) if scored else 0.0
    f_imp = clamp(0.72 * f_sub_avg + 0.28 * min(100.0, t10_rate * 1.1), 0.0, 100.0)

    y_pos = max(0.0, float(yoy or 0.0))
    y_norm = 100.0 * min(1.0, math.log1p(y_pos) / math.log1p(450.0))
    r_norm = 100.0 * min(1.0, max(0.0, float(recent_share or 0.0)) / 85.0)
    m_imp = clamp(0.75 * y_norm + 0.25 * r_norm, 0.0, 100.0)

    comps = {
        "venueImpact": round(v_imp, 1),
        "citationImpact": round(c_imp, 1),
        "fwciQuality": round(f_imp, 1),
        "momentumGrowth": round(m_imp, 1),
    }
    preset_scores = {}
    for pk, pw in PRESETS.items():
        val = pw["venue"] * comps["venueImpact"] + pw["cite"] * comps["citationImpact"] + pw["fwci"] * comps["fwciQuality"] + pw["momentum"] * comps["momentumGrowth"]
        preset_scores[pk] = round(clamp(val, 0.0, 100.0), 1)

    avg_mult = sum(s[1] for s in scored) / len(scored) if scored else (1.0 + preset_scores["balanced"] / 25.0)
    weighted_cnt = round(max(1, win_count) * (0.4 + 0.25 * avg_mult))

    return {
        "compositeScore": preset_scores["balanced"],
        "presetScores": preset_scores,
        "meanVenueIf2Yr": round(mean_if, 2),
        "meanVenueHIndex": round(mean_h),
        "medianPaperFwci": round(med_fwci, 2),
        "meanPaperFwci": round(mean_fwci, 2),
        "meanCitations": round(mean_cites),
        "top10PctRate": round(t10_rate, 1),
        "top1PctRate": round(t1_rate, 1),
        "weightedPaperCount": weighted_cnt,
        "components": comps,
    }


def main() -> None:
    cache = load_cache()
    baseline = json.loads(PUBLIC_BASELINE_PATH.read_text(encoding="utf-8"))
    source_owner = baseline["sourceOwner"]

    # Step 1: Enrich all sourceOwner entries with OpenAlex 2yr_mean_citedness & h_index
    missing_sids = [
        sid for sid, meta in source_owner.items()
        if sid not in cache["sources"] or "if2Yr" not in meta
    ]
    to_fetch_sids = [sid for sid in source_owner if sid not in cache["sources"]]
    print(f"Sources total: {len(source_owner)}, need fetch: {len(to_fetch_sids)}")
    for i in range(0, len(to_fetch_sids), 40):
        batch = to_fetch_sids[i : i + 40]
        flt = "|".join(batch)
        url = (
            f"https://api.openalex.org/sources?filter=openalex_id:{urllib.parse.quote(flt)}"
            f"&select=id,summary_stats,cited_by_count,works_count&per-page=50"
        )
        data = fetch_oa_json(url)
        for src in data.get("results", []):
            sid = str(src.get("id", "")).replace("https://openalex.org/", "")
            ss = src.get("summary_stats") or {}
            cites = int(src.get("cited_by_count") or 0)
            works = max(1, int(src.get("works_count") or 1))
            cache["sources"][sid] = {
                "if2Yr": round(float(ss.get("2yr_mean_citedness") or 0.0), 2),
                "hIndex": int(ss.get("h_index") or 0),
                "citesPerWork": round(cites / works, 2),
            }
        save_cache(cache)
        time.sleep(0.25)

    for sid, meta in source_owner.items():
        s_info = cache["sources"].get(sid, {})
        meta["if2Yr"] = s_info.get("if2Yr", 0.0)
        meta["hIndex"] = s_info.get("hIndex", 0)
        meta["citesPerWork"] = s_info.get("citesPerWork", 0.0)
        meta["domainId"] = classify_domain(
            text=f"{meta.get('abbr', '')} {meta.get('full', '')} {meta.get('domainShort', '')}",
            venue_name=f"{meta.get('abbr', '')} {meta.get('full', '')}",
        )["primaryDomain"]

    b_text = json.dumps(baseline, ensure_ascii=False)
    PUBLIC_BASELINE_PATH.write_text(b_text, encoding="utf-8")
    WORKER_BASELINE_PATH.write_text(b_text, encoding="utf-8")
    print(f"Updated baseline ({len(source_owner)} sources with 2Y-IF & h-index).")

    # Step 2: Build the 3 new non-CS/robotics/biomed packs if not yet built
    pools_by_id = {p["id"]: p for p in baseline["pools"]}
    index_cards = json.loads((PACKS_DIR / "index.json").read_text(encoding="utf-8"))
    cards_by_id = {c["packId"]: c for c in index_cards}

    for spec in NEW_PACKS_SPEC:
        pid = spec["packId"]
        pfile = PACKS_DIR / f"{pid}.json"
        if pfile.exists() and pid not in cards_by_id:
            rep = json.loads(pfile.read_text(encoding="utf-8"))
            l1 = rep["funnel"][1] if len(rep.get("funnel", [])) > 1 else rep["funnel"][0]
            yoy = l1.get("yoyLatestFullPct")
            cagr = (l1.get("cagrFullYearsPctByWindow") or {}).get("2022-2026")
            share = (l1.get("shareOfPoolPctByWindow") or {}).get("2022-2026", 0.0)
            if (yoy or 0) >= 15:
                dom_q = "breakout"
            elif (cagr or 0) >= 10:
                dom_q = "emerging"
            elif share >= 1.0:
                dom_q = "mainstream"
            else:
                dom_q = "cooling" if (yoy or 0) < 0 else "emerging"
            by_y = l1.get("byYearCount") or {}
            cards_by_id[pid] = {
                "packId": pid,
                "category": spec["category"],
                "categoryLabel": spec["categoryLabel"],
                "poolId": spec["poolId"],
                "poolShortName": pools_by_id[spec["poolId"]]["shortName"],
                "title": spec["title"],
                "subtitle": spec["subtitle"],
                "topicQuery": spec["topicQuery"],
                "excludeTerms": spec["excludeTerms"],
                "overlayMethodId": spec.get("overlayMethodId"),
                "includeArxiv": spec["includeArxiv"],
                "totalHitsRecent": l1["totalCountByWindow"]["2022-2026"],
                "sharePctRecent": share,
                "cagrFullYearsPct": cagr,
                "yoyLatestFullPct": yoy,
                "quadrantBadge": dom_q,
                "sparkline": [by_y.get(y, 0) for y in ["2021", "2022", "2023", "2024", "2025"]],
                "highlightTag": spec["highlightTag"],
                "hasLegacyEegDeepDive": False,
            }
        elif not pfile.exists():
            print(f"Building new curated pack: {pid} ({spec['poolId']})...")
            report, card = bfp.build_pack_report(
                spec,
                pools_by_id,
                source_owner,
                baseline["sourceYearCounts"],
                baseline["domainYearCounts"],
                baseline["arxivYearCounts"],
            )
            pfile.write_text(json.dumps(report, ensure_ascii=False), encoding="utf-8")
            cards_by_id[pid] = card

    # Preserve deterministic order: 15 original + new packs = 16 cards
    ordered_ids = [c["packId"] for c in index_cards]
    for spec in NEW_PACKS_SPEC:
        if spec["packId"] not in ordered_ids:
            ordered_ids.append(spec["packId"])

    # Step 3: Use cached OpenAlex fwci & citation_normalized_percentile if available, else deterministic field-normalized estimates offline
    all_pack_files = [PACKS_DIR / f"{pid}.json" for pid in ordered_ids]
    if (PACKS_DIR / "eeg-emotion.json").exists():
        all_pack_files.append(PACKS_DIR / "eeg-emotion.json")

    print(f"Offline enrichment across {len(all_pack_files)} pack files (cached works: {len(cache['works'])})...")

    # Create quick abbr->source meta lookup
    abbr_to_meta: dict[str, dict[str, Any]] = {}
    for meta in source_owner.values():
        abbr_to_meta[meta["abbr"].lower()] = meta

    # Step 4: Enrich all pack JSONs and index cards
    enriched_cards: list[dict[str, Any]] = []
    for pf in all_pack_files:
        rep = json.loads(pf.read_text(encoding="utf-8"))
        pid = rep["query"].get("packId") or pf.stem
        pool_id = rep["poolMeta"]["id"]

        for va in rep.get("venueAffinity", []):
            sid = va.get("sourceId", "")
            smeta = source_owner.get(sid)
            if smeta:
                va["if2Yr"] = smeta.get("if2Yr", 0.0)
                va["hIndex"] = smeta.get("hIndex", 0)
            else:
                cs = cache["sources"].get(sid)
                if cs:
                    va["if2Yr"] = cs.get("if2Yr", 0.0)
                    va["hIndex"] = cs.get("hIndex", 0)

        mean_v_if = 4.0
        v_ifs = [float(v["if2Yr"]) for v in rep.get("venueAffinity", []) if v.get("if2Yr")]
        if v_ifs:
            mean_v_if = sum(v_ifs) / len(v_ifs)

        for plist_key in ("topCitedPapers", "latestPapers"):
            for p in rep.get(plist_key, []):
                wid = p.get("id", "")
                winfo = cache["works"].get(wid, {})
                _, cpy_tmp = cite_sub_score(p.get("citations", 0), p.get("year", 2025))
                est_fwci = estimate_field_fwci(cpy_tmp, str(p.get("primaryFieldName") or ""))
                eff_fwci = winfo.get("fwci") if winfo.get("fwci") is not None else est_fwci
                p["fwci"] = eff_fwci
                p["citationPercentile"] = winfo.get("citationPercentile")
                p["isTop1Pct"] = bool(winfo.get("isTop1Pct")) or eff_fwci >= 10.0
                p["isTop10Pct"] = bool(winfo.get("isTop10Pct")) or eff_fwci >= 3.0
                vmeta = abbr_to_meta.get(str(p.get("venueAbbr", "")).lower())
                if vmeta:
                    p["venueIf2Yr"] = vmeta.get("if2Yr")
                sc, wt, cpy, _ = score_paper(
                    p, "balanced", vmeta.get("if2Yr", mean_v_if) if vmeta else mean_v_if, vmeta.get("hIndex", 120) if vmeta else 120
                )
                p["impactScore"] = sc
                p["impactWeight"] = wt
                p["citesPerYear"] = cpy
                p["classifiedDomain"] = classify_domain(
                    text=f"{p.get('title', '')} {p.get('abstractSnippet', '')}",
                    pool_id=pool_id,
                    venue_name=p.get("venueAbbr", ""),
                    oa_field=p.get("primaryFieldName", ""),
                )["primaryDomain"]

        # Dedup papers for track-level domain & impact calculation
        seen_ids: set[str] = set()
        dedup_papers: list[dict[str, Any]] = []
        for p in rep.get("topCitedPapers", []) + rep.get("latestPapers", []):
            if p["id"] not in seen_ids:
                seen_ids.add(p["id"])
                dedup_papers.append(p)

        l1 = rep["funnel"][1] if len(rep.get("funnel", [])) > 1 else rep["funnel"][0]
        win_cnt = int(l1["totalCountByWindow"].get("2022-2026") or 0)
        rec_sub = (l1["byYearCount"].get("2024", 0) or 0) + (l1["byYearCount"].get("2025", 0) or 0) + (l1["byYearCount"].get("2026", 0) or 0)
        rec_share = (rec_sub / win_cnt * 100.0) if win_cnt > 0 else 0.0
        yoy = float(l1.get("yoyLatestFullPct") or 0.0)

        topic_text = " ".join([
            rep["query"].get("topicLabel") or "",
            rep["query"].get("topicQuery") or "",
            *(p.get("title", "") for p in dedup_papers[:8]),
        ])
        d_cls = classify_domain(
            text=topic_text,
            pool_id=pool_id,
            venue_name=" ".join(v["abbr"] for v in rep.get("venueAffinity", [])[:5]),
            oa_field=dedup_papers[0].get("primaryFieldName", "") if dedup_papers else "",
        )
        imp_summary = compute_track_metrics(
            dedup_papers, rep.get("venueAffinity", []), yoy, rec_share, win_cnt
        )

        rep["domainClassification"] = d_cls
        rep["impactSummary"] = imp_summary
        pf.write_text(json.dumps(rep, ensure_ascii=False), encoding="utf-8")

        if pid in cards_by_id:
            card = cards_by_id[pid]
            card["classifiedDomain"] = d_cls["primaryDomain"]
            card["domainConfidence"] = d_cls["confidence"]
            card["impactSummary"] = imp_summary
            if pf.stem == pid:
                print(
                    f"  [{pid:24s}] dom={d_cls['primaryDomain']:16s} "
                    f"score={imp_summary['compositeScore']:5.1f} "
                    f"2Y-IF={imp_summary['meanVenueIf2Yr']:5.2f} "
                    f"FWCI={imp_summary['meanPaperFwci']:5.2f} "
                    f"Top10%={imp_summary['top10PctRate']:4.1f}%"
                )

    for pid in ordered_ids:
        if pid in cards_by_id:
            enriched_cards.append(cards_by_id[pid])

    (PACKS_DIR / "index.json").write_text(
        json.dumps(enriched_cards, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"DONE! Wrote {len(enriched_cards)} enriched cards to public/packs/index.json.")


if __name__ == "__main__":
    main()
