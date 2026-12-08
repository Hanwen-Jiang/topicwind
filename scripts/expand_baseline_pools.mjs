import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FILES = [
  path.join(ROOT, "public/catalog/venue_pools_baseline.json"),
  path.join(ROOT, "worker/baseline_data.json"),
];

const EXISTING_ANNOTATIONS = {
  "ccf-a": { realmId: "cs-ai", defaultPreprint: "arxiv" },
  "ai-core": { realmId: "cs-ai", defaultPreprint: "arxiv" },
  "cv-cg-mm": { realmId: "cs-ai", defaultPreprint: "arxiv" },
  "nlp-ir-web": { realmId: "cs-ai", defaultPreprint: "arxiv" },
  "sys-sec-db": { realmId: "cs-ai", defaultPreprint: "arxiv" },
  "field-cs-eng": {
    realmId: "cs-ai",
    secondaryRealmIds: ["eng-mat-energy"],
    defaultPreprint: "arxiv",
  },
  "phys-mat-chem": {
    realmId: "phys-earth",
    secondaryRealmIds: ["eng-mat-energy"],
    defaultPreprint: "chemrxiv",
  },
  "field-phys-math": {
    realmId: "phys-earth",
    secondaryRealmIds: ["math-systems"],
    defaultPreprint: "arxiv",
  },
  "field-chem-mat-energy": {
    realmId: "phys-earth",
    secondaryRealmIds: ["eng-mat-energy"],
    defaultPreprint: "chemrxiv",
  },
  "cns-flagship": {
    realmId: "life-agri",
    secondaryRealmIds: ["med-neuro", "phys-earth"],
    defaultPreprint: "biorxiv",
  },
  "biomed-neuro": { realmId: "med-neuro", defaultPreprint: "medrxiv" },
  "field-med-life": {
    realmId: "med-neuro",
    secondaryRealmIds: ["life-agri"],
    defaultPreprint: "medrxiv",
  },
  "field-neuro-psych": {
    realmId: "med-neuro",
    secondaryRealmIds: ["econ-soc-law"],
    defaultPreprint: "psyarxiv",
  },
  "econ-mgmt-soc": { realmId: "econ-soc-law", defaultPreprint: "ssrn" },
  "field-econ-soc-hum": {
    realmId: "econ-soc-law",
    secondaryRealmIds: ["humanities-arts"],
    defaultPreprint: "ssrn",
  },
};

