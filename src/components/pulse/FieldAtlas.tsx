import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  LayoutGrid,
  Link2,
  List,
  Search,
  X,
} from "lucide-react";
import { useI18n } from "../../i18n/context";
import { useFirstPaint } from "../../lib/firstPaint";
import {
  fullEnd,
  grandTotal,
  period,
  snapshot,
  years,
  type FieldMetric,
} from "../../shared/fieldEvidence";
import {
  available,
  buildLevel,
  groups,
  indexAtlas,
  labelOf,
  parseTrail,
  pathScope,
  type AtlasIndex,
  type Branch,
  type Step,
  type RawAtlas,
} from "../../shared/atlasTree";
import { type Dimension, type PaperSubset } from "../../shared/atlasScope";
import type { KnowledgeRealmId } from "../../types/lens";
import { formatInt } from "../../utils/format";
import AtlasMap, { measureName } from "./AtlasMap";
import AtlasSummary from "./AtlasSummary";
import { AtlasLocator } from "./AtlasLocator";

const FieldBreakdown = lazy(() =>
  import("./FieldBreakdown").then((m) => ({ default: m.FieldBreakdown }))
);
const AtlasPapers = lazy(() => import("./AtlasPapers").then((m) => ({ default: m.AtlasPapers })));
const metrics: FieldMetric[] = ["total", "growth", "impact", "risk"];
const atlasHash = "#section-atlas";

interface AtlasProps {
  active?: KnowledgeRealmId;
  onFind: (title: string) => void;
  onSelectRealm: (realm: KnowledgeRealmId) => void;
}
interface View {
  path: Step[];
  by?: Dimension;
  papers?: PaperSubset;
  offsets: number[];
  metric: FieldMetric;
}
function viewFromUrl(data: AtlasIndex): View {
  const params = new URLSearchParams(location.search);
  const path = parseTrail(params.get("atlas") || "", data);
  const by = params.get("atlasBy") as Dimension;
  const keys = available(pathScope(path));
  const mode = params.get("atlasRead");
  const papers =
    mode === "high" || mode === "retracted" || mode === "all" ? mode : !keys.length ? "all" : undefined;
  const metric = params.get("atlasMetric") as FieldMetric;
  return {
    path,
    by: keys.includes(by) ? by : keys[0],
    papers,
    metric: metrics.includes(metric) ? metric : "growth",
    offsets: [],
  };
}

function viewURL(view: View) {
  const url = new URL(location.href);
  for (const key of ["atlas", "atlasBy", "atlasRead", "atlasMetric"]) url.searchParams.delete(key);
  if (view.path.length)
    url.searchParams.set("atlas", view.path.map((p) => p.by + ":" + p.id).join("~"));
  if (view.by) url.searchParams.set("atlasBy", view.by);
  if (view.papers) url.searchParams.set("atlasRead", view.papers);
  if (view.metric !== "growth") url.searchParams.set("atlasMetric", view.metric);
  url.hash = atlasHash;
  return url;
}

let indexPromise: Promise<AtlasIndex> | undefined;
function getAtlas() {
  if (!indexPromise) {
    indexPromise = Promise.all([
      fetch("/catalog/atlas-tree.json?v=" + snapshot.asOf, { signal: AbortSignal.timeout(20000) }).then(
        async (res) => {
          if (!res.ok) throw Error();
          return (await res.json()) as RawAtlas;
        }
      ),
      import("../../data/topics.zh.json").then((module) => module.default).catch(() => ({})),
    ])
      .then(([raw, labels]) => indexAtlas(raw, labels))
      .catch((e) => {
        indexPromise = undefined;
        throw e;
      });
  }
  return indexPromise;
}

