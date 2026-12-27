import {
  ALL_YEARS,
  ARXIV_SOURCE_ID,
  CURRENT_MONTH_KEY,
  METHOD_OVERLAY_PRESETS,
  PARTIAL_YEAR,
  WINDOW_YEARS,
  buildFunnelLayer,
  buildPreprintLeadLag,
  buildQuadrantItems,
  compileOpenAlexSearch,
  enumerateMonths,
  enumerateYears,
  extractMethodsBenchmarksAndAudit,
  extractQueryTokens,
  lastDayOfMonth,
  normalizeTimeAxisConfig,
  reconstructAbstract,
  sanitizeSearchClause,
} from "../src/shared/analytics";
import { classifyAcademicDomain } from "../src/shared/domainClassifier";
import {
  buildLocalQueryPlanAndSuggestions,
  formatOpenAlexTermAsQuery,
  hasCjk,
  resolvePoolZhLabel,
  type SmartQueryPlan,
  type SmartSuggestItem,
  type SuggestApiResponse,
} from "../src/shared/queryPlanner";
import {
  computeTrackImpactMetrics,
  scorePaperWithPreset,
} from "../src/shared/impactScoring";
import {
  fetchBatchSourceStats,
  getCachedSourceStats,
  normalizeOpenAlexSourceId,
  resolveActivePreprintRuntime,
  resolvePoolSourceIds,
} from "./preprintResolver";
import type {
  DomainBreakdownRow,
  LensQuerySpec,
  MonthlyRawSeries,
  RepresentativePaper,
  UniversalLensReport,
  VenueAffinityItem,
  VenueBaselineCatalog,
  VenuePoolMeta,
} from "../src/types/lens";

export interface Env {
  ASSETS: Fetcher;
  LENS_CACHE?: KVNamespace;
  OPENALEX_POLITE_EMAIL?: string;
  OPENALEX_API_KEY?: string;
  CACHE_L1_TTL_SECONDS?: string;
  CACHE_L2_TTL_SECONDS?: string;
  MAX_CONCURRENT_OA?: string;
}

const DOMAIN_ORDER: [string, string, string][] = [
  ["ai", "人工智能", "人工智能"],
  ["cg", "计算机图形学与多媒体", "图形与多媒体"],
  ["hci", "人机交互与普适计算", "人机交互与普适"],
  ["cross", "交叉/综合/新兴", "交叉与综合"],
  ["sec", "网络与信息安全", "网络与安全"],
  ["net", "计算机网络", "计算机网络"],
  ["db", "数据库/数据挖掘/内容检索", "数据库与挖掘"],
  ["arch", "计算机体系结构/存储系统", "体系结构与系统"],
  ["se", "软件工程与语言", "软件与语言"],
  ["theory", "计算机科学理论", "计算机理论"],
];

function chunkList<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;
  const workers = Array.from({ length: Math.min(limit, Math.max(1, items.length)) }, async () => {
    while (nextIdx < items.length) {
      const current = nextIdx++;
      if (current > 0) {
        await new Promise((r) => setTimeout(r, 110 * (current % limit)));
      }
      results[current] = await fn(items[current], current);
    }
  });
  await Promise.all(workers);
  return results;
}

