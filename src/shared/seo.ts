import {
  PACK_SEO_CATALOG,
  REALM_SEO_CATALOG,
  SITE_ORIGIN,
  type PackSeoEntry,
  type RealmSeoEntry,
} from "./seoCatalog.ts";

export type SeoLocale = "zh" | "en";

export interface SeoRouteInput {
  pathname: string;
  search: string;
  langOverride?: SeoLocale;
  topicLabelOverride?: string;
  poolShortOverride?: string;
  skipSsrBody?: boolean;
}

export interface ResolvedSeoMeta {
  lang: SeoLocale;
  htmlLang: "zh-CN" | "en";
  routeKind: "home" | "realm" | "pack" | "query";
  title: string;
  h1: string;
  description: string;
  ogDescription: string;
  keywords: string;
  robots: string;
  canonicalUrl: string;
  zhAlternateUrl: string;
  enAlternateUrl: string;
  xDefaultUrl: string;
  ogType: "website" | "article";
  ogSiteName: string;
  ogLocale: "zh_CN" | "en_US";
  ogLocaleAlternate: "en_US" | "zh_CN";
  ogImage: string;
  ogImageAlt: string;
  jsonLdSafe: string;
  ssrBodyHtml: string;
}

const INDEXABLE_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
const NOINDEX_ROBOTS = "noindex, follow";

export const HOMEPAGE_SEO_ZH = {
  title: "TopicWind · 知风 — 全学科顶刊顶会趋势与科研风向雷达 (topicwind.com)",
  description:
    "知学术之风，察前沿之潮。TopicWind 知风基于 OpenAlex 2.5亿+ 文献与 546 本跨学科旗舰顶刊顶会，实时测算去通胀版面份额、6 大预印本前哨时滞（arXiv/bioRxiv/medRxiv/ChemRxiv/SSRN/PsyArXiv）与引用半衰期校准。",
  ogDescription:
    "学术 + 趋势 + 一目了然：八大均衡知识总域 × 546 本跨学科顶刊顶会四级包含树 × 6 大预印本前哨剪刀差 × 2026* YTD 多粒度时间轴。",
  keywords: [
    "TopicWind",
    "知风",
    "科研风向",
    "学术趋势",
    "学术版 Google Trends",
    "顶刊顶会趋势",
    "科研热点雷达",
    "科学计量学",
    "文献计量",
    "OpenAlex",
    "去通胀版面份额",
    "引用半衰期校准",
    "预印本前哨时滞",
    "arXiv",
    "bioRxiv",
    "medRxiv",
    "ChemRxiv",
    "SSRN",
    "PsyArXiv",
    "Nature",
    "Science",
    "Cell",
    "PNAS",
    "CCF-A",
    "NEJM",
    "Lancet",
    "JAMA",
    "PRL",
    "JACS",
    "AER",
    "UTD24",
    "AHCI",
    "纯粹数学",
    "人工智能",
    "大模型推理",
    "气候变化",
    "半导体芯粒",
    "CRISPR 基因编辑",
    "脑机接口",
    "数字人文",
  ],
  ogImageAlt:
    "TopicWind · 知风 — 知学术之风，察前沿之潮（OpenAlex 2.5亿+ 文献与八大知识总域趋势雷达）",
};

export const HOMEPAGE_SEO_EN = {
  title: "TopicWind — Cross-Disciplinary Research & Flagship Venue Radar",
  description:
    "Track real-time academic trends across 250M+ OpenAlex works and 546 flagship journals/conferences in 8 realms, with preprint lead-lag & half-life calibration.",
  ogDescription:
    "Sense the Winds of Scholarship: 8 MECE knowledge realms, 48-pool venue containment tree (546 flagships), 6 preprint lead-lag routers & 2026* YTD monthly telemetry.",
  keywords: [
    "TopicWind",
    "academic trends",
    "research trend radar",
    "Google Trends for research",
    "scientometrics",
    "bibliometrics",
    "OpenAlex analytics",
    "publication share",
    "FWCI",
    "citation half-life calibration",
    "preprint lead-lag",
    "arXiv",
    "bioRxiv",
    "medRxiv",
    "ChemRxiv",
    "SSRN",
    "PsyArXiv",
    "Nature",
    "Science",
    "Cell",
    "PNAS",
    "CCF-A",
    "NEJM",
    "The Lancet",
    "JAMA",
    "Physical Review Letters",
    "JACS",
    "American Economic Review",
    "UTD24",
    "AHCI",
    "pure mathematics",
    "artificial intelligence",
    "LLM reasoning",
    "climate science",
    "semiconductor chiplets",
    "gene editing",
    "brain-computer interface",
    "digital humanities",
  ],
  ogImageAlt:
    "TopicWind — Cross-disciplinary academic research trend radar powered by 250M+ OpenAlex works",
};

function mergeKeywords(primary: string[], secondary: string[], limit = 38): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...primary, ...secondary]) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= limit) break;
  }
  return out.join(", ");
}

