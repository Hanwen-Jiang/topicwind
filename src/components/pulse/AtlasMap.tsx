import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, ChevronRight, Maximize2 } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { tile, years } from "../../shared/fieldEvidence";
import {
  available,
  groups,
  labelOf,
  mapPage,
  type AtlasIndex,
  type Branch,
  type Measure,
  type Summary,
} from "../../shared/atlasTree";
import { formatInt } from "../../utils/format";

export const palettes = {
  growth: ["#e1f5ef", "#bce8dc", "#95deca", "#68cbb7", "#35b7a5", "#148778", "#086b62", "#054e49"],
  impact: ["#e5efff", "#c9e1fc", "#a7d1fb", "#80b6ed", "#649fe5", "#366fc1", "#2056a8", "#153f7c"],
  risk: ["#fff3dc", "#ffe1ad", "#ffcd8d", "#ffb669", "#ed965e", "#c65a24", "#a43c1b", "#802810"],
  total: ["#e5f2f4", "#c2e4e9", "#94d1db", "#79c6d1", "#4fb1c1", "#14778e", "#10566e", "#0c3f53"],
};

export function measureName(metric: Measure, en: boolean) {
  return (
    en
      ? { total: "Volume", growth: "YoY growth", impact: "Top 10% share", risk: "Retracted / 10k" }
      : { total: "发文量", growth: "年增速", impact: "高引占比", risk: "每万篇撤稿" }
  )[metric];
}
export function volume(n: number, en: boolean) {
  if (n < 1000) return formatInt(n);
  if (en) return n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : (n / 1000).toFixed(1) + "K";
  return n >= 10000 ? (n / 10000).toFixed(1) + "万" : formatInt(n);
}
export function metricText(row: Summary, metric: Measure, en: boolean) {
  if (metric === "total") return volume(row.total, en);
  if (metric === "growth")
    return row.growth == null ? "—" : (row.growth > 0 ? "+" : "") + row.growth.toFixed(1) + "%";
  if (metric === "impact") return row.impact.toFixed(2) + "%";
  return row.risk.toFixed(1);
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
      <polygon points={`0,32 ${points} 100,32`} fill="currentColor" opacity=".09" />
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        opacity=".7"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

type Box = { x: number; y: number; w: number; h: number };
function inset({ x, y, w, h }: Box, gap: number): CSSProperties {
  const dx = Math.min(gap, w * 0.08),
    dy = Math.min(gap, h * 0.08);
  return { left: x + dx, top: y + dy, width: w - 2 * dx, height: h - 2 * dy };
}

function Preview({
  node,
  index,
  en,
  w,
  h,
  dark,
}: {
  node: Branch;
  index: AtlasIndex;
  en: boolean;
  w: number;
  h: number;
  dark: boolean;
}) {
  const by = node.more ? node.by : available(node.scope)[0];
  if (!by || !node.mini.length || w < 50 || h < 20) return null;
  // Keep every constituent's area, including the tiny topics. Only labels
  // smaller than their tiles are shown. The preview and zoom use the same data.
  return (
    <span
      aria-hidden
      data-child-count={node.mini.length}
      className="pointer-events-none absolute bottom-2 left-2 overflow-hidden rounded-[4px]"
      style={{ width: w, height: h }}
    >
      {tile(node.mini, { x: 0, y: 0, w, h }).map(({ item, ...box }, i) => {
        const opacity = 0.13 + 0.18 * Math.sqrt(item.total / node.mini[0].total);
        const label = labelOf(index, { by, id: item.id }, en);
        const text = box.w > 44 && box.h > 22 && label.length * (en ? 5.6 : 10.2) < box.w - 12;
        return (
          <span
            key={item.id}
            className="absolute flex items-center justify-center overflow-hidden rounded-[2px] text-[10px] font-medium leading-tight"
            style={{
              ...inset(box, 1),
              backgroundColor: dark
                ? `rgb(255 255 255 / ${opacity})`
                : `rgb(8 61 58 / ${opacity * 0.74})`,
            }}
          >
            {text ? label : null}
          </span>
        );
      })}
    </span>
  );
}

interface Props {
  index: AtlasIndex;
  rows: Branch[];
  offset: number;
  selected?: string;
  metric: Measure;
  table: boolean;
  onPreview: (node: Branch) => void;
  onMetric: (key: Measure) => void;
  onZoom: (node: Branch, origin?: DOMRect) => void;
}

export default function AtlasMap({
  index,
  rows,
  offset,
  selected,
  metric,
  table,
  onPreview,
  onMetric,
  onZoom,
}: Props) {
  const { isEn: en } = useI18n();
  const plot = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ w: 760, h: 420 });
  const [reverse, setReverse] = useState(false);
  useLayoutEffect(() => {
    if (!plot.current || table) return;
    const update = () => {
      const el = plot.current;
      if (el?.clientWidth && el.clientHeight) resize({ w: el.clientWidth, h: el.clientHeight });
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(plot.current);
    return () => obs.disconnect();
  }, [table]);
  const pal = palettes[metric];
  const sorted = rows.filter((r) => r[metric] !== null).sort((a, b) => a[metric]! - b[metric]!);
  const darkRank = (row: Branch) => {
    if (row[metric] === null) return -1;
    if (sorted.length < 2 || sorted[0][metric] === sorted.at(-1)?.[metric]) return 3;
    const rank = sorted.filter((r) => r[metric]! < row[metric]!).length;
    return Math.min(7, Math.round((rank * 7) / (sorted.length - 1)));
  };
  const shown = mapPage(rows, offset, size.w < 540 ? 10 : 15);
  const boxes = tile(shown, { x: 0, y: 0, ...size });
  const title = (node: Branch) =>
    node.more ? (en ? `More · ${node.more}` : `其余 ${node.more} 项`) : labelOf(index, node, en);
  const desc = (n: Branch) =>
    [
      !en && !n.more && n.by === "topic" && title(n) !== labelOf(index, n, true)
        ? title(n) + " / " + labelOf(index, n, true)
        : title(n),
      formatInt(n.total) + (en ? " works" : " 篇"),
      measureName(metric, en) + " " + metricText(n, metric, en),
    ].join(" · ");
  const tableGrid = "grid grid-cols-[1.6fr_.95fr_.95fr_.92fr_.84fr] items-center gap-1 sm:gap-3";
  const metrics: Measure[] = ["total", "growth", "impact", "risk"];
  const maxima = metrics.map((key) => Math.max(0.01, ...rows.map((x) => Math.abs(x[key] || 0))));
  const small = boxes.filter((b) => b.w < 32 || b.h < 32);
  if (!rows.length)
    return (
      <div
        role="status"
        className="grid h-72 place-items-center rounded-xl border border-neutral-200 text-sm dark:border-neutral-700"
      >
        {en ? "No matching partitions here." : "本层没有匹配项。"}
      </div>
    );
  return (
    <div className="min-w-0">
      {table ? (
        <div className="max-h-[440px] overflow-y-auto overscroll-contain rounded-xl border border-neutral-200 px-2 text-[10px] sm:px-4 sm:text-xs dark:border-neutral-800">
          <div
            className={`${tableGrid} sticky top-0 z-10 min-h-10 bg-white text-right font-medium text-neutral-500 dark:bg-neutral-950 dark:text-neutral-400`}
          >
            <span className="text-left">{groups[rows[0].by][en ? 1 : 0]}</span>
            {metrics.map((m) => (
              <button
                type="button"
                key={m}
                className={`py-2 text-right ${m === metric ? "font-semibold text-teal-700 dark:text-teal-300" : ""}`}
                aria-label={(en ? "Sort by " : "排序 · ") + measureName(m, en)}
                onClick={() => {
                  setReverse(m === metric ? !reverse : false);
                  onMetric(m);
                }}
              >
                {measureName(m, en)}
                {m === metric ? (reverse ? " ↑" : " ↓") : ""}
              </button>
            ))}
          </div>
          {[...rows]
            .sort((a, b) =>
              a[metric] === null
                ? 1
                : b[metric] === null
                  ? -1
                  : (a[metric]! - b[metric]!) * (reverse ? 1 : -1)
            )
            .map((n) => (
              <button
                key={n.id}
                type="button"
                data-branch={n.id}
                title={desc(n)}
                onFocus={() => onPreview(n)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") onPreview(n);
                }}
                onClick={() => onZoom(n)}
                className={`${tableGrid} w-full min-h-11 border-t border-neutral-100 py-2 text-right tabular-nums hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900 ${selected === n.id ? "font-semibold text-teal-800 dark:text-teal-300" : ""}`}
              >
                <span className="break-words text-left">
                  {title(n)} <ChevronRight className="inline text-teal-700" size={12} />
                </span>
                {metrics.map((key, i) => (
                  <span key={key} className="relative py-2">
                    {metricText(n, key, en)}
                    {n[key] !== null && (
                      <span
                        className="absolute right-0 bottom-0 h-[3px] rounded-sm"
                        style={{
                          backgroundColor: palettes[key][key === metric ? 5 : 2],
                          width: (100 * Math.abs(n[key]!)) / maxima[i] + "%",
                        }}
                      />
                    )}
                  </span>
                ))}
              </button>
            ))}
        </div>
      ) : (
        <>
          <div
            ref={plot}
            className="relative h-[424px] overflow-hidden rounded-xl sm:h-[430px]"
            aria-label={en ? "Nested publication treemap" : "嵌套文献矩阵"}
          >
            {boxes.map(({ item: n, ...box }) => {
              const { w, h } = box;
              const ix = darkRank(n);
              const dark = ix >= 5;
              const large = w > 157 && h > 145;
              const tiny = h < 65 || w < 92,
                hidden = w < 32 || h < 32;
              const chosen = n.id === selected;
              const amount =
                w < 60 && n[metric] !== null
                  ? metric === "total"
                    ? en
                      ? Math.round(n.total / 1e3) + "k"
                      : n.total >= 10000
                        ? Math.round(n.total / 10000) + "万"
                        : String(n.total)
                    : Math.round(n[metric]!) + (metric === "risk" ? "" : "%")
                  : metricText(n, metric, en);
              const label = title(n),
                narrow = w < 72;
              const showVolume = !tiny && h > 92;
              const childH = Math.min(h * 0.45, h - (large ? 112 : showVolume ? 88 : 66));
              const hasMini = n.mini.length > 0 && childH >= 20 && w > 73 && !tiny;
              const ink = dark ? "#fff" : "#092e32";
              return (
                <button
                  key={n.id}
                  type="button"
                  data-branch={n.id}
                  aria-label={desc(n)}
                  title={desc(n)}
                  aria-pressed={chosen}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse" && !n.more) onPreview(n);
                  }}
                  onFocus={() => {
                    if (!n.more) onPreview(n);
                  }}
                  onClick={(e) => onZoom(n, e.currentTarget.getBoundingClientRect())}
                  className="group absolute cursor-zoom-in overflow-hidden rounded-[9px] text-left transition-[filter,box-shadow] hover:brightness-[1.045] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700"
                  style={{
                    ...inset(box, 2),
                    color: ink,
                    backgroundColor: ix < 0 ? "#e1e6e7" : pal[ix],
                    boxShadow: chosen
                      ? "inset 0 0 0 2px currentColor,inset 0 0 0 4px " +
                        (dark ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.65)")
                      : undefined,
                  }}
                >
                  {!hidden && (
                    <span
                      className={`relative z-10 flex h-full flex-col ${large ? "gap-1.5 p-4" : w < 60 ? "items-center justify-center px-0.5" : tiny ? "justify-center px-1.5" : "gap-1 p-2.5"}`}
                    >
                      <span className="flex min-w-0 items-start justify-between gap-1">
                        <span
                          className={`break-words font-semibold leading-tight ${large ? "text-[15px]" : tiny ? "text-[10px]" : "text-xs"} ${h < 75 || hasMini ? "truncate" : "line-clamp-2"}`}
                        >
                          {narrow && n.by !== "topic" && n.by !== "year"
                            ? en
                              ? label.split(" ")[0].slice(0, w < 60 ? 4 : 7)
                              : label.slice(0, w < 60 ? 2 : 4)
                            : label}
                        </span>
                        {w > 99 &&
                          (chosen ? (
                            <Maximize2 size={large ? 15 : 11} className="shrink-0" />
                          ) : (
                            <ArrowUpRight size={large ? 15 : 11} className="shrink-0 opacity-60" />
                          ))}
                      </span>
                      <span
                        className={`font-mono-num font-semibold leading-tight tabular-nums ${large ? "text-[27px] tracking-tight" : tiny ? "truncate text-[11px]" : "truncate text-base"}`}
                      >
                        {amount}
                        {metric === "risk" && !tiny && (
                          <span className="ml-0.5 text-[10px] font-normal">{en ? "/10k" : "/万"}</span>
                        )}
                      </span>
                      {showVolume && (
                        <span className="truncate text-[11px] font-medium tabular-nums opacity-90">
                          {metric === "total"
                            ? metricText(n, "growth", en)
                            : volume(n.total, en) + (en ? " works" : " 篇")}
                        </span>
                      )}
                    </span>
                  )}
                  {hasMini ? (
                    <Preview node={n} index={index} en={en} w={w - 20} h={childH} dark={dark} />
                  ) : (
                    h > 142 &&
                    !n.more &&
                    !tiny && (
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[27%]">
                        <Trace data={n.series.slice(0, -1)} />
                      </span>
                    )
                  )}
                  {large && w > 265 && hasMini && (
                    <span className="pointer-events-none absolute right-4 top-11 h-9 w-[32%]">
                      <Trace data={n.series.slice(0, -1)} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {!!small.length && (
            <div className="mt-2 flex flex-wrap gap-1">
              {small.map(({ item }) => (
                <button
                  key={item.id}
                  type="button"
                  className="rounded-md border border-neutral-200 px-2 py-1.5 text-[11px] hover:border-teal-500 dark:border-neutral-700"
                  onClick={() => onZoom(item)}
                >
                  {title(item)} · {metricText(item, metric, en)} ↗
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600 dark:text-neutral-400">
        <span>
          {table
            ? en
              ? "Select any row to drill down."
              : "点击行进入下一层，点击表头排序。"
            : en
              ? "Area = volume · Color = rank · Click to zoom"
              : "面积表示发文量，颜色表示排名。点击方块放大。"}
        </span>
        {!table && !!sorted.length && (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <span>{measureName(metric, en)}</span>
            {metricText(sorted[0], metric, en)}
            <span className="inline-flex gap-px overflow-hidden rounded-sm">
              {pal.map((c) => (
                <span key={c} className="h-2 w-2.5" style={{ background: c }} />
              ))}
            </span>
            {metricText(sorted.at(-1)!, metric, en)}
          </span>
        )}
      </div>
    </div>
  );
}
