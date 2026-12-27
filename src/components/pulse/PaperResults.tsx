import { useFirstPaint } from "../../lib/firstPaint";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  ArrowLeft,
  ArrowUpRight,
  ChartNoAxesCombined,
  ChevronDown,
  Download,
  LoaderCircle,
  RotateCcw,
  Search,
} from "lucide-react";
import { extendCandidates } from "../../shared/paperIdentity";
import { useI18n } from "../../i18n/context";
import { downloadTextFile, formatInt } from "../../utils/format";
import {
  isWithdrawn,
  type BookRecord,
  type DiscoveryPaper,
  type DiscoveryResponse,
} from "../../types/discovery";
import { publicationType, StatusChip } from "./PaperEvidence";

type Filter = "all" | "direct" | "nearby" | "published" | "high" | "preprint" | "gaps" | "check";
type Sort = "best" | "cited" | "new" | "field";
const strip = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function highlight(text: string, terms: string[]) {
  if (!terms.length) return text;
  const pattern = new RegExp("(" + terms.map(strip).join("|") + ")", "ig");
  return text.split(pattern).map((part, i) =>
    i % 2 ? (
      <mark
        key={i}
        className="rounded-sm bg-teal-100/80 text-teal-950 dark:bg-teal-900 dark:text-teal-100"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}
function exportCsv(rows: DiscoveryPaper[]) {
  const csv = [
    [
      "Title",
      "Year",
      "Authors",
      "Source",
      "Type",
      "Citations",
      "FWCI",
      "Top10",
      "Status",
      "Notice",
      "Match",
      "Matched terms",
      "DOI",
      "URL",
      "arXiv",
      "Index",
    ],
    ...rows.map((p) => [
      p.title,
      p.year,
      p.authors.join("; "),
      p.venue,
      p.type,
      p.citations,
      p.fwci,
      p.top10,
      p.status,
      p.notices.join(" "),
      p.match,
      p.matched.join("; "),
      p.doi,
      p.url,
      p.arxivUrl,
      p.sources.join("; "),
    ]),
  ]
    .map((row) =>
      row
        .map((v) => {
          const s = String(v ?? "").replace(/"/g, '""');
          return '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s + '"';
        })
        .join(",")
    )
    .join("\r\n");
  downloadTextFile("TopicWind-papers.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
}

function PaperRow({ p, en, verify }: { p: DiscoveryPaper; en: boolean; verify?: (q: string) => void }) {
  const [open, toggle] = useState(false);
  const match = {
    identifier: en ? "ID match" : "标识符命中",
    exact: en ? "Exact title" : "题名一致",
    intersection: en ? "All concepts" : "概念交集",
    title: en ? "Title match" : "题名命中",
    related: en ? "Related research" : "相邻研究",
    abstract: en ? "Abstract match" : "摘要命中",
    index: en ? "Index match" : "索引命中",
  }[p.match];
  return (
    <article className="border-b border-neutral-200 py-5 first:pt-3 dark:border-neutral-800">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
        <span
          className={`rounded px-1.5 py-0.5 font-semibold ${p.match === "related" ? "bg-indigo-50 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200" : "bg-teal-50 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200"}`}
        >
          {match}
        </span>
        <span>
          {p.year || "—"} · {publicationType(p.type, en)}
        </span>
        <span className="max-w-full truncate">{p.venue}</span>
        <StatusChip status={p.status} notices={p.notices} />
      </div>
      <h3 className="my-2 break-words text-[17px] font-semibold leading-snug tracking-[-0.015em] sm:text-lg">
        <a
          href={p.url}
          target="_blank"
          rel="noreferrer"
          className="hover:text-teal-800 hover:underline dark:hover:text-teal-300"
        >
          {p.title} <ArrowUpRight size={15} className="inline text-teal-700 dark:text-teal-400" />
        </a>
      </h3>
      {p.alternateTitles?.length ? (
        <div className="mb-1 text-xs text-neutral-600 dark:text-neutral-400">
          {p.alternateTitles[0]}
        </div>
      ) : null}
      {p.authors.length > 0 && (
        <div className="mb-2 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
          {p.authors.join(" · ")}
        </div>
      )}
      {p.abstract ? (
        <div className="text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300">
          <p className={open ? "break-words" : "line-clamp-2"}>{highlight(p.abstract, p.matched)}</p>
          {p.abstract.length > 150 && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => toggle(!open)}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-300"
            >
              {open ? (en ? "Collapse" : "收起") : en ? "Read abstract excerpt" : "展开摘要摘录"}
              <ChevronDown size={12} className={open ? "rotate-180" : ""} />
            </button>
          )}
        </div>
      ) : (
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          {en ? "No abstract in the index. Check the original." : "索引缺少摘要，可打开原文核对。"}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-neutral-600 dark:text-neutral-400">
        {p.percentile !== null && !isWithdrawn(p.status) && (
          <span
            className="inline-flex items-center gap-1.5"
            title={
              en
                ? "Citation percentile for the same type, year and subfield"
                : "同年、同类型、同子学科的被引百分位"
            }
          >
            <span className="h-1.5 w-14 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
              <span
                className="block h-full rounded-full bg-blue-500"
                style={{ width: Math.min(100, Math.max(0, p.percentile * 100)) + "%" }}
              />
            </span>
            {en ? "Percentile" : "同组百分位"} {(p.percentile * 100).toFixed(1)}
          </span>
        )}
        <span>
          {en ? "Cited" : "被引"}{" "}
          <strong className="text-neutral-900 dark:text-neutral-100">{formatInt(p.citations)}</strong>
        </span>
        {p.fwci !== null && (
          <span title={en ? "Field-weighted citation impact" : "领域加权引用影响力"}>
            FWCI <strong>{p.fwci.toFixed(2)}</strong>
          </span>
        )}
        {p.top10 && !isWithdrawn(p.status) && (
          <span className="font-semibold text-blue-700 dark:text-blue-300">
            {en ? "Top 10% cited" : "同组被引前 10%"}
          </span>
        )}
        {p.matched.length > 0 && (
          <span className="min-w-0 break-words">
            {en ? "Matched " : "命中 "}
            {p.matched.slice(0, 5).join(" · ")}
          </span>
        )}
        {(!p.doi || !p.authors.length || !p.venue) && (
          <span className="text-amber-800 dark:text-amber-300">
            {[
              !p.doi && (en ? "No DOI" : "缺 DOI"),
              !p.authors.length && (en ? "No byline" : "缺作者"),
              !p.venue && (en ? "No venue" : "缺来源"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
        {p.updates
          ?.filter((u) => !p.notices.includes(u.url))
          .map((u) => (
            <a
              href={u.url}
              key={u.url}
              target="_blank"
              rel="noreferrer"
              className="text-amber-800 underline dark:text-amber-300"
            >
              {en ? "Update" : "出版更新"} · {u.type}
            </a>
          ))}
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          {verify && p.doi && (
            <button
              type="button"
              className="font-semibold hover:underline"
              onClick={() => verify(p.doi!)}
            >
              {en ? "Check DOI" : "核对 DOI"}
            </button>
          )}
          {p.arxivUrl && (
            <a href={p.arxivUrl} rel="noreferrer" target="_blank" className="hover:underline">
              arXiv ↗
            </a>
          )}
          {p.openAlexUrl && (
            <a className="hover:underline" href={p.openAlexUrl} rel="noreferrer" target="_blank">
              OpenAlex
            </a>
          )}
          {p.sources.includes("Crossref") && p.doi && (
            <a
              href={"https://api.crossref.org/works/" + encodeURIComponent(p.doi)}
              rel="noreferrer"
              target="_blank"
              className="hover:underline"
            >
              Crossref
            </a>
          )}
          {p.doi && (
            <a
              href={"https://doi.org/" + p.doi}
              rel="noreferrer"
              target="_blank"
              className="font-semibold text-teal-700 hover:underline dark:text-teal-300"
              title={p.doi}
            >
              DOI ↗
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

interface Props {
  query: string;
  onSearch: (s: string) => void;
  onBack: () => void;
  onTrends: (q: string) => void;
}
const textButton =
  "inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300";
export default function PaperResults({ query, onSearch, onBack, onTrends }: Props) {
  const { isEn: en } = useI18n();
  const [response, setResponse] = useState<DiscoveryResponse | null>(null);
  const [error, setError] = useState(0);
  const [attempt, reload] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("best");
  const [limit, show] = useState(10);
  const [year, setYear] = useState(0);
  const [within, setWithin] = useState("");
  const [more, setMore] = useState<"idle" | "loading" | "error">("idle");
  const [books, setBooks] = useState<BookRecord[] | "loading" | "error" | null>(null);
  const [showBooks, showCatalog] = useState(false);
  const [wide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const controller = new AbortController();
    setError(0);
    setResponse(null);
    void (async () => {
      try {
        const res = await fetch("/api/papers?" + new URLSearchParams({ q: query }), {
          signal: controller.signal,
          cache: attempt ? "reload" : "default",
        });
        if (!res.ok) {
          if (!controller.signal.aborted) setError(res.status);
          return;
        }
        const data = (await res.json()) as DiscoveryResponse;
        if (!data.plan || !Array.isArray(data.papers)) throw Error();
        if (!controller.signal.aborted) {
          setResponse(data);
          if (data.papers.length && data.papers.every((p) => isWithdrawn(p.status))) setFilter("check");
        }
      } catch {
        if (!controller.signal.aborted) setError(503);
      }
    })();
    return () => controller.abort();
  }, [query, attempt]);

  const fetchNext = async () => {
    if (!response?.nextPage || more === "loading") return;
    setMore("loading");
    try {
      const params = new URLSearchParams({ q: query, page: String(response.nextPage) });
      const res = await fetch("/api/papers?" + params);
      if (!res.ok) throw Error();
      const merged = extendCandidates(response, (await res.json()) as DiscoveryResponse);
      setResponse(merged);
      setMore("idle");
    } catch {
      setMore("error");
    }
  };
  const bookTerm = response?.plan.groups.length === 1 ? response.plan.groups[0][0] : query;
  const lookupBooks = async () => {
    if (showBooks && books !== "error") {
      showCatalog(false);
      return;
    }
    showCatalog(true);
    if (books && books !== "error") return;
    setBooks("loading");
    try {
      const reply = await fetch("/api/books?" + new URLSearchParams({ title: bookTerm }));
      if (!reply.ok) throw Error();
      const json = (await reply.json()) as { books?: BookRecord[] };
      setBooks(json.books || []);
    } catch {
      setBooks("error");
    }
  };
  const back = (
    <button type="button" className={textButton} onClick={onBack}>
      <ArrowLeft size={14} />
      {en ? "Research landscape" : "返回学科全景"}
    </button>
  );
  useFirstPaint(Boolean(response || error));
  if (!response)
    return (
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {back}
        <div role="status" className="my-10 flex flex-col items-center gap-3 text-sm">
          {error ? (
            <>
              <AlertTriangle size={22} className="text-amber-700" />
              <p>
                {error === 429
                  ? en
                    ? "Rate limit reached. Retry in a minute."
                    : "检索较频繁，请在一分钟后重试。"
                  : error === 400
                    ? en
                      ? "Use 2–350 characters."
                      : "请输入 2 至 350 个字符。"
                    : en
                      ? "The search providers did not respond. No results could be verified."
                      : "文献源暂时不可用，本次未能核实结果。"}
              </p>
              <button type="button" className={textButton} onClick={() => reload((n) => n + 1)}>
                <RotateCcw size={13} />
                {en ? "Retry" : "重新检索"}
              </button>
            </>
          ) : (
            <>
              <LoaderCircle size={24} className="motion-safe:animate-spin text-teal-700" />
              {en ? "Searching across fields and years…" : "正在跨学科、跨年份检索论文…"}
            </>
          )}
        </div>
      </section>
    );
  const { plan, papers, total } = response;
  const active = papers.filter((p) => !isWithdrawn(p.status));
  const flagged = papers.filter((p) => isWithdrawn(p.status));
  const high = active.filter((p) => p.top10);
  const unknown = active.filter((p) => p.status === "unknown");
  const collections = {
    all: active,
    direct: active.filter((p) => p.match !== "related"),
    nearby: active.filter((p) => p.match === "related"),
    gaps: active.filter((p) => !p.abstract || !p.doi || !p.authors.length || !p.venue),
    high,
    preprint: active.filter((p) => p.type === "preprint"),
    published: active.filter((p) => ["article", "conference-paper", "review"].includes(p.type)),
    check: [
      ...flagged,
      ...unknown,
      ...active.filter((p) => p.status !== "unknown" && !!p.updates?.length),
    ],
  };
  const labels: Record<Filter, string> = en
    ? {
        all: "Results",
        direct: "Primary",
        nearby: "Related",
        high: "Top 10%",
        preprint: "Preprints",
        published: "Articles & proceedings",
        gaps: "Data gaps",
        check: "Check status",
      }
    : {
        all: "综合",
        direct: "直接命中",
        nearby: "相邻研究",
        high: "高引",
        preprint: "预印本",
        published: "期刊与会议",
        gaps: "资料缺口",
        check: "状态核查",
      };
  const byYear = new Map<number, number>();
  for (const p of collections[filter]) if (p.year) byYear.set(p.year, (byYear.get(p.year) || 0) + 1);
  const availableYears = [...byYear.keys()].sort((a, b) => b - a);
  const rows = collections[filter].filter(
    (p) =>
      (!year || p.year === year) &&
      (!within.trim() ||
        [p.title, p.venue, p.doi, p.abstract, ...p.authors]
          .join(" ")
          .toLowerCase()
          .includes(within.trim().toLowerCase()))
  );
  if (sort === "cited") rows.sort((a, b) => (b.citations ?? -1) - (a.citations ?? -1));
  if (sort === "new") rows.sort((a, b) => (b.year || 0) - (a.year || 0));
  if (sort === "field") rows.sort((a, b) => (b.percentile ?? -1) - (a.percentile ?? -1));
  const setView = (k: Filter) => {
    setFilter(k);
    setWithin("");
    setYear(0);
    show(10);
  };
  const groupCounts = [
    [en ? "Top 10% cited" : "同组高引", high.length, "high", "bg-blue-500"],
    [en ? "Preprints" : "预印本", collections.preprint.length, "preprint", "bg-indigo-400"],
    [en ? "Incomplete records" : "资料缺口", collections.gaps.length, "gaps", "bg-slate-400"],
    [en ? "Unknown status" : "状态未知", unknown.length, "check", "bg-amber-500"],
    [en ? "Retracted / withdrawn" : "撤稿或撤回", flagged.length, "check", "bg-rose-500"],
  ] as const;
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {back}
        {!plan.identifier && plan.query.length <= 220 && (
          <button type="button" className={textButton} onClick={() => onTrends(plan.query)}>
            <ChartNoAxesCombined size={15} />
            {en ? "Explore DOI trends for this query" : "查看该检索式的全学科 DOI 趋势"}
          </button>
        )}
      </div>
      <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="max-w-full break-words text-xl font-semibold tracking-tight sm:text-2xl">
          {query}
        </h1>
        <span className="text-xs text-neutral-600 dark:text-neutral-400">
          {en ? "All years · All fields" : "不限年份 · 全学科"}
          {total !== null &&
            !plan.identifier &&
            (en
              ? ` · ${formatInt(total)} primary OpenAlex matches`
              : ` · OpenAlex 主检索命中 ${formatInt(total)} 篇`)}
        </span>
      </div>
      {response.unavailable.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <AlertTriangle size={15} />
          {en ? "Partial results. Unavailable" : "当前为部分结果，以下检索暂不可用"} ·{" "}
          {response.unavailable
            .map(
              (key) =>
                ({
                  relevance: en ? "Relevance" : "相关性",
                  related: en ? "Related" : "相邻方向",
                  title: "Crossref",
                  citations: en ? "Most cited" : "高引",
                  recent: en ? "Recent" : "近期",
                  identifier: "OpenAlex",
                })[key]
            )
            .join(" / ")}
          <button type="button" onClick={() => reload((n) => n + 1)} className="ml-auto underline">
            {en ? "Retry" : "重试"}
          </button>
        </div>
      )}
      {plan.literalCjk && (
        <p className="mb-4 text-sm text-amber-800 dark:text-amber-300">
          {en
            ? "No confident English equivalent. Searching the original text."
            : "没有把握完整转译，已按原文检索。可换用英文术语或输入条件更明确的检索式。"}
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_310px] lg:gap-9">
        <aside className="space-y-3 lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1">
          <details
            open={wide}
            className="group rounded-xl border border-neutral-200 p-3 lg:p-4 dark:border-neutral-800"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold sm:text-base">
              {en ? "Candidate evidence" : "候选论文概况"}
              <span className="flex items-center gap-2 text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
                {papers.length} {en ? "papers" : "篇"}
                <ChevronDown size={14} className="group-open:rotate-180" />
              </span>
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-xs lg:grid-cols-1">
              {groupCounts.map(([label, n, key, color]) => (
                <button
                  type="button"
                  className="group text-left"
                  key={label}
                  onClick={() => setView(key)}
                >
                  <span className="mb-1.5 flex justify-between text-neutral-700 group-hover:underline dark:text-neutral-300">
                    <span>{label}</span>
                    <span className="tabular-nums">{n}</span>
                  </span>
                  <span className="block h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <span
                      className={`block h-full rounded-full ${color}`}
                      style={{ width: (100 * n) / Math.max(1, papers.length) + "%" }}
                    />
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              {en
                ? "Overlapping counts for this shortlist only. Citations indicate reach. A preprint or a missing record is not evidence of fraud."
                : "仅统计本次候选，类别可重叠。高引反映传播影响，预印本或资料缺失不代表造假。"}
            </p>
          </details>
          <details className="group text-xs leading-relaxed" open={wide && !!plan.relatedQuery}>
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
              {en ? "Search & ranking" : "检索式与排序依据"}{" "}
              <ChevronDown size={14} className="group-open:rotate-180" />
            </summary>
            <div className="mt-2 space-y-2 text-neutral-600 dark:text-neutral-400">
              <p className="break-words rounded-lg bg-neutral-50 p-2.5 font-mono text-[11px] dark:bg-neutral-900">
                {plan.query}
              </p>
              {plan.relatedQuery && (
                <>
                  <span className="block">
                    {en ? "Related search, shown separately" : "相邻方向，单独标记"}
                  </span>
                  <p className="break-words rounded-lg bg-neutral-50 p-2.5 font-mono text-[11px] dark:bg-neutral-900">
                    {plan.relatedQuery}
                  </p>
                </>
              )}
              <p>
                {en
                  ? `${response.candidates} candidates, ${response.merged} duplicates merged. Ranking uses title and abstract matches, retrieval order, publication type, normalized citation rank and citations per year. Withdrawals are separated. Last checked ${response.asOf.slice(0, 10)}.`
                  : `取回 ${response.candidates} 条候选，合并 ${response.merged} 条重复记录。按题名与摘要匹配、检索顺位、文献类型、同组被引百分位和年均引用排序。撤稿或撤回项单列。核对日期 ${response.asOf.slice(0, 10)}。`}
              </p>
              <a
                className="underline"
                target="_blank"
                rel="noreferrer"
                href="https://help.openalex.org/data/works/attributes/"
              >
                {en ? "How OpenAlex defines these fields" : "OpenAlex 指标定义"}
              </a>
            </div>
          </details>
        </aside>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(labels) as Filter[])
              .filter((k) => !["nearby", "direct"].includes(k) || collections.nearby.length)
              .map((k) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => setView(k)}
                  aria-pressed={filter === k}
                  className={`rounded-lg px-2.5 py-2 text-xs font-medium transition sm:px-3 ${filter === k ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-black" : "bg-neutral-100 hover:bg-teal-50 dark:bg-neutral-900 dark:hover:bg-teal-950"}`}
                >
                  {labels[k]} <span className="tabular-nums opacity-75">{collections[k].length}</span>
                </button>
              ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-3 text-xs dark:border-neutral-800">
            <label className="flex h-9 min-w-32 flex-1 items-center gap-1.5 rounded-lg border border-neutral-200 px-2 dark:border-neutral-700">
              <Search size={14} className="shrink-0" />
              <input
                className="min-w-0 flex-1 bg-transparent outline-none"
                aria-label={en ? "Filter results" : "筛选候选论文"}
                type="search"
                value={within}
                onChange={(e) => {
                  setWithin(e.target.value);
                  show(10);
                }}
                placeholder={en ? "Title, author, venue…" : "在候选中筛选标题、作者或来源"}
              />
            </label>
            <select
              className="h-9 max-w-full rounded-lg border border-neutral-200 bg-white px-2 dark:border-neutral-700 dark:bg-neutral-950"
              aria-label={en ? "Year" : "年份"}
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value));
                show(10);
              }}
            >
              <option value={0}>{en ? "All years" : "全部年份"}</option>
              {availableYears.map((y) => (
                <option value={y} key={y}>
                  {y} ({byYear.get(y)})
                </option>
              ))}
            </select>
            <select
              className="h-9 max-w-full rounded-lg border border-neutral-200 bg-white px-2 dark:border-neutral-700 dark:bg-neutral-950"
              value={sort}
              aria-label={en ? "Sort" : "排序"}
              onChange={(e) => setSort(e.target.value as Sort)}
            >
              <option value="best">{en ? "Best match" : "综合匹配"}</option>
              <option value="field">{en ? "Citation percentile" : "同组被引百分位"}</option>
              <option value="cited">{en ? "Most cited" : "被引最多"}</option>
              <option value="new">{en ? "Newest" : "最近发表"}</option>
            </select>
            <button
              type="button"
              className={textButton}
              disabled={!rows.length}
              onClick={() => exportCsv(rows)}
            >
              <Download size={15} />
              CSV
            </button>
          </div>
          {!plan.identifier &&
            bookTerm.length >= 2 &&
            bookTerm.length <= 180 &&
            !/\b(?:AND|OR|NOT)\b/.test(bookTerm) && (
              <div className="mt-3 text-xs">
                <button
                  type="button"
                  aria-expanded={showBooks}
                  onClick={lookupBooks}
                  className={textButton}
                >
                  <BookOpen size={14} />
                  {books === "error"
                    ? en
                      ? "Retry book search"
                      : "重新查询专著"
                    : showBooks
                      ? en
                        ? "Hide books"
                        : "收起专著"
                      : en
                        ? "Look up books by title"
                        : "按书名补查专著"}{" "}
                  · Open Library
                </button>
                {showBooks && (
                  <div
                    role="status"
                    className="mt-3 rounded-lg bg-neutral-50 p-3 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
                  >
                    {books === "error" ? (
                      en ? (
                        "Book index unavailable."
                      ) : (
                        "书目源暂时不可用。"
                      )
                    ) : books === "loading" || !books ? (
                      en ? (
                        "Looking up books…"
                      ) : (
                        "正在核对书目…"
                      )
                    ) : books.length === 0 ? (
                      en ? (
                        "No matching books."
                      ) : (
                        "没有查到匹配书目。"
                      )
                    ) : (
                      <>
                        <p className="mb-2 font-medium">
                          {en
                            ? "Separate book matches, excluded from the counts above"
                            : "单独列出的图书，不计入上方论文统计"}{" "}
                          · {bookTerm}
                        </p>
                        {books.map((b) => (
                          <a
                            key={b.id}
                            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-neutral-200 py-2 hover:text-teal-700 dark:border-neutral-700 dark:hover:text-teal-300"
                            target="_blank"
                            rel="noreferrer"
                            href={"https://openlibrary.org" + b.id}
                          >
                            <span className="font-semibold">{b.title} ↗</span>
                            <span>
                              {[b.authors.join(", "), b.year, b.publisher].filter(Boolean).join(" · ")}
                            </span>
                          </a>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          {response.nextPage && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
              <span>
                {en
                  ? `Filtering ${papers.length} candidates. Expand the primary search for more.`
                  : `当前筛选范围为 ${papers.length} 篇候选，可继续检索主查询的下一页。`}
              </span>
              <button
                type="button"
                className={textButton}
                disabled={more === "loading"}
                onClick={fetchNext}
              >
                {more === "loading"
                  ? en
                    ? "Loading…"
                    : "正在扩展…"
                  : more === "error"
                    ? en
                      ? "Retry next page"
                      : "下一页获取失败，重试"
                    : en
                      ? "Expand results"
                      : "扩展候选"}
              </button>
            </div>
          )}
          {filter === "gaps" && (
            <p className="mt-4 text-xs text-neutral-600 dark:text-neutral-400">
              {en
                ? "Missing DOI, author, venue or abstract. Check the original before citing. Incomplete indexing is common."
                : "缺 DOI、作者、来源或摘要的记录。收录不全很常见，引用前请查看原文。"}
            </p>
          )}
          {filter === "check" && (
            <p className="mt-4 text-xs text-amber-800 dark:text-amber-300">
              {en
                ? "A notice establishes a status change. Verify the reason at the source. Unknown records lack usable status data."
                : "撤稿或撤回请以原始通知说明为准。状态未知表示当前数据源未提供可核对的标记。"}
            </p>
          )}
          {rows.slice(0, limit).map((p) => (
            <PaperRow
              p={p}
              en={en}
              key={p.id}
              verify={plan.identifier?.kind === "doi" ? undefined : onSearch}
            />
          ))}
          {!rows.length && (
            <div className="space-y-3 py-10 text-center text-sm">
              <p>
                {papers.length
                  ? en
                    ? "No matches for the current filters."
                    : "当前筛选条件下没有匹配记录。"
                  : en
                    ? "No records found. Try a shorter phrase, English title or DOI."
                    : "未找到匹配的论文，可尝试更短的词组、英文题名或 DOI。"}
              </p>
              {papers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setView(active.length ? "all" : "check")}
                  className={textButton}
                >
                  {en ? "Reset" : "重置筛选"}
                </button>
              )}
              {!papers.length &&
                plan.groups.length > 1 &&
                plan.groups.slice(0, 3).map((g) => (
                  <button
                    className="mx-2 text-teal-700 underline dark:text-teal-300"
                    type="button"
                    key={g[0]}
                    onClick={() => onSearch(g[0])}
                  >
                    {g[0]}
                  </button>
                ))}
            </div>
          )}
          {limit < rows.length && (
            <button
              type="button"
              className="my-5 w-full rounded-lg border border-neutral-200 p-3 text-sm hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
              onClick={() => show((k) => k + 10)}
            >
              {en ? "Show more" : "加载更多"} · {limit} / {rows.length}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
