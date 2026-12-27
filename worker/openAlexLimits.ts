// See https://help.openalex.org/api/authentication/#rate-limits.
// A per-second response can mention the daily budget even while plenty remains.
export class OpenAlexLimitError extends Error {
  constructor(
    readonly daily: boolean,
    readonly retryAfter: number
  ) {
    super(
      daily
        ? "OpenAlex 今日检索额度已用尽。可先浏览已缓存的专题，额度恢复后再试。"
        : "OpenAlex 暂时限流，请稍后再试。"
    );
  }
}

export async function openAlexLimit(response: Response) {
  let reason = "";
  try {
    const body = (await response.json()) as { reason?: string };
    reason = body.reason || "";
  } catch {
    // Some upstream rate limits provide only the Retry-After header.
  }
  const transient = [
    "broad_boolean_query",
    "requests_per_second",
    "wide_or_filter",
    "semantic_search",
  ].includes(reason);
  const daily =
    reason === "daily_budget" || (!transient && response.headers.get("x-ratelimit-remaining") === "0");
  const delay = Number(
    response.headers.get("retry-after") || (daily && response.headers.get("x-ratelimit-reset")) || 1
  );
  return new OpenAlexLimitError(daily, Number.isFinite(delay) ? Math.max(1, Math.ceil(delay)) : 1);
}

// A scheduler belongs to a single report, including its nested month lookups.
// Requests for other visitors are independent and still honor provider retries.
export function openAlexPacer(hasKey: boolean) {
  let nextStart = 0;
  return async (expression: string) => {
    if ((expression.match(/\b(?:AND|OR|NOT)\b/g) || []).length <= 5) return;
    const now = Date.now();
    const due = Math.max(now, nextStart);
    nextStart = due + (hasKey ? 560 : 1100);
    if (due > now) await new Promise((resolve) => setTimeout(resolve, due - now));
  };
}
