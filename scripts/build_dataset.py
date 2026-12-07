#!/usr/bin/env python3
"""
Classify downloaded CCF-A EEG papers and aggregate all OpenAlex caches into:
  - src/data/ccfa_dataset.json
  - src/data/eeg_papers.json
"""

from __future__ import annotations

import json
import re
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
CACHE_DIR = Path(__file__).resolve().parent / "cache"
OUT_DIR = ROOT_DIR / "src" / "data"
OUT_DIR.mkdir(parents=True, exist_ok=True)

CCF_DOMAINS_ORDER = [
    ("ai", "人工智能", "人工智能"),
    ("cg", "计算机图形学与多媒体", "图形与多媒体"),
    ("hci", "人机交互与普适计算", "人机交互与普适"),
    ("cross", "交叉/综合/新兴", "交叉与综合"),
    ("sec", "网络与信息安全", "网络与安全"),
    ("net", "计算机网络", "计算机网络"),
    ("db", "数据库/数据挖掘/内容检索", "数据库与挖掘"),
    ("arch", "计算机体系结构/并行与分布计算/存储系统", "体系结构与系统"),
    ("se", "软件工程/系统软件/程序设计语言", "软件与语言"),
    ("theory", "计算机科学理论", "计算机理论"),
]

# 8 EEG Research Categories
EEG_CATEGORIES = [
    {
        "key": "emotion",
        "name": "情感计算与情绪识别",
        "en": "Emotion & Affective",
        "patterns": [
            r"\bemotion(?:al|s)?\b", r"\baffective\b", r"\bvalence\b", r"\barousal\b",
            r"\bsentiment\b", r"\bseed-?(?:iv|v|vii)?\b", r"\bdeap\b", r"\bdreamer\b",
            r"\bmahnob\b", r"\bfaced\b", r"\bmped\b", r"\bamigos\b", r"\bmood\b",
        ],
    },
    {
        "key": "bci_mi",
        "name": "运动想象与脑机接口控制",
        "en": "Motor Imagery & BCI",
        "patterns": [
            r"\bmotor imagery\b", r"\bmi-?bci\b", r"\bssvep\b", r"\bsteady-state visual\b",
            r"\bp300\b", r"\bbrain-computer interface\b", r"\bbrain computer interface\b",
            r"\bbci\b", r"\bexoskeleton\b", r"\bprosthe(?:tic|sis)\b", r"\bcursor control\b",
            r"\bneural control\b", r"\bwheelchair\b", r"\brobot(?:ic)? control\b",
            r"\berp speller\b",
        ],
    },
    {
        "key": "clinical",
        "name": "神经疾病诊断与临床监测",
        "en": "Clinical & Neuro-Diagnosis",
        "patterns": [
            r"\bseizure\b", r"\bepilep(?:sy|tic)\b", r"\balzheimer\b", r"\bdementia\b",
            r"\bdepressi(?:on|ve)\b", r"\bmdd\b", r"\bparkinson\b", r"\bschizophrenia\b",
            r"\bautism\b", r"\basd\b", r"\badhd\b", r"\bstroke\b", r"\bcoma\b",
            r"\banesthesia\b", r"\bclinical\b", r"\bpatient\b", r"\bdiagnos(?:is|tic)\b",
            r"\bneurological disorder\b", r"\bpsychiatric\b", r"\bmci\b", r"\bbipolar\b",
        ],
    },
    {
        "key": "sleep_state",
        "name": "睡眠分期与生理状态监测",
        "en": "Sleep, Fatigue & Cognitive State",
        "patterns": [
            r"\bsleep\b", r"\binsomnia\b", r"\bapnea\b", r"\bfatigue\b", r"\bdrowsiness\b",
            r"\bvigilance\b", r"\bdriving\b", r"\bcognitive load\b", r"\bworkload\b",
            r"\bmental state\b", r"\bstress\b", r"\battention level\b", r"\bconcentration\b",
            r"\bawareness\b", r"\balertness\b",
        ],
    },
    {
        "key": "decoding",
        "name": "神经解码：语音、视觉与语义重建",
        "en": "Neural Speech & Visual Decoding",
        "patterns": [
            r"\beeg-?to-?text\b", r"\beeg-?to-?image\b", r"\bvisual reconstruction\b",
            r"\bimage reconstruction\b", r"\bimagined speech\b", r"\bspeech decoding\b",
            r"\bauditory attention\b", r"\bsemantic decoding\b", r"\bvisual stimuli\b",
            r"\bbrain-to-text\b", r"\bbrain decoding\b", r"\bneural decoding\b",
            r"\bnatural language\b", r"\bspoken\b", r"\binner speech\b",
        ],
    },
    {
        "key": "hci_security",
        "name": "人机交互、身份认证与隐私安全",
        "en": "Biometrics, Privacy & HCI",
        "patterns": [
            r"\bauthentication\b", r"\bbiometric\b", r"\bidentification\b",
            r"\bprivacy\b", r"\badversarial\b", r"\bbackdoor\b", r"\bwatermark\b",
            r"\bencryption\b", r"\battack\b", r"\bvirtual reality\b", r"\baugmented reality\b",
            r"\buser experience\b", r"\bgaming\b", r"\bhuman-computer\b", r"\bwearable\b",
        ],
    },
    {
        "key": "connectivity_multi",
        "name": "跨模态神经融合与脑网络分析",
        "en": "Brain Connectivity & Multi-Modal",
        "patterns": [
            r"\bsource localization\b", r"\bsource imaging\b", r"\bfunctional connectivity\b",
            r"\beffective connectivity\b", r"\bbrain network\b", r"\beeg-?fmri\b",
            r"\beeg-?fnirs\b", r"\bfnirs\b", r"\bfmri\b", r"\bmeg\b",
            r"\bdirected\b", r"\bgranger\b", r"\bphase locking\b", r"\bconnectivity\b",
        ],
    },
    {
        "key": "signal_infra",
        "name": "信号去噪、增强与基准数据集",
        "en": "Denoising, Augmentation & Benchmarks",
        "patterns": [
            r"\bartifact\b", r"\bdenoising\b", r"\beog\b", r"\bemg\b", r"\bocular\b",
            r"\bchannel selection\b", r"\bsuper-resolution\b", r"\bimputation\b",
            r"\bsignal reconstruction\b", r"\bdata augmentation\b", r"\bbenchmark\b",
            r"\bdataset\b", r"\bcompression\b", r"\bsignal quality\b",
        ],
    },
]

# Deep learning detection patterns for EEG papers
DL_PATTERNS = [
    r"\bdeep learning\b", r"\bdeep neural\b", r"\bneural network(?:s)?\b",
    r"\bconvolutional\b", r"\bcnn(?:s)?\b", r"\brnn(?:s)?\b", r"\blstm\b", r"\bbilstm\b",
    r"\bgru\b", r"\btransformer(?:s)?\b", r"\battention\b", r"\bgraph neural\b",
    r"\bgnn(?:s)?\b", r"\bgcn(?:s)?\b", r"\bgat\b", r"\bautoencoder\b", r"\bvae\b",
    r"\bgenerative adversarial\b", r"\bgan(?:s)?\b", r"\bdiffusion\b", r"\bmamba\b",
    r"\bstate space model\b", r"\bspiking neural\b", r"\bsnn(?:s)?\b",
    r"\bcontrastive learning\b", r"\bself-supervised\b", r"\bfoundation model\b",
    r"\bpre-?trained\b", r"\bfine-?tun\b", r"\bdomain adaptation\b",
    r"\bdomain generalization\b", r"\btransfer learning\b", r"\brepresentation learning\b",
    r"\bmeta-learning\b", r"\breinforcement learning\b", r"\beegnet\b", r"\bconformer\b",
    r"\bend-to-end\b", r"\bfederated learning\b", r"\blarge language model\b", r"\bllm\b",
    r"\bclip\b", r"\bresnet\b", r"\bcapsule network\b", r"\bmulti-?task learning\b",
]

