import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PACKS_DIR = path.join(ROOT, "public", "packs");
const PUBLIC_BASELINE = path.join(ROOT, "public", "catalog", "venue_pools_baseline.json");
const WORKER_BASELINE = path.join(ROOT, "worker", "baseline_data.json");
const BASE_URL = process.env.TOPICWIND_ORIGIN || "https://topicwind.com";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchEdgeLens(paramsObj, attempt = 1) {
  const sp = new URLSearchParams(paramsObj);
  const url = `${BASE_URL}/api/lens?${sp.toString()}`;
  const resp = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if ((resp.status === 429 || resp.status >= 500) && attempt < 4) {
    const waitMs = 2500 * attempt;
    console.warn(`[retry ${attempt}] HTTP ${resp.status} for ${sp.get("pool")} / ${sp.get("q")}, sleeping ${waitMs}ms...`);
    await sleep(waitMs);
    return fetchEdgeLens(paramsObj, attempt + 1);
  }
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`HTTP ${resp.status} on ${url}: ${txt.slice(0, 220)}`);
  }
  return resp.json();
}

const NEW_PACK_SPECS = [
  {
    packId: "math-formal-verification",
    realmId: "math-systems",
    category: "math-systems",
    categoryLabel: "I · 数学与形式",
    poolId: "field-math-formal",
    fallbackPoolId: "field-math-formal",
    pp: "arxiv",
    title: "Lean 4 形式化验证与自动定理证明",
    subtitle: "交互式定理证明、神经符号推理与高维代数几何形式化边界（长半衰期 11.0y）",
    highlightTag: "长半衰期前沿 (11.0y)",
    topicQuery: '"formal verification" OR "Lean 4" OR "theorem proving" OR "proof assistant"',
    topicLabel: "Formal Verification & Lean 4",
    excludeTerms: [],
    convergenceTags: ["ai4science"],
  },
  {
    packId: "math-optimal-transport",
    realmId: "math-systems",
    category: "math-systems",
    categoryLabel: "I · 数学与形式",
    poolId: "math-stats-flagship",
    fallbackPoolId: "field-math-formal",
    pp: "arxiv",
    title: "随机最优传输与 Wasserstein 统计理论",
    subtitle: "薛定谔桥、流匹配理论基础、极小极大速率与高维测度传输",
    highlightTag: "数理统计基石",
    topicQuery: '"optimal transport" OR "Wasserstein" OR "Schrodinger bridge"',
    topicLabel: "Optimal Transport & Wasserstein",
    excludeTerms: [],
    convergenceTags: ["ai4science"],
  },
  {
    packId: "phys-altermagnetism",
    realmId: "phys-earth",
    category: "phys-earth",
    categoryLabel: "III · 物理化学地球",
    poolId: "field-phys-math",
    fallbackPoolId: "field-phys-math",
    pp: "arxiv",
    title: "交错磁性、莫尔平带与拓扑量子物态",
    subtitle: "零净磁化自旋劈裂、转角双层异质结与分数量子反常霍尔相变",
    highlightTag: "凝聚态物理破圈",
    topicQuery: '"altermagnetism" OR "altermagnet" OR "moire superconductor" OR "fractional Chern"',
    topicLabel: "Altermagnetism & Moire Quantum",
    excludeTerms: [],
    convergenceTags: ["quantum-matter"],
  },
  {
    packId: "earth-climate-tipping",
    realmId: "phys-earth",
    category: "phys-earth",
    categoryLabel: "III · 物理化学地球",
    poolId: "earth-climate-flagship",
    fallbackPoolId: "field-earth-climate",
    pp: "arxiv",
    title: "地球气候临界点与直接大气碳捕集",
    subtitle: "AMOC 经向翻转环流预警、极端复合热浪、冰盖反馈与亿吨级固碳除去",
    highlightTag: "行星尺度风险观测",
    topicQuery: '"tipping point" OR "extreme heat" OR "AMOC" OR "direct air capture"',
    topicLabel: "Climate Tipping Points & DAC",
    excludeTerms: [],
    convergenceTags: ["climate-carbon"],
  },
  {
    packId: "eng-chiplet-3dic",
    realmId: "eng-mat-energy",
    category: "eng-mat-energy",
    categoryLabel: "IV · 工程材料能源",
    poolId: "eng-mfg-ic-flagship",
    fallbackPoolId: "field-eng-traditional",
    pp: "arxiv",
    title: "先进芯粒集成与 CFET 半导体器件",
    subtitle: "UCIe 芯粒高速互连、混合铜键合封装、背面供电与纳米片 CFET 架构",
    highlightTag: "后摩尔时代封装",
    topicQuery: '"chiplet" OR "heterogeneous integration" OR "3D IC" OR "CFET"',
    topicLabel: "Chiplet & CFET Semiconductors",
    excludeTerms: [],
    convergenceTags: ["physical-ai"],
  },
  {
    packId: "life-gene-editing",
    realmId: "life-agri",
    category: "life-agri",
    categoryLabel: "V · 生命农林生态",
    poolId: "cns-flagship",
    fallbackPoolId: "cns-flagship",
    pp: "biorxiv",
    title: "CRISPR 精准先导编辑与表观遗传调控",
    subtitle: "可编程桥连重组酶、无痕大片段基因插入与体内 LNP 精准递送",
    highlightTag: "可编程生命工程",
    topicQuery: '"CRISPR" OR "prime editing" OR "base editing" OR "epigenome editing"',
    topicLabel: "CRISPR & Prime Editing",
    excludeTerms: [],
    convergenceTags: ["synbio-longevity"],
  },
  {
    packId: "agri-crop-resilience",
    realmId: "life-agri",
    category: "life-agri",
    categoryLabel: "V · 生命农林生态",
    poolId: "agri-eco-flagship",
    fallbackPoolId: "field-agri-ecology",
    pp: "biorxiv",
    title: "耐旱韧性作物育种与土壤微生态",
    subtitle: "泛基因组抗逆性状设计、生物固氮共生与再生农业土壤碳微生态",
    highlightTag: "全球粮食韧性底座",
    topicQuery: '"drought tolerance" OR "crop resilience" OR "soil microbiome"',
    topicLabel: "Crop Resilience & Microbiome",
    excludeTerms: [],
    convergenceTags: ["climate-carbon"],
  },
  {
    packId: "med-cell-therapy",
    realmId: "med-neuro",
    category: "med-neuro",
    categoryLabel: "VI · 医药与神经",
    poolId: "biomed-neuro",
    fallbackPoolId: "field-med-life",
    pp: "medrxiv",
    title: "CAR-T 细胞免疫疗法、ADC 与肿瘤疫苗",
    subtitle: "体内原位 CAR 工程对抗自免疾病、新一代抗体偶联药物与个体化 mRNA",
    highlightTag: "临床肿瘤与免疫前沿",
    topicQuery: '"CAR-T" OR "antibody-drug conjugate" OR "mRNA cancer vaccine"',
    topicLabel: "CAR-T, ADCs & Cancer Vaccines",
    excludeTerms: [],
    convergenceTags: ["synbio-longevity"],
  },
  {
    packId: "law-ai-governance",
    realmId: "econ-soc-law",
    category: "econ-soc-law",
    categoryLabel: "VII · 经济法政社管",
    poolId: "law-policy-flagship",
    fallbackPoolId: "field-econ-soc-hum",
    pp: "ssrn",
    title: "人工智能监管、算法问责与平台反垄断",
    subtitle: "EU AI Act 算力阈值治理、训练数据版权合理使用诉讼与开源模型责任界定（8.8y）",
    highlightTag: "长半衰期法政治理 (8.8y)",
    topicQuery: '"artificial intelligence" OR "algorithmic accountability" OR "antitrust" OR "AI regulation"',
    topicLabel: "AI Governance & Antitrust",
    excludeTerms: [],
    convergenceTags: ["compsoc-governance"],
  },
  {
    packId: "econ-causal-policy",
    realmId: "econ-soc-law",
    category: "econ-soc-law",
    categoryLabel: "VII · 经济法政社管",
    poolId: "econ-mgmt-soc",
    fallbackPoolId: "field-econ-soc-hum",
    pp: "ssrn",
    title: "现代双重差分与机器学习因果推断",
    subtitle: "交错处理异质性估计量、合成双重差分 (SDID) 与双机器学习政策评估",
    highlightTag: "计量经济学新标准",
    topicQuery: '"difference-in-differences" OR "synthetic control" OR "causal inference"',
    topicLabel: "Modern DiD & Causal ML",
    excludeTerms: [],
    convergenceTags: ["compsoc-governance"],
  },
  {
    packId: "hum-digital-heritage",
    realmId: "humanities-arts",
    category: "humanities-arts",
    categoryLabel: "VIII · 文史哲艺术",
    poolId: "humanities-arts-flagship",
    fallbackPoolId: "field-humanities-arts",
    pp: "ssrn",
    title: "数字人文计算、文本远读与文化遗产",
    subtitle: "跨世纪文学计量风格学、古籍多模态识别抢救与计算文化演化分析（13.5y）",
    highlightTag: "长半衰期人文基石 (13.5y)",
    topicQuery: '"digital humanities" OR "cultural heritage" OR "computational" OR "archive"',
    topicLabel: "Digital Humanities & Heritage",
    excludeTerms: [],
    convergenceTags: ["compsoc-governance"],
  },
  {
    packId: "hum-archaeogenetics",
    realmId: "humanities-arts",
    category: "humanities-arts",
    categoryLabel: "VIII · 文史哲艺术",
    poolId: "field-humanities-arts",
    fallbackPoolId: "field-humanities-arts",
    pp: "biorxiv",
    title: "古基因组考古与全球环境史料重构",
    subtitle: "古 DNA 人类迁徙图谱与古代气候变迁文献档案的跨界实证整合",
    highlightTag: "史学与生科跨界融合",
    topicQuery: '"ancient DNA" OR "archaeogenetics" OR "environmental history" OR "archaeology"',
    topicLabel: "Archaeogenetics & Env History",
    excludeTerms: [],
    convergenceTags: ["compsoc-governance"],
  },
];

