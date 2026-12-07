import baselineJson from "./baseline_data.json";
import {
  buildCanonicalCacheKey,
  normalizeExcludeTerms,
  sanitizeSearchClause,
} from "../src/shared/analytics";
import type { LensQuerySpec, VenueBaselineCatalog } from "../src/types/lens";
import { executeLiveLensQuery, suggestOpenAlexTopics, type Env } from "./openalex";

const BASELINE = baselineJson as unknown as VenueBaselineCatalog;
const RATE_LIMIT_MAP = new Map<string, { count: number; resetAt: number }>();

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
  if (entry.count >= 15) {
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
      return env.ASSETS.fetch(request);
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

    if (pathname === "/api/suggest") {
      const q = (searchParams.get("q") || "").trim();
      if (q.length < 2) {
        return jsonResponse({ results: [] });
      }
      const cache = (caches as unknown as { default: Cache }).default;
      const cacheKeyUrl = new URL(url.origin + "/api/suggest?q=" + encodeURIComponent(q.toLowerCase()));
      const cacheReq = new Request(cacheKeyUrl.toString(), { method: "GET" });
      const l1Hit = await cache.match(cacheReq);
      if (l1Hit) {
        return l1Hit;
      }

      try {
        const results = await suggestOpenAlexTopics(q, env);
        const resp = jsonResponse(
          { results },
          200,
          { "Cache-Control": "public, max-age=86400, s-maxage=604800", "X-Cache": "MISS" }
        );
        ctx.waitUntil(cache.put(cacheReq, resp.clone()));
        return resp;
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : "OpenAlex suggest error", results: [] },
          502
        );
      }
    }

    if (pathname === "/api/lens") {
      const poolId = (searchParams.get("pool") || "ccf-a").trim();
      const rawQ = (searchParams.get("q") || "").trim();
      if (!rawQ) {
        return jsonResponse({ error: "缺少查询关键词参数 q" }, 400);
      }

      const topicQuery = sanitizeSearchClause(rawQ, 160);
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
      const windowKey = searchParams.get("w") === "2021-2025" ? "2021-2025" : "2022-2026";
      const topicLabel = (searchParams.get("label") || "").trim() || undefined;

      const spec: LensQuerySpec = {
        poolId,
        topicQuery,
        topicLabel,
        excludeTerms,
        overlayMethodId,
        overlayQuery,
        includeArxiv,
        windowKey,
      };

      const canonical = buildCanonicalCacheKey(spec);
      const hashHex = await sha256Hex(canonical);
      const cacheUrl = `${url.origin}/__lens_cache/${hashHex}`;
      const cacheReq = new Request(cacheUrl, { method: "GET" });
      const cache = (caches as unknown as { default: Cache }).default;

      // 1. L1 Edge Cache API
      const l1Hit = await cache.match(cacheReq);
      if (l1Hit) {
        const cloned = await l1Hit.json() as Record<string, unknown>;
        cloned.cacheStatus = "HIT_L1";
        return jsonResponse(cloned, 200, { "X-Cache": "HIT_L1" });
      }

      // 2. L2 Global KV Cache
      const kvKey = `lens:${hashHex}`;
      if (env.LENS_CACHE) {
        try {
          const kvText = await env.LENS_CACHE.get(kvKey);
          if (kvText) {
            const parsed = JSON.parse(kvText) as Record<string, unknown>;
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
