import { openAlexLimit, openAlexPacer } from "./openAlexLimits";
import { discoveryPlan } from "../src/shared/paperPlan";
import { buildLocalQueryPlanAndSuggestions, hasCjk } from "../src/shared/queryPlanner";
import type { BookRecord, DiscoveryPlan, DiscoveryResponse, RecallPath } from "../src/types/discovery";
import { resolveWikipediaEnglishConcepts, type Env } from "./openalex";
import { rankPapers, type CrossrefWork, type SourcePage } from "./paperRanking";

export const WORK_FIELDS = [
  "id",
  "ids",
  "alternate_titles",
  "display_name",
  "publication_year",
  "doi",
  "authorships",
  "primary_location",
  "abstract_inverted_index",
  "type",
  "cited_by_count",
  "fwci",
  "citation_normalized_percentile",
  "is_retracted",
  "is_pulled",
  "pull_notice_works",
].join(",");

async function planFor(input: string, env: Env) {
  let plan = discoveryPlan(input);
  if (plan.literalCjk) {
    const local = buildLocalQueryPlanAndSuggestions(input).plan;
    if (local?.booleanQuery && !hasCjk(local.booleanQuery)) {
      plan = discoveryPlan(input, local.booleanQuery);
    } else if (input.length <= 48) {
      const items = await resolveWikipediaEnglishConcepts(input, env);
      const exact = items.find((i) => i.zhTitle.replace(/\s/g, "") === input.replace(/\s/g, ""));
      if (exact) plan = discoveryPlan(input, exact.query);
    }
  }
  return plan;
}

function headers(env: Env) {
  const contact = env.OPENALEX_POLITE_EMAIL ? "; mailto:" + env.OPENALEX_POLITE_EMAIL : "";
  return {
    "User-Agent": `TopicWind/3.0 (https://topicwind.com${contact})`,
    Accept: "application/json",
  };
}

