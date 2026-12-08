import type { Locale } from "./context";

export const POOL_SHORT_EN_MAP: Record<string, string> = {
  // Depth 0 Root
  "field-all-global": "Global · All OpenAlex Disciplines",

  // Depth 1 Cross-Disciplinary Flagship
  "cns-flagship": "CNS & Multidisciplinary Flagships",

  // Realm I: Math & Formal Systems
  "field-math-formal": "I · Math & Formal Systems",
  "math-stats-flagship": "Math, Stats & OR Flagships (All 50)",
  "math-pure-alg": "Pure Math & Algebraic Geometry",
  "math-prob-stats": "Probability & Mathematical Stats",
  "math-opt-applied": "Computational Math, OR & Logic",

  // Realm II: Computing & Intelligence
  "field-cs-eng": "II · Computing & Intelligence",
  "ccf-a": "CS Flagships (CCF-A Full 95)",
  "ai-core": "AI Core Venues",
  "cv-cg-mm": "Vision, Graphics & Multimedia",
  "nlp-ir-web": "NLP, IR & Web Venues",
  "sys-sec-db": "Systems, Net, Security & DB",
  "cs-se-hci-theory": "SE, Compilers, HCI & CS Theory",

  // Realm III: Physical, Chemical & Earth Sciences
  "field-phys-earth": "III · Phys, Chem & Earth",
  "phys-earth-flagship": "Phys, Chem & Earth Flagships (All 72)",
  "phys-astro-flagship": "Physics, Quantum & Astrophysics",
  "phys-mat-chem": "Chemistry, Catalysis & Molecular",
  "earth-climate-flagship": "Earth, Oceans & Climate Science",

  // Realm IV: Engineering, Materials & Energy Systems
  "field-eng-traditional": "IV · Eng, Materials & Energy",
  "eng-mat-energy-flagship": "Eng, IC, Mat & Energy Flagships (All 68)",
  "eng-mfg-ic-flagship": "IC, Semiconductors & Photonics",
  "eng-robotics-control": "Robotics, Control & Aerospace",
  "eng-materials-flagship": "Advanced Materials & Nanotech",
  "eng-energy-civil": "Clean Energy, ChemEng & Civil",

  // Realm V: Life Sciences, Agriculture & Ecology
  "field-agri-ecology": "V · Life, Agri & Ecology",
  "life-agri-flagship": "Life Sci, Agri & Eco Flagships (All 58)",
  "life-mol-cell-gen": "Mol Biology, Genetics & SynBio",
  "life-micro-evo-eco": "Microbiology, Evolution & Ecology",
  "agri-eco-flagship": "Agriculture, Plant, Food & Soil",

  // Realm VI: Medicine, Clinical Health & Neuroscience
  "field-med-life": "VI · Medicine & Brain",
  "biomed-neuro": "Med, Pharma & Brain Flagships (All 68)",
  "med-clinical-general": "Clinical Med, Oncology & Cardio",
  "med-immuno-pharma-pub": "Immunology, Pharma & PubHealth",
  "med-neuro-flagship": "Neuroscience, Brain & Psychiatry",
  "med-psych-cognitive": "Psychology & Cognitive Science",

  // Realm VII: Economics, Management, Law & Social Sciences
  "field-econ-soc-hum": "VII · Econ, Law & Social",
  "econ-law-soc-flagship": "Econ, Mgmt, Law & Soc Flagships (All 66)",
  "econ-mgmt-soc": "Economics & Finance (Top5 + Fin3)",
  "mgmt-mkt-is-flagship": "Management, OR, IS & Acct (UTD24)",
  "law-policy-flagship": "Law Reviews, Politics & Policy",
  "soc-comm-edu-flagship": "Sociology, Comm & Education",

  // Realm VIII: Humanities, History, Philosophy & Arts
  "field-humanities-arts": "VIII · Humanities & Arts",
  "humanities-arts-flagship": "Humanities & Arts Flagships (All 54)",
  "hum-phil-ethics": "Philosophy, Logic & Ethics",
  "hum-hist-arch": "History, Archaeology & SciHist",
  "hum-lit-ling": "Literature & Linguistics",
  "hum-art-design-dh": "Digital Humanities, Art & Design",

  // 4 Legacy Hidden Overlapping Field Aliases
  "field-neuro-psych": "Legacy · Neuro & Psych",
  "field-phys-math": "Legacy · Phys & Math",
  "field-earth-climate": "Legacy · Earth & Climate",
  "field-chem-mat-energy": "Legacy · Chem/Mat/Energy",
};

const POOL_ZH_SHORT_OVERRIDE: Record<string, string> = {};

export function stripLegacyFieldPrefix(poolId: string, label: string): string {
  if (poolId === "field-all-global") return label;
  return label.replace(/^全库[·：:]\s*/, "");
}

export function localizePoolShortName(
  poolId: string,
  fallback: string,
  lang: Locale
): string {
  if (lang === "zh") {
    return stripLegacyFieldPrefix(
      poolId,
      POOL_ZH_SHORT_OVERRIDE[poolId] || fallback
    );
  }
  return POOL_SHORT_EN_MAP[poolId] || fallback;
}