# 8 EEG + Deep Learning Architecture Paradigms
EEG_DL_CATEGORIES = [
    {
        "key": "gnn_topo",
        "name": "图神经网络与脑网络拓扑",
        "en": "GNN & Brain Topology",
        "patterns": [
            r"\bgraph neural\b", r"\bgnn(?:s)?\b", r"\bgcn(?:s)?\b", r"\bgraph convolutional\b",
            r"\bgraph attention\b", r"\bgraph transformer\b", r"\bhypergraph\b",
            r"\bdgcnn\b", r"\brgnn\b", r"\btopolog\b", r"\bsimplicial\b",
            r"\bmanifold\b", r"\briemannian\b", r"\bspatio-?temporal graph\b",
            r"\bdynamic graph\b", r"\bfunctional connectivity\b",
        ],
    },
    {
        "key": "transformer",
        "name": "Transformer 与注意力机制",
        "en": "Transformer & Attention",
        "patterns": [
            r"\btransformer(?:s)?\b", r"\bconformer\b", r"\bvit\b", r"\bself-attention\b",
            r"\bcross-attention\b", r"\bmulti-head attention\b", r"\battention mechanism\b",
            r"\bspatial-temporal attention\b", r"\battention network\b",
        ],
    },
    {
        "key": "cnn_hybrid",
        "name": "卷积与混合时空循环网络",
        "en": "CNN / RNN / Hybrid Spatio-Temporal",
        "patterns": [
            r"\bcnn(?:s)?\b", r"\bconvolutional\b", r"\beegnet\b", r"\bresnet\b",
            r"\btcn\b", r"\blstm\b", r"\bbilstm\b", r"\bgru\b", r"\brnn(?:s)?\b",
            r"\brecurrent neural\b", r"\bcapsule network\b", r"\bmulti-scale\b",
            r"\btemporal convolution\b", r"\bspatial-temporal\b",
        ],
    },
    {
        "key": "foundation_ssl",
        "name": "脑电基础模型与自监督表征",
        "en": "Foundation Models & SSL",
        "patterns": [
            r"\bfoundation model\b", r"\bself-supervised\b", r"\bcontrastive learning\b",
            r"\bmasked\b", r"\bpre-?train(?:ed|ing)\b", r"\blabram\b", r"\bbiot\b",
            r"\bbendr\b", r"\bneurogpt\b", r"\bcbramod\b", r"\brepresentation learning\b",
            r"\bdisentangle\b", r"\bautoencoder\b",
        ],
    },
    {
        "key": "domain_transfer",
        "name": "域适应、跨被试与迁移学习",
        "en": "Domain Adaptation & Transfer",
        "patterns": [
            r"\bdomain adaptation\b", r"\bdomain generalization\b", r"\btransfer learning\b",
            r"\bcross-subject\b", r"\bcross-session\b", r"\bcross-dataset\b",
            r"\bsubject-independent\b", r"\bmeta-learning\b", r"\btest-time\b",
            r"\bdomain alignment\b", r"\bfew-shot\b", r"\bzero-shot\b",
        ],
    },
    {
        "key": "generative_diff",
        "name": "生成式模型、扩散与重建",
        "en": "Diffusion, GAN & Generative",
        "patterns": [
            r"\bdiffusion\b", r"\bgan(?:s)?\b", r"\bgenerative adversarial\b",
            r"\bvae\b", r"\bvariational autoencoder\b", r"\bgenerative\b",
            r"\bsynthetic\b", r"\bimage reconstruction\b", r"\bvisual reconstruction\b",
            r"\bdata augmentation\b", r"\bdenoising\b",
        ],
    },
    {
        "key": "multimodal_llm",
        "name": "多模态融合与大模型对齐",
        "en": "Multimodal Fusion & LLM/VLM",
        "patterns": [
            r"\bmultimodal\b", r"\bmulti-modal\b", r"\bcross-modal\b",
            r"\blarge language model\b", r"\bllm(?:s)?\b", r"\bvlm\b", r"\bclip\b",
            r"\bvision-language\b", r"\beye movement\b", r"\bfacial expression\b",
            r"\beeg-?fmri\b", r"\beeg-?fnirs\b", r"\bfusion\b",
        ],
    },
    {
        "key": "ssm_snn_eff",
        "name": "Mamba/SSM、脉冲网络与联邦轻量",
        "en": "Mamba/SSM, SNN & Federated/Edge",
        "patterns": [
            r"\bmamba\b", r"\bstate space\b", r"\bspiking neural\b", r"\bsnn(?:s)?\b",
            r"\bfederated learning\b", r"\bpruning\b", r"\bquantization\b",
            r"\blightweight\b", r"\bedge\b", r"\blow-power\b", r"\bdistillation\b",
            r"\bprivacy-preserving\b", r"\badversarial\b", r"\bunlearning\b",
        ],
    },
]

# 7 Emotion Recognition Sub-Categories
EMOTION_SUBCATEGORIES = [
    {
        "key": "cross_subject_da",
        "name": "跨被试/跨会话泛化与域适应",
        "en": "Cross-Subject & Domain Adaptation",
        "patterns": [
            r"\bcross-subject\b", r"\bcross-session\b", r"\bcross-dataset\b",
            r"\bdomain adaptation\b", r"\bdomain generalization\b", r"\btransfer learning\b",
            r"\bsubject-independent\b", r"\bdistribution shift\b", r"\balignment\b",
        ],
    },
    {
        "key": "graph_topo",
        "name": "脑网络拓扑与高阶时空图",
        "en": "Brain Graph & Topological Modeling",
        "patterns": [
            r"\bgraph\b", r"\bgnn\b", r"\bgcn\b", r"\bhypergraph\b",
            r"\bfunctional connectivity\b", r"\bbrain network\b", r"\basymmetry\b",
            r"\btopolog\b", r"\briemannian\b", r"\bsimplicial\b", r"\bspatial-temporal\b",
        ],
    },
    {
        "key": "multimodal_affect",
        "name": "多模态情感协同融合",
        "en": "Multimodal Affective Fusion",
        "patterns": [
            r"\bmultimodal\b", r"\bmulti-modal\b", r"\bcross-modal\b", r"\beye\b",
            r"\bfacial\b", r"\bvideo\b", r"\baudio\b", r"\bspeech\b", r"\becg\b",
            r"\bgsr\b", r"\bperipheral\b", r"\bfusion\b",
        ],
    },
    {
        "key": "ssl_foundation_affect",
        "name": "自监督、对比学习与基础模型",
        "en": "Self-Supervised & Contrastive Affect",
        "patterns": [
            r"\bself-supervised\b", r"\bcontrastive\b", r"\bfoundation model\b",
            r"\bpre-?train\b", r"\bmasked\b", r"\bdisentangle\b", r"\btransformer\b",
        ],
    },
    {
        "key": "continuous_dynamic",
        "name": "连续维度、微动态与时序演化",
        "en": "Continuous Arousal-Valence & Dynamics",
        "patterns": [
            r"\bvalence\b", r"\barousal\b", r"\bcontinuous\b", r"\bmicrostate\b",
            r"\bdynamic\b", r"\btemporal\b", r"\bevolving\b", r"\btrajectory\b",
            r"\brhythm\b", r"\bsequence\b",
        ],
    },
    {
        "key": "robust_fewshot_fed",
        "name": "少样本、噪声标签与联邦隐私",
        "en": "Few-Shot, Noisy Labels & Federated",
        "patterns": [
            r"\bfew-shot\b", r"\bzero-shot\b", r"\bnoisy label\b", r"\blabel noise\b",
            r"\bmissing modality\b", r"\bincomplete\b", r"\bfederated\b", r"\bprivacy\b",
            r"\buncertainty\b", r"\brobust\b",
        ],
    },
    {
        "key": "classic_e2e",
        "name": "端到端深度网络与频域特征融合",
        "en": "End-to-End Deep & Spectral Features",
        "patterns": [
            r"\bdifferential entropy\b", r"\bpower spectral\b", r"\bpsd\b",
            r"\bcnn\b", r"\blstm\b", r"\bcapsule\b", r"\bwavelet\b",
            r"\bfrequency band\b", r"\bclassification\b", r"\bend-to-end\b",
        ],
    },
]

EMOTION_DATASETS = [
    ("SEED", [r"\bseed\b(?!-?(?:iv|v|vii))"]),
    ("SEED-IV", [r"\bseed-?iv\b"]),
    ("SEED-V", [r"\bseed-?v\b"]),
    ("SEED-VII", [r"\bseed-?vii\b"]),
    ("DEAP", [r"\bdeap\b"]),
    ("DREAMER", [r"\bdreamer\b"]),
    ("MAHNOB-HCI", [r"\bmahnob(?:-?hci)?\b"]),
    ("FACED", [r"\bfaced\b"]),
    ("MPED", [r"\bmped\b"]),
    ("AMIGOS", [r"\bamigos\b"]),
]

