import {
  pageSize,
  readScope,
  worksFilter,
  type PaperPage,
  type AtlasPaper,
} from "../src/shared/atlasScope";
import { fetchWorks, WORK_FIELDS } from "./paperSearch";
import { fromOpenAlex } from "./paperRanking";
import type { Env } from "./openalex";

export function atlasRequest(input: URLSearchParams) {
  const scope = readScope(input);
  const subset = input.get("subset") ?? "all";
  const order = input.get("order") ?? "cited";
  const cursor = input.get("cursor") ?? "*";
  if (
    !scope ||
    !Object.keys(scope).length ||
    (subset !== "all" && subset !== "high" && subset !== "retracted")
  )
    return null;
  if (order !== "cited" && order !== "recent") return null;
  if (cursor !== "*" && !/^[\w+/=-]{2,1600}$/.test(cursor)) return null;
  return new URLSearchParams({
    filter: worksFilter(scope, subset),
    include_pulled: "true",
    select: WORK_FIELDS + ",primary_topic,publication_date",
    sort: order === "cited" ? "cited_by_count:desc" : "publication_date:desc",
    per_page: String(pageSize),
    cursor,
  });
}

const shortId = (id?: string) => id?.split("/").pop() ?? "";

export async function atlasPapers(params: URLSearchParams, env: Env): Promise<PaperPage> {
  const data = await fetchWorks(params, env);
  const papers: AtlasPaper[] = [];
  for (const record of data.results) {
    const item = fromOpenAlex(record);
    if (!item) continue;
    const { paths, matched, score, match, sources, ...paper } = item;
    papers.push({
      ...paper,
      topic: record.primary_topic?.display_name ?? "",
      topicId: shortId(record.primary_topic?.id),
      subfieldId: shortId(record.primary_topic?.subfield?.id),
      fieldId: shortId(record.primary_topic?.field?.id),
      authorCount: record.authorships?.length ?? 0,
      date: record.publication_date ?? "",
    });
  }
  return {
    papers,
    asOf: new Date().toISOString(),
    total: data.meta.count,
    nextCursor: data.results.length === pageSize ? data.meta.next_cursor || null : null,
  };
}