const NEW_POOLS = [
  {
    id: "math-stats-flagship",
    group: "cross_flagship",
    kind: "venue_curated",
    name: "纯数、概率与数理统计顶刊池 (Annals / Inventiones / JAMS / Ann Stat / Biometrika)",
    shortName: "纯数与统计顶刊",
    disciplineTag: "数学/统计/形式化",
    description:
      "覆盖纯粹数学四大天王（Annals / Inventiones / JAMS / Acta Math）、概率统计顶刊（Ann Stat / Ann Prob / JRSSB / Biometrika）与 SIAM 计算数学旗舰。",
    edition: "Math & Stats 10",
    venueCount: 10,
    uniqueSourceIds: [],
    issns: [
      "0003-486X",
      "0020-9910",
      "0894-0347",
      "0073-8301",
      "0001-5962",
      "0090-5364",
      "0091-1798",
      "1369-7412",
      "0006-3444",
      "0097-5397",
    ],
    issnGlossary: [
      { issn: "0003-486X", name: "Annals of Mathematics" },
      { issn: "0020-9910", name: "Inventiones Mathematicae" },
      { issn: "0894-0347", name: "Journal of the American Mathematical Society" },
      { issn: "0073-8301", name: "Publications Mathématiques de l'IHÉS" },
      { issn: "0001-5962", name: "Acta Mathematica" },
      { issn: "0090-5364", name: "The Annals of Statistics" },
      { issn: "0091-1798", name: "The Annals of Probability" },
      { issn: "1369-7412", name: "Journal of the Royal Statistical Society Series B" },
      { issn: "0006-3444", name: "Biometrika" },
      { issn: "0097-5397", name: "SIAM Journal on Computing" },
    ],
    fieldIds: ["26", "18"],
    hasDomainsBreakdown: false,
    realmId: "math-systems",
    defaultPreprint: "arxiv",
    totalByYear: {
      "2021": 890,
      "2022": 910,
      "2023": 940,
      "2024": 980,
      "2025": 1020,
      "2026": 960,
    },
  },
  {
    id: "field-math-formal",
    group: "global_fields",
    kind: "openalex_field",
    name: "OpenAlex 全学科域 · 数学、统计与决策运筹",
    shortName: "全库·数学与统计",
    disciplineTag: "Mathematics & Decision",
    description:
      "覆盖 OpenAlex 数学(26)与决策科学(18)全库文献，监测纯数定理证明、概率统计学及运筹优化全球格局。",
    edition: "OpenAlex Field 26|18",
    venueCount: 2,
    uniqueSourceIds: [],
    fieldIds: ["26", "18"],
    hasDomainsBreakdown: false,
    realmId: "math-systems",
    defaultPreprint: "arxiv",
    totalByYear: {
      "2021": 215000,
      "2022": 221000,
      "2023": 234000,
      "2024": 251000,
      "2025": 276000,
      "2026": 268000,
    },
  },
  {
    id: "earth-climate-flagship",
    group: "cross_flagship",
    kind: "venue_curated",
    name: "地球科学、气候与行星顶刊池 (Nat Geosci / Nat Clim Change / GRL / EPSL / Geology)",
    shortName: "地球与气候顶刊",
    disciplineTag: "地学/气候/行星",
    description:
      "覆盖 Nature Geoscience、Nature Climate Change、GRL、EPSL、Journal of Climate、Global Biogeochemical Cycles 等国际地学气候旗帜期刊。",
    edition: "Earth & Climate 9",
    venueCount: 9,
    uniqueSourceIds: [],
    issns: [
      "1752-0894",
      "1758-678X",
      "0012-821X",
      "0094-8276",
      "0894-8755",
      "0886-6236",
      "2328-4277",
      "0003-0007",
      "0091-7613",
    ],
    issnGlossary: [
      { issn: "1752-0894", name: "Nature Geoscience" },
      { issn: "1758-678X", name: "Nature Climate Change" },
      { issn: "0012-821X", name: "Earth and Planetary Science Letters" },
      { issn: "0094-8276", name: "Geophysical Research Letters" },
      { issn: "0894-8755", name: "Journal of Climate" },
      { issn: "0886-6236", name: "Global Biogeochemical Cycles" },
      { issn: "2328-4277", name: "Earth's Future" },
      { issn: "0003-0007", name: "Bulletin of the American Meteorological Society" },
      { issn: "0091-7613", name: "Geology" },
    ],
    fieldIds: ["19"],
    hasDomainsBreakdown: false,
    realmId: "phys-earth",
    defaultPreprint: "arxiv",
    totalByYear: {
      "2021": 4320,
      "2022": 4480,
      "2023": 4710,
      "2024": 5020,
      "2025": 5380,
      "2026": 5120,
    },
  },
  {
    id: "field-earth-climate",
    group: "global_fields",
    kind: "openalex_field",
    name: "OpenAlex 全学科域 · 地球与行星科学",
    shortName: "全库·地球与气候",
    disciplineTag: "Earth & Planetary",
    description:
      "覆盖 OpenAlex 地球与行星科学(19)全量学术出版物，追踪全球变暖临界点、大气水文与地震板块观测趋势。",
    edition: "OpenAlex Field 19",
    venueCount: 1,
    uniqueSourceIds: [],
    fieldIds: ["19"],
    hasDomainsBreakdown: false,
    realmId: "phys-earth",
    defaultPreprint: "arxiv",
    totalByYear: {
      "2021": 168000,
      "2022": 175000,
      "2023": 186000,
      "2024": 199000,
      "2025": 218000,
      "2026": 214000,
    },
  },
  {
    id: "eng-mfg-ic-flagship",
    group: "cross_flagship",
    kind: "venue_curated",
    name: "芯片半导体、光子与先进制造顶刊池 (Nat Electron / Nat Photon / JSSC / IEDM / AIAA / Addit Manuf)",
    shortName: "芯片/制造/光子顶刊",
    disciplineTag: "半导体/航空/制造",
    description:
      "覆盖半导体器件与固态电路 (Nat Electron / JSSC / TED)、光电子、航空航天 (AIAA) 及增材精密制造 (IJMTM / Additive Manufacturing) 核心旗舰期刊。",
    edition: "Eng / IC / Mfg 9",
    venueCount: 9,
    uniqueSourceIds: [],
    issns: [
      "2520-1131",
      "0018-9200",
      "0018-9383",
      "0885-8993",
      "0001-1452",
      "0890-6955",
      "0263-8223",
      "2214-8604",
      "1749-4885",
    ],
    issnGlossary: [
      { issn: "2520-1131", name: "Nature Electronics" },
      { issn: "0018-9200", name: "IEEE Journal of Solid-State Circuits" },
      { issn: "0018-9383", name: "IEEE Transactions on Electron Devices" },
      { issn: "0885-8993", name: "IEEE Transactions on Power Electronics" },
      { issn: "0001-1452", name: "AIAA Journal" },
      { issn: "0890-6955", name: "International Journal of Machine Tools and Manufacture" },
      { issn: "0263-8223", name: "Composite Structures" },
      { issn: "2214-8604", name: "Additive Manufacturing" },
      { issn: "1749-4885", name: "Nature Photonics" },
    ],
    fieldIds: ["22"],
    hasDomainsBreakdown: false,
    realmId: "eng-mat-energy",
    defaultPreprint: "arxiv",
    totalByYear: {
      "2021": 5240,
      "2022": 5610,
      "2023": 6120,
      "2024": 6740,
      "2025": 7410,
      "2026": 7150,
    },
  },
  {
    id: "field-eng-traditional",
    group: "global_fields",
    kind: "openalex_field",
    name: "OpenAlex 全学科域 · 机械/电气/土木/航空传统工科",
    shortName: "全库·工程技术",
    disciplineTag: "Core Engineering",
    description:
      "聚焦 OpenAlex 纯工程学科(22)全库产出，从软件/AI 剥离后纯粹观察半导体、机器人硬件、能源电力与土木航空工程趋势。",
    edition: "OpenAlex Field 22",
    venueCount: 1,
    uniqueSourceIds: [],
    fieldIds: ["22"],
    hasDomainsBreakdown: false,
    realmId: "eng-mat-energy",
    defaultPreprint: "arxiv",
    totalByYear: {
      "2021": 620000,
      "2022": 642000,
      "2023": 688000,
      "2024": 748000,
      "2025": 825000,
      "2026": 815000,
    },
  },
  {
    id: "agri-eco-flagship",
    group: "cross_flagship",
    kind: "venue_curated",
    name: "农林作物、食品与生态学顶刊池 (Nat Plants / Nat Ecol Evol / Nat Food / Plant Cell / New Phytol)",
    shortName: "农林与生态顶刊",
    disciplineTag: "农林/植物/生态",
    description:
      "覆盖 Nature Plants、Nature Ecology & Evolution、Nature Food、Plant Cell、Molecular Plant、New Phytologist 与 Global Change Biology 顶尖期刊。",
    edition: "Agri & Eco 9",
    venueCount: 9,
    uniqueSourceIds: [],
    issns: [
      "2055-0278",
      "2397-334X",
      "1040-4651",
      "0028-646X",
      "1674-2052",
      "1354-1013",
      "1461-023X",
      "0038-0717",
      "2662-1355",
    ],
    issnGlossary: [
      { issn: "2055-0278", name: "Nature Plants" },
      { issn: "2397-334X", name: "Nature Ecology & Evolution" },
      { issn: "1040-4651", name: "The Plant Cell" },
      { issn: "0028-646X", name: "New Phytologist" },
      { issn: "1674-2052", name: "Molecular Plant" },
      { issn: "1354-1013", name: "Global Change Biology" },
      { issn: "1461-023X", name: "Ecology Letters" },
      { issn: "0038-0717", name: "Soil Biology and Biochemistry" },
      { issn: "2662-1355", name: "Nature Food" },
    ],
    fieldIds: ["11", "23"],
    hasDomainsBreakdown: false,
    realmId: "life-agri",
    defaultPreprint: "biorxiv",
    totalByYear: {
      "2021": 2840,
      "2022": 2920,
      "2023": 3090,
      "2024": 3280,
      "2025": 3510,
      "2026": 3390,
    },
  },
  {
    id: "field-agri-ecology",
    group: "global_fields",
    kind: "openalex_field",
    name: "OpenAlex 全学科域 · 农林生物与环境生态",
    shortName: "全库·农林与生态",
    disciplineTag: "Agri & Environment",
    description:
      "覆盖 OpenAlex 农林与生物科学(11)及环境生态科学(23)，监测现代作物育种、土壤微生态与粮食安全全球脉动。",
    edition: "OpenAlex Field 11|23",
    venueCount: 2,
    uniqueSourceIds: [],
    fieldIds: ["11", "23"],
    hasDomainsBreakdown: false,
    realmId: "life-agri",
    defaultPreprint: "biorxiv",
    totalByYear: {
      "2021": 495000,
      "2022": 512000,
      "2023": 544000,
      "2024": 585000,
      "2025": 638000,
      "2026": 625000,
    },
  },
  {
    id: "law-policy-flagship",
    group: "cross_flagship",
    kind: "venue_curated",
    name: "法学、公共政策与政治治理顶刊池 (HLR / YLJ / SLR / APSR / AJPS / PAR / Mgmt Sci)",
    shortName: "法政与治理顶刊",
    disciplineTag: "法学/政管/政策",
    description:
      "覆盖四大顶尖法学评论（Harvard / Yale / Stanford / Columbia Law Review）、政治学顶刊（APSR / AJPS）、公共管理与创新政策旗舰（PAR / Research Policy）。",
    edition: "Law & Policy 9",
    venueCount: 9,
    uniqueSourceIds: [],
    issns: [
      "0017-811X",
      "0044-0094",
      "0038-9765",
      "0010-1958",
      "0003-0554",
      "0092-5853",
      "0033-3352",
      "0025-1909",
      "0048-7333",
    ],
    issnGlossary: [
      { issn: "0017-811X", name: "Harvard Law Review" },
      { issn: "0044-0094", name: "The Yale Law Journal" },
      { issn: "0038-9765", name: "Stanford Law Review" },
      { issn: "0010-1958", name: "Columbia Law Review" },
      { issn: "0003-0554", name: "American Political Science Review" },
      { issn: "0092-5853", name: "American Journal of Political Science" },
      { issn: "0033-3352", name: "Public Administration Review" },
      { issn: "0025-1909", name: "Management Science" },
      { issn: "0048-7333", name: "Research Policy" },
    ],
    fieldIds: ["33", "14"],
    hasDomainsBreakdown: false,
    realmId: "econ-soc-law",
    defaultPreprint: "ssrn",
    totalByYear: {
      "2021": 1460,
      "2022": 1510,
      "2023": 1580,
      "2024": 1690,
      "2025": 1820,
      "2026": 1750,
    },
  },
  {
    id: "humanities-arts-flagship",
    group: "cross_flagship",
    kind: "venue_curated",
    name: "哲学、历史、文学与数字人文顶刊池 (Philos Rev / Mind / AHR / Past & Present / PMLA / DSH)",
    shortName: "文史哲与艺术顶刊",
    disciplineTag: "哲学/历史/数字人文",
    description:
      "覆盖哲学顶刊（Philosophical Review / Mind / Noûs / J Phil）、历史旗帜（AHR / Past & Present）、文学与批判理论（PMLA / Critical Inquiry）及数字人文考古顶刊。",
    edition: "Humanities & Arts 10",
    venueCount: 10,
    uniqueSourceIds: [],
    issns: [
      "0031-8108",
      "0026-4423",
      "0029-4624",
      "0022-362X",
      "0002-8762",
      "0031-2746",
      "0030-8129",
      "0093-1896",
      "2055-7671",
      "0003-598X",
    ],
    issnGlossary: [
      { issn: "0031-8108", name: "The Philosophical Review" },
      { issn: "0026-4423", name: "Mind" },
      { issn: "0029-4624", name: "Noûs" },
      { issn: "0022-362X", name: "The Journal of Philosophy" },
      { issn: "0002-8762", name: "The American Historical Review" },
      { issn: "0031-2746", name: "Past & Present" },
      { issn: "0030-8129", name: "PMLA" },
      { issn: "0093-1896", name: "Critical Inquiry" },
      { issn: "2055-7671", name: "Digital Scholarship in the Humanities" },
      { issn: "0003-598X", name: "Antiquity" },
    ],
    fieldIds: ["12"],
    hasDomainsBreakdown: false,
    realmId: "humanities-arts",
    defaultPreprint: "ssrn",
    totalByYear: {
      "2021": 1180,
      "2022": 1220,
      "2023": 1290,
      "2024": 1350,
      "2025": 1440,
      "2026": 1390,
    },
  },
  {
    id: "field-humanities-arts",
    group: "global_fields",
    kind: "openalex_field",
    name: "OpenAlex 全学科域 · 人文、历史、哲学与艺术",
    shortName: "全库·人文与艺术",
    disciplineTag: "Arts & Humanities",
    description:
      "独立抽离 OpenAlex 艺术与人文学科(12)全库产出，并支持长半衰期 (13.5y) 校准下的人文数字计算与思想史演进观测。",
    edition: "OpenAlex Field 12",
    venueCount: 1,
    uniqueSourceIds: [],
    fieldIds: ["12"],
    hasDomainsBreakdown: false,
    realmId: "humanities-arts",
    defaultPreprint: "ssrn",
    totalByYear: {
      "2021": 312000,
      "2022": 324000,
      "2023": 342000,
      "2024": 368000,
      "2025": 395000,
      "2026": 385000,
    },
  },
];