NEURO_CONTEXT_RE = re.compile(
    r"(electroencephalog|\bbrain\b|\bneural\b|\bcortex\b|\bcortical\b|\bbci\b|"
    r"\bbrain-computer\b|\belectrode|\bscalp\b|\bsleep\b|\bseizure\b|\bepilep|"
    r"\bemotion|\baffective\b|\bmotor imagery\b|\bssvep\b|\bp300\b|\berp\b|"
    r"\bcognitive\b|\bneuro|\bmental\b|\bfrequency band\b|\balpha\b|\bbeta\b|"
    r"\btheta\b|\bdelta\b|\bgamma\b|\bdeap\b|\bdreamer\b|\bmahnob\b|\bfaced\b|"
    r"\bmped\b|\bmeg\b|\bfnirs\b|\bfmri\b|\bsignal\b|\bdrowsiness\b|\bfatigue\b|\bbiometric)",
    re.IGNORECASE,
)


def reconstruct_abstract(inv_idx: dict[str, list[int]] | None) -> str:
    if not inv_idx:
        return ""
    pairs: list[tuple[int, str]] = []
    for word, positions in inv_idx.items():
        for pos in positions:
            pairs.append((pos, word))
    pairs.sort(key=lambda x: x[0])
    return " ".join(w for _, w in pairs)


def is_valid_eeg_work(title: str, abstract: str, meta_text: str) -> bool:
    combined = f"{title} {abstract} {meta_text}"
    if re.search(r"electroencephalog", combined, re.IGNORECASE):
        return True
    has_acronym = bool(
        re.search(
            r"(\bEEG\b|\bevent-related potential|\bsteady-state visual evoked)",
            combined,
            re.IGNORECASE,
        )
    )
    if not has_acronym:
        return False
    return bool(NEURO_CONTEXT_RE.search(combined))


def score_categories(
    title: str,
    abstract: str,
    meta_text: str,
    categories: list[dict[str, Any]],
) -> tuple[str | None, list[str]]:
    scores: dict[str, int] = {}
    matched: list[str] = []
    for cat in categories:
        sc = 0
        for pat in cat["patterns"]:
            if re.search(pat, title, re.IGNORECASE):
                sc += 3
            if re.search(pat, meta_text, re.IGNORECASE):
                sc += 2
            if re.search(pat, abstract, re.IGNORECASE):
                sc += 1
        if sc > 0:
            scores[cat["key"]] = sc
            matched.append(cat["key"])
    if not matched:
        return None, []
    # Sort descending by score, keeping deterministic definition order on ties
    order_idx = {c["key"]: i for i, c in enumerate(categories)}
    primary = max(matched, key=lambda k: (scores[k], -order_idx[k]))
    return primary, matched


def growth_pct(first_val: int, last_val: int) -> float | None:
    if first_val <= 0:
        return None
    return ((last_val - first_val) / first_val) * 100.0


def cagr_pct(first_val: int, last_val: int, periods: int) -> float | None:
    if first_val <= 0 or last_val <= 0 or periods <= 0:
        return None
    return ((last_val / first_val) ** (1.0 / periods) - 1.0) * 100.0


