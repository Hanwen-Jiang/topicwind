import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ExternalLink,
  Info,
  LayoutGrid,
  List,
  TrendingUp,
} from "lucide-react";
import { useI18n } from "../../i18n/context";
import {
  fieldMeta,
  fieldNames,
  fullEnd,
  grandTotal,
  period,
  realms,
  snapshot,
  tile,
  topicLabels,
  years,
  type FieldData,
  type FieldMetric,
} from "../../shared/fieldEvidence";
import type { KnowledgeRealmId } from "../../types/lens";

const FieldBreakdown = lazy(() =>
  import("./FieldBreakdown").then((m) => ({ default: m.FieldBreakdown }))
);
const palettes = {
  growth: ["#e1f5ef", "#bce8dc", "#95deca", "#68cbb7", "#35b7a5", "#148778", "#086b62", "#054e49"],
  impact: ["#e5efff", "#c9e1fc", "#a7d1fb", "#80b6ed", "#649fe5", "#366fc1", "#2056a8", "#153f7c"],
  risk: ["#fff3dc", "#ffe1ad", "#ffcd8d", "#ffb669", "#ed965e", "#c65a24", "#a43c1b", "#802810"],
  total: ["#e5f2f4", "#c2e4e9", "#94d1db", "#79c6d1", "#4fb1c1", "#14778e", "#10566e", "#0c3f53"],
};
const count = (value: number) => value.toLocaleString("en-US");
const compact = (n: number, en: boolean) =>
  en
    ? n >= 1e6
      ? (n / 1e6).toFixed(2) + "M"
      : Math.round(n / 1e3) + "K"
    : (n / 1e4).toFixed(1) + "万";
function metricLabel(item: FieldData, key: FieldMetric, en: boolean) {
  if (key === "total") return compact(item.total, en);
  if (key === "impact") return item.impact.toFixed(2) + "%";
  if (key === "risk") return item.risk.toFixed(1);
  return (item.growth > 0 ? "+" : "") + item.growth.toFixed(1) + "%";
}