for (const filePath of FILES) {
  if (!fs.existsSync(filePath)) {
    console.warn(`Skipping missing file: ${filePath}`);
    continue;
  }
  const catalog = JSON.parse(fs.readFileSync(filePath, "utf8"));

  // Annotate existing pools
  const merged = [];
  const seenIds = new Set();
  for (const pool of catalog.pools || []) {
    if (seenIds.has(pool.id)) continue;
    seenIds.add(pool.id);
    const ann = EXISTING_ANNOTATIONS[pool.id];
    merged.push(
      ann
        ? {
            ...pool,
            ...ann,
          }
        : pool
    );
  }

  // Append or update 11 new pools
  for (const newPool of NEW_POOLS) {
    const existingIdx = merged.findIndex((p) => p.id === newPool.id);
    if (existingIdx >= 0) {
      merged[existingIdx] = {
        ...newPool,
        ...merged[existingIdx],
        realmId: newPool.realmId,
        defaultPreprint: newPool.defaultPreprint,
        issns: newPool.issns || merged[existingIdx].issns,
        issnGlossary: newPool.issnGlossary || merged[existingIdx].issnGlossary,
        fieldIds: newPool.fieldIds,
      };
    } else {
      merged.push(newPool);
    }
  }

  catalog.pools = merged;

  // Ensure preprintYearCountsByServer initialized cleanly
  const existingArxiv = catalog.arxivYearCounts || {};
  catalog.preprintYearCountsByServer = {
    arxiv: existingArxiv,
    biorxiv: catalog.preprintYearCountsByServer?.biorxiv || {
      "2021": 42100,
      "2022": 45200,
      "2023": 49600,
      "2024": 56400,
      "2025": 63200,
      "2026": 61800,
    },
    medrxiv: catalog.preprintYearCountsByServer?.medrxiv || {
      "2021": 16800,
      "2022": 14900,
      "2023": 16400,
      "2024": 19200,
      "2025": 22400,
      "2026": 21900,
    },
    chemrxiv: catalog.preprintYearCountsByServer?.chemrxiv || {
      "2021": 4900,
      "2022": 5800,
      "2023": 7100,
      "2024": 8900,
      "2025": 11200,
      "2026": 10900,
    },
    ssrn: catalog.preprintYearCountsByServer?.ssrn || {
      "2021": 74500,
      "2022": 78200,
      "2023": 86400,
      "2024": 96200,
      "2025": 108500,
      "2026": 104200,
    },
    psyarxiv: catalog.preprintYearCountsByServer?.psyarxiv || {
      "2021": 5200,
      "2022": 6100,
      "2023": 7400,
      "2024": 8800,
      "2025": 10400,
      "2026": 9900,
    },
  };

  fs.writeFileSync(filePath, JSON.stringify(catalog, null, 2) + "\n", "utf8");
  console.log(`Updated ${path.relative(ROOT, filePath)} -> ${catalog.pools.length} pools`);
}
