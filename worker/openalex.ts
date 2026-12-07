import {
  ALL_YEARS,
  ARXIV_SOURCE_ID,
  METHOD_OVERLAY_PRESETS,
  PARTIAL_YEAR,
  WINDOW_YEARS,
  buildFunnelLayer,
  buildPreprintLeadLag,
  buildQuadrantItems,
  compileOpenAlexSearch,
  extractMethodsBenchmarksAndAudit,
  extractQueryTokens,
  reconstructAbstract,
} from "../src/shared/analytics";
import { classifyAcademicDomain } from "../src/shared/domainClassifier";
import {
  computeTrackImpactMetrics,
  scorePaperWithPreset,
} from "../src/shared/impactScoring";
import type {
  DomainBreakdownRow,
  LensQuerySpec,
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

export async function suggestOpenAlexTopics(query: string, env: Env): Promise<any[]> {
  const q = query.trim().slice(0, 80);
  if (!q) return [];
  const data = await oaFetchJson(`autocomplete/topics?q=${encodeURIComponent(q)}`, env);
  return (data?.results || []).slice(0, 8).map((item: any) => ({
    id: String(item.id || "").replace("https://openalex.org/", ""),
    displayName: String(item.display_name || ""),
    worksCount: Number(item.works_count || 0),
    hint: String(item.hint || "").slice(0, 140),
  }));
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

  const poolFilters: string[] =
    pool.kind === "venue_curated"
      ? chunkList(pool.uniqueSourceIds, 55).map((b) => `primary_location.source.id:${b.join("|")}`)
      : [`primary_topic.field.id:${pool.fieldIds.join("|")},has_doi:true`];

  const selectFields =
    "id,doi,display_name,publication_year,cited_by_count,fwci,citation_normalized_percentile,primary_location,abstract_inverted_index,primary_topic";

  interface TaskDef {
    kind: string;
    path: string;
  }

  const tasks: TaskDef[] = [];
  for (let idx = 0; idx < poolFilters.length; idx++) {
    const pf = poolFilters[idx];
    tasks.push({
      kind: "topic_year",
      path: `works?filter=${encodeFilter(`${pf},publication_year:2021-2026,title_and_abstract.search:${searchMain}`)}&group_by=publication_year`,
    });
    if (pool.kind === "openalex_field") {
      tasks.push({
        kind: "src_rec",
        path: `works?filter=${encodeFilter(`${pf},publication_year:2022-2025,title_and_abstract.search:${searchMain}`)}&group_by=primary_location.source.id&per_page=40`,
      });
    } else {
      tasks.push({
        kind: "src_rec",
        path: `works?filter=${encodeFilter(`${pf},publication_year:2024-2025,title_and_abstract.search:${searchMain}`)}&group_by=primary_location.source.id&per_page=100`,
      });
      tasks.push({
        kind: "src_pri",
        path: `works?filter=${encodeFilter(`${pf},publication_year:2022-2023,title_and_abstract.search:${searchMain}`)}&group_by=primary_location.source.id&per_page=100`,
      });
    }
    tasks.push({
      kind: "topic_rec",
      path: `works?filter=${encodeFilter(`${pf},publication_year:2024-2025,title_and_abstract.search:${searchMain}`)}&group_by=primary_topic.id&per_page=20`,
    });
    tasks.push({
      kind: "topic_pri",
      path: `works?filter=${encodeFilter(`${pf},publication_year:2022-2023,title_and_abstract.search:${searchMain}`)}&group_by=primary_topic.id&per_page=40`,
    });
    if (searchOverlay) {
      tasks.push({
        kind: "overlay_year",
        path: `works?filter=${encodeFilter(`${pf},publication_year:2021-2026,title_and_abstract.search:${searchOverlay}`)}&group_by=publication_year`,
      });
    }
    tasks.push({
      kind: "works_top",
      path: `works?filter=${encodeFilter(`${pf},publication_year:2021-2026,title_and_abstract.search:${searchMain}`)}&select=${selectFields}&sort=cited_by_count:desc&per-page=35`,
    });
    if (idx === 0) {
      tasks.push({
        kind: "works_lat",
        path: `works?filter=${encodeFilter(`${pf},publication_year:2025-2026,title_and_abstract.search:${searchMain}`)}&select=${selectFields}&sort=publication_year:desc,cited_by_count:desc&per-page=25`,
      });
    }
  }

  if (spec.includeArxiv) {
    tasks.push({
      kind: "arxiv_year",
      path: `works?filter=${encodeFilter(`locations.source.id:${ARXIV_SOURCE_ID},publication_year:2021-2026,title_and_abstract.search:${searchMain}`)}&group_by=publication_year`,
    });
  }

  const maxConcurrent = Math.max(2, Math.min(8, Number(env.MAX_CONCURRENT_OA || "3")));
  const responses = await mapLimit(tasks, maxConcurrent, async (t) => ({
    kind: t.kind,
    data: await oaFetchJson(t.path, env),
  }));

  const topicByYear: Record<string, number> = { "2021": 0, "2022": 0, "2023": 0, "2024": 0, "2025": 0, "2026": 0 };
  const overlayByYear: Record<string, number> = { "2021": 0, "2022": 0, "2023": 0, "2024": 0, "2025": 0, "2026": 0 };
  const arxivByYear: Record<string, number> = { "2021": 0, "2022": 0, "2023": 0, "2024": 0, "2025": 0, "2026": 0 };
  const srcRecent: Record<string, number> = {};
  const srcRecentNames: Record<string, string> = {};
  const srcPrior: Record<string, number> = {};
  const topicRecMap: Record<string, { id: string; name: string; count: number }> = {};
  const topicPriMap: Record<string, number> = {};
  const rawTopWorks: any[] = [];
  const rawLatWorks: any[] = [];

  for (const r of responses) {
    const groups = r.data?.group_by || [];
    if (r.kind === "topic_year") {
      for (const g of groups) {
        const y = String(g.key);
        if (y in topicByYear) topicByYear[y] += Number(g.count || 0);
      }
    } else if (r.kind === "overlay_year") {
      for (const g of groups) {
        const y = String(g.key);
        if (y in overlayByYear) overlayByYear[y] += Number(g.count || 0);
      }
    } else if (r.kind === "arxiv_year") {
      for (const g of groups) {
        const y = String(g.key);
        if (y in arxivByYear) arxivByYear[y] += Number(g.count || 0);
      }
    } else if (r.kind === "src_rec") {
      for (const g of groups) {
        const sid = String(g.key || "").replace("https://openalex.org/", "");
        if (!sid) continue;
        srcRecent[sid] = (srcRecent[sid] || 0) + Number(g.count || 0);
        if (g.key_display_name) srcRecentNames[sid] = String(g.key_display_name);
      }
    } else if (r.kind === "src_pri") {
      for (const g of groups) {
        const sid = String(g.key || "").replace("https://openalex.org/", "");
        if (!sid) continue;
        srcPrior[sid] = (srcPrior[sid] || 0) + Number(g.count || 0);
        if (g.key_display_name && !srcRecentNames[sid]) srcRecentNames[sid] = String(g.key_display_name);
      }
    } else if (r.kind === "topic_rec") {
      for (const g of groups) {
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
      for (const g of groups) {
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
  const quadrantTopics = buildQuadrantItems(recentTopics, topicPriMap, pool.totalByYear);

  const tokens = extractQueryTokens(spec.topicQuery);
  const overlayPatterns = overlayPreset
    ? overlayPreset.patterns
    : effectiveOverlayQuery
      ? extractQueryTokens(effectiveOverlayQuery).map((s) => s.toLowerCase())
      : [];

  const convertPaper = (w: any): RepresentativePaper => {
    const loc = w?.primary_location || {};
    const src = loc?.source || {};
    const sid = String(src?.id || "").replace("https://openalex.org/", "");
    const meta = baseline.sourceOwner[sid];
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
    const venueIf2Yr = meta?.if2Yr;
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
      },
      "balanced",
      venueIf2Yr ?? 4.0,
      meta?.hIndex ?? 120
    );

    return {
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

  // Build Funnel Layers
  const layer0 = buildFunnelLayer(0, "pool", pool.shortName, "#334155", pool.totalByYear, pool.totalByYear);
  const topicLabel = (spec.topicLabel || spec.topicQuery).replace(/[()"]/g, "").trim().slice(0, 28);
  const layer1 = buildFunnelLayer(
    1,
    "topic",
    topicLabel,
    "#0D9488",
    topicByYear,
    pool.totalByYear,
    layer0.totalCountByWindow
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
        pool.totalByYear,
        layer1.totalCountByWindow
      )
    );
  }

  // Build Venue Affinity
  const windowPool =
    (pool.totalByYear["2022"] || 0) +
    (pool.totalByYear["2023"] || 0) +
    (pool.totalByYear["2024"] || 0) +
    (pool.totalByYear["2025"] || 0);

  const venueAffinity: VenueAffinityItem[] = [];
  const allSids = Array.from(new Set([...Object.keys(srcRecent), ...Object.keys(srcPrior)]));
  if (pool.kind === "venue_curated") {
    for (const sid of allSids) {
      const meta = baseline.sourceOwner[sid];
      if (!meta) continue;
      const rc = srcRecent[sid] || 0;
      const pc = srcPrior[sid] || 0;
      const totHits = rc + pc;
      if (totHits <= 0) continue;
      const sy = baseline.sourceYearCounts[sid] || {};
      const denPri = (sy["2022"] || 0) + (sy["2023"] || 0);
      const denRec = (sy["2024"] || 0) + (sy["2025"] || 0);
      const denTot = Math.max(1, denPri + denRec);
      const affTot = Number(((totHits / denTot) * 100).toFixed(2));
      const affRec = denRec > 0 ? (rc / denRec) * 100 : 0;
      const affPri = denPri > 0 ? (pc / denPri) * 100 : 0;
      venueAffinity.push({
        sourceId: sid,
        abbr: meta.abbr,
        full: meta.full,
        type: meta.type,
        domainShort: meta.domainShort,
        topicCount: totHits,
        poolTotalCount: denTot,
        affinityPct: affTot,
        recentAffinityDeltaPp: Number((affRec - affPri).toFixed(2)),
        if2Yr: meta.if2Yr,
        hIndex: meta.hIndex,
      });
    }
    venueAffinity.sort((a, b) => b.topicCount - a.topicCount);
    venueAffinity.splice(25);
  } else {
    allSids.sort(
      (a, b) => (srcRecent[b] || 0) + (srcPrior[b] || 0) - ((srcRecent[a] || 0) + (srcPrior[a] || 0))
    );
    for (const sid of allSids.slice(0, 18)) {
      const totHits = (srcRecent[sid] || 0) + (srcPrior[sid] || 0);
      if (totHits <= 0) continue;
      const meta = baseline.sourceOwner[sid];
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
        if2Yr: meta?.if2Yr,
        hIndex: meta?.hIndex,
      });
    }
  }

  // Build CCF Domains breakdown if applicable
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
      const p22_25 = sumW(["2022", "2023", "2024", "2025"]);
      const tc = domHits[dk] || 0;
      domainsBreakdown.push({
        domainKey: dk,
        name,
        short,
        poolTotalByWindow: {
          "2022-2026": sumW(WINDOW_YEARS["2022-2026"]),
          "2021-2025": sumW(WINDOW_YEARS["2021-2025"]),
        },
        topicCount: tc,
        penetrationPct: p22_25 > 0 ? Number(((tc / p22_25) * 100).toFixed(2)) : 0,
        overlayCount: 0,
      });
    }
    domainsBreakdown.sort((a, b) => b.topicCount - a.topicCount);
  }

  const preprintLeadLag = buildPreprintLeadLag(
    spec.includeArxiv,
    arxivByYear,
    baseline.arxivYearCounts,
    topicByYear
  );

  // Deduplicate topCited + latest for method/benchmark/audit sampling
  const sampledMap = new Map<string, RepresentativePaper>();
  for (const p of [...topCitedPapers, ...latestPapers]) {
    sampledMap.set(p.id, p);
  }
  const sampledDocs = Array.from(sampledMap.values());
  const compiledFilter = `${poolFilters[0]},title_and_abstract.search:${searchMain}`;
  const { methodPenetration, extractedBenchmarks, audit } = extractMethodsBenchmarksAndAudit(
    sampledDocs,
    spec,
    pool,
    compiledFilter
  );

  const layerTotalWin = layer1?.totalCountByWindow?.["2022-2026"] || 0;
  const recentSubTotal =
    (layer1?.byYearCount?.["2024"] || 0) +
    (layer1?.byYearCount?.["2025"] || 0) +
    (layer1?.byYearCount?.["2026"] || 0);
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
  });

  return {
    schemaVersion: "2.0",
    mode: "live_edge",
    generatedAt: new Date().toISOString(),
    cacheStatus: "MISS",
    query: {
      ...spec,
      overlayQuery: effectiveOverlayQuery,
    },
    poolMeta: pool,
    years: [...ALL_YEARS],
    partialYear: PARTIAL_YEAR,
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