export function searchParamsFor(plan: DiscoveryPlan, path: RecallPath, now: number, page = 1) {
  const params = new URLSearchParams({ select: WORK_FIELDS, include_pulled: "true" });
  if (plan.identifier) {
    const { kind, value } = plan.identifier;
    params.set(
      "filter",
      kind === "openalex"
        ? "openalex:" + value
        : kind === "arxiv"
          ? "ids.arxiv:" + value
          : "doi:" + value
    );
    params.set("per_page", "1");
    return params;
  }
  const query = path === "related" ? plan.relatedQuery! : plan.query;
  const isNatural = !/\b(AND|OR|NOT)\b|["()]/.test(query);
  const lockPhrase = isNatural && path === "citations" && query.split(/\s+/).length >= 2;
  params.set("search.title_and_abstract", lockPhrase ? `"${query}"` : query);
  params.set("per_page", path === "relevance" ? "40" : "24");
  if (page > 1) params.set("page", String(page));
  if (path === "citations") params.set("sort", "cited_by_count:desc");
  if (path === "recent") params.set("filter", `publication_year:${now - 1}-${now}`);
  return params;
}

async function openAlex(
  plan: DiscoveryPlan,
  path: RecallPath,
  env: Env,
  pace: ReturnType<typeof openAlexPacer>,
  page = 1
): Promise<SourcePage> {
  const params = searchParamsFor(plan, path, new Date().getUTCFullYear(), page);
  const data = await fetchWorks(params, env, pace);
  return { path, count: data.meta.count, results: data.results };
}

export async function fetchWorks(
  params: URLSearchParams,
  env: Env,
  pace = openAlexPacer(Boolean(env.OPENALEX_API_KEY))
) {
  params = new URLSearchParams(params);
  if (env.OPENALEX_API_KEY) params.set("api_key", env.OPENALEX_API_KEY);
  if (env.OPENALEX_POLITE_EMAIL) params.set("mailto", env.OPENALEX_POLITE_EMAIL);
  const run = async () => {
    await pace(params.get("search.title_and_abstract") || "");
    return fetch("https://api.openalex.org/works?" + params, {
      headers: headers(env),
      signal: AbortSignal.timeout(7200),
    });
  };
  let resp = await run();
  if (resp.status === 429) {
    const limit = await openAlexLimit(resp);
    if (limit.daily || limit.retryAfter > 3) throw limit;
    await new Promise((resolve) => setTimeout(resolve, limit.retryAfter * 1000 + 75));
    resp = await run();
  }
  if (!resp.ok) throw new Error("OpenAlex HTTP " + resp.status);
  const data = (await resp.json()) as {
    results: SourcePage["results"];
    meta: { count: number; next_cursor?: string | null };
  };
  if (!Array.isArray(data.results)) throw new Error("Invalid works response");
  return data;
}

async function crossref(plan: DiscoveryPlan, env: Env): Promise<SourcePage> {
  const params = new URLSearchParams({
    rows: "10",
    select: "title,author,DOI,issued,container-title,type,is-referenced-by-count,update-to,updated-by",
  });
  if (plan.identifier) params.set("filter", "doi:" + plan.identifier.value);
  else
    params.set(
      "query.title",
      plan.groups.length ? plan.groups.map((group) => group[0]).join(" ") : plan.query
    );
  if (env.OPENALEX_POLITE_EMAIL) params.set("mailto", env.OPENALEX_POLITE_EMAIL);
  const resp = await fetch("https://api.crossref.org/works?" + params, {
    headers: headers(env),
    signal: AbortSignal.timeout(4200),
  });
  if (!resp.ok) throw new Error("Crossref HTTP " + resp.status);
  const data = (await resp.json()) as { message: { items: CrossrefWork[] } };
  if (!Array.isArray(data.message?.items)) throw new Error("Invalid title response");
  return {
    path: plan.identifier ? "identifier" : "title",
    count: null,
    results: [],
    crossref: data.message.items,
  };
}

export async function findPapers(input: string, env: Env, page = 1): Promise<DiscoveryResponse> {
  const plan = await planFor(input, env);
  const paths: RecallPath[] = plan.identifier
    ? ["identifier"]
    : page > 1
      ? ["relevance"]
      : plan.relatedQuery
        ? ["relevance", "related"]
        : ["relevance", "citations", "recent"];
  // Complex Boolean searches are concurrency-limited upstream. A broad
  // adjacent query is more useful than repeating a tiny set sorted by cites.
  const pace = openAlexPacer(Boolean(env.OPENALEX_API_KEY?.trim()));
  const jobs = paths.map(async (path, i) => {
    if (i) await new Promise((resolve) => setTimeout(resolve, 140 * i));
    return openAlex(plan, path, env, pace, page);
  });
  // Crossref's title query is a lexical lookup. Never silently relax explicit
  // Boolean constraints or turn a multi-concept search into unrelated titles.
  const explicit = /\b(?:AND|OR|NOT)\b|[()"]/.test(input);
  const useCrossref =
    plan.identifier?.kind === "doi" ||
    (!plan.identifier &&
      !explicit &&
      !plan.literalCjk &&
      !plan.relatedQuery &&
      (plan.groups.length === 1 || plan.query === input));
  if (page === 1 && useCrossref) jobs.push(crossref(plan, env));
  const responses = await Promise.allSettled(jobs);
  const pages: SourcePage[] = [];
  const unavailable: RecallPath[] = [];
  responses.forEach((r, i) => {
    if (r.status === "fulfilled") pages.push(r.value);
    else {
      const path = paths[i] || "title";
      unavailable.push(path);
      const detail = String(r.reason?.message ?? "");
      const http = detail.match(/HTTP (\d{3})/);
      console.warn(
        JSON.stringify({
          event: "paper_provider_unavailable",
          path,
          status: http ? Number(http[1]) : r.reason?.name || "error",
        })
      );
    }
  });
  if (!pages.length) throw new Error("upstream");
  const ranked = rankPapers(pages, plan);
  if (ranked.papers.length === 0 && !pages.some((page) => page.count !== null))
    throw new Error("upstream");
  const total = pages.find((p) => p.path === "relevance" || p.path === "identifier")?.count ?? null;
  const nextPage = total && !plan.identifier && page < 250 && page * 40 < total ? page + 1 : undefined;
  return {
    plan,
    ...ranked,
    asOf: new Date().toISOString(),
    unavailable,
    total,
    nextPage,
  };
}

// This lookup is deliberately opt-in. Book records are never included in
// paper, citation or retraction counts.
export async function findBooks(input: string, env: Env): Promise<BookRecord[]> {
  const params = new URLSearchParams({
    title: input,
    limit: "8",
    fields: "key,title,author_name,first_publish_year,publisher,edition_count",
  });
  const resp = await fetch("https://openlibrary.org/search.json?" + params, {
    headers: headers(env),
    signal: AbortSignal.timeout(6000),
  });
  if (!resp.ok) throw new Error("Book lookup unavailable");
  const data = (await resp.json()) as {
    docs: {
      key?: string;
      title?: string;
      author_name?: string[];
      first_publish_year?: number;
      publisher?: string[];
      edition_count?: number;
    }[];
  };
  return data.docs.slice(0, 8).flatMap((d) => {
    if (!d.key || !/^\/works\/OL\d+W$/.test(d.key) || !d.title) return [];
    return [
      {
        id: d.key,
        title: d.title.slice(0, 400),
        authors: (d.author_name || []).slice(0, 3),
        year: d.first_publish_year || null,
        publisher: d.publisher?.[0] || "",
        editions: d.edition_count || 0,
      },
    ];
  });
}