const EXISTING_NON_CS_REFRESH = [
  { packId: "bci-neural-decoding", pp: "medrxiv" },
  { packId: "spatial-single-cell", pp: "biorxiv" },
  { packId: "med-foundation-imaging", pp: "medrxiv" },
  { packId: "ai4science-protein", pp: "biorxiv" },
  { packId: "perovskite-solid-battery", pp: "chemrxiv" },
  { packId: "genai-econ-labor", pp: "ssrn" },
  { packId: "misinfo-social-behavior", pp: "ssrn" },
];

async function main() {
  const pubBase = JSON.parse(fs.readFileSync(PUBLIC_BASELINE, "utf8"));
  const wrkBase = JSON.parse(fs.readFileSync(WORKER_BASELINE, "utf8"));
  const indexCards = JSON.parse(
    fs.readFileSync(path.join(PACKS_DIR, "index.json"), "utf8")
  );
  const indexMap = new Map(indexCards.map((c) => [c.packId, c]));

  const capturedPoolTotals = {};
  const capturedPreprintTotals = {};

  function recordDenoms(report, ppId) {
    const pid = report.poolMeta?.id;
    const poolByY = report.funnel?.[0]?.byYearCount;
    if (pid && poolByY && Object.keys(poolByY).length > 0) {
      const hasData = Object.values(poolByY).some((v) => v > 0);
      if (hasData) capturedPoolTotals[pid] = poolByY;
    }
    const ll = report.preprintLeadLag;
    if (ll?.enabled && ppId) {
      const estTotals = {};
      for (const y of Object.keys(ll.arxivByYearCount || {})) {
        const cnt = ll.arxivByYearCount[y] || 0;
        const pct = ll.arxivShareOfPreprintPctByYear?.[y] || 0;
        if (cnt > 25 && pct > 0.001) {
          estTotals[y] = Math.round((cnt / pct) * 100);
        }
      }
      if (Object.keys(estTotals).length >= 4) {
        capturedPreprintTotals[ppId] = {
          ...(capturedPreprintTotals[ppId] || {}),
          ...estTotals,
        };
      }
    }
  }

  // 1. Hydrate all 12 new balanced realm packs
  for (const spec of NEW_PACK_SPECS) {
    let activePool = spec.poolId;
    let rep;
    try {
      rep = await fetchEdgeLens({
        pool: activePool,
        q: spec.topicQuery,
        arxiv: "1",
        pp: spec.pp,
        w: "2022-2026",
        label: spec.topicLabel,
      });
      recordDenoms(rep, spec.pp);
      const hits = rep.funnel?.[1]?.totalCountByWindow?.["2022-2026"] || 0;
      if (hits < 12 && spec.fallbackPoolId !== activePool) {
        console.log(
          `[fallback] ${spec.packId}: pool ${activePool} yielded only ${hits} hits, switching to ${spec.fallbackPoolId}`
        );
        await sleep(1200);
        activePool = spec.fallbackPoolId;
        rep = await fetchEdgeLens({
          pool: activePool,
          q: spec.topicQuery,
          arxiv: "1",
          pp: spec.pp,
          w: "2022-2026",
          label: spec.topicLabel,
        });
        recordDenoms(rep, spec.pp);
      }
    } catch (err) {
      console.error(`[error] ${spec.packId}:`, err.message);
      await sleep(1500);
      continue;
    }

    rep.mode = "static_pack";
    rep.query.packId = spec.packId;
    rep.query.poolId = activePool;
    rep.query.preprintServer = spec.pp;
    fs.writeFileSync(
      path.join(PACKS_DIR, `${spec.packId}.json`),
      JSON.stringify(rep),
      "utf8"
    );

    const l1 = rep.funnel[1];
    const cardObj = {
      packId: spec.packId,
      category: spec.category,
      categoryLabel: spec.categoryLabel,
      realmId: spec.realmId,
      convergenceTags: spec.convergenceTags,
      preprintServer: spec.pp,
      poolId: activePool,
      poolShortName: rep.poolMeta.shortName,
      title: spec.title,
      subtitle: spec.subtitle,
      topicQuery: spec.topicQuery,
      excludeTerms: spec.excludeTerms,
      overlayMethodId: undefined,
      includeArxiv: true,
      totalHitsRecent: l1.totalCountByWindow["2022-2026"] || 0,
      sharePctRecent: l1.shareOfPoolPctByWindow["2022-2026"] || 0,
      cagrFullYearsPct: l1.cagrFullYearsPctByWindow["2022-2026"] ?? 0,
      yoyLatestFullPct: l1.yoyLatestFullPct ?? 0,
      quadrantBadge:
        rep.quadrantTopics?.[0]?.quadrant ||
        (l1.yoyLatestFullPct >= 20 ? "breakout" : "mainstream"),
      sparkline: ["2021", "2022", "2023", "2024", "2025", "2026"].map(
        (y) => l1.byYearCount[y] || 0
      ),
      highlightTag: spec.highlightTag,
      hasLegacyEegDeepDive: false,
      classifiedDomain: rep.domainClassification?.primaryDomain,
      domainConfidence: rep.domainClassification?.confidence,
      impactSummary: rep.impactSummary,
    };
    indexMap.set(spec.packId, cardObj);
    console.log(
      `[ok] ${spec.packId} (${activePool}, pp=${spec.pp}) -> ${cardObj.totalHitsRecent} hits, score=${rep.impactSummary?.compositeScore}`
    );
    await sleep(1400);
  }

  // 2. Refresh preprintLeadLag on existing non-CS packs using real non-arXiv routing
  for (const item of EXISTING_NON_CS_REFRESH) {
    const filePath = path.join(PACKS_DIR, `${item.packId}.json`);
    if (!fs.existsSync(filePath)) continue;
    const existing = JSON.parse(fs.readFileSync(filePath, "utf8"));
    try {
      const live = await fetchEdgeLens({
        pool: existing.query.poolId,
        q: existing.query.topicQuery,
        ex: (existing.query.excludeTerms || []).join(","),
        arxiv: "1",
        pp: item.pp,
        w: "2022-2026",
        label: existing.query.topicLabel || "",
      });
      recordDenoms(live, item.pp);
      if (live.preprintLeadLag) {
        existing.preprintLeadLag = live.preprintLeadLag;
      }
      if (live.impactSummary) {
        existing.impactSummary = live.impactSummary;
      }
      if (live.domainClassification) {
        existing.domainClassification = live.domainClassification;
      }
      existing.query.preprintServer = item.pp;
      fs.writeFileSync(filePath, JSON.stringify(existing), "utf8");

      const prevCard = indexMap.get(item.packId);
      if (prevCard) {
        prevCard.preprintServer = item.pp;
        prevCard.classifiedDomain = live.domainClassification?.primaryDomain || prevCard.classifiedDomain;
        prevCard.impactSummary = live.impactSummary || prevCard.impactSummary;
      }
      console.log(
        `[refresh-pp] ${item.packId} -> ${item.pp} (PSR=${live.preprintLeadLag?.preprintSurgeRatio})`
      );
    } catch (err) {
      console.warn(`[warn refresh] ${item.packId}:`, err.message);
    }
    await sleep(1400);
  }

  // 3. Probe PsyArXiv yearly denominator baseline once cleanly
  try {
    const psyLive = await fetchEdgeLens({
      pool: "field-neuro-psych",
      q: "psychology OR cognitive OR clinical",
      arxiv: "1",
      pp: "psyarxiv",
      w: "2022-2026",
    });
    recordDenoms(psyLive, "psyarxiv");
    console.log("[ok] captured field-neuro-psych & psyarxiv denominators");
  } catch (err) {
    console.warn("[warn psyarxiv]", err.message);
  }

  // 4. Sync captured real pool totals & preprint server totals into both baseline catalogs
  for (const base of [pubBase, wrkBase]) {
    for (const p of base.pools || []) {
      if (capturedPoolTotals[p.id]) {
        p.totalByYear = {
          ...p.totalByYear,
          ...capturedPoolTotals[p.id],
        };
      }
    }
    base.preprintYearCountsByServer = {
      ...(base.preprintYearCountsByServer || {}),
      ...capturedPreprintTotals,
    };
  }

  fs.writeFileSync(PUBLIC_BASELINE, JSON.stringify(pubBase, null, 2) + "\n", "utf8");
  fs.writeFileSync(WORKER_BASELINE, JSON.stringify(wrkBase, null, 2) + "\n", "utf8");
  fs.writeFileSync(
    path.join(PACKS_DIR, "index.json"),
    JSON.stringify(Array.from(indexMap.values()), null, 2) + "\n",
    "utf8"
  );
  console.log(
    `Hydration finished! Total packs in index.json: ${indexMap.size}. Captured pool denoms: ${Object.keys(capturedPoolTotals).join(", ")}.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