async function oaFetchJson(path: string, env: Env, userApiKey?: string): Promise<any> {
  const sep = path.includes("?") ? "&" : "?";
  const email = env.OPENALEX_POLITE_EMAIL || "root@nsnzd.com";
  const apiKey = (userApiKey || env.OPENALEX_API_KEY || "").trim();
  const keyParam = apiKey ? `&api_key=${encodeURIComponent(apiKey)}` : "";
  const url = `https://api.openalex.org/${path}${sep}mailto=${encodeURIComponent(email)}${keyParam}`;
  const headers: Record<string, string> = {
    "User-Agent": `FieldPulse/2.0 (mailto:${email})`,
    Accept: "application/json",
  };

  let lastErr: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const resp = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(12000),
      });
      if (resp.status === 429) {
        const body = await resp.text();
        const rem = resp.headers.get("x-ratelimit-remaining");
        if (
          rem === "0" ||
          body.toLowerCase().includes("daily budget") ||
          body.toLowerCase().includes("plan upgrade required")
        ) {
          throw new Error(
            "当前网络节点今日 OpenAlex 匿名免费额度已用尽，请稍后重试或配置免费 OpenAlex API Key"
          );
        }
        const retrySec = Number(resp.headers.get("retry-after") || "0");
        const backoffMs =
          retrySec > 0
            ? Math.min(4000, retrySec * 1000)
            : Math.min(4000, 650 * Math.pow(2, attempt) + Math.floor(Math.random() * 350));
        lastErr = new Error("OpenAlex HTTP 429");
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      if (resp.status >= 500) {
        const backoffMs = Math.min(4000, 650 * Math.pow(2, attempt) + Math.floor(Math.random() * 350));
        lastErr = new Error(`OpenAlex HTTP ${resp.status}`);
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      if (!resp.ok) {
        const body = await resp.text();
        throw new Error(`OpenAlex HTTP ${resp.status}: ${body.slice(0, 180)}`);
      }
      return await resp.json();
    } catch (err) {
      lastErr = err;
      if (
        err instanceof Error &&
        (err.message.includes("OpenAlex 匿名免费额度已用尽") ||
          (err.message.startsWith("OpenAlex HTTP 4") && !err.message.includes("429")))
      ) {
        throw err;
      }
      if (attempt < 3) {
        const backoffMs = Math.min(4000, 650 * Math.pow(2, attempt) + Math.floor(Math.random() * 350));
        await new Promise((r) => setTimeout(r, backoffMs));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function encodeFilter(filterExpr: string): string {
  // Keep OpenAlex structural separators : , | unencoded for readability/compatibility while encoding spaces/quotes/operators
  return encodeURIComponent(filterExpr)
    .replace(/%3A/g, ":")
    .replace(/%2C/g, ",")
    .replace(/%7C/g, "|");
}

const NON_SCHOLARLY_WIKI_RE =
  /\b(film|television series|tv series|episode|seasons?|album|song|discography|single|soundtrack|music video|video game|manga|anime|comic|novel|list of|disambiguation|basketball|footballer|soccer|cricketer|politician|actress|actor|singer|youtuber|internet celebrity)\b/i;

const NON_SCHOLARLY_WIKI_CJK_RE =
  /(电视剧|電視劇|电视连续剧|電視連續劇|连续剧|連續劇|网络剧|網路劇|网剧|網劇|电影|電影|动画|動畫|动漫|動漫|漫画|漫畫|小说|小說|武侠|武俠|综艺|綜藝|真人秀|单曲|單曲|专辑|專輯|唱片|歌曲|演唱会|演唱會|电子游戏|電子遊戲|手机游戏|手機遊戲|手游|手遊|演员|演員|歌手|艺人|藝人|运动员|運動員|足球员|足球員|政治人物|消歧义|消歧義|列表$)/;

const NON_SCHOLARLY_WIKI_CJK_BIO_RE =
  /(\d{4}年.*出生|(?:中国|中國|香港|台湾|台灣|日本|韩国|韓國|美国|美國)(?:大陆|大陸)?(?:男|女)(?:演员|演員|歌手|艺人|藝人))/;

async function oaSuggestJson(path: string, env: Env): Promise<any | null> {
  const sep = path.includes("?") ? "&" : "?";
  const email = env.OPENALEX_POLITE_EMAIL || "root@nsnzd.com";
  const apiKey = (env.OPENALEX_API_KEY || "").trim();
  const keyParam = apiKey ? `&api_key=${encodeURIComponent(apiKey)}` : "";
  const url = `https://api.openalex.org/${path}${sep}mailto=${encodeURIComponent(email)}${keyParam}`;
  try {
    const resp = await fetch(url, {
      headers: {
        "User-Agent": `TopicWind/2.0 (https://topicwind.com; mailto:${email})`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(2400),
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  }
}

export interface WikiBridgeConcept {
  zhTitle: string;
  enTitle: string;
  query: string;
  description: string;
}

function isScholarlyWikiCandidate(enTitle: string, description = "", zhTitle = ""): boolean {
  if (!enTitle || enTitle.length > 72) return false;
  if (/^\d{3,4}/.test(enTitle) && /\b(film|album|year|season)\b/i.test(description)) return false;
  if (NON_SCHOLARLY_WIKI_RE.test(enTitle) || NON_SCHOLARLY_WIKI_RE.test(description)) return false;
  if (
    NON_SCHOLARLY_WIKI_CJK_RE.test(description) ||
    NON_SCHOLARLY_WIKI_CJK_RE.test(zhTitle) ||
    NON_SCHOLARLY_WIKI_CJK_BIO_RE.test(description)
  ) {
    return false;
  }
  if (/\b(born \d{4}|chinese politician|american actor|japanese|dynasty|era)\b/i.test(description)) {
    return false;
  }
  return /[A-Za-z]{2,}/.test(enTitle);
}

export async function resolveWikipediaEnglishConcepts(
  query: string,
  env: Env
): Promise<WikiBridgeConcept[]> {
  const q = query.trim().slice(0, 80);
  if (!q) return [];
  const email = env.OPENALEX_POLITE_EMAIL || "root@nsnzd.com";
  const headers = {
    "User-Agent": `TopicWind/2.0 (https://topicwind.com; mailto:${email})`,
    Accept: "application/json",
  };
  const isCjk = hasCjk(q);

  try {
    if (isCjk) {
      const params = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: q,
        gsrlimit: "8",
        prop: "langlinks|description",
        lllang: "en",
        redirects: "1",
        format: "json",
      });
      const resp = await fetch(`https://zh.wikipedia.org/w/api.php?${params.toString()}`, {
        headers,
        signal: AbortSignal.timeout(2200),
      });
      if (!resp.ok) return [];
      const data = (await resp.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              index?: number;
              title?: string;
              description?: string;
              langlinks?: Array<{ "*": string }>;
            }
          >;
        };
      };
      const pages = Object.values(data?.query?.pages || {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );
      const out: WikiBridgeConcept[] = [];
      const seenEn = new Set<string>();
      for (const p of pages) {
        const enTitle = p.langlinks?.[0]?.["*"]?.trim();
        if (!enTitle) continue;
        const desc = (p.description || "").trim();
        const zhTitle = String(p.title || "");
        if (!isScholarlyWikiCandidate(enTitle, desc, zhTitle)) continue;
        const formatted = formatOpenAlexTermAsQuery(enTitle, "keyword");
        if (!formatted) continue;
        const key = formatted.toLowerCase();
        if (seenEn.has(key)) continue;
        seenEn.add(key);
        out.push({
          zhTitle: zhTitle || q,
          enTitle,
          query: formatted,
          description: desc.slice(0, 120),
        });
        if (out.length >= 4) break;
      }
      return out;
    }

    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: q,
      gsrlimit: "6",
      prop: "description",
      redirects: "1",
      format: "json",
    });
    const resp = await fetch(`https://en.wikipedia.org/w/api.php?${params.toString()}`, {
      headers,
      signal: AbortSignal.timeout(2000),
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      query?: {
        pages?: Record<string, { index?: number; title?: string; description?: string }>;
      };
    };
    const pages = Object.values(data?.query?.pages || {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );
    const out: WikiBridgeConcept[] = [];
    for (const p of pages) {
      const enTitle = String(p.title || "").trim();
      const desc = (p.description || "").trim();
      if (!isScholarlyWikiCandidate(enTitle, desc)) continue;
      const formatted = formatOpenAlexTermAsQuery(enTitle, "keyword");
      if (!formatted) continue;
      out.push({
        zhTitle: enTitle,
        enTitle,
        query: formatted,
        description: desc.slice(0, 120),
      });
      if (out.length >= 3) break;
    }
    return out;
  } catch {
    return [];
  }
}

function extractEnglishLookupSeed(rawInput: string, plan: SmartQueryPlan | null): string {
  if (plan?.booleanQuery) {
    const quoted = Array.from(plan.booleanQuery.matchAll(/"([^"]+)"/g)).map((m) => m[1]);
    if (quoted.length > 0 && quoted[0].length >= 3) {
      return quoted[0].slice(0, 60);
    }
    const stripped = plan.booleanQuery
      .replace(/[()"]/g, " ")
      .replace(/\b(?:OR|AND|NOT)\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (stripped) return stripped.split(" ").slice(0, 3).join(" ").slice(0, 60);
  }
  return rawInput
    .replace(/[()"]/g, " ")
    .replace(/\b(?:OR|AND|NOT)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

export async function suggestOpenAlexTopics(
  query: string,
  env: Env,
  poolId?: string
): Promise<SuggestApiResponse> {
  const q = query.trim().slice(0, 120);
  if (!q) return { plan: null, results: [] };

  const local = buildLocalQueryPlanAndSuggestions(q, poolId);
  const inputHasCjk = hasCjk(q);

  let wikiConcepts: WikiBridgeConcept[] = [];
  if (inputHasCjk && !local.plan) {
    // Fuzzy encyclopedia hits are not translations. Never silently substitute
    // a related page for a compound query or an unknown research term.
    wikiConcepts = (await resolveWikipediaEnglishConcepts(q, env))
      .filter(c => c.zhTitle.replace(/\s/g, "") === q.replace(/\s/g, ""));
  }

  let enSeed = "";
  if (local.plan) {
    enSeed = extractEnglishLookupSeed(q, local.plan);
  } else if (wikiConcepts.length > 0) {
    enSeed = wikiConcepts[0].enTitle.replace(/\s*\([^)]+\)$/, "").slice(0, 60);
  } else if (!inputHasCjk) {
    enSeed = extractEnglishLookupSeed(q, null);
  }

  const oaKeywordItems: SmartSuggestItem[] = [];
  const oaTopicItems: SmartSuggestItem[] = [];

  if (enSeed && enSeed.length >= 2) {
    const [kwRes, topicRes] = await Promise.allSettled([
      oaSuggestJson(`autocomplete/keywords?q=${encodeURIComponent(enSeed)}`, env),
      oaSuggestJson(`autocomplete/topics?q=${encodeURIComponent(enSeed)}`, env),
    ]);

    if (kwRes.status === "fulfilled" && kwRes.value?.results) {
      for (const item of kwRes.value.results.slice(0, 6)) {
        const displayName = String(item.display_name || "").trim();
        const formatted = formatOpenAlexTermAsQuery(displayName, "keyword");
        if (!displayName || !formatted) continue;
        oaKeywordItems.push({
          id: `oa-kw-${String(item.id || displayName).replace("https://openalex.org/", "")}`,
          kind: "oa_keyword",
          titleZh: displayName,
          titleEn: displayName,
          displayName,
          query: formatted,
          worksCount: Number(item.works_count || 0),
          hint: String(item.hint || "").slice(0, 140),
          hintZh: String(item.hint || "OpenAlex 官方高频学术关键词").slice(0, 140),
          hintEn: String(item.hint || "OpenAlex canonical scholarly keyword").slice(0, 140),
        });
      }
    }

    if (topicRes.status === "fulfilled" && topicRes.value?.results) {
      for (const item of topicRes.value.results.slice(0, 5)) {
        const displayName = String(item.display_name || "").trim();
        const formatted = formatOpenAlexTermAsQuery(displayName, "topic");
        if (!displayName || !formatted) continue;
        oaTopicItems.push({
          id: `oa-tp-${String(item.id || displayName).replace("https://openalex.org/", "")}`,
          kind: "oa_topic",
          titleZh: displayName,
          titleEn: displayName,
          displayName,
          query: formatted,
          worksCount: Number(item.works_count || 0),
          hint: String(item.hint || "").slice(0, 140),
          hintZh: String(item.hint || "OpenAlex 学科主题簇（已自动转为精确组合检索词）").slice(0, 140),
          hintEn: String(item.hint || "OpenAlex topic cluster converted to boolean query").slice(0, 140),
        });
      }
    }
  }

  let plan = local.plan;
  if (!plan && wikiConcepts.length > 0) {
    const rawBool = wikiConcepts[0].query;
    const cleanBool = sanitizeSearchClause(rawBool, 210);
    const cls = classifyAcademicDomain({
      text: `${wikiConcepts.map((w) => `${w.enTitle} ${w.description}`).join(" ")} ${cleanBool}`,
    });
    const topWiki = wikiConcepts[0];
    plan = {
      originalInput: q,
      wasTranslated: true,
      isOptimizedExpansion: false,
      titleZh: `${topWiki.zhTitle}（${topWiki.enTitle.replace(/\s*\([^)]+\)$/, "")}）`,
      titleEn: topWiki.enTitle,
      booleanQuery: cleanBool,
      recommendedPoolId: cls.recommendedPoolId,
      excludeTerms: [],
      reasonZh: `通过跨语知识图谱将「${q}」转译为国际学术标准表达，并按领域匹配推荐「${resolvePoolZhLabel(
        cls.recommendedPoolId
      )}」。`,
      reasonEn: `Resolved colloquial/non-English input to scholarly English terminology inside recommended domain venues.`,
    };
  }

  const wikiItems: SmartSuggestItem[] = wikiConcepts.map((w, idx) => ({
    id: `wiki-bridge-${idx}`,
    kind: "bilingual_bridge",
    titleZh: `${w.zhTitle} → ${w.enTitle.replace(/\s*\([^)]+\)$/, "")}`,
    titleEn: w.enTitle,
    displayName: w.query,
    query: w.query,
    hintZh: w.description || "跨语概念映射英文规范术语",
    hintEn: w.description || "Bilingual encyclopedic-to-scholarly term mapping",
    recommendedPoolId: plan?.recommendedPoolId,
  }));

  const merged: SmartSuggestItem[] = [];
  const seenQ = new Set<string>();
  const addMerged = (items: SmartSuggestItem[]) => {
    for (const item of items) {
      const norm = item.query.toLowerCase().replace(/\s+/g, " ").trim();
      if (!norm || seenQ.has(norm)) continue;
      seenQ.add(norm);
      merged.push(item);
      if (merged.length >= 12) return;
    }
  };

  addMerged(local.results);
  addMerged(wikiItems);
  addMerged(oaKeywordItems);
  addMerged(oaTopicItems);

  return {
    plan,
    results: merged.slice(0, 12),
  };
}

export async function resolveExecutableQuerySpec(
  spec: LensQuerySpec,
  env: Env
): Promise<LensQuerySpec> {
  const raw = (spec.topicQuery || "").trim();
  if (!raw || !hasCjk(raw)) {
    return spec;
  }

  const suggestion = await suggestOpenAlexTopics(raw, env, spec.poolId);
  const plan = suggestion.plan;
  if (!plan || !plan.booleanQuery || hasCjk(plan.booleanQuery)) {
    return spec;
  }

  const cleanBool = sanitizeSearchClause(plan.booleanQuery, 220);
  if (!cleanBool) {
    return spec;
  }

  const mergedExcludes =
    spec.excludeTerms.length > 0 ? spec.excludeTerms : plan.excludeTerms || [];
  const shortPlanTitle = plan.titleZh.split("（")[0].split("：")[0].slice(0, 26);
  const label =
    spec.topicLabel && !hasCjk(spec.topicLabel)
      ? spec.topicLabel
      : `${raw.slice(0, 18)} · ${shortPlanTitle}`.slice(0, 44);

  return {
    ...spec,
    topicQuery: cleanBool,
    topicLabel: label,
    excludeTerms: mergedExcludes,
    translatedFrom: raw,
    recommendedPoolId: plan.recommendedPoolId,
  };
}

async function fetchYearGroups(filterExpr: string, env: Env): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  let cursor = "*";
  for (let page = 0; page < 3; page++) {
    const data = await oaFetchJson(
      `works?filter=${encodeFilter(filterExpr)}&group_by=publication_year&per_page=200&cursor=${encodeURIComponent(cursor)}`,
      env
    );
    const groups = data?.group_by || [];
    for (const g of groups) {
      const y = String(g.key || "");
      if (/^\d{4}$/.test(y)) {
        counts[y] = (counts[y] || 0) + Number(g.count || 0);
      }
    }
    const nextCursor = data?.meta?.next_cursor;
    if (!nextCursor || groups.length < 200) break;
    cursor = String(nextCursor);
  }
  return counts;
}

async function resolveMonthlyCounts(
  filterBases: string[],
  exactYearTotals: Record<string, number>,
  startMonth: string,
  endMonth: string,
  maxTotalSamplePages: number,
  env: Env
): Promise<Record<string, number>> {
  const months = enumerateMonths(startMonth, endMonth);
  const out: Record<string, number> = Object.fromEntries(months.map((ym) => [ym, 0]));
  if (months.length === 0) return out;

  const touchedYears = Array.from(new Set(months.map((ym) => ym.slice(0, 4)))).sort();
  const sumYearTotals = touchedYears.reduce((acc, y) => acc + (exactYearTotals[y] || 0), 0);
  if (sumYearTotals <= 0) return out;

  const startDate = `${startMonth}-01`;
  const endDate = lastDayOfMonth(endMonth);
  const perFilterBudget = Math.max(2, Math.floor(maxTotalSamplePages / Math.max(1, filterBases.length)));
  const rawMonth: Record<string, number> = {};
  let usedSampling = false;

  for (const baseFilter of filterBases) {
    const dateFilter = `${baseFilter},from_publication_date:${startDate},to_publication_date:${endDate},publication_date_precision:day|month`;
    const p1 = await oaFetchJson(
      `works?filter=${encodeFilter(dateFilter)}&select=id,publication_date&per_page=100&page=1`,
      env
    );
    const datedTotal = Number(p1?.meta?.count || 0);
    const ingestWorks = (list: any[]) => {
      for (const w of list || []) {
        const pd = String(w?.publication_date || "").slice(0, 7);
        if (pd in out) {
          rawMonth[pd] = (rawMonth[pd] || 0) + 1;
        }
      }
    };

    if (datedTotal > 0 && datedTotal <= perFilterBudget * 100) {
      ingestWorks(p1?.results || []);
      const totalPages = Math.min(perFilterBudget, Math.ceil(datedTotal / 100));
      if (totalPages > 1) {
        const extraPages = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);
        const pages = await mapLimit(extraPages, 3, (pg) =>
          oaFetchJson(
            `works?filter=${encodeFilter(dateFilter)}&select=id,publication_date&per_page=100&page=${pg}`,
            env
          )
        );
        for (const pg of pages) ingestWorks(pg?.results || []);
      }
    } else if (datedTotal > perFilterBudget * 100) {
      usedSampling = true;
      const sampleCount = Math.min(10000, perFilterBudget * 100);
      const samplePages = Array.from({ length: perFilterBudget }, (_, i) => i + 1);
      const pages = await mapLimit(samplePages, 3, (pg) =>
        oaFetchJson(
          `works?filter=${encodeFilter(dateFilter)}&sample=${sampleCount}&seed=42&select=id,publication_date&per_page=100&page=${pg}`,
          env
        )
      );
      for (const pg of pages) ingestWorks(pg?.results || []);
    }
  }

  // Annual-preserving integer calibration so monthly sums align accurately with exact annual totals
  const maxCurMoNum = Number(CURRENT_MONTH_KEY.slice(5, 7));
  for (const y of touchedYears) {
    const ymList = months.filter((ym) => ym.startsWith(`${y}-`));
    const yearTotal = exactYearTotals[y] || 0;
    if (yearTotal <= 0 || ymList.length === 0) continue;

    const fullMonthsInYear = y === PARTIAL_YEAR ? maxCurMoNum : 12;
    const targetTotal = Math.round(yearTotal * (ymList.length / Math.max(1, fullMonthsInYear)));
    if (targetTotal <= 0) continue;

    const rawSum = ymList.reduce((acc, ym) => acc + (rawMonth[ym] || 0), 0);
    const weights = ymList.map((ym) => {
      if (rawSum === 0) return 1;
      const v = rawMonth[ym] || 0;
      return usedSampling && rawSum < 18 ? v + 0.5 / ymList.length : v;
    });
    const wSum = weights.reduce((a, b) => a + b, 0) || 1;
    const exactFloats = weights.map((w) => (targetTotal * w) / wSum);
    const ints = exactFloats.map((v) => Math.floor(v));
    let remainder = targetTotal - ints.reduce((a, b) => a + b, 0);
    const remainders = exactFloats
      .map((v, idx) => ({ idx, frac: v - Math.floor(v) }))
      .sort((a, b) => b.frac - a.frac);
    for (let k = 0; k < remainder && k < remainders.length; k++) {
      ints[remainders[k].idx] += 1;
    }
    ymList.forEach((ym, idx) => {
      out[ym] = ints[idx];
    });
  }

  return out;
}

export async function executeLiveLensQuery(
  spec: LensQuerySpec,
  baseline: VenueBaselineCatalog,
  env: Env
): Promise<UniversalLensReport> {
  const pool: VenuePoolMeta | undefined = baseline.pools.find((p) => p.id === spec.poolId);
  if (!pool) {
    throw new Error(`未知的底座池 ID: ${spec.poolId}`);
  }

  const timeCfg = normalizeTimeAxisConfig(spec, spec.windowKey);
  const queriedYears = enumerateYears(timeCfg.startYear, timeCfg.endYear);
  const allTargetYears = Array.from(new Set([...ALL_YEARS, ...queriedYears])).sort();
  const qYearRange = `${timeCfg.startYear}-${timeCfg.endYear}`;
  const fullYearRange =
    timeCfg.startYear < 2021
      ? `${timeCfg.startYear}-${Math.max(2026, timeCfg.endYear)}`
      : "2021-2026";
  const issnCount = pool.issns?.length || 0;
  const hasUnresolvedIssns =
    pool.kind === "venue_curated" &&
    issnCount > 0 &&
    (!pool.uniqueSourceIds || pool.uniqueSourceIds.length < issnCount);
  const isDynamicDenomPool =
    hasUnresolvedIssns || Boolean(pool.needsLiveDenom) || pool.id === "field-all-global";
  const needsHistoricalPoolDenom =
    timeCfg.startYear < 2021 || timeCfg.endYear > 2026 || isDynamicDenomPool;

  // Split queriedYears cleanly into prior half and recent half (always including 2026* when selected!)
  const splitMid = Math.floor((timeCfg.startYear + timeCfg.endYear - 1) / 2);
  const priorYears =
    timeCfg.startYear === timeCfg.endYear
      ? [String(timeCfg.startYear - 1)]
      : enumerateYears(timeCfg.startYear, splitMid);
  const recentYears =
    timeCfg.startYear === timeCfg.endYear
      ? [String(timeCfg.endYear)]
      : enumerateYears(splitMid + 1, timeCfg.endYear);
  const priorRange = `${priorYears[0]}-${priorYears[priorYears.length - 1]}`;
  const recentRange = `${recentYears[0]}-${recentYears[recentYears.length - 1]}`;

  const overlayPreset = spec.overlayMethodId
    ? METHOD_OVERLAY_PRESETS.find((m) => m.id === spec.overlayMethodId)
    : undefined;
  const effectiveOverlayQuery = spec.overlayQuery?.trim() || overlayPreset?.query;
  const effectiveOverlayLabel =
    overlayPreset?.shortLabel ||
    (spec.overlayQuery?.trim() ? spec.overlayQuery.trim().slice(0, 24) : undefined);

  const searchMain = compileOpenAlexSearch(spec.topicQuery, spec.excludeTerms);
  const searchOverlay = effectiveOverlayQuery
    ? compileOpenAlexSearch(spec.topicQuery, spec.excludeTerms, effectiveOverlayQuery)
    : undefined;

  const resolvedSourceIds = await resolvePoolSourceIds(
    pool,
    (p) => oaFetchJson(p, env)
  );
  const activePreprint = await resolveActivePreprintRuntime(
    pool,
    spec.preprintServer,
    baseline,
    (p) => oaFetchJson(p, env),
    allTargetYears
  );

  const poolFilters: string[] =
    pool.kind === "venue_curated"
      ? resolvedSourceIds.length > 0
        ? chunkList(resolvedSourceIds, 100).map(
            (b) => `primary_location.source.id:${b.join("|")}`
          )
        : pool.issns && pool.issns.length > 0
          ? chunkList(pool.issns, 45).map(
              (b) => `primary_location.source.issn:${b.join("|")}`
            )
          : []
      : [
          pool.subfieldIds && pool.subfieldIds.length > 0
            ? `primary_topic.subfield.id:${pool.subfieldIds.join("|")},has_doi:true`
            : pool.fieldIds && pool.fieldIds.length > 0
              ? `primary_topic.field.id:${pool.fieldIds.join("|")},has_doi:true`
              : `has_doi:true`,
        ];

  const selectFields =
    "id,doi,display_name,publication_year,cited_by_count,fwci,citation_normalized_percentile,primary_location,abstract_inverted_index,primary_topic,is_retracted,is_pulled,pull_notice_works,type";

  interface TaskDef {
    kind: string;
    run: () => Promise<any>;
  }

  const tasks: TaskDef[] = [];
  for (let idx = 0; idx < poolFilters.length; idx++) {
    const pf = poolFilters[idx];
    tasks.push({
      kind: "topic_year",
      run: () =>
        fetchYearGroups(
          `${pf},publication_year:${fullYearRange},title_and_abstract.search:${searchMain}`,
          env
        ),
    });

    if (needsHistoricalPoolDenom) {
      tasks.push({
        kind: "pool_base_year",
        run: () => fetchYearGroups(`${pf},publication_year:${fullYearRange}`, env),
      });
    }

    if (pool.kind === "openalex_field") {
      tasks.push({
        kind: "src_rec",
        run: () =>
          oaFetchJson(
            `works?filter=${encodeFilter(`${pf},publication_year:${qYearRange},title_and_abstract.search:${searchMain}`)}&group_by=primary_location.source.id&per_page=40`,
            env
          ),
      });
    } else {
      tasks.push({
        kind: "src_rec",
        run: () =>
          oaFetchJson(
            `works?filter=${encodeFilter(`${pf},publication_year:${recentRange},title_and_abstract.search:${searchMain}`)}&group_by=primary_location.source.id&per_page=100`,
            env
          ),
      });
      tasks.push({
        kind: "src_pri",
        run: () =>
          oaFetchJson(
            `works?filter=${encodeFilter(`${pf},publication_year:${priorRange},title_and_abstract.search:${searchMain}`)}&group_by=primary_location.source.id&per_page=100`,
            env
          ),
      });
      if (needsHistoricalPoolDenom) {
        tasks.push({
          kind: "pool_src_rec",
          run: () =>
            oaFetchJson(
              `works?filter=${encodeFilter(`${pf},publication_year:${recentRange}`)}&group_by=primary_location.source.id&per_page=100`,
              env
            ),
        });
        tasks.push({
          kind: "pool_src_pri",
          run: () =>
            oaFetchJson(
              `works?filter=${encodeFilter(`${pf},publication_year:${priorRange}`)}&group_by=primary_location.source.id&per_page=100`,
              env
            ),
        });
      }
    }

    tasks.push({
      kind: "topic_rec",
      run: () =>
        oaFetchJson(
          `works?filter=${encodeFilter(`${pf},publication_year:${recentRange},title_and_abstract.search:${searchMain}`)}&group_by=primary_topic.id&per_page=20`,
          env
        ),
    });
    tasks.push({
      kind: "topic_pri",
      run: () =>
        oaFetchJson(
          `works?filter=${encodeFilter(`${pf},publication_year:${priorRange},title_and_abstract.search:${searchMain}`)}&group_by=primary_topic.id&per_page=40`,
          env
        ),
    });

    if (searchOverlay) {
      tasks.push({
        kind: "overlay_year",
        run: () =>
          fetchYearGroups(
            `${pf},publication_year:${fullYearRange},title_and_abstract.search:${searchOverlay}`,
            env
          ),
      });
    }

    tasks.push({
      kind: "works_top",
      run: () =>
        oaFetchJson(
          `works?filter=${encodeFilter(`${pf},publication_year:${qYearRange},title_and_abstract.search:${searchMain}`)}&select=${selectFields}&sort=cited_by_count:desc&per_page=35`,
          env
        ),
    });

    if (idx === 0) {
      const latestWinRange = `${Math.max(timeCfg.startYear, timeCfg.endYear - 1)}-${timeCfg.endYear}`;
      tasks.push({
        kind: "works_lat",
        run: () =>
          oaFetchJson(
            `works?filter=${encodeFilter(`${pf},publication_year:${latestWinRange},title_and_abstract.search:${searchMain}`)}&select=${selectFields}&sort=publication_date:desc,cited_by_count:desc&per_page=25`,
            env
          ),
      });
    }
  }

  if (spec.includeArxiv) {
    tasks.push({
      kind: "arxiv_year",
      run: () =>
        fetchYearGroups(
          `${activePreprint.filterExpr},publication_year:${fullYearRange},title_and_abstract.search:${searchMain}`,
          env
        ),
    });
    if (needsHistoricalPoolDenom) {
      tasks.push({
        kind: "arxiv_base_year",
        run: () =>
          fetchYearGroups(
            `${activePreprint.filterExpr},publication_year:${fullYearRange}`,
            env
          ),
      });
    }
  }

  const maxConcurrent = Math.max(2, Math.min(8, Number(env.MAX_CONCURRENT_OA || "4")));
  const responses = await mapLimit(tasks, maxConcurrent, async (t) => ({
    kind: t.kind,
    data: await t.run(),
  }));

  const poolYearTotal: Record<string, number> = { ...pool.totalByYear };
  const arxivYearTotal: Record<string, number> = { ...activePreprint.yearTotals };
  const topicByYear: Record<string, number> = Object.fromEntries(allTargetYears.map((y) => [y, 0]));
  const overlayByYear: Record<string, number> = Object.fromEntries(allTargetYears.map((y) => [y, 0]));
  const arxivByYear: Record<string, number> = Object.fromEntries(allTargetYears.map((y) => [y, 0]));
  const srcRecent: Record<string, number> = {};
  const srcRecentNames: Record<string, string> = {};
  const srcPrior: Record<string, number> = {};
  const poolSrcRec: Record<string, number> = {};
  const poolSrcPri: Record<string, number> = {};
  const topicRecMap: Record<string, { id: string; name: string; count: number }> = {};
  const topicPriMap: Record<string, number> = {};
  const rawTopWorks: any[] = [];
  const rawLatWorks: any[] = [];

  let didResetNewPoolDenom = false;
  for (const r of responses) {
    if (r.kind === "topic_year") {
      for (const [y, cnt] of Object.entries(r.data as Record<string, number>)) {
        topicByYear[y] = (topicByYear[y] || 0) + Number(cnt || 0);
      }
    } else if (r.kind === "overlay_year") {
      for (const [y, cnt] of Object.entries(r.data as Record<string, number>)) {
        overlayByYear[y] = (overlayByYear[y] || 0) + Number(cnt || 0);
      }
    } else if (r.kind === "arxiv_year") {
      for (const [y, cnt] of Object.entries(r.data as Record<string, number>)) {
        arxivByYear[y] = (arxivByYear[y] || 0) + Number(cnt || 0);
      }
    } else if (r.kind === "pool_base_year") {
      if (isDynamicDenomPool && !didResetNewPoolDenom) {
        for (const ry of allTargetYears) {
          poolYearTotal[ry] = 0;
        }
        didResetNewPoolDenom = true;
      }
      for (const [y, cnt] of Object.entries(r.data as Record<string, number>)) {
        if (!(y in pool.totalByYear) || isDynamicDenomPool) {
          poolYearTotal[y] = (poolYearTotal[y] || 0) + Number(cnt || 0);
        }
      }
    } else if (r.kind === "arxiv_base_year") {
      for (const [y, cnt] of Object.entries(r.data as Record<string, number>)) {
        if (!(y in activePreprint.yearTotals)) {
          arxivYearTotal[y] = (arxivYearTotal[y] || 0) + Number(cnt || 0);
        }
      }
    } else if (r.kind === "src_rec") {
      for (const g of r.data?.group_by || []) {
        const sid = String(g.key || "").replace("https://openalex.org/", "");
        if (!sid) continue;
        srcRecent[sid] = (srcRecent[sid] || 0) + Number(g.count || 0);
        if (g.key_display_name) srcRecentNames[sid] = String(g.key_display_name);
      }
    } else if (r.kind === "src_pri") {
      for (const g of r.data?.group_by || []) {
        const sid = String(g.key || "").replace("https://openalex.org/", "");
        if (!sid) continue;
        srcPrior[sid] = (srcPrior[sid] || 0) + Number(g.count || 0);
        if (g.key_display_name && !srcRecentNames[sid]) srcRecentNames[sid] = String(g.key_display_name);
      }
    } else if (r.kind === "pool_src_rec") {
      for (const g of r.data?.group_by || []) {
        const sid = String(g.key || "").replace("https://openalex.org/", "");
        if (!sid) continue;
        poolSrcRec[sid] = (poolSrcRec[sid] || 0) + Number(g.count || 0);
      }
    } else if (r.kind === "pool_src_pri") {
      for (const g of r.data?.group_by || []) {
        const sid = String(g.key || "").replace("https://openalex.org/", "");
        if (!sid) continue;
        poolSrcPri[sid] = (poolSrcPri[sid] || 0) + Number(g.count || 0);
      }
    } else if (r.kind === "topic_rec") {
      for (const g of r.data?.group_by || []) {
        const tid = String(g.key || "").replace("https://openalex.org/", "");
        if (!tid) continue;
        if (!topicRecMap[tid]) {
          topicRecMap[tid] = {
            id: tid,
            name: String(g.key_display_name || tid),
            count: 0,
          };
        }
        topicRecMap[tid].count += Number(g.count || 0);
      }
    } else if (r.kind === "topic_pri") {
      for (const g of r.data?.group_by || []) {
        const tid = String(g.key || "").replace("https://openalex.org/", "");
        if (!tid) continue;
        topicPriMap[tid] = (topicPriMap[tid] || 0) + Number(g.count || 0);
      }
    } else if (r.kind === "works_top") {
      rawTopWorks.push(...(r.data?.results || []));
    } else if (r.kind === "works_lat") {
      rawLatWorks.push(...(r.data?.results || []));
    }
  }

  const recentTopics = Object.values(topicRecMap)
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);
  const quadrantTopics = buildQuadrantItems(
    recentTopics,
    topicPriMap,
    poolYearTotal,
    priorYears,
    recentYears
  );

  const tokens = extractQueryTokens(spec.topicQuery);
  const overlayPatterns = overlayPreset
    ? overlayPreset.patterns
    : effectiveOverlayQuery
      ? extractQueryTokens(effectiveOverlayQuery).map((s) => s.toLowerCase())
      : [];

  const allSids = Array.from(new Set([...Object.keys(srcRecent), ...Object.keys(srcPrior)]));
  const paperSourceIds = [...rawTopWorks, ...rawLatWorks]
    .map((w) => normalizeOpenAlexSourceId(w?.primary_location?.source?.id))
    .filter(Boolean);
  const missingSourceIds = Array.from(
    new Set([...allSids, ...paperSourceIds])
  ).filter((sid) => !baseline.sourceOwner[sid]);
  if (missingSourceIds.length > 0) {
    await fetchBatchSourceStats(missingSourceIds, (p) => oaFetchJson(p, env));
  }

  const convertPaper = (w: any): RepresentativePaper => {
    const loc = w?.primary_location || {};
    const src = loc?.source || {};
    const sid = String(src?.id || "").replace("https://openalex.org/", "");
    const meta = baseline.sourceOwner[sid];
    const cachedStats = meta ? undefined : getCachedSourceStats(sid);
    const pt = w?.primary_topic || {};
    const absTxt = reconstructAbstract(w?.abstract_inverted_index, 110);
    const title = String(w?.display_name || "Untitled");
    const low = `${title} ${absTxt}`.toLowerCase();
    const matchedTerms = tokens.filter((tk) => low.includes(tk.toLowerCase()));
    const isOverlayMatched =
      overlayPatterns.length > 0 && overlayPatterns.some((pat) => low.includes(pat));
    const doi = w?.doi ? String(w.doi) : null;
    const year = Number(w?.publication_year || 2025);
    const citations = Number(w?.cited_by_count || 0);
    const rawFwci = w?.fwci;
    const fwci =
      typeof rawFwci === "number" && Number.isFinite(rawFwci)
        ? Number(rawFwci.toFixed(2))
        : null;
    const cnp = w?.citation_normalized_percentile;
    const citationPercentile =
      cnp && typeof cnp.value === "number" && Number.isFinite(cnp.value)
        ? Number(cnp.value.toFixed(4))
        : null;
    const isTop1Pct = Boolean(cnp?.is_in_top_1_percent);
    const isTop10Pct = Boolean(cnp?.is_in_top_10_percent);
    const venueIf2Yr = meta?.if2Yr ?? cachedStats?.if2yr ?? undefined;
    const venueHIndex = meta?.hIndex ?? cachedStats?.hIndex ?? 120;
    const domCls = classifyAcademicDomain({
      text: `${title} ${absTxt}`,
      poolId: pool.id,
      venueName: meta?.abbr || String(src?.display_name || ""),
      openAlexField: String(pt?.field?.display_name || ""),
      openAlexSubfield: String(pt?.subfield?.display_name || ""),
      openAlexDomain: String(pt?.domain?.display_name || ""),
    });
    const primaryFieldName = String(pt?.field?.display_name || "Multidisciplinary");
    const scored = scorePaperWithPreset(
      {
        citations,
        year,
        fwci,
        citationPercentile,
        isTop1Pct,
        isTop10Pct,
        venueIf2Yr,
        primaryFieldName,
        classifiedDomain: domCls.primaryDomain,
      },
      "balanced",
      venueIf2Yr ?? 4.0,
      venueHIndex,
      2026,
      domCls.primaryDomain
    );

    return {
      status: w.is_retracted ? "retracted" : w.is_pulled ? "pulled" :
        w.is_retracted === false && w.is_pulled === false ? "unflagged" : "unknown",
      notices: (w.pull_notice_works || []).map((n: { id: string }) => n.id)
        .filter((id: string) => /^https:\/\/openalex\.org\/W\d+$/.test(id)),
      publicationType: w.type,
      id: String(w?.id || "").replace("https://openalex.org/", ""),
      openAlexUrl: String(w?.id || ""),
      doiUrl: doi && doi.startsWith("http") ? doi : doi ? `https://doi.org/${doi}` : null,
      title,
      abstractSnippet: absTxt,
      matchedTerms,
      year,
      citations,
      venueAbbr: meta ? meta.abbr : String(src?.display_name || "Journal/Conf").slice(0, 28),
      domainShort: meta
        ? meta.domainShort
        : String(pt?.field?.display_name || pool.disciplineTag),
      primaryTopicName: String(pt?.display_name || "General"),
      primaryFieldName: String(pt?.field?.display_name || "Multidisciplinary"),
      isOverlayMatched,
      fwci,
      citationPercentile,
      isTop1Pct,
      isTop10Pct,
      impactScore: scored.impactScore,
      impactWeight: scored.impactWeight,
      venueIf2Yr,
      citesPerYear: scored.citesPerYear,
      classifiedDomain: domCls.primaryDomain,
    };
  };

  const dedupSort = (
    items: any[],
    cmp: (a: RepresentativePaper, b: RepresentativePaper) => number,
    limit = 35
  ): RepresentativePaper[] => {
    const seen = new Set<string>();
    const out: RepresentativePaper[] = [];
    for (const item of items) {
      const id = String(item?.id || "");
      if (id && !seen.has(id)) {
        seen.add(id);
        out.push(convertPaper(item));
      }
    }
    out.sort(cmp);
    return out.slice(0, limit);
  };

  const topCitedPapers = dedupSort(
    rawTopWorks,
    (a, b) => b.citations - a.citations || b.year - a.year
  );
  const latestPapers = dedupSort(
    rawLatWorks,
    (a, b) => b.year - a.year || b.citations - a.citations
  );

  // Build Funnel Layers across all queried years + canonical baseline years
  const layer0 = buildFunnelLayer(
    0,
    "pool",
    pool.shortName,
    "#334155",
    poolYearTotal,
    poolYearTotal,
    undefined,
    allTargetYears
  );
  const topicLabel = (spec.topicLabel || spec.topicQuery).replace(/[()"]/g, "").trim().slice(0, 28);
  const layer1 = buildFunnelLayer(
    1,
    "topic",
    topicLabel,
    "#0D9488",
    topicByYear,
    poolYearTotal,
    layer0.totalCountByWindow,
    allTargetYears
  );
  const funnel = [layer0, layer1];
  if (searchOverlay) {
    funnel.push(
      buildFunnelLayer(
        2,
        `overlay-${spec.overlayMethodId || "custom"}`,
        `交叉 · ${effectiveOverlayLabel || "Overlay"}`,
        "#4F46E5",
        overlayByYear,
        poolYearTotal,
        layer1.totalCountByWindow,
        allTargetYears
      )
    );
  }

  // Build Venue Affinity across [priorYears + recentYears] including 2026*
  const windowPool = queriedYears.reduce((acc, y) => acc + (poolYearTotal[y] || 0), 0);

  const venueAffinity: VenueAffinityItem[] = [];
  if (pool.kind === "venue_curated") {
    for (const sid of allSids) {
      const meta = baseline.sourceOwner[sid];
      const cachedStats = meta ? undefined : getCachedSourceStats(sid);
      const fallbackTitle = srcRecentNames[sid];
      if (!meta && !fallbackTitle && !cachedStats) continue;
      const rc = srcRecent[sid] || 0;
      const pc = srcPrior[sid] || 0;
      const totHits = rc + pc;
      if (totHits <= 0) continue;
      const sy = baseline.sourceYearCounts[sid] || {};
      const denPri = needsHistoricalPoolDenom
        ? poolSrcPri[sid] || 0
        : priorYears.reduce((acc, y) => acc + (sy[y] || 0), 0);
      const denRec = needsHistoricalPoolDenom
        ? poolSrcRec[sid] || 0
        : recentYears.reduce((acc, y) => acc + (sy[y] || 0), 0);
      const denTot = Math.max(1, denPri + denRec);
      const affTot = Number(((totHits / denTot) * 100).toFixed(2));
      const affRec = denRec > 0 ? (rc / denRec) * 100 : 0;
      const affPri = denPri > 0 ? (pc / denPri) * 100 : 0;
      const rawName = meta?.full || fallbackTitle || sid;
      const abbrName = meta?.abbr || rawName.slice(0, 28);
      venueAffinity.push({
        sourceId: sid,
        abbr: abbrName,
        full: rawName,
        type: meta?.type || "journal",
        domainShort: meta?.domainShort || pool.disciplineTag,
        topicCount: totHits,
        poolTotalCount: denTot,
        affinityPct: affTot,
        recentAffinityDeltaPp: Number((affRec - affPri).toFixed(2)),
        if2Yr: meta?.if2Yr ?? cachedStats?.if2yr ?? undefined,
        hIndex: meta?.hIndex ?? cachedStats?.hIndex ?? undefined,
      });
    }
    venueAffinity.sort((a, b) => b.topicCount - a.topicCount);
    venueAffinity.splice(25);
  } else {
    const sortedFieldSids = [...allSids].sort(
      (a, b) => (srcRecent[b] || 0) + (srcPrior[b] || 0) - ((srcRecent[a] || 0) + (srcPrior[a] || 0))
    );
    for (const sid of sortedFieldSids.slice(0, 18)) {
      const totHits = (srcRecent[sid] || 0) + (srcPrior[sid] || 0);
      if (totHits <= 0) continue;
      const meta = baseline.sourceOwner[sid];
      const cachedStats = meta ? undefined : getCachedSourceStats(sid);
      const disp = meta?.abbr || srcRecentNames[sid] || sid;
      venueAffinity.push({
        sourceId: sid,
        abbr: disp.slice(0, 28),
        full: meta?.full || srcRecentNames[sid] || sid,
        type: meta?.type || "journal",
        domainShort: meta?.domainShort || pool.disciplineTag,
        topicCount: totHits,
        poolTotalCount: Math.max(1, windowPool),
        affinityPct: Number(((totHits / Math.max(1, windowPool)) * 100).toFixed(3)),
        recentAffinityDeltaPp: null,
        if2Yr: meta?.if2Yr ?? cachedStats?.if2yr ?? undefined,
        hIndex: meta?.hIndex ?? cachedStats?.hIndex ?? undefined,
      });
    }
  }

  // Build CCF Domains breakdown if applicable (inclusive of 2026*)
  const domainsBreakdown: DomainBreakdownRow[] = [];
  if (pool.hasDomainsBreakdown) {
    const domHits: Record<string, number> = {};
    for (const sid of allSids) {
      const meta = baseline.sourceOwner[sid];
      if (meta) {
        domHits[meta.domain] = (domHits[meta.domain] || 0) + (srcRecent[sid] || 0) + (srcPrior[sid] || 0);
      }
    }
    for (const [dk, name, short] of DOMAIN_ORDER) {
      const dy = baseline.domainYearCounts[dk] || {};
      const sumW = (yrs: string[]) => yrs.reduce((acc, y) => acc + (dy[y] || 0), 0);
      const den22_26 = sumW(WINDOW_YEARS["2022-2026"]);
      const tc = domHits[dk] || 0;
      domainsBreakdown.push({
        domainKey: dk,
        name,
        short,
        poolTotalByWindow: {
          "2022-2026": den22_26,
          "2021-2025": sumW(WINDOW_YEARS["2021-2025"]),
        },
        topicCount: tc,
        penetrationPct: den22_26 > 0 ? Number(((tc / den22_26) * 100).toFixed(2)) : 0,
        overlayCount: 0,
      });
    }
    domainsBreakdown.sort((a, b) => b.topicCount - a.topicCount);
  }

  const preprintLeadLag = buildPreprintLeadLag(
    spec.includeArxiv,
    arxivByYear,
    arxivYearTotal,
    topicByYear,
    allTargetYears,
    {
      id: activePreprint.server.id,
      label: activePreprint.server.label,
      labelZh: activePreprint.server.labelZh,
    }
  );

  // Batch 2 (Monthly Granularity): only when granularity === "month"
  let monthlySeries: MonthlyRawSeries | undefined;
  if (timeCfg.granularity === "month" && timeCfg.startMonth && timeCfg.endMonth) {
    const startM = timeCfg.startMonth;
    const endM = timeCfg.endMonth;
    const [poolByMonth, topicByMonth, overlayByMonth, arxivByMonth, arxivPoolByMonth] =
      await Promise.all([
        resolveMonthlyCounts(poolFilters, poolYearTotal, startM, endM, 4, env),
        resolveMonthlyCounts(
          poolFilters.map((pf) => `${pf},title_and_abstract.search:${searchMain}`),
          topicByYear,
          startM,
          endM,
          4,
          env
        ),
        searchOverlay
          ? resolveMonthlyCounts(
              poolFilters.map((pf) => `${pf},title_and_abstract.search:${searchOverlay}`),
              overlayByYear,
              startM,
              endM,
              2,
              env
            )
          : Promise.resolve(undefined),
        spec.includeArxiv
          ? resolveMonthlyCounts(
              [`${activePreprint.filterExpr},title_and_abstract.search:${searchMain}`],
              arxivByYear,
              startM,
              endM,
              3,
              env
            )
          : Promise.resolve(undefined),
        spec.includeArxiv
          ? resolveMonthlyCounts(
              [`${activePreprint.filterExpr}`],
              arxivYearTotal,
              startM,
              endM,
              2,
              env
            )
          : Promise.resolve(undefined),
      ]);

    monthlySeries = {
      poolByMonth,
      topicByMonth,
      ...(overlayByMonth ? { overlayByMonth } : {}),
      ...(arxivByMonth ? { arxivByMonth } : {}),
      ...(arxivPoolByMonth ? { arxivPoolByMonth } : {}),
    };
  }

  // Deduplicate topCited + latest for method/benchmark/audit sampling
  const sampledMap = new Map<string, RepresentativePaper>();
  for (const p of [...topCitedPapers, ...latestPapers]) {
    sampledMap.set(p.id, p);
  }
  const sampledDocs = Array.from(sampledMap.values());
  const compiledFilter = `${poolFilters[0]},publication_year:${qYearRange},title_and_abstract.search:${searchMain}`;
  const { methodPenetration, extractedBenchmarks, audit } = extractMethodsBenchmarksAndAudit(
    sampledDocs,
    spec,
    pool,
    compiledFilter
  );

  const layerTotalWin =
    queriedYears.reduce((acc, y) => acc + (topicByYear[y] || 0), 0);
  const recentSubTotal = recentYears.reduce((acc, y) => acc + (topicByYear[y] || 0), 0);
  const recentSharePct =
    layerTotalWin > 0 ? (recentSubTotal / layerTotalWin) * 100 : 0;

  const domainClassification = classifyAcademicDomain({
    text: [
      spec.topicLabel || "",
      spec.topicQuery || "",
      ...sampledDocs.slice(0, 8).map((p) => p.title),
    ].join(" "),
    poolId: pool.id,
    venueName: venueAffinity
      .slice(0, 5)
      .map((v) => v.abbr)
      .join(" "),
    openAlexField: sampledDocs[0]?.primaryFieldName,
  });

  const impactSummary = computeTrackImpactMetrics({
    papers: sampledDocs,
    venueAffinity,
    yoyGrowthPct: layer1?.yoyLatestFullPct ?? 0,
    recentSharePct,
    paperCountWindow: layerTotalWin,
    domainId: domainClassification.primaryDomain,
  });

  return {
    schemaVersion: "2.0",
    mode: "live_edge",
    statusAsOf: new Date().toISOString().slice(0, 10),
    generatedAt: new Date().toISOString(),
    cacheStatus: "MISS",
    query: {
      ...spec,
      preprintServer: activePreprint.server.id,
      overlayQuery: effectiveOverlayQuery,
      granularity: timeCfg.granularity,
      bucketSize: timeCfg.bucketSize,
      startYear: timeCfg.startYear,
      endYear: timeCfg.endYear,
      startMonth: timeCfg.startMonth,
      endMonth: timeCfg.endMonth,
    },
    poolMeta: pool,
    years: allTargetYears,
    partialYear: PARTIAL_YEAR,
    timeConfig: timeCfg,
    ...(monthlySeries ? { monthlySeries } : {}),
    funnel,
    domainsBreakdown,
    quadrantTopics,
    preprintLeadLag,
    venueAffinity,
    methodPenetration,
    extractedBenchmarks,
    topCitedPapers,
    latestPapers,
    audit,
    domainClassification,
    impactSummary,
  };
}