function sanitizeInlineText(raw: string, maxLen = 80): string {
  const cleaned = raw
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(10, maxLen - 1)).trim()}…`;
}

function parseRealmSlug(pathname: string, searchParams: URLSearchParams): string | null {
  const match = /^\/realm\/([a-z0-9-]+)\/?$/i.exec(pathname.trim());
  if (match && REALM_SEO_CATALOG[match[1].toLowerCase()]) {
    return match[1].toLowerCase();
  }
  const realmQuery = (searchParams.get("realm") || "").trim().toLowerCase();
  if (realmQuery && REALM_SEO_CATALOG[realmQuery]) {
    return realmQuery;
  }
  return null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toRelativePath(absoluteUrl: string): string {
  if (absoluteUrl.startsWith(SITE_ORIGIN)) {
    const rest = absoluteUrl.slice(SITE_ORIGIN.length);
    return rest || "/";
  }
  return absoluteUrl;
}

const SSR_REALM_NAV = [
  { slug: "math-systems", roman: "I", shortZh: "纯数/统计/形式化", shortEn: "Math & Stats", dotClass: "bg-sky-500", count: 2 },
  { slug: "cs-ai", roman: "II", shortZh: "AI/系统/软件", shortEn: "CS & AI", dotClass: "bg-teal-500", count: 9 },
  { slug: "phys-earth", roman: "III", shortZh: "物理/化学/地学", shortEn: "Phys/Chem/Earth", dotClass: "bg-cyan-500", count: 3 },
  { slug: "eng-mat-energy", roman: "IV", shortZh: "工科/芯片/新能源", shortEn: "Eng & Energy", dotClass: "bg-amber-500", count: 2 },
  { slug: "life-agri", roman: "V", shortZh: "生物/农林/生态", shortEn: "Life & Agri", dotClass: "bg-emerald-500", count: 4 },
  { slug: "med-neuro", roman: "VI", shortZh: "临床/药学/脑科学", shortEn: "Med & Neuro", dotClass: "bg-rose-500", count: 2 },
  { slug: "econ-soc-law", roman: "VII", shortZh: "经济/法政/社管", shortEn: "Econ/Law/Soc", dotClass: "bg-orange-500", count: 4 },
  { slug: "humanities-arts", roman: "VIII", shortZh: "文史哲与艺术", shortEn: "Humanities & Arts", dotClass: "bg-blue-500", count: 2 },
] as const;

const SSR_QUICK_TRY = [
  { packId: "math-formal-verification", labelZh: "I · Lean 4 形式证明", labelEn: "I · Lean 4 Formal Proofs" },
  { packId: "llm-reasoning-rl", labelZh: "II · 大模型推理 RL", labelEn: "II · LLM Reasoning · RL" },
  { packId: "earth-climate-tipping", labelZh: "III · 气候临界与碳捕集", labelEn: "III · Climate Tipping & DAC" },
  { packId: "eng-chiplet-3dic", labelZh: "IV · 芯粒与 CFET 半导体", labelEn: "IV · Chiplet & CFET IC" },
  { packId: "life-gene-editing", labelZh: "V · CRISPR 基因编辑", labelEn: "V · CRISPR Gene Editing" },
  { packId: "bci-neural-decoding", labelZh: "VI · 脑机接口神经解码", labelEn: "VI · BCI & Neural Decoding" },
  { packId: "law-ai-governance", labelZh: "VII · AI 监管与反垄断法", labelEn: "VII · AI Governance & Law" },
  { packId: "hum-digital-heritage", labelZh: "VIII · 数字人文计算", labelEn: "VIII · Digital Humanities" },
] as const;

function buildSsrBodyHtml(params: {
  lang: SeoLocale;
  kicker: string;
  h1: string;
  description: string;
  zhAlternateUrl: string;
  enAlternateUrl: string;
  isHome?: boolean;
}): string {
  const isEn = params.lang === "en";
  const homeHref = isEn ? "/?lang=en" : "/";
  const altHref = toRelativePath(isEn ? params.zhAlternateUrl : params.enAlternateUrl);

  const heroTitle = params.isHome
    ? isEn
      ? "Read the Winds of Academic Frontier"
      : "知学术之风，察前沿之潮"
    : params.h1;

  const heroSubtitle = params.isHome
    ? isEn
      ? "Google Trends for Scholarship — Track deflated publication share, 2026* YTD trajectories, and multi-preprint lead-lag across top journals, conferences, and repositories (arXiv · bioRxiv · medRxiv · ChemRxiv · SSRN · PsyArXiv)."
      : "学术版 Google Trends —— 横跨纯数、计算机、物化地、工科能源、生命农林、医药神经、法政经济与人文艺术，穿透扩招泡沫观察 2026* 在途走势与六大预印本先行时滞。"
    : params.description;

  const realmHeading = isEn
    ? "Navigate Knowledge Realms (/realm/:slug)"
    : "八大均衡知识总域 & 第九跨界收敛矩阵 (/realm/:slug)";

  const realmNavHeading = isEn
    ? "Knowledge Realms and Cross-Disciplinary Convergence"
    : "八大均衡知识总域与跨界收敛频道";

  const logoSvg = `<svg width="28" height="28" viewBox="0 0 32 32" fill="none" class="shrink-0" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="7.5" fill="#0A0A0A" stroke="rgba(255,255,255,0.16)" stroke-width="1"/><path d="M8.5 13.5C13 13.5 16.2 11.2 22.5 8.5" stroke="#14B8A6" stroke-width="2.4" stroke-linecap="round"/><path d="M8.5 18.5C13.8 18.5 17.5 15.8 23.5 13" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-opacity="0.92"/><path d="M8.5 23.2C14.2 23.2 18 21 22.5 18.5" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round" stroke-opacity="0.65"/></svg>`;
  const chevronSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0 text-neutral-500 dark:text-neutral-400" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  const moonSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 text-neutral-700 dark:text-neutral-200" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
  const langSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>`;
  const sparkleSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>`;
  const searchSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
  const slidersSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>`;
  const windSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 shrink-0" aria-hidden="true"><path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/></svg>`;
  const compassSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true"><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/><circle cx="12" cy="12" r="10"/></svg>`;

  const quickTryHtml = SSR_QUICK_TRY.map((item) => {
    const href = isEn ? `/?lang=en&pack=${item.packId}` : `/?pack=${item.packId}`;
    const label = isEn ? item.labelEn : item.labelZh;
    return `<a href="${href}" data-ssr-pack="${item.packId}" class="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 hover:border-teal-600/40 hover:bg-teal-50/60 hover:text-teal-800 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">${escapeHtml(label)}</a>`;
  }).join("");

  const realmLinksHtml = SSR_REALM_NAV.map((r) => {
    const href = isEn ? `/realm/${r.slug}?lang=en` : `/realm/${r.slug}`;
    const label = isEn ? r.shortEn : r.shortZh;
    return `<a href="${href}" data-ssr-realm="${r.slug}" class="flex items-center justify-between gap-1.5 rounded-xl border border-neutral-200 bg-white/90 px-3 py-2 text-left text-xs font-medium text-neutral-800 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-200"><span class="flex min-w-0 items-center gap-1.5"><span class="h-2 w-2 shrink-0 rounded-full ${r.dotClass}" aria-hidden="true"></span><span class="font-mono text-[10px] font-bold text-neutral-700 dark:text-neutral-300">${r.roman}</span><span class="truncate font-semibold">${escapeHtml(label)}</span></span><span class="font-mono-num shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">${r.count}</span></a>`;
  }).join("");

  const convHref = isEn ? "/realm/convergence?lang=en" : "/realm/convergence";
  const poolShort = isEn ? "CNS & Multidisciplinary Flagships" : "CNS 综合顶刊";
  const poolAria = isEn
    ? `${poolShort} — Select venue pool or field`
    : `${poolShort} — 选择刊会或学科底座`;
  const searchPlaceholder = isEn
    ? 'Search in plain language, Chinese, or English — e.g. weight loss drug, "spatial transcriptomics"...'
    : "支持中文、大白话或英文检索，如：减肥神药、大模型幻觉、常温超导、Embodied AI...";

  return [
    `<div class="min-h-screen bg-white text-neutral-950 dark:bg-black dark:text-neutral-50">`,
    `<header class="sticky top-0 z-50 border-b border-neutral-200/90 bg-white/95 dark:border-neutral-800 dark:bg-black/95">`,
    `<div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:gap-2.5 sm:px-6 sm:py-3 lg:px-8">`,
    `<div class="flex min-w-0 items-center gap-2.5 lg:gap-3">`,
    `<a href="${escapeHtml(homeHref)}" class="inline-flex items-center gap-2.5 rounded-lg text-left select-none">`,
    logoSvg,
    `<span class="inline-flex items-center gap-2 leading-none"><span class="text-[16.5px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white">Topic<span class="text-teal-700 dark:text-teal-400">Wind</span></span>`,
    isEn
      ? ""
      : `<span class="h-3.5 w-px bg-neutral-300 dark:bg-neutral-700" aria-hidden="true"></span><span class="font-editorial text-[15px] font-semibold tracking-wide text-neutral-800 dark:text-neutral-200">知风</span>`,
    `</span></a>`,
    `</div>`,
    `<div class="flex shrink-0 items-center gap-1 sm:gap-2">`,
    `<button type="button" data-ssr-action="shortcuts" class="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium whitespace-nowrap text-neutral-700 shadow-2xs sm:px-2.5 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"><span>${isEn ? "Featured" : "精选"}</span>${chevronSvg}</button>`,
    `<span class="hidden items-center rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700 sm:inline-flex dark:bg-neutral-800 dark:text-neutral-300">${isEn ? "topicwind.com · OpenAlex 250M+ Works" : "topicwind.com · OpenAlex 2.5亿+ 文献"}</span>`,
    `<button type="button" data-ssr-action="toggle-theme" aria-label="${isEn ? "Switch to dark mode" : "切换深色模式"}" class="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-2xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">${moonSvg}</button>`,
    `<a href="${escapeHtml(altHref)}" data-ssr-lang="${isEn ? "zh" : "en"}" aria-label="${isEn ? "ZH — Switch to Chinese" : "EN — Switch to English"}" class="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 shadow-2xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">${langSvg}<span>${isEn ? "ZH" : "EN"}</span></a>`,
    `</div>`,
    `</div>`,
    `</header>`,
    `<main><div class="space-y-8 pb-12">`,
    `<section class="relative z-30 border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-black">`,
    `<div class="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(120%_90%_at_18%_12%,rgba(20,184,166,0.13),transparent_58%),radial-gradient(95%_85%_at_84%_18%,rgba(56,189,248,0.10),transparent_55%)] dark:bg-[radial-gradient(120%_90%_at_18%_12%,rgba(13,148,136,0.20),transparent_60%),radial-gradient(95%_85%_at_84%_18%,rgba(14,116,144,0.15),transparent_55%)]" aria-hidden="true"><div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-white/35 to-white dark:via-black/45 dark:to-black"></div></div>`,
    `<div class="relative z-10 mx-auto max-w-7xl space-y-6 px-4 pb-8 pt-8 sm:px-6 sm:pt-10 lg:px-8">`,
    `<div class="mx-auto max-w-3xl space-y-3 text-center">`,
    `<div class="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white/90 px-3 py-1 text-[11px] font-medium text-neutral-700 shadow-2xs dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-300">${sparkleSvg}<span>${escapeHtml(params.kicker)}</span></div>`,
    `<h1 class="font-editorial text-3xl font-semibold tracking-tight text-neutral-950 sm:text-[42px] sm:leading-[1.15] dark:text-white">${escapeHtml(heroTitle)}</h1>`,
    `<p class="mx-auto max-w-2xl text-xs leading-relaxed text-neutral-600 sm:text-sm dark:text-neutral-400">${escapeHtml(heroSubtitle)}</p>`,
    `</div>`,
    `<div class="relative z-30 mx-auto w-full max-w-4xl space-y-3.5">`,
    `<div class="relative z-30 rounded-2xl border border-neutral-200/95 bg-white p-2 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">`,
    `<form action="/" method="get" data-ssr-search-form>`,
    isEn ? `<input type="hidden" name="lang" value="en" />` : "",
    `<div class="flex flex-col gap-2 md:flex-row md:items-center md:gap-0">`,
    `<div class="relative z-30 w-full md:w-64 md:shrink-0 md:border-r md:border-neutral-200 md:pr-2 dark:md:border-neutral-800">`,
    `<button type="button" data-ssr-action="open-pool" aria-haspopup="listbox" aria-expanded="false" aria-label="${escapeHtml(poolAria)}" class="flex h-9 w-full items-center justify-between gap-2 rounded-[10px] border border-neutral-200/90 bg-white px-3 text-left text-[13px] font-medium text-neutral-900 shadow-2xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"><span class="truncate">${escapeHtml(poolShort)}</span>${chevronSvg}</button>`,
    `</div>`,
    `<div class="relative z-20 min-w-0 flex-1 md:px-2">`,
    `<div class="flex h-9 w-full items-center rounded-[10px] border border-neutral-200/90 bg-white px-2.5 shadow-2xs dark:border-neutral-800 dark:bg-neutral-900">`,
    searchSvg,
    `<input type="search" name="q" data-ssr-search-input dir="auto" aria-label="${isEn ? "Search research topics in plain language, Chinese, or English boolean query" : "支持中文、大白话或英文布尔检索研究方向"}" placeholder="${escapeHtml(searchPlaceholder)}" class="min-w-0 flex-1 bg-transparent px-2 text-[13px] text-neutral-950 placeholder:text-neutral-600 focus:outline-none dark:text-neutral-50 dark:placeholder:text-neutral-400" />`,
    `</div>`,
    `</div>`,
    `<div class="flex shrink-0 items-center justify-between gap-2 sm:justify-end md:pl-1">`,
    `<button type="button" data-ssr-action="open-filters" aria-expanded="false" class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">${slidersSvg}<span>${isEn ? "Filters" : "筛选"}</span>${chevronSvg}</button>`,
    `<button type="submit" class="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 sm:flex-none dark:bg-teal-700 dark:text-white dark:hover:bg-teal-600">${windSvg}<span>${isEn ? "Explore" : "探索趋势"}</span></button>`,
    `</div>`,
    `</div>`,
    `</form>`,
    `</div>`,
    `<div class="flex flex-wrap items-center justify-center gap-1.5 text-xs"><span class="text-neutral-600 dark:text-neutral-400">${isEn ? "Trending:" : "热门风向："}</span>${quickTryHtml}</div>`,
    `</div>`,
    `<div class="mx-auto max-w-6xl space-y-2.5 pt-2">`,
    `<div class="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-neutral-600 dark:text-neutral-400">`,
    `<h2 class="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider">${compassSvg}<span>${escapeHtml(realmHeading)}</span></h2>`,
    `<span class="font-mono-num">${isEn ? "28 curated tracks · 48 hierarchical pools" : "28 条追踪赛道 · 48 个层级底座"}</span>`,
    `</div>`,
    `<nav aria-label="${escapeHtml(realmNavHeading)}" class="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">`,
    `<a href="${escapeHtml(homeHref)}" data-ssr-realm="all" class="flex items-center justify-between gap-2 rounded-xl border border-neutral-950 bg-neutral-950 px-3 py-2 text-left text-xs font-semibold text-white dark:border-white dark:bg-white dark:text-neutral-950"><span class="truncate">${isEn ? "All Realms" : "全部总域全景"}</span><span class="font-mono-num shrink-0 rounded bg-white/20 px-1.5 py-0.5 text-[10px] text-white dark:bg-neutral-900/15 dark:text-neutral-950">28</span></a>`,
    realmLinksHtml,
    `<a href="${convHref}" data-ssr-realm="convergence" class="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 text-left text-xs font-semibold text-teal-900 dark:border-teal-900/70 dark:bg-teal-950/40 dark:text-teal-200"><span class="flex min-w-0 items-center gap-1.5">${sparkleSvg}<span class="truncate">${isEn ? "IX · Convergence" : "IX · 跨界收敛"}</span></span><span class="font-mono-num shrink-0 rounded bg-teal-100/80 px-1.5 py-0.5 text-[10px] text-teal-900 dark:bg-teal-900/60 dark:text-teal-200">22</span></a>`,
    `</nav>`,
    `</div>`,
    `</div>`,
    `</section>`,
    `<div class="min-h-[1600px]" aria-hidden="true"></div>`,
    `</div></main>`,
    `<footer class="mx-auto mt-6 flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-4 py-6 text-xs text-neutral-600 sm:px-6 lg:px-8 dark:border-neutral-800 dark:text-neutral-400">`,
    `<div class="flex items-center gap-2"><span class="font-semibold text-neutral-900 dark:text-neutral-100">${isEn ? "TopicWind" : "TopicWind · 知风"}</span><span>(topicwind.com)</span><span>·</span><span>${isEn ? "Academic Research & Flagship Venue Trend Radar" : "跨学科科研趋势与顶会风向雷达"}</span></div>`,
    `<div>${isEn ? "Metadata via OpenAlex · Edge compute on Cloudflare Workers · Baseline 2026-12-07T11:24:28Z" : "文献元数据源自 OpenAlex · 运行于 Cloudflare Workers 边缘节点 · 基线更新 2026-12-07T11:24:28Z"}</div>`,
    `</footer>`,
    `</div>`,
  ].join("");
}

