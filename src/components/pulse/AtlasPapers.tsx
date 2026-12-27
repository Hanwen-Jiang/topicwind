import { useFirstPaint } from "../../lib/firstPaint";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  LoaderCircle,
  RefreshCw,
  X,
} from "lucide-react";
import { useI18n } from "../../i18n/context";
import { isWithdrawn } from "../../types/discovery";
import {
  pageSize,
  scopeParams,
  type AtlasPaper,
  type PaperPage,
  type PaperOrder,
  type PaperSubset,
  type Scope,
} from "../../shared/atlasScope";
import { downloadTextFile, formatInt } from "../../utils/format";
import { publicationType, StatusChip } from "./PaperEvidence";

interface Props {
  scope: Scope;
  initialSubset: PaperSubset;
  onSubset: (s: PaperSubset) => void;
  table: boolean;
  onFind: (term: string) => void;
}

function exportPage(page: PaperPage) {
  const rows = [
    [
      "OpenAlex",
      "Title",
      "Authors (up to 5)",
      "Venue",
      "Year",
      "Type",
      "DOI",
      "Citations",
      "Citation percentile (0-1)",
      "FWCI",
      "Status",
      "Notices",
      "Topic",
      "URL",
      "As of",
    ],
    ...page.papers.map((p) => [
      p.id,
      p.title,
      p.authors.join("; "),
      p.venue,
      p.year,
      p.type,
      p.doi,
      p.citations,
      p.percentile,
      p.fwci,
      p.status,
      p.notices.join(" "),
      p.topic,
      p.url,
      page.asOf,
    ]),
  ];
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const s = String(value ?? "").replace(/"/g, '""');
          return '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s + '"';
        })
        .join(",")
    )
    .join("\r\n");
  downloadTextFile("TopicWind-atlas-papers.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
}

