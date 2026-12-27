import { atlasPapers, atlasRequest } from "./atlasPapers";
import { OpenAlexLimitError } from "./openAlexLimits";
import type { DiscoveryResponse } from "../src/types/discovery";
import { findBooks, findPapers } from "./paperSearch";
import baselineJson from "./baseline_data.json";
import {
  buildCanonicalCacheKey,
  normalizeExcludeTerms,
  normalizeTimeAxisConfig,
  sanitizeSearchClause,
} from "../src/shared/analytics";
import { resolveSeoMeta, type ResolvedSeoMeta } from "../src/shared/seo";
import { buildLocalQueryPlanAndSuggestions, hasCjk } from "../src/shared/queryPlanner";
import type { LensQuerySpec, VenueBaselineCatalog } from "../src/types/lens";
import {
  executeLiveLensQuery,
  resolveExecutableQuerySpec,
  suggestOpenAlexTopics,
  type Env,
} from "./openalex";

const BASELINE = baselineJson as unknown as VenueBaselineCatalog;
const RATE_LIMIT_MAP = new Map<string, { count: number; resetAt: number }>();

function applyEdgeSeoHtmlRewriter(
  response: Response,
  seo: ResolvedSeoMeta,
  edgeTheme: "dark" | "light" | null = null
): Response {
  const rewriter = new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("lang", seo.htmlLang);
        if (edgeTheme === "dark") {
          el.setAttribute("class", "dark");
          el.setAttribute("data-theme", "dark");
          el.setAttribute("data-theme-explicit", "1");
          el.setAttribute("style", "color-scheme:dark");
        } else if (edgeTheme === "light") {
          el.setAttribute("data-theme", "light");
          el.setAttribute("data-theme-explicit", "1");
        }
      },
    })
    .on("title", {
      element(el) {
        el.setInnerContent(seo.title);
      },
    })
    .on('meta[name="application-name"]', {
      element(el) {
        el.setAttribute("content", seo.ogSiteName);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", seo.description);
      },
    })
    .on('meta[name="keywords"]', {
      element(el) {
        el.setAttribute("content", seo.keywords);
      },
    })
    .on('meta[name="robots"]', {
      element(el) {
        el.setAttribute("content", seo.robots);
      },
    })
    .on('meta[name="googlebot"]', {
      element(el) {
        el.setAttribute("content", seo.robots);
      },
    })
    .on('meta[name="bingbot"]', {
      element(el) {
        el.setAttribute("content", seo.robots);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", seo.canonicalUrl);
      },
    })
    .on('link[rel="alternate"][hreflang="zh-CN"]', {
      element(el) {
        el.setAttribute("href", seo.zhAlternateUrl);
      },
    })
    .on('link[rel="alternate"][hreflang="en"]', {
      element(el) {
        el.setAttribute("href", seo.enAlternateUrl);
      },
    })
    .on('link[rel="alternate"][hreflang="x-default"]', {
      element(el) {
        el.setAttribute("href", seo.xDefaultUrl);
      },
    })
    .on('meta[property="og:type"]', {
      element(el) {
        el.setAttribute("content", seo.ogType);
      },
    })
    .on('meta[property="og:site_name"]', {
      element(el) {
        el.setAttribute("content", seo.ogSiteName);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", seo.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", seo.ogDescription);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", seo.canonicalUrl);
      },
    })
    .on('meta[property="og:locale"]', {
      element(el) {
        el.setAttribute("content", seo.ogLocale);
      },
    })
    .on('meta[property="og:locale:alternate"]', {
      element(el) {
        el.setAttribute("content", seo.ogLocaleAlternate);
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute("content", seo.ogImage);
      },
    })
    .on('meta[property="og:image:alt"]', {
      element(el) {
        el.setAttribute("content", seo.ogImageAlt);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", seo.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute("content", seo.ogDescription);
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute("content", seo.ogImage);
      },
    })
    .on('meta[name="twitter:image:alt"]', {
      element(el) {
        el.setAttribute("content", seo.ogImageAlt);
      },
    })
    .on("script#topicwind-jsonld", {
      element(el) {
        el.setInnerContent(seo.jsonLdSafe, { html: true });
      },
    })
    .on("div#root", {
      element(el) {
        el.setInnerContent(seo.ssrBodyHtml, { html: true });
      },
    });

  const transformed = rewriter.transform(response);
  const headers = new Headers(transformed.headers);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return new Response(transformed.body, {
    status: transformed.status,
    statusText: transformed.statusText,
    headers,
  });
}

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      ...extraHeaders,
    },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 24);
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = RATE_LIMIT_MAP.get(ip);
  if (!entry || now > entry.resetAt) {
    RATE_LIMIT_MAP.set(ip, { count: 1, resetAt: now + 60_000 });
    if (RATE_LIMIT_MAP.size > 500) {
      // Opportunistic cleanup
      for (const [k, v] of RATE_LIMIT_MAP.entries()) {
        if (now > v.resetAt) RATE_LIMIT_MAP.delete(k);
      }
    }
    return true;
  }
  if (entry.count >= 35) {
    return false;
  }
  entry.count += 1;
  return true;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (!pathname.startsWith("/api/")) {
      const assetResp = await env.ASSETS.fetch(request);
      const contentType = assetResp.headers.get("Content-Type") || "";
      if (
        assetResp.status === 200 &&
        (request.method === "GET" || request.method === "HEAD") &&
        contentType.includes("text/html")
      ) {
        const seo = resolveSeoMeta({
          pathname,
          search: url.search,
        });
        const urlTheme = url.searchParams.get("theme");
        const cookieHeader = request.headers.get("Cookie") || "";
        const cookieThemeMatch = cookieHeader.match(/(?:^|;\s*)tw_theme=(dark|light)(?:;|$)/);
        const edgeTheme: "dark" | "light" | null =
          urlTheme === "dark" || urlTheme === "light"
            ? urlTheme
            : cookieThemeMatch
              ? (cookieThemeMatch[1] as "dark" | "light")
              : null;
        return applyEdgeSeoHtmlRewriter(assetResp, seo, edgeTheme);
      }
      return assetResp;
    }

    if (pathname === "/api/health") {
      return jsonResponse({
        ok: true,
        service: "fieldpulse-edge",
        hasKv: Boolean(env.LENS_CACHE),
        poolsCount: BASELINE.pools.length,
        generatedAt: BASELINE.generatedAt,
      });
    }

    if (pathname === "/api/catalog") {
      return jsonResponse(BASELINE, 200, {
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      });
    }

    if (pathname === "/api/atlas/papers") {
      if (request.method !== "GET") return jsonResponse({ error: "GET only" }, 405);
      const params = atlasRequest(searchParams);
      if (!params) return jsonResponse({ error: "invalid_scope" }, 400);
      const key = await sha256Hex("atlas-v1:" + params.toString());
      const cache = caches.default;
      const req = new Request(url.origin + "/__atlas/" + key);
      const existing = await cache.match(req);
      if (existing) return existing;
      if (!checkRateLimit(request.headers.get("CF-Connecting-IP") || "local")) {
        return jsonResponse({ error: "rate_limit" }, 429, { "Retry-After": "60" });
      }
      try {
        const page = await atlasPapers(params, env);
        const response = jsonResponse(page, 200, { "Cache-Control": "public, max-age=300, s-maxage=21600" });
        ctx.waitUntil(cache.put(req, response.clone()).catch(() => undefined));
        return response;
      } catch (err) {
        if (err instanceof OpenAlexLimitError) {
          return jsonResponse({ error: err.daily ? "daily_budget" : "rate_limit" }, 429, { "Retry-After": String(err.retryAfter) });
        }
        return jsonResponse({ error: "upstream_unavailable" }, 503, { "Retry-After": "60" });
      }
    }

    if (pathname === "/api/books") {
      const title = (searchParams.get("title") || "").trim().replace(/\s+/g, " ");
      if (request.method !== "GET") return jsonResponse({ error: "GET only" }, 405);
      if (title.length < 2 || title.length > 180) return jsonResponse({ error: "query_length" }, 400);
      const key = await sha256Hex("books-v1:" + title.toLowerCase());
      const cache = caches.default;
      const req = new Request(url.origin + "/__books/" + key);
      const hit = await cache.match(req);
      if (hit) return hit;
      if (!checkRateLimit(request.headers.get("CF-Connecting-IP") || "local")) {
        return jsonResponse({ error: "rate_limit" }, 429);
      }
      try {
        const books = await findBooks(title, env);
        const response = jsonResponse({ books }, 200, { "Cache-Control": "public, max-age=86400" });
        ctx.waitUntil(cache.put(req, response.clone()).catch(() => undefined));
        return response;
      } catch {
        return jsonResponse({ error: "upstream_unavailable" }, 503);
      }
    }

    if (pathname === "/api/papers") {
      const input = (searchParams.get("q") || "").trim().replace(/\s+/g, " ");
      if (request.method !== "GET") return jsonResponse({ error: "GET only" }, 405);
      if (input.length < 2 || input.length > 350) return jsonResponse({ error: "query_length" }, 400);
      const page = Number(searchParams.get("page") || 1);
      if (!Number.isInteger(page) || page < 1 || page > 250) return jsonResponse({ error: "invalid_page" }, 400);
      const key = await sha256Hex(`papers-v5:${page}:${input}`);
      const cacheReq = new Request(url.origin + "/__papers/" + key);
      const cache = caches.default;
      const hit = await cache.match(cacheReq);
      if (hit) {
        const headers = new Headers(hit.headers);
        headers.set("X-Cache", "HIT_L1");
        return new Response(hit.body, { headers });
      }
      const kvKey = "papers:" + key;
      const completeHeaders = { "Cache-Control": "public, max-age=60, s-maxage=21600" };
      if (env.LENS_CACHE) {
        const saved = await env.LENS_CACHE.get<DiscoveryResponse>(kvKey, "json").catch(() => null);
        if (saved?.plan.input === input) {
          const response = jsonResponse(saved, 200, { ...completeHeaders, "X-Cache": "HIT_L2" });
          ctx.waitUntil(cache.put(cacheReq, response.clone()).catch(() => undefined));
          return response;
        }
      }
      if (!checkRateLimit(request.headers.get("CF-Connecting-IP") || "local")) {
        return jsonResponse({ error: "rate_limit" }, 429, { "Retry-After": "60" });
      }
      try {
        const result = await findPapers(input, env, page);
        if (result.unavailable.length) {
          // Retrying a partial answer must reach the missing provider.
          return jsonResponse(result, 200, { "Cache-Control": "no-store", "X-Cache": "PARTIAL" });
        }
        const response = jsonResponse(result, 200, { ...completeHeaders, "X-Cache": "MISS" });
        ctx.waitUntil(cache.put(cacheReq, response.clone()).catch(() => undefined));
        if (env.LENS_CACHE && result.papers.length) {
          ctx.waitUntil(env.LENS_CACHE.put(kvKey, JSON.stringify(result), { expirationTtl: 21600 }).catch(() => undefined));
        }
        return response;
      } catch {
        return jsonResponse({ error: "upstream_unavailable" }, 503, { "Retry-After": "60" });
      }
    }

    if (pathname === "/api/suggest") {
      const q = (searchParams.get("q") || "").trim();
      const pool = (searchParams.get("pool") || "").trim();
      if (!q || (!hasCjk(q) && q.length < 2)) {
        return jsonResponse({ plan: null, results: [] });
      }
      const cache = (caches as unknown as { default: Cache }).default;
      const cacheKeyUrl = new URL(
        url.origin +
          "/__suggest_v3?q=" +
          encodeURIComponent(q.toLowerCase()) +
          "&pool=" +
          encodeURIComponent(pool)
      );
      const cacheReq = new Request(cacheKeyUrl.toString(), { method: "GET" });
      const l1Hit = await cache.match(cacheReq);
      if (l1Hit) {
        return l1Hit;
      }

      try {
        const suggestion = await suggestOpenAlexTopics(q, env, pool || undefined);
        const resp = jsonResponse(
          { plan: suggestion.plan, results: suggestion.results },
          200,
          { "Cache-Control": "public, max-age=86400, s-maxage=604800", "X-Cache": "MISS" }
        );
        ctx.waitUntil(cache.put(cacheReq, resp.clone()));
        return resp;
      } catch {
        const fallback = buildLocalQueryPlanAndSuggestions(q, pool || undefined);
        return jsonResponse(
          { plan: fallback.plan, results: fallback.results },
          200,
          { "Cache-Control": "public, max-age=300", "X-Cache": "LOCAL" }
        );
      }
    }

    if (pathname === "/api/lens") {
      const poolId = (searchParams.get("pool") || "ccf-a").trim();
      const rawQ = (searchParams.get("q") || "").trim();
      if (!rawQ) {
        return jsonResponse({ error: "缺少查询关键词参数 q" }, 400);
      }

      const topicQuery = sanitizeSearchClause(rawQ, 220);
      if (!topicQuery) {
        return jsonResponse({ error: "查询关键词清洗后为空，请检查特殊符号" }, 400);
      }

      const exParam = searchParams.get("ex") || "";
      const excludeTerms = normalizeExcludeTerms(
        exParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      );
      const overlayMethodId = (searchParams.get("overlay") || "").trim() || undefined;
      const overlayQuery = (searchParams.get("oq") || "").trim() || undefined;
      const includeArxiv = searchParams.get("arxiv") !== "0";
      const rawPp = (searchParams.get("pp") || "auto").trim().toLowerCase();
      const preprintServer = (
        rawPp === "arxiv" ||
        rawPp === "biorxiv" ||
        rawPp === "medrxiv" ||
        rawPp === "chemrxiv" ||
        rawPp === "ssrn" ||
        rawPp === "psyarxiv"
          ? rawPp
          : "auto"
      ) as "arxiv" | "biorxiv" | "medrxiv" | "chemrxiv" | "ssrn" | "psyarxiv" | "auto";
      const windowKey = searchParams.get("w") === "2021-2025" ? "2021-2025" : "2022-2026";
      const topicLabel = (searchParams.get("label") || "").trim() || undefined;
      const packId = (searchParams.get("pack") || "").trim() || undefined;

      const rawG = (searchParams.get("g") || "").trim().toLowerCase();
      const granularity = rawG === "m" || rawG === "month" ? "month" : "year";
      const rawStep = Number(searchParams.get("step") || "1");
      const fromParam = (searchParams.get("from") || "").trim();
      const toParam = (searchParams.get("to") || "").trim();

      const fromIsMonth = /^\d{4}-\d{1,2}$/.test(fromParam);
      const toIsMonth = /^\d{4}-\d{1,2}$/.test(toParam);
      const parsedFromYear = /^\d{4}$/.test(fromParam) ? Number(fromParam) : fromIsMonth ? Number(fromParam.slice(0, 4)) : undefined;
      const parsedToYear = /^\d{4}$/.test(toParam) ? Number(toParam) : toIsMonth ? Number(toParam.slice(0, 4)) : undefined;

      const timeCfg = normalizeTimeAxisConfig(
        {
          granularity,
          bucketSize: Number.isFinite(rawStep) ? rawStep : 1,
          startYear: parsedFromYear,
          endYear: parsedToYear,
          startMonth: fromIsMonth ? fromParam : undefined,
          endMonth: toIsMonth ? toParam : undefined,
        },
        windowKey
      );

      let spec: LensQuerySpec = {
        packId,
        poolId,
        topicQuery,
        topicLabel,
        excludeTerms,
        overlayMethodId,
        overlayQuery,
        includeArxiv,
        preprintServer,
        windowKey,
        granularity: timeCfg.granularity,
        bucketSize: timeCfg.bucketSize,
        startYear: timeCfg.startYear,
        endYear: timeCfg.endYear,
        startMonth: timeCfg.startMonth,
        endMonth: timeCfg.endMonth,
      };

      if (hasCjk(spec.topicQuery)) {
        spec = await resolveExecutableQuerySpec(spec, env);
      }

      const canonical = buildCanonicalCacheKey(spec);
      const hashHex = await sha256Hex(canonical);
      const cacheUrl = `${url.origin}/__lens_cache/${hashHex}`;
      const cacheReq = new Request(cacheUrl, { method: "GET" });
      const cache = (caches as unknown as { default: Cache }).default;

      const applyReqMeta = (obj: Record<string, unknown>) => {
        if (obj.query && typeof obj.query === "object") {
          const qObj = obj.query as Record<string, unknown>;
          qObj.bucketSize = timeCfg.bucketSize;
          if (packId) qObj.packId = packId;
          if (spec.topicLabel) qObj.topicLabel = spec.topicLabel;
          if (spec.translatedFrom) qObj.translatedFrom = spec.translatedFrom;
          if (spec.recommendedPoolId) qObj.recommendedPoolId = spec.recommendedPoolId;
          if (preprintServer) {
            qObj.preprintServer = preprintServer;
          }
        }
        if (obj.timeConfig && typeof obj.timeConfig === "object") {
          (obj.timeConfig as Record<string, unknown>).bucketSize = timeCfg.bucketSize;
        }
        return obj;
      };

      // 1. L1 Edge Cache API
      const l1Hit = await cache.match(cacheReq);
      if (l1Hit) {
        const cloned = applyReqMeta((await l1Hit.json()) as Record<string, unknown>);
        cloned.cacheStatus = "HIT_L1";
        return jsonResponse(cloned, 200, { "X-Cache": "HIT_L1" });
      }

      // 2. L2 Global KV Cache
      const kvKey = `lens:${hashHex}`;
      if (env.LENS_CACHE) {
        try {
          const kvText = await env.LENS_CACHE.get(kvKey);
          if (kvText) {
            const parsed = applyReqMeta(JSON.parse(kvText) as Record<string, unknown>);
            parsed.cacheStatus = "HIT_L2";
            const l1Ttl = Number(env.CACHE_L1_TTL_SECONDS || "86400");
            const resp = jsonResponse(parsed, 200, {
              "Cache-Control": `public, max-age=${l1Ttl}`,
              "X-Cache": "HIT_L2",
            });
            ctx.waitUntil(cache.put(cacheReq, resp.clone()));
            return resp;
          }
        } catch {
          // Graceful fallback if KV read fails
        }
      }

      // 3. Cold Miss Rate Limiter
      const ip = request.headers.get("CF-Connecting-IP") || "local";
      if (!checkRateLimit(ip)) {
        return jsonResponse(
          { error: "当前实时查询过于频繁，请稍候 1 分钟后再试（已缓存主题不受限制）" },
          429
        );
      }

      try {
        const report = await executeLiveLensQuery(spec, BASELINE, env);
        const l1Ttl = Number(env.CACHE_L1_TTL_SECONDS || "86400");
        const l2Ttl = Number(env.CACHE_L2_TTL_SECONDS || "604800");
        const resp = jsonResponse(report, 200, {
          "Cache-Control": `public, max-age=${l1Ttl}`,
          "X-Cache": "MISS",
        });

        ctx.waitUntil(
          (async () => {
            try {
              await cache.put(cacheReq, resp.clone());
            } catch {
              // Ignore Cache API put error in dev
            }
            if (env.LENS_CACHE) {
              try {
                await env.LENS_CACHE.put(kvKey, JSON.stringify(report), {
                  expirationTtl: l2Ttl,
                });
              } catch {
                // Gracefully degrade when KV write cap is exceeded
              }
            }
          })()
        );
        return resp;
      } catch (err) {
        if (err instanceof OpenAlexLimitError) {
          return jsonResponse(
            { error: err.message, code: err.daily ? "daily_budget" : "provider_busy" },
            429,
            { "Retry-After": String(err.retryAfter), "Cache-Control": "no-store" }
          );
        }
        return jsonResponse(
          {
            error: err instanceof Error ? err.message : "实时聚合失败",
          },
          502
        );
      }
    }

    return jsonResponse({ error: "API route not found" }, 404);
  },
};