function Trace({ data }: { data: number[] }) {
  const max = Math.max(...data),
    min = Math.min(...data);
  const points = data
    .map((n, i) => [(i * 100) / (data.length - 1), 29 - (24 * (n - min)) / (max - min || 1)].join(","))
    .join(" ");
  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className="h-full w-full overflow-visible"
      aria-hidden
    >
      <polygon points={`0,32 ${points} 100,32`} fill="currentColor" opacity=".075" />
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        opacity=".72"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

interface AtlasProps {
  active?: KnowledgeRealmId;
  onFind: (title: string) => void;
  onSelectRealm: (realm: KnowledgeRealmId) => void;
}

export function FieldAtlas({ active, onFind, onSelectRealm }: AtlasProps) {
  const { isEn: en } = useI18n();
  const [selected, select] = useState<KnowledgeRealmId>(active || "cs-ai");
  const [metric, setMetric] = useState<FieldMetric>("growth");
  const [table, setTable] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState(false);
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const graph = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ w: 760, h: 392 });
  useEffect(() => {
    if (active) select(active);
  }, [active]);
  useEffect(() => {
    if (!graph.current || table) return;
    const obs = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      if (w && h) resize({ w, h });
    });
    obs.observe(graph.current);
    return () => obs.disconnect();
  }, [table]);

  const labels: Record<FieldMetric, string> = en
    ? { total: "Volume", growth: "YoY growth", impact: "Top 10% share", risk: "Retracted / 10k" }
    : { total: "发文量", growth: "年增速", impact: "高引占比", risk: "每万篇撤稿" };
  const metrics = Object.keys(labels) as FieldMetric[];
  const units = (id: KnowledgeRealmId) => fieldMeta[id][en ? 1 : 0];
  const sorted = [...realms].sort((a, b) => a[metric] - b[metric]);
  const focus = realms.find((r) => r.id === selected)!;
  const pal = palettes[metric];
  const activeYear = hoverYear ?? years.length - 2;
  function choose(id: KnowledgeRealmId) {
    select(id);
    setHoverYear(null);
  }
  const grid = "grid grid-cols-[1.25fr_1fr_.9fr_.95fr_.93fr] items-center gap-1 sm:gap-3";
  return (
    <section id="section-atlas" className="mx-auto max-w-7xl scroll-mt-20 px-4 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
        <div>
          <div className="flex items-baseline gap-3">
            <h2 className="text-xl font-bold tracking-tight sm:text-[23px]">
              {en ? "Research landscape" : "学科全景"}
            </h2>
            <span className="font-mono-num text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {period}
            </span>
          </div>
          <div className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="field-table"
              className="inline-flex items-center gap-0.5 font-semibold text-teal-700 hover:underline dark:text-teal-300"
              onClick={() => setExpanded(!expanded)}
            >
              {en ? "26 fields" : "26 个一级学科"}
              <ChevronDown size={12} className={expanded ? "rotate-180" : ""} />
            </button>
            {en
              ? ` · ${count(grandTotal)} works · OpenAlex`
              : ` · 共 ${count(grandTotal)} 篇 · OpenAlex`}
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto">
          <div className="flex gap-0.5 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-900">
            {metrics.map((m) => (
              <button
                type="button"
                key={m}
                aria-pressed={m === metric}
                onClick={() => {
                  setMetric(m);
                  setNotice(m === "risk");
                }}
                className={`rounded-md px-2 py-2 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${m === metric ? "bg-white text-neutral-950 shadow-sm dark:bg-neutral-700 dark:text-white" : "text-neutral-600 hover:text-teal-700 dark:text-neutral-400 dark:hover:text-teal-300"}`}
              >
                {labels[m]}
              </button>
            ))}
          </div>
          <div className="flex shrink-0 gap-1 text-neutral-500">
            {[false, true].map((view) => {
              const ViewIcon = view ? List : LayoutGrid;
              const name = view ? (en ? "Comparison table" : "对比表") : en ? "Treemap" : "矩形树图";
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setTable(view)}
                  aria-label={name}
                  title={name}
                  aria-pressed={table === view}
                  className={`rounded-lg border p-2 transition ${table === view ? "border-neutral-300 text-neutral-900 dark:border-neutral-600 dark:text-white" : "border-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800"}`}
                >
                  <ViewIcon size={17} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="mb-5">
          <Suspense fallback={<div className="min-h-52" aria-busy="true" />}>
            <FieldBreakdown selected={selected} initial={metric} />
          </Suspense>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.84fr)_minmax(320px,1fr)] lg:gap-5">
        <div className="min-w-0">
          {table ? (
            <div className="rounded-xl border border-neutral-200 px-2 text-[10px] sm:px-4 sm:text-xs dark:border-neutral-800">
              <div
                className={`${grid} min-h-10 text-right text-[10px] font-medium text-neutral-500 sm:text-xs dark:text-neutral-400`}
              >
                <span className="text-left">{en ? "Field" : "学科板块"}</span>
                {metrics.map((m) => (
                  <button
                    type="button"
                    aria-label={(en ? "Sort by " : "按此列排序 · ") + labels[m]}
                    className={`text-right ${m === metric ? "font-semibold text-teal-700 dark:text-teal-400" : ""}`}
                    key={m}
                    onClick={() => {
                      setMetric(m);
                      setNotice(m === "risk");
                    }}
                  >
                    {labels[m]}
                    {m === metric && " ↓"}
                  </button>
                ))}
              </div>
              {[...sorted].reverse().map((r) => (
                <button
                  type="button"
                  key={r.id}
                  aria-pressed={r.id === selected}
                  onClick={() => choose(r.id)}
                  className={`${grid} min-h-[44px] w-full border-t border-neutral-100 text-right tabular-nums transition hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900 ${r.id === selected ? "font-bold text-teal-800 dark:text-teal-300" : ""}`}
                >
                  <span className="text-left">{units(r.id)}</span>
                  {metrics.map((m) => (
                    <span className="relative py-2" key={m}>
                      <span
                        className="absolute bottom-0 right-0 h-[3px] rounded-sm"
                        style={{
                          width:
                            Math.max(
                              1,
                              (100 * Math.abs(r[m])) / Math.max(...realms.map((x) => Math.abs(x[m])))
                            ) + "%",
                          background: palettes[m][m === metric ? 5 : 2],
                        }}
                      />
                      {metricLabel(r, m, en)}
                    </span>
                  ))}
                </button>
              ))}
            </div>
          ) : (
            <div
              className="relative h-[400px] sm:h-[392px]"
              ref={graph}
              aria-label={en ? "Publication treemap" : "各学科发文面积图"}
            >
              {tile(realms, { ...size, x: 0, y: 0 }).map(({ item: r, x, y, w, h }) => {
                const ix = sorted.indexOf(r);
                const large = h > 140 && w > 155;
                const tiny = h < 65 || w < 92;
                const narrow = w < 79;
                const chosen = r.id === selected;
                const val = metricLabel(r, metric, en);
                const smallValue =
                  w < 62
                    ? metric === "risk"
                      ? r.risk.toFixed(1)
                      : metric === "total"
                        ? en
                          ? Math.round(r.total / 1000) + "K"
                          : Math.round(r.total / 10000) + "万"
                        : Math.round(r[metric]) + "%"
                    : val;
                const name = units(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={chosen}
                    aria-label={`${name} · ${count(r.total)} · ${labels[metric]} ${val}`}
                    title={`${name} · ${count(r.total)} · ${labels[metric]} ${val}`}
                    onClick={() => choose(r.id)}
                    className="group absolute overflow-hidden rounded-[9px] text-left transition-[filter,box-shadow] hover:brightness-[1.055] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700"
                    style={{
                      left: x + 2,
                      top: y + 2,
                      width: w - 4,
                      height: h - 4,
                      background: pal[ix],
                      color: ix >= 5 ? "#fff" : "#092e32",
                      boxShadow: chosen
                        ? "inset 0 0 0 2px currentColor,inset 0 0 0 4px " +
                          (ix >= 5 ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.65)")
                        : undefined,
                    }}
                  >
                    <div
                      className={`relative z-10 flex h-full flex-col ${w < 62 ? "items-center justify-center px-px" : large ? "gap-1.5 p-4" : tiny ? "justify-center gap-0 px-1.5" : "gap-1 p-2.5"}`}
                    >
                      <div className="flex min-w-0 items-center justify-between gap-0.5">
                        <span
                          className={`font-semibold leading-tight ${large ? "text-[15px]" : tiny ? "text-[10px]" : "text-xs"} ${tiny ? "truncate" : "line-clamp-2"}`}
                        >
                          {narrow ? (en ? name.split(" ")[0].slice(0, 4) : name.slice(0, 2)) : name}
                        </span>
                        {chosen && !narrow && (
                          <Check className="shrink-0" size={large ? 17 : 12} strokeWidth={2.5} />
                        )}
                      </div>
                      <div
                        className={`font-mono-num font-semibold leading-tight tabular-nums ${large ? "text-[28px] tracking-tight" : tiny ? "text-[11px]" : "text-base"}`}
                      >
                        {smallValue}
                        {metric === "risk" && !tiny && (
                          <span className="ml-0.5 text-[10px] font-normal">{en ? "/10k" : "/万"}</span>
                        )}
                      </div>
                      {!tiny && h > 82 && (
                        <span className="text-[11px] font-medium tabular-nums opacity-90">
                          {metric === "total"
                            ? metricLabel(r, "growth", en)
                            : compact(r.total, en) + (en ? " works" : " 篇")}
                        </span>
                      )}
                    </div>
                    {h > 118 && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[31%]">
                        <Trace data={r.series.slice(0, -1)} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-0.5 text-[11px] text-neutral-600 dark:text-neutral-400">
            <span>
              {table
                ? en
                  ? "Select a field to inspect it."
                  : "点选学科查看明细，点击表头排序"
                : en
                  ? "Area = volume · Line = yearly trend · Color = rank"
                  : "面积表示五年发文量，折线表示年发文趋势，色阶表示排名"}
            </span>
            {!table && (
              <div className="flex items-center gap-1.5 tabular-nums">
                <span>{labels[metric]}</span>
                <span>{metricLabel(sorted[0], metric, en)}</span>
                <span className="flex gap-px overflow-hidden rounded-sm">
                  {pal.map((c) => (
                    <span key={c} className="h-2 w-2.5" style={{ background: c }} />
                  ))}
                </span>
                <span>{metricLabel(sorted.at(-1)!, metric, en)}</span>
              </div>
            )}
          </div>
        </div>
        <aside
          className="flex min-w-0 flex-col rounded-xl border border-neutral-200 bg-white px-4 py-4 sm:px-5 dark:border-neutral-800 dark:bg-neutral-950"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold tracking-tight sm:text-lg">{units(selected)}</h3>
            <button
              type="button"
              onClick={() => onSelectRealm(selected)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              {en ? "Explore topics" : "进入专题"}
              <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-b border-neutral-200 pb-3 tabular-nums dark:border-neutral-800">
            {(["total", "impact", "risk"] as const).map((m, ix) => (
              <div key={m}>
                <div className="text-[11px] text-neutral-600 dark:text-neutral-400">{labels[m]}</div>
                <div
                  className={`mt-0.5 text-[18px] font-semibold leading-snug sm:text-xl ${ix === 2 ? "text-amber-800 dark:text-amber-400" : ix === 1 ? "text-blue-700 dark:text-blue-300" : ""}`}
                >
                  {metricLabel(focus, m, en)}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-1 text-xs">
            <span className="font-medium tabular-nums">
              {years[activeYear]}
              {activeYear === years.length - 1 && "*"} · {count(focus.series[activeYear])}{" "}
              {en ? "works" : "篇"}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-300">
              <TrendingUp size={14} />
              {fullEnd} {en ? "YoY" : "同比"} {metricLabel(focus, "growth", en)}
            </span>
          </div>
          <div className="mt-2 flex gap-3" onMouseLeave={() => setHoverYear(null)}>
            {focus.series.map((n, i) => {
              const provisional = i === years.length - 1;
              return (
                <button
                  type="button"
                  key={years[i]}
                  title={years[i] + " · " + count(n)}
                  aria-label={years[i] + " · " + count(n)}
                  className="flex min-w-0 flex-1 flex-col gap-1"
                  onMouseEnter={() => setHoverYear(i)}
                  onFocus={() => setHoverYear(i)}
                  onClick={() => setHoverYear(i)}
                  onBlur={() => setHoverYear(null)}
                >
                  <span className="flex h-14 w-full items-end">
                    <span
                      className={`w-full rounded-t-sm transition-colors ${activeYear === i ? "bg-teal-700 dark:bg-teal-400" : "bg-teal-200/80 dark:bg-teal-900"}`}
                      style={{
                        height: (100 * n) / Math.max(...focus.series) + "%",
                        ...(provisional
                          ? {
                              background:
                                "repeating-linear-gradient(-45deg,#0d948844 0 3px,#0d948811 3px 6px)",
                            }
                          : {}),
                      }}
                    />
                  </span>
                  <span className="w-full text-center text-[10px] tabular-nums text-neutral-600 dark:text-neutral-400">
                    {years[i]}
                    {provisional ? "*" : ""}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="my-3 flex items-center gap-5 border-b border-neutral-200 text-xs dark:border-neutral-800">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={notice === v}
                onClick={() => setNotice(v)}
                className={`border-b-2 py-2 font-semibold ${notice === v ? "border-teal-600 text-teal-800 dark:text-teal-300" : "border-transparent text-neutral-500 dark:text-neutral-400"}`}
              >
                {v
                  ? (en ? "Retractions" : "撤稿记录") + " · " + count(focus.retracted)
                  : en
                    ? "Leading topics"
                    : "研究重点"}
              </button>
            ))}
          </div>
          {notice ? (
            <div className="space-y-1.5">
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {en
                  ? "Examples with links to notices. Reasons vary."
                  : "以下为有通知可查的样例，撤稿原因各异。"}
              </p>
              {focus.examples.map((x) => (
                <div key={x.id} className="flex items-center gap-3 text-xs">
                  <a
                    className="min-w-0 flex-1 truncate hover:underline"
                    href={"https://openalex.org/" + x.id}
                    title={x.name}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {x.name}
                  </a>
                  <a
                    className="flex shrink-0 items-center gap-1 font-semibold text-amber-800 hover:underline dark:text-amber-400"
                    target="_blank"
                    rel="noreferrer"
                    href={"https://openalex.org/" + x.notice}
                  >
                    {en ? "Notice" : "通知"} <ExternalLink size={11} />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1 text-xs">
              {focus.topics.slice(0, 3).map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => onFind(t.name)}
                  title={t.name}
                  className="group flex min-h-6 w-full items-center justify-between gap-2 text-left hover:text-teal-700 dark:hover:text-teal-300"
                >
                  <span className="truncate">{en ? t.name : topicLabels[t.name] || t.name}</span>
                  <span className="flex shrink-0 items-center gap-1 text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                    {count(t.count)}
                    <ArrowUpRight size={12} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
      <details className="group mt-3 text-xs text-neutral-600 dark:text-neutral-400">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 leading-relaxed hover:text-neutral-950 dark:hover:text-white">
          <Info size={14} className="shrink-0" />
          <span>
            {en
              ? `Growth uses ${fullEnd - 1}–${fullEnd}. * Partial year. Citations measure reach. Retraction reasons vary.`
              : `增速按 ${fullEnd} 对比 ${fullEnd - 1} 年计算。* 为未完年度。高引反映影响力，撤稿原因需逐篇查证。`}
          </span>
          <ChevronDown size={14} className="shrink-0 group-open:rotate-180" />
        </summary>
        <div className="mt-3 grid gap-3 rounded-lg bg-neutral-50 p-4 leading-relaxed sm:grid-cols-2 dark:bg-neutral-900">
          <p>
            {en
              ? `OpenAlex snapshot from ${snapshot.asOf}. Articles, reviews and conference papers with a primary field are counted once. The five-year cohort includes pulled works. ${years.at(-1)} is shown separately. The color scale shows rank within these eight groups.`
              : `数据取自 ${snapshot.asOf} 的 OpenAlex 快照。期刊文章、综述和会议论文按主学科归入唯一板块，未分类记录不计。五年总量包含后来撤下的论文，${years.at(-1)} 年单列。颜色深浅表示八个板块内的相对排名。`}
          </p>
          <p>
            {en
              ? "Top 10% share counts active papers flagged in the top decile within the same year, type and subfield, divided by all works. Retractions per 10,000 use the same denominator. Recent papers have shorter observation windows. Neither measure assesses an individual paper's rigor."
              : "高引占比为同年、同类型、同子学科被引前 10% 且未撤下的篇数除以全部篇数。每万篇撤稿数用同一分母，按原文发表年归类。新文章的引用与撤稿观察期较短，两项指标都无法判定单篇研究的严谨性。"}
          </p>
          <p>
            {units(selected)} · {count(focus.total)} {en ? "works, of which" : "篇，其中"}{" "}
            {count(focus.high)} {en ? "top-decile and" : "篇高引，"} {count(focus.retracted)}{" "}
            {en ? "retracted" : "篇已撤稿"}
            {en ? ". " : "。"}
            {en
              ? "Primary fields " + focus.fields.join(", ")
              : focus.fields.map((f) => fieldNames[f - 11]).join("、")}
          </p>
          <p>
            {en
              ? "Topics use active works grouped by OpenAlex primary topic. "
              : "研究重点按未撤下文献的主主题篇数排名。"}
            <a
              className="underline"
              href="https://help.openalex.org/data/works/attributes/"
              target="_blank"
              rel="noreferrer"
            >
              {en ? "OpenAlex definitions" : "指标定义"}
            </a>
            {" · "}
            <a
              className="underline"
              href="https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/"
              target="_blank"
              rel="noreferrer"
            >
              Retraction Watch
            </a>
          </p>
        </div>
      </details>
    </section>
  );
}