function Details({ paper: p, onFind }: { paper: AtlasPaper; onFind: (q: string) => void }) {
  const { isEn: en } = useI18n();
  const [copyState, setCopy] = useState<"idle" | "ok" | "error">("idle");
  const authors = p.authors.join(", ") + (p.authorCount > p.authors.length ? " et al." : "");
  const citation = [
    authors,
    p.title,
    p.venue,
    p.year,
    p.doi ? "https://doi.org/" + p.doi : p.openAlexUrl,
  ]
    .filter(Boolean)
    .join(". ");
  function copy() {
    if (!navigator.clipboard) {
      setCopy("error");
      return;
    }
    void navigator.clipboard.writeText(citation).then(
      () => setCopy("ok"),
      () => setCopy("error")
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-neutral-600 dark:text-neutral-400">
        <span className="font-semibold text-teal-700 dark:text-teal-300">
          {publicationType(p.type, en)}
        </span>
        <span>{p.date || p.year}</span>
        <StatusChip status={p.status} notices={p.notices} />
      </div>
      <h3 className="mt-3 break-words text-[16px] font-semibold leading-snug tracking-tight">
        <a
          className="hover:text-teal-700 hover:underline dark:hover:text-teal-300"
          href={p.url}
          target="_blank"
          rel="noreferrer"
        >
          {p.title} <ArrowUpRight className="inline" size={15} />
        </a>
      </h3>
      <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
        {authors || (en ? "No authors in index" : "索引未提供作者")}
      </p>
      <p className="mt-1.5 text-xs font-medium">
        {p.venue || (en ? "No venue in index" : "索引未提供刊会")}
      </p>
      <div className="my-4 grid grid-cols-3 gap-2 border-y border-neutral-200 py-3 text-[11px] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
        {[
          [en ? "Citations" : "被引", formatInt(p.citations)],
          [
            en ? "Percentile" : "同组百分位",
            p.percentile == null
              ? "—"
              : p.percentile > 0.999
                ? ">99.9"
                : (p.percentile * 100).toFixed(1),
          ],
          ["FWCI", p.fwci?.toFixed(2) ?? "—"],
        ].map(([label, v]) => (
          <div key={label}>
            {label}
            <div className="mt-0.5 text-base font-semibold tabular-nums text-neutral-950 dark:text-white">
              {v}
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-2 text-xs">
        {p.doi && (
          <a
            className="block break-all text-teal-700 hover:underline dark:text-teal-300"
            href={"https://doi.org/" + p.doi}
            target="_blank"
            rel="noreferrer"
          >
            DOI · {p.doi} ↗
          </a>
        )}
        <a
          className="inline-block text-teal-700 hover:underline dark:text-teal-300"
          href={p.openAlexUrl}
          target="_blank"
          rel="noreferrer"
        >
          OpenAlex · {p.id} ↗
        </a>
        {p.arxivUrl && (
          <a
            className="ml-3 text-teal-700 hover:underline dark:text-teal-300"
            href={p.arxivUrl}
            target="_blank"
            rel="noreferrer"
          >
            arXiv ↗
          </a>
        )}
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{p.topic}</p>
      </div>
      {p.abstract && (
        <details className="mt-4 text-xs text-neutral-700 dark:text-neutral-300">
          <summary className="cursor-pointer font-semibold">
            {en ? "Abstract excerpt" : "查看摘要摘录"}
          </summary>
          <p className="mt-2 max-h-56 overflow-y-auto break-words leading-relaxed">{p.abstract}</p>
        </details>
      )}
      <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
        <a
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-3 text-white hover:bg-teal-800"
          href={p.url}
          target="_blank"
          rel="noreferrer"
        >
          {en ? "View source" : "打开原文"}
          <ArrowUpRight size={14} />
        </a>
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-neutral-200 px-3 hover:border-teal-600 dark:border-neutral-700"
        >
          {copyState === "ok" ? <Check size={13} /> : <Copy size={13} />}
          {copyState === "ok" ? (en ? "Copied" : "已复制") : en ? "Copy citation" : "复制引用"}
        </button>
        {p.doi && (
          <button
            type="button"
            onClick={() => onFind(p.doi!)}
            className="text-teal-700 hover:underline dark:text-teal-300"
          >
            {en ? "Check DOI" : "核对 DOI"}
          </button>
        )}
      </div>
      {copyState === "error" && (
        <textarea
          className="mt-2 w-full bg-transparent text-xs"
          aria-label={en ? "Citation" : "引用文本"}
          readOnly
          value={citation}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </>
  );
}

function paperColor(p: AtlasPaper) {
  if (isWithdrawn(p.status)) return "bg-rose-100 text-rose-950 dark:bg-rose-950 dark:text-rose-100";
  if (p.percentile == null)
    return "bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100";
  if (p.percentile >= 0.99999) return "bg-[#044b47] text-white";
  if (p.percentile >= 0.9999) return "bg-[#075f59] text-white";
  if (p.percentile >= 0.999) return "bg-[#096c62] text-white";
  if (p.percentile >= 0.99) return "bg-[#10786d] text-white";
  if (p.percentile >= 0.9) return "bg-[#218377] text-white";
  if (p.percentile >= 0.75) return "bg-[#70d3bf] text-[#073430]";
  if (p.percentile >= 0.5) return "bg-[#a7e6d7] text-[#0a3934]";
  return "bg-[#dbf4ed] text-[#0a3934]";
}

export function AtlasPapers({ scope, initialSubset, table, onFind, onSubset }: Props) {
  const { isEn: en } = useI18n();
  const subset = initialSubset;
  const [order, setOrder] = useState<PaperOrder>("cited");
  const [cursors, setCursors] = useState(["*"]);
  const [current, setCurrent] = useState<{ key: string; page?: PaperPage; error?: string }>();
  const [index, select] = useState(0);
  const [retry, setRetry] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const query = scopeParams(scope);
  query.set("subset", subset);
  query.set("order", order);
  query.set("cursor", cursors.at(-1)!);
  const key = query.toString();
  const response = current?.key === key ? current : undefined;
  const page = response?.page;
  useFirstPaint(Boolean(response));
  const selected = page?.papers[index];
  const start = (cursors.length - 1) * pageSize;
  const maxPage = page ? Math.max(1, Math.ceil(page.total / pageSize)) : 1;
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const result = await fetch("/api/atlas/papers?" + key, { signal: controller.signal });
        if (!result.ok) {
          const code = (await result.json().catch(() => ({})))?.error;
          if (!controller.signal.aborted) setCurrent({ key, error: code || "unavailable" });
          return;
        }
        const payload = (await result.json()) as PaperPage;
        if (!Array.isArray(payload.papers) || !Number.isFinite(payload.total))
          throw Error("invalid results");
        if (!controller.signal.aborted) setCurrent({ key, page: payload });
      } catch {
        if (!controller.signal.aborted) setCurrent({ key, error: "unavailable" });
      }
    })();
    return () => controller.abort();
  }, [key, retry]);
  function reset() {
    select(0);
    setCursors(["*"]);
  }
  function pageTurn(next: boolean) {
    if (!page) return;
    if (next && page.nextCursor) setCursors((prev) => [...prev, page.nextCursor!]);
    if (!next && cursors.length > 1) setCursors((prev) => prev.slice(0, -1));
    select(0);
    if (region.current && region.current.getBoundingClientRect().top < 0)
      region.current.scrollIntoView({ block: "start" });
  }
  function choose(i: number) {
    select(i);
    if (!window.matchMedia("(min-width:1024px)").matches) modal.current?.showModal();
  }
  const labels: Record<PaperSubset, string> = {
    all: en ? "All" : "全部论文",
    high: en ? "Top 10%" : "同组高引",
    retracted: en ? "Retracted" : "已撤稿",
  };
  const pageControls = (
    <div className="inline-flex items-center gap-2 text-xs tabular-nums">
      <button
        type="button"
        className="grid h-8 w-8 place-items-center rounded-md border border-neutral-200 disabled:opacity-30 dark:border-neutral-700"
        aria-label={en ? "Previous page" : "上一页"}
        disabled={!page || cursors.length === 1}
        onClick={() => pageTurn(false)}
      >
        <ChevronLeft size={15} />
      </button>
      <span aria-live="polite">
        {cursors.length} / {page ? formatInt(maxPage) : "…"}
      </span>
      <button
        type="button"
        className="grid h-8 w-8 place-items-center rounded-md border border-neutral-200 disabled:opacity-30 dark:border-neutral-700"
        aria-label={en ? "Next page" : "下一页"}
        disabled={!page?.nextCursor || start + pageSize >= page.total}
        onClick={() => pageTurn(true)}
      >
        <ChevronRight size={15} />
      </button>
    </div>
  );
  const issue = response?.error;
  const message =
    issue === "daily_budget"
      ? en
        ? "OpenAlex daily allowance is exhausted. The atlas snapshot remains available."
        : "OpenAlex 今日额度已用尽，可继续浏览矩阵快照。"
      : issue === "rate_limit"
        ? en
          ? "OpenAlex is busy. Retry shortly."
          : "请求较频繁，请稍后重试。"
        : en
          ? "The source is unavailable. No papers could be verified."
          : "当前文献源暂不可用，无法核实论文。";
  return (
    <div ref={region} className="scroll-mt-44" data-atlas-papers="">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-0.5 rounded-lg bg-neutral-100 p-1 text-xs font-medium dark:bg-neutral-900">
            {(Object.keys(labels) as PaperSubset[]).map((opt) => (
              <button
                type="button"
                key={opt}
                className={`rounded-md px-2.5 py-1.5 ${subset === opt ? "bg-white shadow-sm dark:bg-neutral-700" : "text-neutral-600 dark:text-neutral-400"}`}
                aria-pressed={subset === opt}
                onClick={() => {
                  if (subset !== opt) {
                    onSubset(opt);
                    reset();
                  }
                }}
              >
                {labels[opt]}
              </button>
            ))}
          </div>
          <select
            aria-label={en ? "Order papers" : "论文排序"}
            className="h-9 rounded-lg border border-neutral-200 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-950"
            value={order}
            onChange={(e) => {
              setOrder(e.target.value as PaperOrder);
              reset();
            }}
          >
            <option value="cited">{en ? "Most cited" : "被引最多"}</option>
            <option value="recent">{en ? "Latest first" : "最近发表"}</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {page && (
            <span className="tabular-nums text-neutral-600 dark:text-neutral-400">
              {en ? "OpenAlex · " : "实时命中 "}
              {formatInt(page.total)} {en ? "papers" : "篇"}
            </span>
          )}
          {pageControls}
          {page && page.papers.length > 0 && (
            <button
              type="button"
              onClick={() => exportPage(page)}
              className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline dark:text-teal-300"
            >
              <Download size={14} />
              {en ? "This page" : "本页"} CSV
            </button>
          )}
        </div>
      </div>
      {!page ? (
        <div
          className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl border border-neutral-200 text-center text-sm dark:border-neutral-800"
          role="status"
        >
          {issue ? (
            <>
              <span>{message}</span>
              <button
                type="button"
                className="flex items-center gap-1.5 text-teal-700 dark:text-teal-300"
                onClick={() => {
                  setCurrent(undefined);
                  setRetry((v) => v + 1);
                }}
              >
                <RefreshCw size={15} />
                {en ? "Retry" : "重试"}
              </button>
            </>
          ) : (
            <>
              <LoaderCircle className="motion-safe:animate-spin text-teal-700" />
              {en ? "Retrieving works from OpenAlex…" : "正在读取 OpenAlex 论文记录…"}
            </>
          )}
        </div>
      ) : !selected ? (
        <div className="grid min-h-56 place-items-center rounded-xl border border-neutral-200 p-6 text-center text-sm dark:border-neutral-800">
          <div>
            <p>
              {page.total
                ? en
                  ? "No titled records on this page."
                  : "本页没有可展示的题名。"
                : en
                  ? "No papers in this selection."
                  : "当前范围没有符合条件的论文。"}
            </p>
            {subset !== "all" && (
              <button
                className="mt-3 text-teal-700 underline dark:text-teal-300"
                type="button"
                onClick={() => {
                  onSubset("all");
                  reset();
                }}
              >
                {en ? "View all papers" : "查看全部论文"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(320px,1fr)]">
          <div className="min-w-0">
            <div
              className={
                table
                  ? "divide-y divide-neutral-200 dark:divide-neutral-800"
                  : "grid grid-cols-2 gap-1.5 md:grid-cols-3"
              }
            >
              {page.papers.map((p, i) => (
                <button
                  type="button"
                  key={p.id}
                  data-work={p.id}
                  aria-pressed={i === index}
                  onClick={() => choose(i)}
                  title={p.title}
                  className={
                    table
                      ? `w-full rounded-md px-3 py-3 text-left hover:bg-teal-50 dark:hover:bg-teal-950 ${i === index ? "bg-teal-50 dark:bg-teal-950" : ""}`
                      : `group flex min-h-36 min-w-0 flex-col justify-between gap-2 rounded-[9px] p-3 text-left transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${paperColor(p)} ${index === i ? "ring-2 ring-inset ring-current" : ""}`
                  }
                >
                  <span className="flex w-full items-center justify-between gap-1 text-[11px] font-medium tabular-nums">
                    <span>
                      {String(start + i + 1).padStart(2, "0")} · {p.year}
                    </span>
                    <span className="flex items-center gap-1">
                      {isWithdrawn(p.status)
                        ? p.status === "retracted"
                          ? labels.retracted
                          : en
                            ? "Withdrawn"
                            : "已撤下"
                        : publicationType(p.type, en)}
                      {i === index ? <Check size={13} /> : <BookOpen size={12} />}
                    </span>
                  </span>
                  <span
                    className={
                      table
                        ? "my-1.5 block break-words text-sm font-semibold"
                        : "line-clamp-3 w-full break-words text-[13px] font-semibold leading-[1.35] sm:text-[14px]"
                    }
                  >
                    {p.title}
                  </span>
                  <span className="flex w-full min-w-0 items-center justify-between gap-2 text-[11px]">
                    <span className="truncate">
                      {table ? p.authors.join(" · ") || p.venue : p.authors[0] || p.venue || p.id}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {en ? "Cited " : "被引 "}
                      {formatInt(p.citations)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-3 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              {table
                ? null
                : en
                  ? "Each tile is one work. Darker teal means higher citation percentile. Grey lacks a percentile and red indicates withdrawal. "
                  : "每格一篇论文，青色越深代表同组被引百分位越高。灰色为缺少分位，红色表示已撤稿或撤回。"}
              {en ? "Live results may differ from the snapshot." : "实时索引与矩阵快照可能略有差异。"}
            </div>
          </div>
          <aside
            aria-live="polite"
            className="hidden min-w-0 rounded-xl border border-neutral-200 p-5 lg:block dark:border-neutral-800 dark:bg-neutral-950"
          >
            <Details key={selected.id} paper={selected} onFind={onFind} />
          </aside>
          <dialog
            ref={modal}
            className="fixed inset-0 m-auto max-h-[85dvh] w-[92vw] max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 text-neutral-950 shadow-xl backdrop:bg-black/40 dark:bg-neutral-950 dark:text-neutral-50"
            onClick={(e) => {
              if (e.target === e.currentTarget) modal.current?.close();
            }}
          >
            <div>
              <div className="mb-3 flex items-center justify-between text-xs font-medium">
                <span>
                  {en ? "Paper details" : "论文详情"} · {start + index + 1}
                </span>
                <button
                  type="button"
                  aria-label={en ? "Close" : "关闭"}
                  className="rounded-md p-2"
                  onClick={() => modal.current?.close()}
                >
                  <X size={17} />
                </button>
              </div>
              <Details key={selected.id} paper={selected} onFind={onFind} />
            </div>
          </dialog>
        </div>
      )}
    </div>
  );
}