function buildJsonLd(params: {
  lang: SeoLocale;
  routeKind: "home" | "realm" | "pack" | "query";
  title: string;
  description: string;
  canonicalUrl: string;
  keywords: string;
  realm?: RealmSeoEntry;
  pack?: PackSeoEntry;
}): string {
  const isEn = params.lang === "en";
  const orgName = isEn ? "TopicWind" : "TopicWind · 知风";
  const keywordList = params.keywords
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const creatorOrg = {
    "@type": "Organization",
    "@id": `${SITE_ORIGIN}/#organization`,
    name: orgName,
    url: `${SITE_ORIGIN}/`,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "public engagement",
      url: `${SITE_ORIGIN}/`,
    },
  };

  const orgNode = {
    ...creatorOrg,
    alternateName: isEn ? "TopicWind Research Radar" : "TopicWind",
    logo: {
      "@type": "ImageObject",
      url: `${SITE_ORIGIN}/og-cover.png`,
      width: 1200,
      height: 630,
    },
  };

  const websiteNode = {
    "@type": "WebSite",
    "@id": `${SITE_ORIGIN}/#website`,
    url: isEn ? `${SITE_ORIGIN}/?lang=en` : `${SITE_ORIGIN}/`,
    name: orgName,
    alternateName: isEn
      ? ["TopicWind Research Trend Radar"]
      : ["TopicWind", "知风科研趋势", "TopicWind 知风"],
    description: isEn ? HOMEPAGE_SEO_EN.description : HOMEPAGE_SEO_ZH.description,
    inLanguage: isEn ? "en" : "zh-CN",
    publisher: { "@id": `${SITE_ORIGIN}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: isEn
          ? `${SITE_ORIGIN}/?lang=en&q={search_term_string}`
          : `${SITE_ORIGIN}/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  const appNode = {
    "@type": "WebApplication",
    "@id": `${SITE_ORIGIN}/#app`,
    name: isEn ? "TopicWind Research & Venue Trend Radar" : "TopicWind · 知风全学科科研趋势雷达",
    description: params.description,
    url: isEn ? `${SITE_ORIGIN}/?lang=en` : `${SITE_ORIGIN}/`,
    applicationCategory: "EducationalApplication",
    applicationSubCategory: isEn
      ? "Scientometrics & Academic Trend Analytics"
      : "科学计量学与全学科趋势分析",
    operatingSystem: "All",
    browserRequirements: "Requires modern HTML5 web browser",
    isAccessibleForFree: true,
    inLanguage: ["zh-CN", "en"],
    keywords: params.keywords,
    provider: { "@id": `${SITE_ORIGIN}/#organization` },
    featureList: isEn
      ? [
          "250M+ OpenAlex all-discipline baseline with 8 MECE knowledge realms",
          "4-tier global-to-subfield containment tree across 48 pools & 546 flagship venues",
          "6 preprint lead-lag routers (arXiv, bioRxiv, medRxiv, ChemRxiv, SSRN, PsyArXiv)",
          "Citation half-life calibration for fair cross-disciplinary comparison",
          "Multi-granularity timeline from 1500 to 2026* YTD",
        ]
      : [
          "OpenAlex 2.5亿+ 全学科总库与八大 MECE 知识总域导航",
          "48 权威刊会池与 546 本去重旗舰顶刊顶会四级包含树",
          "6 大预印本前哨时滞路由 (arXiv/bioRxiv/medRxiv/ChemRxiv/SSRN/PsyArXiv)",
          "长半衰期学科（纯数/工科/经管法/人文）公平影响指数校准",
          "1500–2026* YTD 多粒度时间轴与白盒检索透明审计",
        ],
    isBasedOn: "https://openalex.org/",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const graph: Record<string, unknown>[] = [orgNode, websiteNode, appNode];

  if (params.routeKind === "home") {
    const homeDataset: Record<string, unknown> = {
      "@type": "Dataset",
      "@id": `${SITE_ORIGIN}/#dataset`,
      name: isEn
        ? "TopicWind Cross-Disciplinary Flagship Venue Baseline & Research Trend Dataset"
        : "TopicWind · 知风跨学科旗舰顶刊顶会基线与科研风向数据集",
      description: isEn
        ? "Open cross-disciplinary scientometric baseline dataset curated by TopicWind, covering all 26 OpenAlex fields across 8 balanced knowledge realms, 48 hierarchical venue pools (546 deduplicated flagship journals and conferences), 6 preprint lead-lag routers, and citation half-life calibration metrics."
        : "TopicWind 知风构建的跨学科科学计量开放基线数据集，覆盖 OpenAlex 全部 26 个一级学科、八大均衡知识总域、48 个四级包含刊会池（546 本去重旗舰顶刊顶会年度发文基线）、6 大预印本前哨时滞路由及引用半衰期校准指标。",
      url: params.canonicalUrl,
      ...(isEn ? { sameAs: `${SITE_ORIGIN}/` } : {}),
      identifier: `${SITE_ORIGIN}/catalog/venue_pools_baseline.json`,
      license: "https://creativecommons.org/publicdomain/zero/1.0/",
      isAccessibleForFree: true,
      isBasedOn: "https://openalex.org/",
      temporalCoverage: "1500/2026",
      inLanguage: isEn ? "en" : "zh-CN",
      keywords: keywordList,
      creator: creatorOrg,
      distribution: [
        {
          "@type": "DataDownload",
          name: isEn
            ? "TopicWind 48-Pool Flagship Venue Baseline Catalog (JSON)"
            : "TopicWind 48 刊会池与 546 本旗舰顶刊顶会年度基线目录 (JSON)",
          encodingFormat: "application/json",
          contentUrl: `${SITE_ORIGIN}/catalog/venue_pools_baseline.json`,
        },
        {
          "@type": "DataDownload",
          name: isEn
            ? "TopicWind Curated Frontier Tracks Benchmark Index (JSON)"
            : "TopicWind 28 个跨学科前沿赛道科学计量指标索引 (JSON)",
          encodingFormat: "application/json",
          contentUrl: `${SITE_ORIGIN}/packs/index.json`,
        },
      ],
    };
    graph.push(homeDataset);
  } else if (params.routeKind === "realm" && params.realm) {
    const homeItem = {
      "@type": "ListItem",
      position: 1,
      name: isEn ? "TopicWind" : "TopicWind · 知风",
      item: isEn ? `${SITE_ORIGIN}/?lang=en` : `${SITE_ORIGIN}/`,
    };
    const realmItem = {
      "@type": "ListItem",
      position: 2,
      name: isEn
        ? `${params.realm.roman} · ${params.realm.titleEn}`
        : `${params.realm.roman} · ${params.realm.titleZh}`,
      item: params.canonicalUrl,
    };
    graph.push({
      "@type": "CollectionPage",
      "@id": `${params.canonicalUrl}#page`,
      url: params.canonicalUrl,
      name: params.title,
      description: params.description,
      inLanguage: isEn ? "en" : "zh-CN",
      keywords: params.keywords,
      isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
    });
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [homeItem, realmItem],
    });
  } else if (params.routeKind === "pack" && params.pack) {
    const packRealm = REALM_SEO_CATALOG[params.pack.realmId] || REALM_SEO_CATALOG["cs-ai"];
    const breadcrumbItems: Record<string, unknown>[] = [
      {
        "@type": "ListItem",
        position: 1,
        name: isEn ? "TopicWind" : "TopicWind · 知风",
        item: isEn ? `${SITE_ORIGIN}/?lang=en` : `${SITE_ORIGIN}/`,
      },
    ];
    if (packRealm) {
      breadcrumbItems.push({
        "@type": "ListItem",
        position: 2,
        name: isEn
          ? `${packRealm.roman} · ${packRealm.titleEn}`
          : `${packRealm.roman} · ${packRealm.titleZh}`,
        item: isEn
          ? `${SITE_ORIGIN}/realm/${packRealm.slug}?lang=en`
          : `${SITE_ORIGIN}/realm/${packRealm.slug}`,
      });
    }
    breadcrumbItems.push({
      "@type": "ListItem",
      position: breadcrumbItems.length + 1,
      name: isEn ? params.pack.titleEn : params.pack.titleZh,
      item: params.canonicalUrl,
    });
    graph.push({
      "@type": "TechArticle",
      "@id": `${params.canonicalUrl}#report`,
      headline: isEn ? params.pack.titleEn : params.pack.titleZh,
      description: params.description,
      url: params.canonicalUrl,
      image: [`${SITE_ORIGIN}/og-cover.png`],
      datePublished: "2026-12-08T00:00:00Z",
      dateModified: "2026-12-08T00:00:00Z",
      inLanguage: isEn ? "en" : "zh-CN",
      keywords: params.keywords,
      author: {
        "@type": "Organization",
        "@id": `${SITE_ORIGIN}/#organization`,
        name: orgName,
        url: `${SITE_ORIGIN}/`,
      },
      publisher: {
        "@type": "Organization",
        "@id": `${SITE_ORIGIN}/#organization`,
        name: orgName,
        url: `${SITE_ORIGIN}/`,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_ORIGIN}/og-cover.png`,
          width: 1200,
          height: 630,
        },
      },
      about: isEn ? params.pack.poolShortEn : params.pack.poolShortZh,
    });
    const packJsonUrl = `${SITE_ORIGIN}/packs/${encodeURIComponent(params.pack.packId)}.json`;
    const packDatasetDescription = isEn
      ? `${params.description} Curated TopicWind scientometric time-series JSON dataset covering flagship venue publication share, CAGR momentum, and preprint lead-lag.`
      : `${params.description} 由 TopicWind 知风基于 OpenAlex 文献库构建的专项科研趋势 JSON 数据集，包含旗舰刊会版面份额演化、复合增速与预印本前哨剪刀差序列。`;
    graph.push({
      "@type": "Dataset",
      "@id": `${params.canonicalUrl}#dataset`,
      name: isEn ? `${params.pack.titleEn} Dataset` : `${params.pack.titleZh} 数据集`,
      description: packDatasetDescription.slice(0, 5000),
      url: params.canonicalUrl,
      ...(isEn ? { sameAs: `${SITE_ORIGIN}/?pack=${encodeURIComponent(params.pack.packId)}` } : {}),
      identifier: packJsonUrl,
      license: "https://creativecommons.org/publicdomain/zero/1.0/",
      isAccessibleForFree: true,
      isBasedOn: "https://openalex.org/",
      temporalCoverage: "2021/2026",
      inLanguage: isEn ? "en" : "zh-CN",
      keywords: keywordList,
      creator: creatorOrg,
      distribution: [
        {
          "@type": "DataDownload",
          name: isEn
            ? `${params.pack.titleEn} (JSON)`
            : `${params.pack.titleZh} (JSON)`,
          encodingFormat: "application/json",
          contentUrl: packJsonUrl,
        },
      ],
    });
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbItems,
    });
  }

  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replace(/</g, "\\u003c");
}