export function FieldAtlas(props: AtlasProps) {
  const { isEn: en } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const [data, setData] = useState<AtlasIndex>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const deep = location.hash === atlasHash || new URLSearchParams(location.search).has("atlas");
  useFirstPaint(deep && failed);
  useEffect(() => {
    let active = true;
    function fetchTree() {
      getAtlas()
        .then((tree) => {
          if (active) setData(tree);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    }
    if (!ref.current || deep || !window.IntersectionObserver) {
      fetchTree();
      return () => {
        active = false;
      };
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          fetchTree();
        }
      },
      { rootMargin: "850px" }
    );
    observer.observe(ref.current);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [retry, deep]);
  return (
    <section
      ref={ref}
      id="section-atlas"
      className="mx-auto max-w-7xl scroll-mt-20 px-4 sm:px-6 lg:px-8"
    >
      {data ? (
        <Explorer {...props} data={data} />
      ) : (
        <div className="min-h-[540px]">
          <h2 className="text-xl font-bold">{en ? "Research landscape" : "学科全景"}</h2>
          {failed && (
            <div className="mt-3 text-xs text-neutral-500" role="alert">
              {en ? "Could not load the field snapshot." : "学科快照暂时无法获取。"}{" "}
              <button
                type="button"
                className="text-teal-700 underline dark:text-teal-300"
                onClick={() => {
                  setFailed(false);
                  setRetry((x) => x + 1);
                }}
              >
                {en ? "Retry" : "重新加载"}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Explorer({ active, onFind, onSelectRealm, data }: AtlasProps & { data: AtlasIndex }) {
  const { isEn: en } = useI18n();
  const [view, setView] = useState<View>(() => viewFromUrl(data));
  const [expanded, setExpanded] = useState(false);
  const [table, setTable] = useState(false);
  const [notice, setNotice] = useState(view.metric === "risk");
  const [preview, setPreview] = useState<string | undefined>(undefined);
  const [search, filter] = useState("");
  const [copied, mark] = useState(false);
  const [copyUrl, setCopyUrl] = useState("");
  const [announcement, announce] = useState("");
  const origin = useRef<DOMRect | undefined>(undefined);
  const plot = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLDivElement>(null);
  const navigating = useRef(false);
  const savedLevels = useRef(new Map<string, { offsets: number[]; search: string; table: boolean }>());
  const levelKey = (steps: Step[], axis?: Dimension) => steps.map((s) => s.id).join("~") + ":" + axis;
  const { path, papers, offsets } = view;
  const scope = useMemo(() => pathScope(path), [path]);
  useFirstPaint(
    !papers && (location.hash === atlasHash || new URLSearchParams(location.search).has("atlas"))
  );
  const provisional = scope.year === String(years.at(-1));
  const metric = provisional && view.metric === "growth" ? "total" : view.metric;
  const axes = available(scope);
  const by = view.by && axes.includes(view.by) ? view.by : axes[0];
  const { summary, children } = useMemo(
    () => buildLevel(data, scope, papers ? undefined : by),
    [data, scope, by, papers]
  );
  const language = en ? 1 : 0;
  const rootLabel = en ? "Overview" : "全景";
  const last = path.at(-1);
  const levelName = last ? labelOf(data, last, en) : rootLabel;
  const chosen =
    children.find((n) => n.id === preview) ||
    (!path.length
      ? children.find((n) => n.id === (by === "realm" ? active || "cs-ai" : children[0]?.id))
      : undefined);
  const focus = chosen || summary;
  const selectedPath = useMemo(
    () => (chosen ? [...path, { by: chosen.by, id: chosen.id }] : path),
    [path, chosen]
  );
  const focusName = chosen ? labelOf(data, chosen, en) : levelName;
  const offset = offsets.at(-1) || 0;
  const matches = useMemo(() => {
    const q = search.toLowerCase().trim();
    return !q
      ? children
      : children.filter((n) =>
          [labelOf(data, n, true), labelOf(data, n, false), n.id].some((s) =>
            s.toLowerCase().includes(q)
          )
        );
  }, [children, data, search]);
  const update = (next: View, push = true) => {
    setView(next);
    mark(false);
    setCopyUrl("");
    if (push) history.pushState({}, "", viewURL(next));
    else history.replaceState(history.state, "", viewURL(next));
  };
  function move(next: View, rect?: DOMRect) {
    origin.current = rect;
    navigating.current = true;
    setTable(false);
    setExpanded(false);
    filter("");
    setPreview(undefined);
    setNotice(next.metric === "risk");
    update(next);
  }
  function drill(n: Branch, rect?: DOMRect) {
    if (n.more) {
      const cut = matches.length - n.more;
      origin.current = rect;
      navigating.current = true;
      setPreview(undefined);
      setView({ ...view, offsets: [...offsets, cut] });
      return;
    }
    savedLevels.current.set(levelKey(path, by), { offsets, search, table });
    const nextPath = [...path, { by: n.by, id: n.id }];
    move({ path: nextPath, metric, offsets: [], papers: n.by === "topic" ? "all" : undefined }, rect);
  }
  function read(steps: Step[], subset: PaperSubset) {
    move({ path: steps, metric, offsets: [], papers: subset, by: steps === path ? by : undefined });
  }
  function jump(count: number) {
    const nextPath = path.slice(0, count);
    const axis = path[count]?.by || by;
    const saved = savedLevels.current.get(levelKey(nextPath, axis));
    move({ path: nextPath, by: axis, metric, offsets: saved?.offsets || [] });
    if (saved) {
      filter(saved.search);
      setTable(saved.table);
    }
  }
  function back() {
    if (!papers && offsets.length) {
      navigating.current = true;
      setView({ ...view, offsets: offsets.slice(0, -1) });
    } else if (papers && last?.by !== "topic") jump(path.length);
    else jump(Math.max(0, path.length - 1));
  }
  function setMetric(m: FieldMetric) {
    if (provisional && m === "growth") return;
    setNotice(m === "risk");
    update({ ...view, metric: m }, false);
  }
  function copy() {
    const href = viewURL(view).href;
    if (!navigator.clipboard) {
      setCopyUrl(href);
      return;
    }
    void navigator.clipboard.writeText(href).then(
      () => {
        mark(true);
        window.setTimeout(() => mark(false), 1800);
      },
      () => setCopyUrl(href)
    );
  }
  useEffect(() => {
    const pop = () => {
      const next = viewFromUrl(data);
      setView(next);
      setNotice(next.metric === "risk");
      setTable(false);
      filter("");
      setPreview(undefined);
      setExpanded(false);
      if (location.hash === atlasHash)
        requestAnimationFrame(() =>
          document.getElementById("section-atlas")?.scrollIntoView({ block: "start" })
        );
    };
    window.addEventListener("popstate", pop);
    window.addEventListener("topicwind:reset-atlas", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("topicwind:reset-atlas", pop);
    };
  }, [data]);
  useLayoutEffect(() => {
    if (!navigating.current) return;
    navigating.current = false;
    const region = plot.current;
    const from = origin.current;
    origin.current = undefined;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (region?.animate && !reduced) {
      const dest = region.getBoundingClientRect();
      const transform =
        from && dest.width && dest.height
          ? `translate(${from.left - dest.left}px,${from.top - dest.top}px) scale(${from.width / dest.width},${from.height / dest.height})`
          : "scale(.97)";
      region.animate(
        [
          { transform, opacity: 0.55, transformOrigin: from ? "0 0" : "center" },
          { transform: "none", opacity: 1, transformOrigin: from ? "0 0" : "center" },
        ],
        { duration: from ? 340 : 180, easing: "cubic-bezier(.2,.75,.24,1)" }
      );
    }
    if (section.current) {
      const bounds = section.current.getBoundingClientRect();
      if (bounds.top < 58 || bounds.top > innerHeight * 0.26)
        document
          .getElementById("section-atlas")
          ?.scrollIntoView({ block: "start", behavior: "instant" });
    }
    bar.current?.focus({ preventScroll: true });
    announce(levelName + " · " + formatInt(summary.total) + (en ? " works" : " 篇"));
  }, [view, levelName, summary, en]);
  const previous = Boolean(path.length || offsets.length || papers);
  function changeYear(value: string) {
    const others = path.filter((step) => step.by !== "year");
    const steps: Step[] = value ? [{ by: "year", id: value }, ...others] : others;
    move({ path: steps, by: view.by, metric: view.metric, papers, offsets: [] });
  }
  const cardKey = path.map((x) => x.id).join("-") + "-" + by + "-" + offset;
  const selectedRealm =
    scope.realm || selectedPath.find((s) => s.by === "realm")?.id || active || "cs-ai";
  const canSearch = children.length > 10 || by === "topic" || by === "subfield" || by === "field";
  return (
    <div ref={section} data-atlas-level={papers ? "papers" : by}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="text-xl font-bold tracking-tight sm:text-[23px]">
              {en ? "Research landscape" : "学科全景"}
            </h2>
            <select
              value={scope.year || ""}
              aria-label={en ? "Atlas publication years" : "矩阵发表年份"}
              onChange={(e) => changeYear(e.target.value)}
              className="cursor-pointer rounded-md border border-neutral-200 bg-white px-1.5 py-1 text-[11px] font-medium tabular-nums text-neutral-600 dark:border-neutral-700 dark:bg-black dark:text-neutral-300"
            >
              <option value="">{period}</option>
              {[...years].reverse().map((y, i) => (
                <option key={y} value={y}>
                  {y}
                  {i === 0 ? (en ? "* YTD" : "* 在途") : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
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
            <span>{en ? "· 250 subfields" : "· 250 个子学科"}</span>
            <span>
              {en
                ? `· ${formatInt(path.length ? summary.total : grandTotal)} works`
                : `· ${path.length ? "本层" : "共"} ${formatInt(summary.total)} 篇`}
            </span>
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto">
          {!papers && (
            <div className="flex gap-0.5 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-900">
              {metrics.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={provisional && m === "growth"}
                  title={
                    provisional && m === "growth"
                      ? en
                        ? "Growth requires completed years"
                        : "在途年份不计算增速"
                      : undefined
                  }
                  aria-pressed={m === metric}
                  onClick={() => setMetric(m)}
                  className={`rounded-md px-2 py-2 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-xs ${m === metric ? "bg-white text-neutral-950 shadow-sm dark:bg-neutral-700 dark:text-white" : "text-neutral-600 hover:text-teal-700 dark:text-neutral-400 dark:hover:text-teal-300"}`}
                >
                  {measureName(m, en)}
                </button>
              ))}
            </div>
          )}
          <div className="flex shrink-0 gap-0.5 text-neutral-500">
            {[false, true].map((v) => {
              const Icon = v ? List : LayoutGrid,
                label = v
                  ? papers
                    ? en
                      ? "Paper list"
                      : "论文列表"
                    : en
                      ? "Comparison table"
                      : "对比表"
                  : papers
                    ? en
                      ? "Paper tiles"
                      : "论文矩阵"
                    : en
                      ? "Treemap"
                      : "矩形树图";
              return (
                <button
                  key={label}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={table === v}
                  className={`rounded-lg border p-2 transition ${table === v ? "border-neutral-300 text-neutral-900 dark:border-neutral-600 dark:text-white" : "border-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800"}`}
                  onClick={() => setTable(v)}
                >
                  <Icon size={16} />
                </button>
              );
            })}
            <button
              type="button"
              title={en ? "Copy view link" : "复制当前视图链接"}
              aria-label={en ? "Copy view link" : "复制当前视图链接"}
              onClick={copy}
              className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              {copied ? <Check size={16} className="text-teal-600" /> : <Link2 size={16} />}
            </button>
          </div>
        </div>
      </div>
      {copyUrl && (
        <input
          value={copyUrl}
          readOnly
          aria-label={en ? "Link" : "链接"}
          className="mb-3 w-full rounded-lg border border-neutral-200 bg-transparent p-2 text-xs dark:border-neutral-800"
          onFocus={(e) => e.target.select()}
        />
      )}
      {expanded && (
        <div className="mb-5">
          <Suspense fallback={<div className="min-h-52" aria-busy="true" />}>
            <FieldBreakdown selected={selectedRealm} initial={metric} />
          </Suspense>
        </div>
      )}
      <div
        ref={bar}
        tabIndex={-1}
        className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 focus:outline-none"
      >
        <span className="sr-only" aria-live="polite">
          {announcement}
        </span>
        {previous && (
          <nav
            aria-label={en ? "Matrix path" : "矩阵路径"}
            className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 text-xs"
          >
            <button
              type="button"
              aria-label={en ? "Back one level" : "返回上一级"}
              onClick={back}
              title={en ? "Back one level" : "返回上一级"}
              className="mr-1 grid h-8 w-8 place-items-center rounded-lg border border-neutral-200 hover:border-teal-600 dark:border-neutral-700"
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => move({ path: [], by: "realm", metric, offsets: [] })}
              className="px-1 py-2 font-semibold text-teal-700 hover:underline dark:text-teal-300"
            >
              {rootLabel}
            </button>
            {path.map((step, i) => {
              const final =
                i === path.length - 1 && !offsets.length && (step.by === "topic" || !papers);
              const text = labelOf(data, step, en);
              return (
                <span key={step.by} className="flex min-w-0 items-center gap-1">
                  <ChevronRight size={13} className="shrink-0 text-neutral-400" />
                  {final ? (
                    <span
                      aria-current="page"
                      title={labelOf(data, step, true)}
                      className="max-w-full break-words py-1.5 font-semibold"
                    >
                      {text}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => jump(i + 1)}
                      className="py-1.5 font-semibold text-teal-700 hover:underline dark:text-teal-300"
                    >
                      {text}
                    </button>
                  )}
                </span>
              );
            })}
            {offset > 0 && !table && (
              <span className="ml-1 font-medium">
                / {en ? "Remaining" : "其余"} {matches.length - offset}
              </span>
            )}
            {papers && last?.by !== "topic" && (
              <span className="font-medium">/ {en ? "Papers" : "论文"}</span>
            )}
          </nav>
        )}
        {!papers && (
          <div
            className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1"
            role="group"
            aria-label={en ? "Group by" : "划分方式"}
          >
            <span className="mr-1 text-[11px] text-neutral-500 dark:text-neutral-400">
              {en ? "Group by" : "划分方式"}
            </span>
            {axes.map((axis) => (
              <button
                key={axis}
                type="button"
                aria-pressed={axis === by}
                className={`rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition hover:border-teal-600 ${axis === by ? "border-teal-700/25 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200" : "border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"}`}
                onClick={() => {
                  filter("");
                  setPreview(undefined);
                  update({ ...view, by: axis, offsets: [] }, false);
                }}
              >
                {groups[axis][language]}
              </button>
            ))}
          </div>
        )}
        {!papers && canSearch && (
          <label className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg border border-neutral-200 px-2 text-xs dark:border-neutral-700">
            <Search size={13} className="text-neutral-500" />
            <input
              type="search"
              value={search}
              className="w-32 min-w-0 bg-transparent outline-none"
              placeholder={en ? "Find in this level" : "筛选本层名称"}
              aria-label={en ? "Find in this level" : "筛选本层名称"}
              onChange={(e) => {
                filter(e.target.value);
                setView({ ...view, offsets: [] });
                setPreview(undefined);
              }}
            />
            {search && (
              <button
                type="button"
                aria-label={en ? "Clear filter" : "清空筛选"}
                onClick={() => {
                  filter("");
                  setView({ ...view, offsets: [] });
                }}
              >
                <X size={13} />
              </button>
            )}
          </label>
        )}
        {!previous && !canSearch && (
          <AtlasLocator
            index={data}
            onFind={onFind}
            onChoose={(steps) =>
              move({
                path: steps,
                metric,
                offsets: [],
                papers: steps.at(-1)?.by === "topic" ? "all" : undefined,
              })
            }
          />
        )}
      </div>
      {papers ? (
        <div ref={plot} key={cardKey + papers}>
          <Suspense fallback={<div className="min-h-[440px]" aria-busy="true" />}>
            <AtlasPapers
              scope={scope}
              initialSubset={papers}
              onSubset={(s) => update({ ...view, papers: s }, false)}
              table={table}
              onFind={onFind}
            />
          </Suspense>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.84fr)_minmax(320px,1fr)] lg:gap-5">
          <div ref={plot} key={cardKey} className="min-w-0">
            <AtlasMap
              index={data}
              rows={matches}
              selected={chosen?.id}
              metric={metric}
              table={table}
              offset={offset}
              onZoom={drill}
              onMetric={setMetric}
              onPreview={(n) => {
                if (!path.length) setPreview(n.id);
              }}
            />
          </div>
          {focus && (
            <AtlasSummary
              key={focusName}
              data={data}
              name={focusName}
              path={selectedPath}
              focus={focus}
              notice={notice}
              onNotice={setNotice}
              onSelectRealm={onSelectRealm}
              read={read}
            />
          )}
        </div>
      )}
      <details className="group mt-3 text-xs text-neutral-600 dark:text-neutral-400">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 leading-relaxed hover:text-neutral-950 dark:hover:text-white">
          <Info size={14} className="shrink-0" />
          <span>
            {provisional
              ? en
                ? "OpenAlex · Partial publication year. Growth is not reported."
                : "OpenAlex · 当前为在途年份，不计算全年增速。查看统计口径"
              : en
                ? `OpenAlex · Growth uses ${Number(scope.year || fullEnd) - 1}–${scope.year || fullEnd}. * Partial year. Methods and coverage`
                : `OpenAlex · 增速按 ${scope.year || fullEnd} 年同比计算。* 为未完整年度。查看口径与覆盖范围`}
          </span>
          <ChevronDown size={14} className="shrink-0 group-open:rotate-180" />
        </summary>
        <div className="mt-3 grid gap-3 rounded-lg bg-neutral-50 p-4 leading-relaxed sm:grid-cols-2 dark:bg-neutral-900">
          <p>
            {en
              ? `Snapshot ${snapshot.asOf}. Each article, review and conference paper belongs to exactly one primary topic. Area follows publication count. Inset rectangles preview the next level. The year ${years.at(-1)} is shown separately.`
              : `快照日期 ${snapshot.asOf}。文章、综述和会议论文各按唯一主主题归类。面积表示篇数，内嵌小矩形预览下一层。${years.at(-1)} 年单列展示，不计入完整年度。`}
          </p>
          <p>
            {en
              ? "Top 10% share uses citation rank in the same year, type and subfield. Retracted works are counted by publication year. Neither measure determines the rigor of a paper."
              : "高引占比统计同一年、同类型、同子学科被引前 10% 且未撤下的论文。撤稿按原文发表年归类。高引与撤稿率都无法直接判断单篇研究是否严谨。"}
          </p>
          <p>
            {en
              ? "Each map ranks colors within the visible partitions. A dash means no prior-year baseline. Annual changes can be volatile in small groups."
              : "色阶表示当前可见分区内的排名，缺少上年基数时以横线显示。小样本的同比容易大幅波动。首个完整年度以其前一年为基期。"}
          </p>
          <p>
            <a
              target="_blank"
              className="underline"
              rel="noreferrer"
              href="https://help.openalex.org/data/topics/"
            >
              {en ? "OpenAlex taxonomy" : "OpenAlex 学科分类"}
            </a>
            {" · "}
            <a
              target="_blank"
              className="underline"
              rel="noreferrer"
              href="https://help.openalex.org/data/works/attributes/"
            >
              {en ? "Metric definitions" : "指标定义"}
            </a>
            {" · "}
            <a
              target="_blank"
              className="underline"
              rel="noreferrer"
              href="https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/"
            >
              Retraction Watch
            </a>
          </p>
        </div>
      </details>
    </div>
  );
}
