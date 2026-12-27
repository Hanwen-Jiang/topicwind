import source from "../data/fieldEvidence.json";
import type { KnowledgeRealmId } from "../types/lens";

export const snapshot = source;
export const years = source.years;
export const period = `${years[0]}–${years[years.length - 2]}`;
export const fullEnd = years[years.length - 2];
export const fieldMeta: Record<KnowledgeRealmId, [string, string]> = {
  "math-systems": ["数学与决策", "Math & decisions"],
  "cs-ai": ["计算机", "Computing"],
  "phys-earth": ["物化与地学", "Physical sciences"],
  "eng-mat-energy": ["工程与能源", "Engineering"],
  "life-agri": ["生命与环境", "Life & ecology"],
  "med-neuro": ["医学与神经", "Medicine & brain"],
  "econ-soc-law": ["经济与社会", "Economy & society"],
  "humanities-arts": ["人文艺术", "Humanities"],
};
export const fieldNames = [
  "农学与生物科学",
  "艺术与人文",
  "生物化学、遗传学与分子生物学",
  "商业、管理与会计",
  "化学工程",
  "化学",
  "计算机科学",
  "决策科学",
  "地球与行星科学",
  "经济、计量与金融",
  "能源",
  "工程",
  "环境科学",
  "免疫学与微生物学",
  "材料科学",
  "数学",
  "医学",
  "神经科学",
  "护理",
  "药理、毒理与药剂学",
  "物理与天文",
  "心理学",
  "社会科学",
  "兽医学",
  "牙科",
  "卫生专业",
];
export const fieldNamesEn = [
  "Agricultural and Biological Sciences",
  "Arts and Humanities",
  "Biochemistry, Genetics and Molecular Biology",
  "Business, Management and Accounting",
  "Chemical Engineering",
  "Chemistry",
  "Computer Science",
  "Decision Sciences",
  "Earth and Planetary Sciences",
  "Economics, Econometrics and Finance",
  "Energy",
  "Engineering",
  "Environmental Science",
  "Immunology and Microbiology",
  "Materials Science",
  "Mathematics",
  "Medicine",
  "Neuroscience",
  "Nursing",
  "Pharmacology, Toxicology and Pharmaceutics",
  "Physics and Astronomy",
  "Psychology",
  "Social Sciences",
  "Veterinary",
  "Dentistry",
  "Health Professions",
];
export const topicLabels: Record<string, string> = {
  "Technology Adoption and User Behaviour": "技术采纳与用户行为",
  "Construction Project Management and Performance": "建设项目管理与绩效",
  "Multi-Criteria Decision Making": "多准则决策",
  "COVID-19 epidemiological studies": "新冠流行病学研究",
  "Mathematical and Theoretical Epidemiology and Ecology Models": "流行病学与生态学数学模型",
  "Advanced Neural Network Applications": "神经网络应用",
  "Blockchain Technology Applications and Security": "区块链应用与安全",
  "Topic Modeling": "主题建模",
  "Network Security and Intrusion Detection": "网络安全与入侵检测",
  "Sentiment Analysis and Opinion Mining": "情感分析与观点挖掘",
  "Geological and Geochemical Analysis": "地质与地球化学分析",
  "Electrochemical sensors and biosensors": "电化学传感器与生物传感器",
  "Quantum Information and Cryptography": "量子信息与密码学",
  "Metal-Organic Frameworks: Synthesis and Applications": "金属有机框架的合成与应用",
  "Hydrocarbon exploration and reservoir analysis": "油气勘探与储层分析",
  "Advanced Photocatalysis Techniques": "先进光催化技术",
  "Electrocatalysts for Energy Conversion": "能源转换电催化剂",
  "Concrete and Cement Materials Research": "混凝土与水泥材料",
  "Lithium- and Sodium-Ion Battery Electrodes": "锂离子与钠离子电池电极",
  "Perovskite Materials and Applications": "钙钛矿材料与应用",
  "Smart Agriculture and AI": "智慧农业与人工智能",
  "Adsorption and biosorption for pollutant removal": "污染物吸附与生物吸附",
  "Gut microbiota and health": "肠道菌群与健康",
  "Agricultural Science and Fertilization": "农业科学与施肥",
  "Animal Nutrition and Physiology": "动物营养与生理学",
  "COVID-19 Clinical Research Studies": "新冠临床研究",
  "COVID-19 and Mental Health": "新冠与心理健康",
  "Dementia and Cognitive Impairment Research": "痴呆与认知障碍",
  "SARS-CoV-2 and COVID-19 Research": "新冠病毒与新冠疾病",
  "Educational Games and Gamification": "教育游戏与游戏化",
  "Employee Performance and Management": "员工绩效与管理",
  "Mathematics Education and Pedagogy": "数学教育与教学法",
  "Diverse Aspects of Tourism Research": "旅游研究",
  "Education and Islamic Studies": "教育与伊斯兰研究",
  "Islamic Finance and Banking Studies": "伊斯兰金融与银行研究",
  "EFL/ESL Teaching and Learning": "英语作为外语或第二语言的教学",
  "Translation Studies and Practices": "翻译研究与实践",
  "Musicology and Musical Analysis": "音乐学与音乐分析",
  "Qur’anic Interpretation Studies": "古兰经诠释研究",
  "Syntax, Semantics, Linguistic Variation": "句法、语义与语言变异",
};