def build() -> None:
    resolved = json.loads((CACHE_DIR / "resolved_venues.json").read_text(encoding="utf-8"))
    s2 = json.loads((CACHE_DIR / "stage2_totals.json").read_text(encoding="utf-8"))
    s3 = json.loads((CACHE_DIR / "stage3_dl.json").read_text(encoding="utf-8"))
    s3b = json.loads((CACHE_DIR / "stage3_dl_by_source_yearly.json").read_text(encoding="utf-8"))
    s4 = json.loads((CACHE_DIR / "eeg_works_raw.json").read_text(encoding="utf-8"))

    dl_src_by_year: dict[str, dict[str, int]] = s3b["dl_by_source_by_year"]

    venues = resolved["venues"]
    source_owner: dict[str, dict[str, str]] = resolved["source_owner"]
    src_year_counts: dict[str, dict[str, int]] = s2["source_year_counts"]

    # Map Source ID -> Venue object (first canonical owner)
    sid_to_venue: dict[str, dict[str, Any]] = {}
    for v in venues:
        for sid in v["sourceIds"]:
            if sid not in sid_to_venue:
                sid_to_venue[sid] = v

    # Validate & classify every EEG paper
    raw_works = s4["works"]
    validated_papers: list[dict[str, Any]] = []
    filtered_out = 0
    eeg_cat_map = {c["key"]: c["name"] for c in EEG_CATEGORIES}
    eeg_dl_map = {c["key"]: c["name"] for c in EEG_DL_CATEGORIES}
    emo_cat_map = {c["key"]: c["name"] for c in EMOTION_SUBCATEGORIES}

    for w in raw_works:
        year = w.get("publication_year")
        if not year or year < 2021 or year > 2026:
            continue
        title = (w.get("display_name") or "").strip()
        abstract = reconstruct_abstract(w.get("abstract_inverted_index"))
        topics = [t.get("display_name") or "" for t in (w.get("topics") or [])]
        keywords = [k.get("display_name") or "" for k in (w.get("keywords") or [])]
        meta_text = " ".join(topics + keywords)

        if not is_valid_eeg_work(title, abstract, meta_text):
            filtered_out += 1
            continue

        loc_src = (w.get("primary_location") or {}).get("source") or {}
        sid = str(loc_src.get("id") or "").replace("https://openalex.org/", "")
        v_obj = sid_to_venue.get(sid)
        if not v_obj:
            continue

        # 1. EEG 8 Categories
        eeg_primary, eeg_cats = score_categories(title, abstract, meta_text, EEG_CATEGORIES)
        if not eeg_primary:
            eeg_primary = "signal_infra"
            eeg_cats = ["signal_infra"]

        # 2. Is Deep Learning?
        combined = f"{title} {abstract} {meta_text}"
        is_dl = any(re.search(pat, combined, re.IGNORECASE) for pat in DL_PATTERNS)

        eeg_dl_primary: str | None = None
        eeg_dl_cats: list[str] = []
        if is_dl:
            eeg_dl_primary, eeg_dl_cats = score_categories(
                title, abstract, meta_text, EEG_DL_CATEGORIES
            )
            if not eeg_dl_primary:
                eeg_dl_primary = "cnn_hybrid"
                eeg_dl_cats = ["cnn_hybrid"]

        # 3. Is Emotion Recognition?
        # Primary is emotion OR strong emotion+affective mention in title/topics
        is_emotion = eeg_primary == "emotion" or (
            "emotion" in eeg_cats
            and bool(
                re.search(
                    r"\b(emotion(?:al)? recognition|emotion classification|affective computing|affect recognition)\b",
                    f"{title} {meta_text} {abstract[:400]}",
                    re.IGNORECASE,
                )
            )
        )
        emo_primary: str | None = None
        emo_cats: list[str] = []
        datasets: list[str] = []
        if is_emotion:
            emo_primary, emo_cats = score_categories(
                title, abstract, meta_text, EMOTION_SUBCATEGORIES
            )
            if not emo_primary:
                emo_primary = "classic_e2e"
                emo_cats = ["classic_e2e"]

        for ds_name, ds_pats in EMOTION_DATASETS:
            if any(re.search(p, combined, re.IGNORECASE) for p in ds_pats):
                datasets.append(ds_name)

        doi = w.get("doi")
        authors = [
            (a.get("author") or {}).get("display_name") or ""
            for a in (w.get("authorships") or [])[:6]
        ]
        authors = [a for a in authors if a]

        snippet = abstract[:480] + ("..." if len(abstract) > 480 else "")

        validated_papers.append(
            {
                "id": str(w["id"]).replace("https://openalex.org/", ""),
                "openAlexUrl": w["id"],
                "doiUrl": doi,
                "title": title,
                "abstractSnippet": snippet,
                "year": int(year),
                "citations": int(w.get("cited_by_count") or 0),
                "venueAbbr": v_obj["abbr"],
                "venueFull": v_obj["full"],
                "venueType": v_obj["type"],
                "domain": v_obj["domain"],
                "domainShort": v_obj["domainShort"],
                "authors": authors,
                "eegPrimaryCat": eeg_primary,
                "eegPrimaryName": eeg_cat_map[eeg_primary],
                "eegCats": eeg_cats,
                "isDl": is_dl,
                "eegDlPrimaryCat": eeg_dl_primary,
                "eegDlPrimaryName": eeg_dl_map[eeg_dl_primary] if eeg_dl_primary else None,
                "eegDlCats": eeg_dl_cats,
                "isEmotion": is_emotion,
                "emotionPrimaryCat": emo_primary,
                "emotionPrimaryName": emo_cat_map[emo_primary] if emo_primary else None,
                "emotionCats": emo_cats,
                "datasets": datasets,
            }
        )

    print(
        f"EEG Corpus: raw={len(raw_works)}, filtered_false_positives={filtered_out}, validated={len(validated_papers)}"
    )

    # Precompute yearly journal vs conference totals across unique Source IDs
    yearly_ccfa: dict[str, dict[str, int]] = {}
    for yr in range(2021, 2027):
        ys = str(yr)
        j_tot = 0
        c_tot = 0
        for sid, meta in source_owner.items():
            cnt = int(src_year_counts.get(sid, {}).get(ys, 0))
            if meta["type"] == "journal":
                j_tot += cnt
            else:
                c_tot += cnt
        yearly_ccfa[ys] = {
            "total": j_tot + c_tot,
            "journal": j_tot,
            "conf": c_tot,
        }

    # Precompute DL per source per window
    dl_2022_2026_src = s3["dl_by_source_2022_2026"]
    dl_2021_src = s3["dl_by_source_2021"]
    dl_2026_src = s3["dl_by_source_2026"]

    def src_dl_for_window(sid: str, wkey: str) -> int:
        v22_26 = int(dl_2022_2026_src.get(sid, 0))
        if wkey == "2022-2026":
            return v22_26
        v21 = int(dl_2021_src.get(sid, 0))
        v26 = int(dl_2026_src.get(sid, 0))
        return max(0, v22_26 - v26 + v21)

    # Build WindowMetrics for both windows
    def build_window(wkey: str, years: list[str], label: str) -> dict[str, Any]:
        year_set = {int(y) for y in years}
        w_papers = [p for p in validated_papers if p["year"] in year_set]

        # Yearly funnel
        full_years = [y for y in years if y != "2026"]
        first_full, last_full = full_years[0], full_years[-1]

        base_ccfa = yearly_ccfa[years[0]]["total"] or 1
        base_dl = int(s3["dl_by_year"].get(years[0], 0)) or 1
        base_eeg = sum(1 for p in w_papers if str(p["year"]) == years[0]) or 1
        base_eeg_dl = sum(1 for p in w_papers if str(p["year"]) == years[0] and p["isDl"]) or 1
        base_emo = sum(1 for p in w_papers if str(p["year"]) == years[0] and p["isEmotion"]) or 1

        yearly_funnel = []
        tot_ccfa = tot_j = tot_c = tot_dl = 0
        for yr in years:
            yc = yearly_ccfa[yr]["total"]
            yj = yearly_ccfa[yr]["journal"]
            ycf = yearly_ccfa[yr]["conf"]
            ydl = int(s3["dl_by_year"].get(yr, 0))
            yeeg = sum(1 for p in w_papers if str(p["year"]) == yr)
            yeeg_dl = sum(1 for p in w_papers if str(p["year"]) == yr and p["isDl"])
            yemo = sum(1 for p in w_papers if str(p["year"]) == yr and p["isEmotion"])

            tot_ccfa += yc
            tot_j += yj
            tot_c += ycf
            tot_dl += ydl

            yearly_funnel.append(
                {
                    "year": yr,
                    "isPartial": yr == "2026",
                    "ccfaTotal": yc,
                    "journalTotal": yj,
                    "confTotal": ycf,
                    "dlTotal": ydl,
                    "dlSharePct": round((ydl / yc * 100.0) if yc else 0.0, 2),
                    "eegTotal": yeeg,
                    "eegSharePct": round((yeeg / yc * 100.0) if yc else 0.0, 4),
                    "eegDlTotal": yeeg_dl,
                    "eegDlShareOfEegPct": round((yeeg_dl / yeeg * 100.0) if yeeg else 0.0, 2),
                    "emotionTotal": yemo,
                    "emotionDlTotal": sum(1 for p in w_papers if str(p["year"]) == yr and p["isEmotion"] and p["isDl"]),
                    "emotionShareOfEegPct": round((yemo / yeeg * 100.0) if yeeg else 0.0, 2),
                    "emotionShareOfEegDlPct": round((sum(1 for p in w_papers if str(p["year"]) == yr and p["isEmotion"] and p["isDl"]) / yeeg_dl * 100.0) if yeeg_dl else 0.0, 2),
                    "idxCcfa": round(yc / base_ccfa * 100.0, 1),
                    "idxDl": round(ydl / base_dl * 100.0, 1),
                    "idxEeg": round(yeeg / base_eeg * 100.0, 1),
                    "idxEegDl": round(yeeg_dl / base_eeg_dl * 100.0, 1),
                    "idxEmotion": round(yemo / base_emo * 100.0, 1),
                }
            )

        tot_eeg = len(w_papers)
        tot_eeg_dl = sum(1 for p in w_papers if p["isDl"])
        tot_emo = sum(1 for p in w_papers if p["isEmotion"])
        tot_emo_dl = sum(1 for p in w_papers if p["isEmotion"] and p["isDl"])

        # Domains breakdown
        domains = []
        for dkey, dname, dshort in CCF_DOMAINS_ORDER:
            d_sids = [sid for sid, meta in source_owner.items() if meta["domain"] == dkey]
            d_by_year = {}
            d_tot = d_j = d_cf = d_dl = 0
            for yr in years:
                yc = sum(int(src_year_counts.get(sid, {}).get(yr, 0)) for sid in d_sids)
                d_by_year[yr] = yc
                d_tot += yc
            for sid in d_sids:
                cnt_w = sum(int(src_year_counts.get(sid, {}).get(yr, 0)) for yr in years)
                if source_owner[sid]["type"] == "journal":
                    d_j += cnt_w
                else:
                    d_cf += cnt_w
                d_dl += src_dl_for_window(sid, wkey)

            d_eeg = sum(1 for p in w_papers if p["domain"] == dkey)
            d_eeg_dl = sum(1 for p in w_papers if p["domain"] == dkey and p["isDl"])
            d_emo = sum(1 for p in w_papers if p["domain"] == dkey and p["isEmotion"])

            domains.append(
                {
                    "key": dkey,
                    "name": dname,
                    "short": dshort,
                    "totalCount": d_tot,
                    "journalCount": d_j,
                    "confCount": d_cf,
                    "dlCount": d_dl,
                    "dlPenetrationPct": round((d_dl / d_tot * 100.0) if d_tot else 0.0, 2),
                    "eegCount": d_eeg,
                    "eegDlCount": d_eeg_dl,
                    "emotionCount": d_emo,
                    "byYear": d_by_year,
                }
            )

        # 10 DL Categories
        dl_cats_raw = []
        dl_cat_sum = 0
        for ckey, cobj in s3["dl_categories"].items():
            by_yr = {yr: int(cobj["byYear"].get(yr, 0)) for yr in years}
            cnt = sum(by_yr.values())
            dl_cat_sum += cnt
            dl_cats_raw.append(
                {
                    "key": ckey,
                    "name": cobj["name"],
                    "en": cobj["en"],
                    "count": cnt,
                    "byYear": by_yr,
                    "growthPct": (
                        round(growth_pct(by_yr[first_full], by_yr[last_full]), 2)
                        if growth_pct(by_yr[first_full], by_yr[last_full]) is not None
                        else None
                    ),
                }
            )
        dl_categories = []
        for item in sorted(dl_cats_raw, key=lambda x: x["count"], reverse=True):
            dl_categories.append(
                {
                    **item,
                    "shareOfDl": round((item["count"] / tot_dl * 100.0) if tot_dl else 0.0, 2),
                    "normalizedShare": round(
                        (item["count"] / dl_cat_sum * 100.0) if dl_cat_sum else 0.0, 2
                    ),
                }
            )

        # Helper to aggregate paper-level category stats
        def agg_paper_cats(
            subset: list[dict[str, Any]],
            cat_defs: list[dict[str, Any]],
            primary_field: str,
            multi_field: str,
        ) -> list[dict[str, Any]]:
            denom = len(subset)
            out = []
            n_periods = max(1, len(full_years) - 1)
            for cdef in cat_defs:
                ck = cdef["key"]
                p_by_yr = {
                    yr: sum(
                        1 for p in subset if str(p["year"]) == yr and p[primary_field] == ck
                    )
                    for yr in years
                }
                m_by_yr = {
                    yr: sum(
                        1 for p in subset if str(p["year"]) == yr and ck in (p[multi_field] or [])
                    )
                    for yr in years
                }
                p_cnt = sum(p_by_yr.values())
                m_cnt = sum(m_by_yr.values())
                gp = growth_pct(p_by_yr[first_full], p_by_yr[last_full])
                cg = cagr_pct(p_by_yr[first_full], p_by_yr[last_full], n_periods)
                out.append(
                    {
                        "key": ck,
                        "name": cdef["name"],
                        "en": cdef["en"],
                        "primaryCount": p_cnt,
                        "primaryShare": round((p_cnt / denom * 100.0) if denom else 0.0, 2),
                        "multiCount": m_cnt,
                        "multiShare": round((m_cnt / denom * 100.0) if denom else 0.0, 2),
                        "byYearPrimary": p_by_yr,
                        "byYearMulti": m_by_yr,
                        "growthPct": round(gp, 2) if gp is not None else None,
                        "cagrPct": round(cg, 2) if cg is not None else None,
                    }
                )
            out.sort(key=lambda x: x["primaryCount"], reverse=True)
            return out

        eeg_categories = agg_paper_cats(w_papers, EEG_CATEGORIES, "eegPrimaryCat", "eegCats")
        dl_papers = [p for p in w_papers if p["isDl"]]
        eeg_dl_categories = agg_paper_cats(
            dl_papers, EEG_DL_CATEGORIES, "eegDlPrimaryCat", "eegDlCats"
        )
        emo_papers = [p for p in w_papers if p["isEmotion"]]
        emotion_categories = agg_paper_cats(
            emo_papers, EMOTION_SUBCATEGORIES, "emotionPrimaryCat", "emotionCats"
        )

        # 8x8 Co-occurrence for EEG+DL
        cooccurrence = []
        for rdef in EEG_DL_CATEGORIES:
            for cdef in EEG_DL_CATEGORIES:
                cnt = sum(
                    1
                    for p in dl_papers
                    if rdef["key"] in p["eegDlCats"] and cdef["key"] in p["eegDlCats"]
                )
                cooccurrence.append(
                    {
                        "rowKey": rdef["key"],
                        "rowName": rdef["name"],
                        "colKey": cdef["key"],
                        "colName": cdef["name"],
                        "count": cnt,
                    }
                )

        # Emotion benchmark datasets
        emotion_datasets = []
        for ds_name, _ in EMOTION_DATASETS:
            by_yr = {
                yr: sum(
                    1
                    for p in emo_papers
                    if str(p["year"]) == yr and ds_name in p["datasets"]
                )
                for yr in years
            }
            cnt = sum(by_yr.values())
            if cnt > 0:
                emotion_datasets.append(
                    {
                        "dataset": ds_name,
                        "count": cnt,
                        "shareOfEmotionPct": round((cnt / tot_emo * 100.0) if tot_emo else 0.0, 2),
                        "byYear": by_yr,
                    }
                )
        emotion_datasets.sort(key=lambda x: x["count"], reverse=True)

        # Top venues helper
        def top_venues(subset: list[dict[str, Any]], denom: int) -> list[dict[str, Any]]:
            by_v: dict[str, dict[str, Any]] = {}
            for p in subset:
                ab = p["venueAbbr"]
                if ab not in by_v:
                    by_v[ab] = {
                        "abbr": ab,
                        "full": p["venueFull"],
                        "domain": p["domain"],
                        "domainShort": p["domainShort"],
                        "type": p["venueType"],
                        "count": 0,
                        "dlCount": 0,
                    }
                by_v[ab]["count"] += 1
                if p["isDl"]:
                    by_v[ab]["dlCount"] += 1
            rows = sorted(by_v.values(), key=lambda x: x["count"], reverse=True)
            for r in rows:
                r["sharePct"] = round((r["count"] / denom * 100.0) if denom else 0.0, 2)
            return rows

        # Full-year funnel growth
        f_row = next(r for r in yearly_funnel if r["year"] == first_full)
        l_row = next(r for r in yearly_funnel if r["year"] == last_full)

        def safe_gp(a: int, b: int) -> float | None:
            g = growth_pct(a, b)
            return round(g, 2) if g is not None else None

        ccfa_g = safe_gp(f_row["ccfaTotal"], l_row["ccfaTotal"])
        dl_g = safe_gp(f_row["dlTotal"], l_row["dlTotal"])
        eeg_g = safe_gp(f_row["eegTotal"], l_row["eegTotal"])
        eeg_dl_g = safe_gp(f_row["eegDlTotal"], l_row["eegDlTotal"])
        emo_g = safe_gp(f_row["emotionTotal"], l_row["emotionTotal"])

        # Data-driven Trend Synthesis (5 layers)
        top_dl = dl_categories[0]
        fastest_dl = max(
            (c for c in dl_categories if c["growthPct"] is not None),
            key=lambda x: x["growthPct"],
        )
        top_eeg = eeg_categories[0]
        top_eeg_dl = eeg_dl_categories[0]
        top_emo = emotion_categories[0]

        eeg_dl_share_r = round((tot_eeg_dl / tot_eeg * 100.0) if tot_eeg else 0.0, 2)
        emo_share_r = round((tot_emo / tot_eeg * 100.0) if tot_eeg else 0.0, 2)
        emo_dl_share_r = round((tot_emo_dl / tot_eeg_dl * 100.0) if tot_eeg_dl else 0.0, 2)

        synthesis = [
            {
                "title": "CCF-A 盘子持续扩容，会议体量主导增长",
                "metricBadge": f"{tot_ccfa:,} 篇",
                "summary": (
                    f"{label} 共收录 {tot_ccfa:,} 篇 CCF-A 论文（期刊 {tot_j:,}、会议 {tot_c:,}）；"
                    f"完整年份 {first_full}→{last_full} 整体变幅 {ccfa_g:+.1f}%。"
                ) if ccfa_g is not None else f"{label} 共收录 {tot_ccfa:,} 篇 CCF-A 论文。",
                "layer": "ccfa",
            },
            {
                "title": "深度学习成为全学科底座，LLM/生成领跑",
                "metricBadge": f"占比 {tot_dl / tot_ccfa * 100:.1f}%",
                "summary": (
                    f"深度学习相关论文达 {tot_dl:,} 篇（完整年 {dl_g:+.1f}%）；"
                    f"第一大类为「{top_dl['name']}」（{top_dl['count']:,} 篇），"
                    f"增速最快为「{fastest_dl['name']}」（{fastest_dl['growthPct']:+.1f}%）。"
                ) if dl_g is not None else f"深度学习相关论文共 {tot_dl:,} 篇。",
                "layer": "dl",
            },
            {
                "title": "EEG 研究稳步向高阶神经解码与情绪汇聚",
                "metricBadge": f"{tot_eeg:,} 篇",
                "summary": (
                    f"CCF-A 共发表 {tot_eeg:,} 篇真实 EEG 论文（完整年 {eeg_g:+.1f}%），"
                    f"第一大方向为「{top_eeg['name']}」（主类 {top_eeg['primaryShare']:.1f}%），"
                    f"深度学习渗透率已达 {eeg_dl_share_r:.1f}%。"
                ) if eeg_g is not None and tot_eeg else f"CCF-A 共发表 {tot_eeg:,} 篇 EEG 论文。",
                "layer": "eeg",
            },
            {
                "title": "EEG+DL 从经典 CNN 向图网络/Transformer/基础模型迁徙",
                "metricBadge": f"渗透率 {eeg_dl_share_r:.1f}%",
                "summary": (
                    f"{tot_eeg_dl:,} 篇 EEG+DL 论文（完整年 {eeg_dl_g:+.1f}%）覆盖 8 大范式，"
                    f"主架构占比最高为「{top_eeg_dl['name']}」（{top_eeg_dl['primaryShare']:.1f}%），"
                    f"多范式混合（如 GNN+域适应+Transformer）显著增强。"
                ) if eeg_dl_g is not None and tot_eeg else f"共 {tot_eeg_dl:,} 篇 EEG+DL 论文。",
                "layer": "eeg-dl",
            },
            {
                "title": "情绪识别是 EEG+DL 核心高地，聚焦跨被试与多模态",
                "metricBadge": f"占 EEG {emo_share_r:.1f}%",
                "summary": (
                    f"情绪识别共 {tot_emo:,} 篇（占 EEG {emo_share_r:.1f}%；其中情绪+DL 占 EEG+DL {emo_dl_share_r:.1f}%）；"
                    f"细分 7 大子方向中「{top_emo['name']}」居首（主类 {top_emo['primaryShare']:.1f}%）。"
                ) if tot_eeg and tot_eeg_dl else f"情绪识别共 {tot_emo:,} 篇。",
                "layer": "emotion",
            },
        ]

        return {
            "windowKey": wkey,
            "years": years,
            "label": label,
            "summary": {
                "ccfaTotal": tot_ccfa,
                "journalTotal": tot_j,
                "confTotal": tot_c,
                "dlTotal": tot_dl,
                "dlShareOfCcfaPct": round((tot_dl / tot_ccfa * 100.0) if tot_ccfa else 0.0, 2),
                "eegTotal": tot_eeg,
                "eegShareOfCcfaPct": round((tot_eeg / tot_ccfa * 100.0) if tot_ccfa else 0.0, 4),
                "eegDlTotal": tot_eeg_dl,
                "eegDlShareOfEegPct": round((tot_eeg_dl / tot_eeg * 100.0) if tot_eeg else 0.0, 2),
                "eegDlShareOfDlPct": round((tot_eeg_dl / tot_dl * 100.0) if tot_dl else 0.0, 4),
                "emotionTotal": tot_emo,
                "emotionDlTotal": tot_emo_dl,
                "emotionShareOfEegPct": round((tot_emo / tot_eeg * 100.0) if tot_eeg else 0.0, 2),
                "emotionShareOfEegDlPct": round((tot_emo_dl / tot_eeg_dl * 100.0) if tot_eeg_dl else 0.0, 2),
                "emotionShareOfCcfaPct": round((tot_emo / tot_ccfa * 100.0) if tot_ccfa else 0.0, 4),
                "dlCategoryCount": len(dl_categories),
                "eegCategoryCount": len(eeg_categories),
                "eegDlCategoryCount": len(eeg_dl_categories),
                "emotionSubCategoryCount": len(emotion_categories),
                "ccfaGrowthFullYearsPct": ccfa_g,
                "dlGrowthFullYearsPct": dl_g,
                "eegGrowthFullYearsPct": eeg_g,
                "eegDlGrowthFullYearsPct": eeg_dl_g,
                "emotionGrowthFullYearsPct": emo_g,
            },
            "yearlyFunnel": yearly_funnel,
            "domains": domains,
            "dlCategories": dl_categories,
            "eegCategories": eeg_categories,
            "eegDlCategories": eeg_dl_categories,
            "eegDlCooccurrence": cooccurrence,
            "emotionCategories": emotion_categories,
            "emotionDatasets": emotion_datasets,
            "topEegVenues": top_venues(w_papers, tot_eeg),
            "topEegDlVenues": top_venues(dl_papers, tot_eeg_dl),
            "topEmotionVenues": top_venues(emo_papers, tot_emo),
            "trendSynthesis": synthesis,
        }

    win_22_26 = build_window("2022-2026", ["2022", "2023", "2024", "2025", "2026"], "近 5 年 (2022–2026)")
    win_21_25 = build_window("2021-2025", ["2021", "2022", "2023", "2024", "2025"], "完整 5 年 (2021–2025)")

    # Build individual AnnualReport for every year 2021..2026
    def build_annual_report(yr: str, prev_yr: str | None) -> dict[str, Any]:
        y_int = int(yr)
        p_int = int(prev_yr) if prev_yr else None
        y_papers = [p for p in validated_papers if p["year"] == y_int]
        p_papers = [p for p in validated_papers if p["year"] == p_int] if p_int else []

        yc = yearly_ccfa[yr]["total"]
        yj = yearly_ccfa[yr]["journal"]
        ycf = yearly_ccfa[yr]["conf"]
        ydl = int(s3["dl_by_year"].get(yr, 0))
        ydl_share = round((ydl / yc * 100.0) if yc else 0.0, 2)

        yeeg = len(y_papers)
        yeeg_share = round((yeeg / yc * 100.0) if yc else 0.0, 4)
        yeeg_dl = sum(1 for p in y_papers if p["isDl"])
        yeeg_dl_rate = round((yeeg_dl / yeeg * 100.0) if yeeg else 0.0, 2)
        yeeg_dl_of_dl = round((yeeg_dl / ydl * 100.0) if ydl else 0.0, 4)

        yemo = sum(1 for p in y_papers if p["isEmotion"])
        yemo_dl = sum(1 for p in y_papers if p["isEmotion"] and p["isDl"])
        yemo_of_eeg = round((yemo / yeeg * 100.0) if yeeg else 0.0, 2)
        yemo_of_eeg_dl = round((yemo_dl / yeeg_dl * 100.0) if yeeg_dl else 0.0, 2)
        yemo_of_ccfa = round((yemo / yc * 100.0) if yc else 0.0, 4)

        # YoY comparisons vs prev_yr
        if prev_yr:
            pc = yearly_ccfa[prev_yr]["total"]
            pdl = int(s3["dl_by_year"].get(prev_yr, 0))
            pdl_share = (pdl / pc * 100.0) if pc else 0.0
            peeg = len(p_papers)
            peeg_dl = sum(1 for p in p_papers if p["isDl"])
            peeg_dl_rate = (peeg_dl / peeg * 100.0) if peeg else 0.0
            pemo = sum(1 for p in p_papers if p["isEmotion"])
            pemo_of_eeg = (pemo / peeg * 100.0) if peeg else 0.0

            def r_yoy(prev_v: int, cur_v: int) -> float | None:
                g = growth_pct(prev_v, cur_v)
                return round(g, 2) if g is not None else None

            ccfa_yoy = r_yoy(pc, yc)
            dl_yoy = r_yoy(pdl, ydl)
            dl_share_pp = round(ydl_share - pdl_share, 2)
            eeg_yoy = r_yoy(peeg, yeeg)
            eeg_dl_yoy = r_yoy(peeg_dl, yeeg_dl)
            eeg_dl_pp = round(yeeg_dl_rate - peeg_dl_rate, 2)
            emo_yoy = r_yoy(pemo, yemo)
            emo_pp = round(yemo_of_eeg - pemo_of_eeg, 2)
        else:
            ccfa_yoy = dl_yoy = dl_share_pp = eeg_yoy = eeg_dl_yoy = eeg_dl_pp = emo_yoy = emo_pp = None

        # Domains for this single year
        domains_y = []
        for dkey, dname, dshort in CCF_DOMAINS_ORDER:
            d_sids = [sid for sid, meta in source_owner.items() if meta["domain"] == dkey]
            d_tot = d_j = d_cf = d_dl = prev_d_tot = 0
            for sid in d_sids:
                cnt_y = int(src_year_counts.get(sid, {}).get(yr, 0))
                d_tot += cnt_y
                if source_owner[sid]["type"] == "journal":
                    d_j += cnt_y
                else:
                    d_cf += cnt_y
                d_dl += int(dl_src_by_year.get(yr, {}).get(sid, 0))
                if prev_yr:
                    prev_d_tot += int(src_year_counts.get(sid, {}).get(prev_yr, 0))
            d_eeg = sum(1 for p in y_papers if p["domain"] == dkey)
            d_eeg_dl = sum(1 for p in y_papers if p["domain"] == dkey and p["isDl"])
            d_emo = sum(1 for p in y_papers if p["domain"] == dkey and p["isEmotion"])
            d_yoy = growth_pct(prev_d_tot, d_tot) if prev_yr else None
            domains_y.append(
                {
                    "key": dkey,
                    "name": dname,
                    "short": dshort,
                    "totalCount": d_tot,
                    "journalCount": d_j,
                    "confCount": d_cf,
                    "dlCount": d_dl,
                    "dlPenetrationPct": round((d_dl / d_tot * 100.0) if d_tot else 0.0, 2),
                    "eegCount": d_eeg,
                    "eegDlCount": d_eeg_dl,
                    "emotionCount": d_emo,
                    "yoyPct": round(d_yoy, 2) if d_yoy is not None else None,
                }
            )

        # 10 DL categories for this year
        dl_cat_sum_y = sum(int(cobj["byYear"].get(yr, 0)) for cobj in s3["dl_categories"].values())
        prev_dl_total_y = int(s3["dl_by_year"].get(prev_yr, 0)) if prev_yr else 0
        dl_cats_y = []
        for ckey, cobj in s3["dl_categories"].items():
            cnt = int(cobj["byYear"].get(yr, 0))
            share_dl = round((cnt / ydl * 100.0) if ydl else 0.0, 2)
            norm_share = round((cnt / dl_cat_sum_y * 100.0) if dl_cat_sum_y else 0.0, 2)
            if prev_yr:
                prev_cnt = int(cobj["byYear"].get(prev_yr, 0))
                yoy_c = growth_pct(prev_cnt, cnt)
                prev_share = (prev_cnt / prev_dl_total_y * 100.0) if prev_dl_total_y else 0.0
                delta_pp = round(share_dl - prev_share, 2)
            else:
                yoy_c = None
                delta_pp = None
            dl_cats_y.append(
                {
                    "key": ckey,
                    "name": cobj["name"],
                    "en": cobj["en"],
                    "count": cnt,
                    "shareOfDl": share_dl,
                    "normalizedShare": norm_share,
                    "yoyPct": round(yoy_c, 2) if yoy_c is not None else None,
                    "shareDeltaPp": delta_pp,
                }
            )
        dl_cats_y.sort(key=lambda x: x["count"], reverse=True)

        # Helper for paper-level single-year categories
        def agg_year_cats(
            cur_sub: list[dict[str, Any]],
            prev_sub: list[dict[str, Any]],
            cat_defs: list[dict[str, Any]],
            primary_field: str,
            multi_field: str,
        ) -> list[dict[str, Any]]:
            denom = len(cur_sub)
            prev_denom = len(prev_sub)
            out = []
            for cdef in cat_defs:
                ck = cdef["key"]
                p_cnt = sum(1 for p in cur_sub if p[primary_field] == ck)
                m_cnt = sum(1 for p in cur_sub if ck in (p[multi_field] or []))
                p_share = round((p_cnt / denom * 100.0) if denom else 0.0, 2)
                m_share = round((m_cnt / denom * 100.0) if denom else 0.0, 2)
                if prev_yr:
                    prev_p = sum(1 for p in prev_sub if p[primary_field] == ck)
                    prev_m = sum(1 for p in prev_sub if ck in (p[multi_field] or []))
                    yoy_p = growth_pct(prev_p, p_cnt)
                    yoy_m = growth_pct(prev_m, m_cnt)
                    prev_p_share = (prev_p / prev_denom * 100.0) if prev_denom else 0.0
                    delta_pp = round(p_share - prev_p_share, 2)
                else:
                    yoy_p = yoy_m = delta_pp = None
                out.append(
                    {
                        "key": ck,
                        "name": cdef["name"],
                        "en": cdef["en"],
                        "primaryCount": p_cnt,
                        "primaryShare": p_share,
                        "multiCount": m_cnt,
                        "multiShare": m_share,
                        "yoyPct": round(yoy_p, 2) if yoy_p is not None else None,
                        "multiYoyPct": round(yoy_m, 2) if yoy_m is not None else None,
                        "shareDeltaPp": delta_pp,
                    }
                )
            out.sort(key=lambda x: x["primaryCount"], reverse=True)
            return out

        eeg_cats_y = agg_year_cats(y_papers, p_papers, EEG_CATEGORIES, "eegPrimaryCat", "eegCats")
        y_dl_papers = [p for p in y_papers if p["isDl"]]
        p_dl_papers = [p for p in p_papers if p["isDl"]]
        eeg_dl_cats_y = agg_year_cats(
            y_dl_papers, p_dl_papers, EEG_DL_CATEGORIES, "eegDlPrimaryCat", "eegDlCats"
        )
        y_emo_papers = [p for p in y_papers if p["isEmotion"]]
        p_emo_papers = [p for p in p_papers if p["isEmotion"]]
        emo_cats_y = agg_year_cats(
            y_emo_papers, p_emo_papers, EMOTION_SUBCATEGORIES, "emotionPrimaryCat", "emotionCats"
        )

        # Single-year 8x8 co-occurrence
        co_y = []
        for rdef in EEG_DL_CATEGORIES:
            for cdef in EEG_DL_CATEGORIES:
                cnt = sum(
                    1
                    for p in y_dl_papers
                    if rdef["key"] in p["eegDlCats"] and cdef["key"] in p["eegDlCats"]
                )
                co_y.append(
                    {
                        "rowKey": rdef["key"],
                        "rowName": rdef["name"],
                        "colKey": cdef["key"],
                        "colName": cdef["name"],
                        "count": cnt,
                    }
                )

        # Single-year datasets
        ds_y = []
        for ds_name, _ in EMOTION_DATASETS:
            cnt = sum(1 for p in y_emo_papers if ds_name in p["datasets"])
            if cnt > 0:
                ds_y.append(
                    {
                        "dataset": ds_name,
                        "count": cnt,
                        "shareOfEmotionPct": round((cnt / yemo * 100.0) if yemo else 0.0, 2),
                    }
                )
        ds_y.sort(key=lambda x: x["count"], reverse=True)

        # Single-year top venues helper
        def top_v_y(sub: list[dict[str, Any]], denom: int) -> list[dict[str, Any]]:
            by_v: dict[str, dict[str, Any]] = {}
            for p in sub:
                ab = p["venueAbbr"]
                if ab not in by_v:
                    by_v[ab] = {
                        "abbr": ab,
                        "full": p["venueFull"],
                        "domain": p["domain"],
                        "domainShort": p["domainShort"],
                        "type": p["venueType"],
                        "count": 0,
                        "dlCount": 0,
                    }
                by_v[ab]["count"] += 1
                if p["isDl"]:
                    by_v[ab]["dlCount"] += 1
            rows = sorted(by_v.values(), key=lambda x: x["count"], reverse=True)
            for r in rows:
                r["sharePct"] = round((r["count"] / denom * 100.0) if denom else 0.0, 2)
            return rows

        top_papers_y = [
            {
                "id": p["id"],
                "title": p["title"],
                "venueAbbr": p["venueAbbr"],
                "citations": p["citations"],
                "isDl": p["isDl"],
                "isEmotion": p["isEmotion"],
                "eegPrimaryName": p["eegPrimaryName"],
                "eegDlPrimaryName": p["eegDlPrimaryName"],
                "emotionPrimaryName": p["emotionPrimaryName"],
                "doiUrl": p["doiUrl"],
                "openAlexUrl": p["openAlexUrl"],
            }
            for p in sorted(y_papers, key=lambda x: x["citations"], reverse=True)[:5]
        ]

        # Build concise Chinese annual dossier narrative
        top_dl_y = dl_cats_y[0]
        fastest_dl_y = (
            max((c for c in dl_cats_y if c["yoyPct"] is not None), key=lambda x: x["yoyPct"])
            if prev_yr
            else dl_cats_y[0]
        )
        top_eeg_y = eeg_cats_y[0]
        top_edl_y = eeg_dl_cats_y[0]
        top_emo_y = emo_cats_y[0]

        yoy_tag = (
            f"较 {prev_yr} 年 CCF-A {ccfa_yoy:+.1f}%、DL {dl_yoy:+.1f}%、EEG {eeg_yoy:+.1f}%"
            if prev_yr and ccfa_yoy is not None and dl_yoy is not None and eeg_yoy is not None
            else "五年观察起始基准年"
        )
        yr_label = "2026 至今（截至 2026 年 12 月）" if yr == "2026" else f"{yr} 年"
        verdict = (
            f"{yr_label} CCF-A 共收录 {yc:,} 篇，"
            f"DL 渗透率达 {ydl_share:.1f}%（{ydl:,} 篇），"
            f"EEG 脑电论文 {yeeg:,} 篇（DL 采用率 {yeeg_dl_rate:.1f}%），"
            f"其中情绪识别占 EEG 的 {yemo_of_eeg:.1f}%（{yemo:,} 篇）。"
        )
        narrative = {
            "headline": f"{yr_label}特征：{yoy_tag}",
            "verdict": verdict,
            "bullets": [
                {
                    "layer": "ccfa",
                    "label": "CCF-A 大盘",
                    "text": f"期刊 {yj:,} 篇 + 会议 {ycf:,} 篇 = {yc:,} 篇"
                    + (f"（同比 {ccfa_yoy:+.1f}%）" if ccfa_yoy is not None else "（基准年）"),
                },
                {
                    "layer": "dl",
                    "label": "深度学习",
                    "text": f"{ydl:,} 篇（占 CCF-A {ydl_share:.1f}%）；第一大类「{top_dl_y['name']}」{top_dl_y['count']:,} 篇"
                    + (
                        f"，年度增速最快「{fastest_dl_y['name']}」{fastest_dl_y['yoyPct']:+.1f}%"
                        if prev_yr and fastest_dl_y["yoyPct"] is not None
                        else ""
                    ),
                },
                {
                    "layer": "eeg",
                    "label": "EEG 脑电",
                    "text": f"共 {yeeg:,} 篇"
                    + (f"（同比 {eeg_yoy:+.1f}%）" if eeg_yoy is not None else "")
                    + f"；主方向榜首「{top_eeg_y['name']}」{top_eeg_y['primaryCount']} 篇（{top_eeg_y['primaryShare']:.1f}%）",
                },
                {
                    "layer": "eeg-dl",
                    "label": "EEG + DL",
                    "text": f"共 {yeeg_dl:,} 篇（占 EEG {yeeg_dl_rate:.1f}%）；第一主导架构「{top_edl_y['name']}」{top_edl_y['primaryCount']} 篇（{top_edl_y['primaryShare']:.1f}%）",
                },
                {
                    "layer": "emotion",
                    "label": "情绪识别",
                    "text": f"共 {yemo:,} 篇（占 EEG {yemo_of_eeg:.1f}%；情绪+DL {yemo_dl} 篇占 EEG+DL {yemo_of_eeg_dl:.1f}%）；"
                    + f"主子方向「{top_emo_y['name']}」{top_emo_y['primaryCount']} 篇（{top_emo_y['primaryShare']:.1f}%）",
                },
            ],
        }

        return {
            "year": yr,
            "prevYear": prev_yr,
            "isPartial": yr == "2026",
            "summary": {
                "ccfaTotal": yc,
                "journalTotal": yj,
                "confTotal": ycf,
                "dlTotal": ydl,
                "dlShareOfCcfaPct": ydl_share,
                "eegTotal": yeeg,
                "eegShareOfCcfaPct": yeeg_share,
                "eegDlTotal": yeeg_dl,
                "eegDlShareOfEegPct": yeeg_dl_rate,
                "eegDlShareOfDlPct": yeeg_dl_of_dl,
                "emotionTotal": yemo,
                "emotionDlTotal": yemo_dl,
                "emotionShareOfEegPct": yemo_of_eeg,
                "emotionShareOfEegDlPct": yemo_of_eeg_dl,
                "emotionShareOfCcfaPct": yemo_of_ccfa,
                "ccfaYoyPct": ccfa_yoy,
                "dlYoyPct": dl_yoy,
                "dlShareDeltaPp": dl_share_pp,
                "eegYoyPct": eeg_yoy,
                "eegDlYoyPct": eeg_dl_yoy,
                "eegDlRateDeltaPp": eeg_dl_pp,
                "emotionYoyPct": emo_yoy,
                "emotionShareDeltaPp": emo_pp,
            },
            "domains": domains_y,
            "dlCategories": dl_cats_y,
            "eegCategories": eeg_cats_y,
            "eegDlCategories": eeg_dl_cats_y,
            "eegDlCooccurrence": co_y,
            "emotionCategories": emo_cats_y,
            "emotionDatasets": ds_y,
            "topEegVenues": top_v_y(y_papers, yeeg),
            "topEegDlVenues": top_v_y(y_dl_papers, yeeg_dl),
            "topEmotionVenues": top_v_y(y_emo_papers, yemo),
            "topPapers": top_papers_y,
            "narrative": narrative,
        }

    all_years_seq = ["2021", "2022", "2023", "2024", "2025", "2026"]
    by_year_reports = {
        yr: build_annual_report(yr, all_years_seq[idx - 1] if idx > 0 else None)
        for idx, yr in enumerate(all_years_seq)
    }

    # Build Venue Audit Table (95 rows)
    venue_audit = []
    for v in venues:
        sids = v["sourceIds"]
        by_yr = {}
        dl_by_yr = {}
        eeg_by_yr = {}
        emo_by_yr = {}
        for yr in ["2021", "2022", "2023", "2024", "2025", "2026"]:
            by_yr[yr] = sum(int(src_year_counts.get(sid, {}).get(yr, 0)) for sid in sids)
            dl_by_yr[yr] = sum(int(dl_src_by_year.get(yr, {}).get(sid, 0)) for sid in sids)
            eeg_by_yr[yr] = sum(
                1 for p in validated_papers if p["venueAbbr"] == v["abbr"] and str(p["year"]) == yr
            )
            emo_by_yr[yr] = sum(
                1
                for p in validated_papers
                if p["venueAbbr"] == v["abbr"] and p["isEmotion"] and str(p["year"]) == yr
            )

        tot_22_26 = sum(by_yr[y] for y in ["2022", "2023", "2024", "2025", "2026"])
        tot_21_25 = sum(by_yr[y] for y in ["2021", "2022", "2023", "2024", "2025"])
        dl_22_26 = sum(dl_by_yr[y] for y in ["2022", "2023", "2024", "2025", "2026"])
        dl_21_25 = sum(dl_by_yr[y] for y in ["2021", "2022", "2023", "2024", "2025"])

        eeg_22_26 = sum(eeg_by_yr[y] for y in ["2022", "2023", "2024", "2025", "2026"])
        eeg_21_25 = sum(eeg_by_yr[y] for y in ["2021", "2022", "2023", "2024", "2025"])
        emo_22_26 = sum(emo_by_yr[y] for y in ["2022", "2023", "2024", "2025", "2026"])
        emo_21_25 = sum(emo_by_yr[y] for y in ["2021", "2022", "2023", "2024", "2025"])

        note = None
        if v["dblpKey"] == "/conf/pldi":
            note = "含 PACMPL 期刊化会议论文集（POPL/PLDI/OOPSLA 合并源）"
        elif v["dblpKey"] in ("/conf/popl", "/conf/oopsla"):
            note = "近年部分长文同步刊于 PACMPL（已在 PLDI 行去重计入 SE 领域总量）"
        elif v["dblpKey"] == "/conf/icse":
            note = "OpenAlex 将主会 ISSN 0270-5257 归并索引于 S4210203175"

        venue_audit.append(
            {
                "abbr": v["abbr"],
                "full": v["full"],
                "dblpKey": v["dblpKey"],
                "domain": v["domain"],
                "domainShort": v["domainShort"],
                "type": v["type"],
                "resolved": v["resolved"],
                "sourceIds": sids,
                "sourceNames": v["sourceNames"],
                "note": note,
                "byYear": by_yr,
                "dlByYear": dl_by_yr,
                "eegByYear": eeg_by_yr,
                "emotionByYear": emo_by_yr,
                "total2022_2026": tot_22_26,
                "total2021_2025": tot_21_25,
                "dl2022_2026": dl_22_26,
                "dl2021_2025": dl_21_25,
                "eeg2022_2026": eeg_22_26,
                "eeg2021_2025": eeg_21_25,
                "emotion2022_2026": emo_22_26,
                "emotion2021_2025": emo_21_25,
            }
        )

    dataset = {
        "metadata": {
            "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            "catalogSource": "CCFrank4dblp (WenyanLiu/CCFrank4dblp)",
            "catalogEdition": "CCF 2026 第七版 A 类目录",
            "dataSource": "OpenAlex Works & Sources API (https://help.openalex.org/)",
            "totalVenuesInCatalog": len(venues),
            "resolvedVenuesCount": sum(1 for v in venues if v["resolved"]),
            "uniqueSourceIdsCount": len(resolved["unique_source_ids"]),
            "rawEegDownloaded": len(raw_works),
            "validatedEegPapers": len(validated_papers),
            "falsePositivesFiltered": filtered_out,
            "dlTopicsTop": s3["dl_topics"],
            "partialYearNote": "当前时间为 2026 年 12 月，2026 年末部分会议论文集在 OpenAlex 中的索引仍在陆续补全。",
        },
        "windows": {
            "2022-2026": win_22_26,
            "2021-2025": win_21_25,
        },
        "byYear": by_year_reports,
        "venueAudit": venue_audit,
    }

    (OUT_DIR / "ccfa_dataset.json").write_text(
        json.dumps(dataset, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (OUT_DIR / "eeg_papers.json").write_text(
        json.dumps(
            sorted(validated_papers, key=lambda x: (x["citations"], x["year"]), reverse=True),
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print("Successfully built src/data/ccfa_dataset.json & src/data/eeg_papers.json")
    for wkey, w in [("2022-2026", win_22_26), ("2021-2025", win_21_25)]:
        s = w["summary"]
        print(
            f"\n[{wkey}] CCF-A={s['ccfaTotal']:,} | DL={s['dlTotal']:,} ({s['dlShareOfCcfaPct']}%) | "
            f"EEG={s['eegTotal']:,} ({s['eegShareOfCcfaPct']}%) | "
            f"EEG+DL={s['eegDlTotal']:,} ({s['eegDlShareOfEegPct']}% of EEG) | "
            f"Emotion={s['emotionTotal']:,} ({s['emotionShareOfEegPct']}% of EEG, {s['emotionShareOfEegDlPct']}% of EEG+DL)"
        )


if __name__ == "__main__":
    build()
