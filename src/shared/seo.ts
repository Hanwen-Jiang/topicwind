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

function buildSsrBodyHtml(params: {
  lang: SeoLocale;
  kicker: string;
  h1: string;
  description: string;
  zhAlternateUrl: string;
  enAlternateUrl: string;
}): string {
  const isEn = params.lang === "en";
  const geoSummary = isEn
    ? "TopicWind indexes 250M+ OpenAlex scholarly works across 26 disciplines, 8 balanced knowledge realms, a 48-pool containment tree covering 546 deduplicated flagship journals and conferences, 6 preprint lead-lag routers (arXiv, bioRxiv, medRxiv, ChemRxiv, SSRN, PsyArXiv), and citation half-life calibration from 1500 to 2026* YTD."
    : "TopicWind · 知风基于 OpenAlex 2.5 亿+ 全球文献与全部 26 个一级学科，构建八大均衡知识总域、48 个四级包含刊会池（546 本去重旗舰顶刊顶会）、6 大预印本前哨时滞路由（arXiv / bioRxiv / medRxiv / ChemRxiv / SSRN / PsyArXiv）及引用半衰期公平校准（1500–2026* YTD）。";

  const realmHeading = isEn
    ? "Knowledge Realms & Cross-Disciplinary Convergence"
    : "八大均衡知识总域与跨界收敛频道";
  const packsHeading = isEn
    ? "Curated Frontier Research Reports (28 Tracks)"
    : "跨学科前沿科研风向报告（28 条预设赛道）";

  const homeHref = isEn ? "/?lang=en" : "/";
  const homeLabel = isEn ? "All Realms Overview" : "全人类科学总览";
  const altHref = toRelativePath(isEn ? params.zhAlternateUrl : params.enAlternateUrl);
  const altLabel = isEn ? "Chinese Edition (zh-CN)" : "English Edition";

  const realmLinks = Object.values(REALM_SEO_CATALOG)
    .map((r) => {
      const href = isEn ? `/realm/${r.slug}?lang=en` : `/realm/${r.slug}`;
      const label = isEn ? `${r.roman} · ${r.titleEn}` : `${r.roman} · ${r.titleZh}`;
      return `<a href="${escapeHtml(href)}" class="rounded-full border border-neutral-200 px-3 py-1 hover:border-teal-600 dark:border-neutral-800">${escapeHtml(label)}</a>`;
    })
    .join("");

  const packItems = Object.values(PACK_SEO_CATALOG)
    .map((p) => {
      const href = isEn
        ? `/?lang=en&pack=${encodeURIComponent(p.packId)}`
        : `/?pack=${encodeURIComponent(p.packId)}`;
      const label = isEn
        ? `${p.titleEn} (${p.poolShortEn})`
        : `${p.titleZh} · ${p.poolShortZh}`;
      const sub = isEn ? p.subtitleEn : p.subtitleZh;
      return `<li><a href="${escapeHtml(href)}" class="font-medium text-neutral-950 underline decoration-neutral-300 underline-offset-4 hover:text-teal-700 dark:text-neutral-50">${escapeHtml(label)}</a> — ${escapeHtml(sub)}</li>`;
    })
    .join("");

  return [
    `<main class="mx-auto max-w-5xl px-4 pt-14 pb-16 text-neutral-950 dark:text-neutral-50">`,
    `<header class="mx-auto max-w-3xl space-y-3 text-center">`,
    `<p class="text-xs font-medium tracking-wide text-teal-700 dark:text-teal-400">${escapeHtml(params.kicker)}</p>`,
    `<h1 class="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl">${escapeHtml(params.h1)}</h1>`,
    `<p class="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">${escapeHtml(params.description)}</p>`,
    `<p class="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">${escapeHtml(geoSummary)}</p>`,
    `</header>`,
    `<section class="mt-10 space-y-3">`,
    `<h2 class="text-base font-bold text-neutral-950 dark:text-white">${escapeHtml(realmHeading)}</h2>`,
    `<nav aria-label="${escapeHtml(realmHeading)}" class="flex flex-wrap gap-2 text-sm">`,
    `<a href="${escapeHtml(homeHref)}" class="rounded-full border border-neutral-200 px-3 py-1 hover:border-teal-600 dark:border-neutral-800">${escapeHtml(homeLabel)}</a>`,
    realmLinks,
    `<a href="${escapeHtml(altHref)}" class="rounded-full border border-neutral-200 px-3 py-1 hover:border-teal-600 dark:border-neutral-800">${escapeHtml(altLabel)}</a>`,
    `</nav>`,
    `</section>`,
    `<section class="mt-10 space-y-3">`,
    `<h2 class="text-base font-bold text-neutral-950 dark:text-white">${escapeHtml(packsHeading)}</h2>`,
    `<ul class="grid gap-2 text-sm text-neutral-600 sm:grid-cols-2 dark:text-neutral-400">${packItems}</ul>`,
    `</section>`,
    `</main>`,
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
    const ssrBodyHtml = buildSsrBodyHtml({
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
    const ssrBodyHtml = buildSsrBodyHtml({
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
    const ssrBodyHtml = buildSsrBodyHtml({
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
  const ssrBodyHtml = buildSsrBodyHtml({
    lang,
    kicker,
    h1,
    description: home.description,
    zhAlternateUrl,
    enAlternateUrl,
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
