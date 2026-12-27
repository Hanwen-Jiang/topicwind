import type { KnowledgeRealmId, RealmFilterKey } from "../types/lens";

export interface RealmSwitcherItem {
  id: KnowledgeRealmId;
  roman: "I" | "II" | "III" | "IV" | "V" | "VI" | "VII" | "VIII";
  shortZh: string;
  shortEn: string;
  dotClass: string;
  recommendedPoolId: string;
}

export const REALM_SWITCHER_ITEMS: readonly RealmSwitcherItem[] = [
  {
    id: "math-systems",
    roman: "I",
    shortZh: "纯数/统计/形式化",
    shortEn: "Math & Stats",
    dotClass: "bg-sky-500",
    recommendedPoolId: "math-stats-flagship",
  },
  {
    id: "cs-ai",
    roman: "II",
    shortZh: "AI/系统/软件",
    shortEn: "CS & AI",
    dotClass: "bg-teal-500",
    recommendedPoolId: "ccf-a",
  },
  {
    id: "phys-earth",
    roman: "III",
    shortZh: "物理/化学/地学",
    shortEn: "Phys/Chem/Earth",
    dotClass: "bg-cyan-500",
    recommendedPoolId: "phys-earth-flagship",
  },
  {
    id: "eng-mat-energy",
    roman: "IV",
    shortZh: "工科/芯片/新能源",
    shortEn: "Eng & Energy",
    dotClass: "bg-amber-500",
    recommendedPoolId: "eng-mat-energy-flagship",
  },
  {
    id: "life-agri",
    roman: "V",
    shortZh: "生物/农林/生态",
    shortEn: "Life & Agri",
    dotClass: "bg-emerald-500",
    recommendedPoolId: "life-agri-flagship",
  },
  {
    id: "med-neuro",
    roman: "VI",
    shortZh: "临床/药学/脑科学",
    shortEn: "Med & Neuro",
    dotClass: "bg-rose-500",
    recommendedPoolId: "biomed-neuro",
  },
  {
    id: "econ-soc-law",
    roman: "VII",
    shortZh: "经济/法政/社管",
    shortEn: "Econ/Law/Soc",
    dotClass: "bg-orange-500",
    recommendedPoolId: "econ-law-soc-flagship",
  },
  {
    id: "humanities-arts",
    roman: "VIII",
    shortZh: "文史哲与艺术",
    shortEn: "Humanities & Arts",
    dotClass: "bg-blue-500",
    recommendedPoolId: "humanities-arts-flagship",
  },
] as const;

export const REALM_RECOMMENDED_POOL: Record<KnowledgeRealmId, string> = {
  "math-systems": "math-stats-flagship",
  "cs-ai": "ccf-a",
  "phys-earth": "phys-earth-flagship",
  "eng-mat-energy": "eng-mat-energy-flagship",
  "life-agri": "life-agri-flagship",
  "med-neuro": "biomed-neuro",
  "econ-soc-law": "econ-law-soc-flagship",
  "humanities-arts": "humanities-arts-flagship",
};

export function parseRealmFromLocation(
  pathname: string,
  search: string
): RealmFilterKey | null {
  const cleanPath = pathname.replace(/\/+$/, "");
  const match = /^\/realm\/([a-z0-9-]+)$/i.exec(cleanPath);
  const slug = match?.[1]?.toLowerCase();
  if (slug === "convergence") return "convergence";
  if (slug && slug in REALM_RECOMMENDED_POOL) return slug as KnowledgeRealmId;

  const params = new URLSearchParams(search);
  const qRealm = (params.get("realm") || "").trim().toLowerCase();
  if (qRealm === "convergence") return "convergence";
  if (qRealm && qRealm in REALM_RECOMMENDED_POOL) return qRealm as KnowledgeRealmId;
  return null;
}

export function buildRealmUrlPath(
  realm: RealmFilterKey,
  currentSearch?: string
): string {
  const params = new URLSearchParams(currentSearch || "");
  params.delete("realm");
  params.delete("papers");
  for (const key of ["atlas", "atlasBy", "atlasRead", "atlasMetric"]) params.delete(key);
  params.delete("pack");
  params.delete("q");
  params.delete("pool");
  params.delete("ex");
  params.delete("ov");
  params.delete("pp");
  params.delete("label");
  const qs = params.toString();
  const basePath = realm === "all" ? "/" : `/realm/${realm}`;
  return qs ? `${basePath}?${qs}` : basePath;
}