export function pct(before: number, after: number) {
  return before > 0 ? (after / before - 1) * 100 : null;
}
export function sum(values: number[]) {
  return values.reduce((s, n) => s + n, 0);
}

export const realms = (Object.keys(source.realms) as KnowledgeRealmId[])
  .map((id) => {
    const group = source.realms[id];
    const fields = group.fields.map((i) => source.fields[String(i) as keyof typeof source.fields]);
    const aggregate = (metric: keyof (typeof fields)[number]) =>
      years.map((_, j) => sum(fields.map((row) => row[metric][j])));
    const series = aggregate("volume");
    const total = sum(series.slice(0, -1));
    const high = sum(aggregate("high").slice(0, -1));
    const retracted = sum(aggregate("retracted").slice(0, -1));
    return {
      ...group,
      id,
      series,
      total,
      high,
      retracted,
      growth: pct(series.at(-3)!, series.at(-2)!)!,
      impact: (100 * high) / total,
      risk: (10000 * retracted) / total,
    };
  })
  .sort((a, b) => b.total - a.total);
export type FieldData = (typeof realms)[number];
export type FieldMetric = "growth" | "impact" | "risk" | "total";
export const fieldRows = realms.flatMap((realm) =>
  realm.fields.map((id) => {
    const raw = source.fields[String(id) as keyof typeof source.fields];
    const total = sum(raw.volume.slice(0, -1)),
      retracted = sum(raw.retracted.slice(0, -1));
    const high = sum(raw.high.slice(0, -1));
    return {
      id,
      realm: realm.id,
      total,
      retracted,
      high,
      raw,
      series: raw.volume,
      growth: pct(raw.volume.at(-3)!, raw.volume.at(-2)!)!,
      impact: (100 * high) / total,
      risk: (10000 * retracted) / total,
    };
  })
);

export const grandTotal = sum(realms.map((r) => r.total));

// Binary treemap, splitting near half the area each time. Area never depends on
// citations, risk or arbitrary theme weights; every paper counts exactly once.
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export function tile<T extends { total: number }>(items: T[], box: Box): (Box & { item: T })[] {
  if (!items.length) return [];
  if (items.length === 1) return [{ ...box, item: items[0] }];
  const weight = sum(items.map((i) => i.total));
  let cut = 1,
    left = items[0].total;
  while (
    cut < items.length - 1 &&
    Math.abs(weight / 2 - left - items[cut].total) < Math.abs(weight / 2 - left)
  ) {
    left += items[cut++].total;
  }
  const a = { ...box },
    b = { ...box };
  if (box.w > box.h * 1.2) {
    a.w *= left / weight;
    b.w -= a.w;
    b.x += a.w;
  } else {
    a.h *= left / weight;
    b.h -= a.h;
    b.y += a.h;
  }
  return [...tile(items.slice(0, cut), a), ...tile(items.slice(cut), b)];
}
