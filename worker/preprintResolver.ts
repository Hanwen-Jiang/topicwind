import type {
  AnyAcademicDomainId,
  PreprintServerId,
  VenueBaselineCatalog,
  VenuePoolMeta,
} from "../src/types/lens";
import {
  PREPRINT_SERVERS,
  resolvePoolPreprintServer,
  type PreprintServerSpec,
} from "../src/shared/realmsPreprints";
import { POOL_PRIOR_MAP } from "../src/shared/domainClassifier";

export interface CachedSourceStats {
  if2yr: number | null;
  hIndex: number | null;
}

export interface ResolvedPreprintRuntime {
  server: PreprintServerSpec;
  filterExpr: string;
  yearTotals: Record<string, number>;
}

const RESOLVED_POOL_CACHE = new Map<string, string[]>();
const SOURCE_META_CACHE = new Map<string, CachedSourceStats>();
const PREPRINT_FILTER_CACHE = new Map<PreprintServerId, string>();
const PREPRINT_TOTALS_CACHE = new Map<PreprintServerId, Record<string, number>>();

export function normalizeOpenAlexSourceId(rawId?: string | null): string {
  if (!rawId) return "";
  return rawId.replace(/^https?:\/\/openalex\.org\//i, "").trim();
}

export type OpenAlexJsonFetcher = <T = unknown>(
  pathWithParams: string
) => Promise<T>;

/**
 * Resolve curated pool OpenAlex source IDs.
 * If uniqueSourceIds are empty and pool.issns is provided, query `/sources?filter=issn:...`
 * once per Worker isolate and simultaneously cache 2Y-IF & h-index metadata.
 */
export async function resolvePoolSourceIds(
  pool: VenuePoolMeta,
  oaFetchJson: OpenAlexJsonFetcher
): Promise<string[]> {
  if (
    pool.uniqueSourceIds &&
    pool.uniqueSourceIds.length > 0 &&
    (!pool.issns ||
      pool.issns.length === 0 ||
      pool.uniqueSourceIds.length >= pool.issns.length)
  ) {
    return pool.uniqueSourceIds;
  }
  const cached = RESOLVED_POOL_CACHE.get(pool.id);
  if (cached && cached.length > 0) {
    return cached;
  }
  const baseIds = new Set<string>(
    (pool.uniqueSourceIds || []).map(normalizeOpenAlexSourceId).filter(Boolean)
  );
  if (!pool.issns || pool.issns.length === 0) {
    return Array.from(baseIds);
  }

  try {
    for (let i = 0; i < pool.issns.length; i += 40) {
      const batch = pool.issns.slice(i, i + 40);
      if (batch.length === 0) continue;
      const filter = `issn:${batch.join("|")}`;
      const data = await oaFetchJson<{
        results?: Array<{
          id?: string;
          summary_stats?: {
            "2yr_mean_citedness"?: number;
            h_index?: number;
          };
        }>;
      }>(
        `sources?filter=${encodeURIComponent(filter)}&per_page=100&select=id,issn_l,summary_stats`
      );

      for (const src of data.results || []) {
        const sid = normalizeOpenAlexSourceId(src.id);
        if (!sid) continue;
        baseIds.add(sid);
        const stats = src.summary_stats;
        if (stats) {
          SOURCE_META_CACHE.set(sid, {
            if2yr:
              typeof stats["2yr_mean_citedness"] === "number"
                ? Number(stats["2yr_mean_citedness"].toFixed(2))
                : null,
            hIndex:
              typeof stats.h_index === "number" ? stats.h_index : null,
          });
        }
      }
    }
    const resolvedIds = Array.from(baseIds);
    if (resolvedIds.length > 0) {
      RESOLVED_POOL_CACHE.set(pool.id, resolvedIds);
    }
    return resolvedIds;
  } catch {
    return Array.from(baseIds);
  }
}

/**
 * Batch fetch OpenAlex `sources?filter=ids.openalex:...` metadata (`2yr_mean_citedness`, `h_index`)
 * for venues & top paper primary sources not yet cached in memory.
 */
export async function fetchBatchSourceStats(
  rawSourceIds: string[],
  oaFetchJson: OpenAlexJsonFetcher
): Promise<Map<string, CachedSourceStats>> {
  const uniqueIds = Array.from(
    new Set(rawSourceIds.map(normalizeOpenAlexSourceId).filter(Boolean))
  );
  const missing = uniqueIds.filter((id) => !SOURCE_META_CACHE.has(id));

  for (let i = 0; i < missing.length; i += 45) {
    const batch = missing.slice(i, i + 45);
    if (batch.length === 0) continue;
    try {
      const filter = `ids.openalex:${batch.join("|")}`;
      const data = await oaFetchJson<{
        results?: Array<{
          id?: string;
          summary_stats?: {
            "2yr_mean_citedness"?: number;
            h_index?: number;
          };
        }>;
      }>(
        `sources?filter=${encodeURIComponent(filter)}&per_page=50&select=id,summary_stats`
      );
      const seen = new Set<string>();
      for (const src of data.results || []) {
        const sid = normalizeOpenAlexSourceId(src.id);
        if (!sid) continue;
        seen.add(sid);
        SOURCE_META_CACHE.set(sid, {
          if2yr:
            typeof src.summary_stats?.["2yr_mean_citedness"] === "number"
              ? Number(src.summary_stats["2yr_mean_citedness"].toFixed(2))
              : null,
          hIndex:
            typeof src.summary_stats?.h_index === "number"
              ? src.summary_stats.h_index
              : null,
        });
      }
      for (const id of batch) {
        if (!seen.has(id)) {
          SOURCE_META_CACHE.set(id, { if2yr: null, hIndex: null });
        }
      }
    } catch {
      // Leave uncached on transient failure
    }
  }

  return SOURCE_META_CACHE;
}

export function getCachedSourceStats(
  rawSourceId?: string | null
): CachedSourceStats | undefined {
  const sid = normalizeOpenAlexSourceId(rawSourceId);
  return sid ? SOURCE_META_CACHE.get(sid) : undefined;
}

/**
 * Resolve multi-preprint filter expression and yearly baseline denominator totals
 * for arXiv / bioRxiv / medRxiv / ChemRxiv / SSRN / PsyArXiv.
 */
export async function resolveActivePreprintRuntime(
  pool: VenuePoolMeta,
  overrideServer: PreprintServerId | "auto" | undefined,
  baselineCatalog: VenueBaselineCatalog,
  oaFetchJson: OpenAlexJsonFetcher,
  yearsList?: readonly string[]
): Promise<ResolvedPreprintRuntime> {
  const priorDomain: AnyAcademicDomainId | undefined = POOL_PRIOR_MAP[pool.id];
  const serverId = resolvePoolPreprintServer(
    pool.id,
    pool.defaultPreprint ? priorDomain : priorDomain,
    overrideServer && overrideServer !== "auto"
      ? overrideServer
      : pool.defaultPreprint ?? "auto"
  );
  const server = PREPRINT_SERVERS[serverId];

  // 1. Resolve OpenAlex source filter expression
  let filterExpr = PREPRINT_FILTER_CACHE.get(serverId) || "";
  if (!filterExpr) {
    if (server.sourceId) {
      filterExpr = `locations.source.id:${server.sourceId}`;
    } else if (server.searchQuery) {
      try {
        const res = await oaFetchJson<{
          results?: Array<{ id?: string; display_name?: string; issn_l?: string }>;
        }>(
          `sources?search=${encodeURIComponent(server.searchQuery)}&per_page=10&select=id,display_name,issn_l`
        );
        const matched = (res.results || [])
          .filter(
            (s) =>
              (s.display_name || "")
                .toLowerCase()
                .includes(server.id.toLowerCase()) ||
              (server.issn && s.issn_l === server.issn)
          )
          .map((s) => normalizeOpenAlexSourceId(s.id))
          .filter(Boolean);
        if (matched.length > 0) {
          filterExpr = `locations.source.id:${matched.slice(0, 4).join("|")}`;
        }
      } catch {
        // Fallback below
      }
      if (!filterExpr && server.issn) {
        filterExpr = `locations.source.issn:${server.issn}`;
      } else if (!filterExpr) {
        filterExpr = `locations.source.id:${PREPRINT_SERVERS.arxiv.sourceId}`;
      }
    }
    PREPRINT_FILTER_CACHE.set(serverId, filterExpr);
  }

  // 2. Resolve yearly baseline totals for share computation
  const catalogTotals: Record<string, number> = {
    ...(baselineCatalog.preprintYearCountsByServer?.[serverId] ||
      (serverId === "arxiv" ? baselineCatalog.arxivYearCounts : {})),
  };

  const cachedTotals = PREPRINT_TOTALS_CACHE.get(serverId) || {};
  const mergedTotals: Record<string, number> = {
    ...catalogTotals,
    ...cachedTotals,
  };

  const missingYears = (yearsList || []).filter((y) => mergedTotals[y] == null);
  const needsRemoteTotals =
    Object.keys(mergedTotals).length === 0 || missingYears.length > 0;

  if (needsRemoteTotals && yearsList && yearsList.length > 0) {
    try {
      const yMin = yearsList[0];
      const yMax = yearsList[yearsList.length - 1];
      const yearFilter =
        yMin === yMax
          ? `publication_year:${yMin}`
          : `publication_year:${yMin}-${yMax}`;
      const res = await oaFetchJson<{
        group_by?: Array<{ key?: string; count?: number }>;
      }>(
        `works?filter=${encodeURIComponent(`${filterExpr},${yearFilter}`)}&group_by=publication_year&per_page=50`
      );
      for (const g of res.group_by || []) {
        if (g.key && typeof g.count === "number") {
          mergedTotals[g.key] = g.count;
        }
      }
      PREPRINT_TOTALS_CACHE.set(serverId, mergedTotals);
    } catch {
      // Retain existing catalog fallback if rate limited
    }
  }

  return {
    server,
    filterExpr,
    yearTotals: mergedTotals,
  };
}