export function resolveSeoMeta(input: SeoRouteInput): ResolvedSeoMeta {
  const searchParams = new URLSearchParams(input.search || "");
  const urlLangParam = (searchParams.get("lang") || "").trim().toLowerCase();
  const lang: SeoLocale =
    input.langOverride ?? (urlLangParam === "en" ? "en" : "zh");
  const isEn = lang === "en";
  const htmlLang = isEn ? "en" : "zh-CN";
  const ogSiteName = isEn ? "TopicWind" : "TopicWind · 知风";
  const ogImage = `${SITE_ORIGIN}/og-cover.png`;
  const ogImageAlt = isEn ? HOMEPAGE_SEO_EN.ogImageAlt : HOMEPAGE_SEO_ZH.ogImageAlt;

  const packParam = (searchParams.get("pack") || "").trim();
  const pack = packParam ? PACK_SEO_CATALOG[packParam] : undefined;
  const rawQuery = (searchParams.get("q") || "").trim();
  const realmSlug = parseRealmSlug(input.pathname || "/", searchParams);
  const realm = realmSlug ? REALM_SEO_CATALOG[realmSlug] : undefined;

  // 1. Curated Frontier Pack Route (`/?pack=<packId>`)
  if (pack) {
    const realmInfo = REALM_SEO_CATALOG[pack.realmId];
    const title = isEn
      ? `${pack.titleEn} (${pack.poolShortEn}) | TopicWind`
      : `${pack.titleZh} · ${pack.poolShortZh}趋势 | TopicWind · 知风`;
    const h1 = isEn
      ? `${pack.titleEn} — ${pack.poolShortEn} Research Trend Report`
      : `${pack.titleZh} — ${pack.poolShortZh}版面份额与趋势报告`;
    const kicker = realmInfo
      ? isEn
        ? `TopicWind · ${realmInfo.roman} · ${realmInfo.titleEn} (${pack.preprintServer})`
        : `TopicWind · 知风 · ${realmInfo.roman} · ${realmInfo.titleZh} (${pack.preprintServer})`
      : isEn
        ? `TopicWind Frontier Track (${pack.preprintServer})`
        : `TopicWind · 知风科研风向赛道 (${pack.preprintServer})`;
    const description = isEn
      ? `${pack.subtitleEn} Track inflation-adjusted publication share in ${pack.poolShortEn} (${pack.sharePctRecent}% recent share) with ${pack.preprintServer} preprint lead-lag on TopicWind.`
      : `${pack.subtitleZh} 在 ${pack.poolShortZh} 中的去通胀版面份额为 ${pack.sharePctRecent}%，联动 ${pack.preprintServer} 预印本前哨剪刀差与白盒审计。`;
    const ogDescription = isEn ? pack.subtitleEn : pack.subtitleZh;
    const keywords = isEn
      ? mergeKeywords(pack.keywordsEn, [
          pack.titleEn,
          pack.poolShortEn,
          pack.preprintServer,
          ...(realmInfo?.keywordsEn || []),
          "TopicWind",
          "academic trends",
        ])
      : mergeKeywords(pack.keywordsZh, [
          pack.titleZh,
          pack.poolShortZh,
          pack.preprintServer,
          ...(realmInfo?.keywordsZh || []),
          "TopicWind",
          "知风",
          "学术趋势",
        ]);
    const zhAlternateUrl = `${SITE_ORIGIN}/?pack=${encodeURIComponent(pack.packId)}`;
    const enAlternateUrl = `${SITE_ORIGIN}/?lang=en&pack=${encodeURIComponent(pack.packId)}`;
    const canonicalUrl = isEn ? enAlternateUrl : zhAlternateUrl;
    const jsonLdSafe = buildJsonLd({
      lang,
      routeKind: "pack",
      title,
      description,
      canonicalUrl,
      keywords,
      pack,
    });
    const ssrBodyHtml = input.skipSsrBody
      ? ""
      : buildSsrBodyHtml({
          lang,
          kicker,
          h1,
          description,
          zhAlternateUrl,
          enAlternateUrl,
        });

    return {
      lang,
      htmlLang,
      routeKind: "pack",
      title,
      h1,
      description,
      ogDescription,
      keywords,
      robots: INDEXABLE_ROBOTS,
      canonicalUrl,
      zhAlternateUrl,
      enAlternateUrl,
      xDefaultUrl: zhAlternateUrl,
      ogType: "article",
      ogSiteName,
      ogLocale: isEn ? "en_US" : "zh_CN",
      ogLocaleAlternate: isEn ? "zh_CN" : "en_US",
      ogImage,
      ogImageAlt,
      jsonLdSafe,
      ssrBodyHtml,
    };
  }

  // 2. Dynamic Custom Search Query (`/?q=...`) -> Noindex, follow to protect crawl budget
  if (rawQuery) {
    const rawCombined = (input.topicLabelOverride || rawQuery)
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 64);
    const topicLabel = sanitizeInlineText(input.topicLabelOverride || rawQuery, 64);
    const poolLabel = sanitizeInlineText(
      input.poolShortOverride || searchParams.get("pool") || (isEn ? "Selected Venue Pool" : "所选刊会池"),
      44
    );
    const title = isEn
      ? `"${topicLabel}" in ${poolLabel} — Live Research Trend | TopicWind`
      : `「${topicLabel}」在 ${poolLabel} 的趋势分析 | TopicWind · 知风`;
    const h1 = isEn
      ? `"${rawCombined}" Research Trend Analysis in ${poolLabel}`
      : `「${rawCombined}」在 ${poolLabel} 的科研风向趋势分析`;
    const kicker = isEn
      ? `TopicWind Live Scientometric Query · ${poolLabel}`
      : `TopicWind · 知风实时科研风向检索 · ${poolLabel}`;
    const description = isEn
      ? `Live OpenAlex scientometric trend report for "${topicLabel}" across ${poolLabel}, measuring inflation-adjusted share, multi-preprint lead-lag & 2026* YTD trajectory.`
      : `TopicWind 知风实时分析「${topicLabel}」在 ${poolLabel} 中的去通胀版面份额、多预印本前哨剪刀差与 2026* YTD 爆发象限。`;
    const keywords = isEn
      ? mergeKeywords([topicLabel, poolLabel], HOMEPAGE_SEO_EN.keywords)
      : mergeKeywords([topicLabel, poolLabel], HOMEPAGE_SEO_ZH.keywords);
    const zhAlternateUrl = `${SITE_ORIGIN}/`;
    const enAlternateUrl = `${SITE_ORIGIN}/?lang=en`;
    const canonicalUrl = isEn ? enAlternateUrl : zhAlternateUrl;
    const jsonLdSafe = buildJsonLd({
      lang,
      routeKind: "query",
      title,
      description,
      canonicalUrl,
      keywords,
    });
    const ssrBodyHtml = input.skipSsrBody
      ? ""
      : buildSsrBodyHtml({
          lang,
          kicker,
          h1,
          description,
          zhAlternateUrl,
          enAlternateUrl,
        });

    return {
      lang,
      htmlLang,
      routeKind: "query",
      title,
      h1,
      description,
      ogDescription: description,
      keywords,
      robots: NOINDEX_ROBOTS,
      canonicalUrl,
      zhAlternateUrl,
      enAlternateUrl,
      xDefaultUrl: zhAlternateUrl,
      ogType: "website",
      ogSiteName,
      ogLocale: isEn ? "en_US" : "zh_CN",
      ogLocaleAlternate: isEn ? "zh_CN" : "en_US",
      ogImage,
      ogImageAlt,
      jsonLdSafe,
      ssrBodyHtml,
    };
  }

  // 3. Knowledge Realm Channel Route (`/realm/:slug`)
  if (realm) {
    const title = isEn ? realm.seoTitleEn : realm.seoTitleZh;
    const h1 = isEn
      ? `${realm.roman} · ${realm.titleEn} — Flagship Venue & Preprint Trends`
      : `${realm.roman} · ${realm.titleZh} — 顶刊顶会科研趋势与预印本前哨风向`;
    const kicker = isEn
      ? `TopicWind Knowledge Realm ${realm.roman} · Default Preprint: ${realm.defaultPreprint} · Half-Life: ${realm.citedHalfLifeYears}y`
      : `TopicWind · 知风知识总域 ${realm.roman} · 默认预印本：${realm.defaultPreprint} · 引用半衰期：${realm.citedHalfLifeYears} 年`;
    const description = isEn ? realm.descriptionEn : realm.descriptionZh;
    const keywords = isEn
      ? mergeKeywords(realm.keywordsEn, HOMEPAGE_SEO_EN.keywords)
      : mergeKeywords(realm.keywordsZh, HOMEPAGE_SEO_ZH.keywords);
    const zhAlternateUrl = `${SITE_ORIGIN}/realm/${realm.slug}`;
    const enAlternateUrl = `${SITE_ORIGIN}/realm/${realm.slug}?lang=en`;
    const canonicalUrl = isEn ? enAlternateUrl : zhAlternateUrl;
    const jsonLdSafe = buildJsonLd({
      lang,
      routeKind: "realm",
      title,
      description,
      canonicalUrl,
      keywords,
      realm,
    });
    const ssrBodyHtml = input.skipSsrBody
      ? ""
      : buildSsrBodyHtml({
          lang,
          kicker,
          h1,
          description,
          zhAlternateUrl,
          enAlternateUrl,
        });

    return {
      lang,
      htmlLang,
      routeKind: "realm",
      title,
      h1,
      description,
      ogDescription: description,
      keywords,
      robots: INDEXABLE_ROBOTS,
      canonicalUrl,
      zhAlternateUrl,
      enAlternateUrl,
      xDefaultUrl: zhAlternateUrl,
      ogType: "website",
      ogSiteName,
      ogLocale: isEn ? "en_US" : "zh_CN",
      ogLocaleAlternate: isEn ? "zh_CN" : "en_US",
      ogImage,
      ogImageAlt,
      jsonLdSafe,
      ssrBodyHtml,
    };
  }

  // 4. Homepage (`/`)
  const home = isEn ? HOMEPAGE_SEO_EN : HOMEPAGE_SEO_ZH;
  const h1 = isEn
    ? "TopicWind — Academic Research & Flagship Venue Trend Radar"
    : "TopicWind · 知风 — 知学术之风，察前沿之潮：全学科顶刊顶会科研风向雷达";
  const kicker = isEn
    ? "8 Realms · 48-Pool Containment Tree · 546 Flagship Venues · 6 Preprint Routers"
    : "8 大均衡知识总域 · 48 层级目录树 · 546 去重旗舰顶刊顶会 · 6 大预印本前哨路由";
  const keywords = home.keywords.join(", ");
  const zhAlternateUrl = `${SITE_ORIGIN}/`;
  const enAlternateUrl = `${SITE_ORIGIN}/?lang=en`;
  const canonicalUrl = isEn ? enAlternateUrl : zhAlternateUrl;
  const jsonLdSafe = buildJsonLd({
    lang,
    routeKind: "home",
    title: home.title,
    description: home.description,
    canonicalUrl,
    keywords,
  });
  const ssrBodyHtml = input.skipSsrBody
    ? ""
    : buildSsrBodyHtml({
        lang,
        kicker,
        h1,
        description: home.description,
        zhAlternateUrl,
        enAlternateUrl,
        isHome: true,
      });

  return {
    lang,
    htmlLang,
    routeKind: "home",
    title: home.title,
    h1,
    description: home.description,
    ogDescription: home.ogDescription,
    keywords,
    robots: INDEXABLE_ROBOTS,
    canonicalUrl,
    zhAlternateUrl,
    enAlternateUrl,
    xDefaultUrl: zhAlternateUrl,
    ogType: "website",
    ogSiteName,
    ogLocale: isEn ? "en_US" : "zh_CN",
    ogLocaleAlternate: isEn ? "zh_CN" : "en_US",
    ogImage,
    ogImageAlt,
    jsonLdSafe,
    ssrBodyHtml,
  };
}
