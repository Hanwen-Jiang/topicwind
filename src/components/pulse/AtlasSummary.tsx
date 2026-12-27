import { useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, ExternalLink, TrendingUp } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { fieldMeta, fullEnd, snapshot, years } from "../../shared/fieldEvidence";
import {
  type AtlasIndex,
  type Step,
  type Summary,
  labelOf,
  pathScope,
  previewTopics,
} from "../../shared/atlasTree";
import type { PaperSubset } from "../../shared/atlasScope";
import type { KnowledgeRealmId } from "../../types/lens";
import { formatInt } from "../../utils/format";
import { measureName, metricText } from "./AtlasMap";

interface Props {
  data: AtlasIndex;
  name: string;
  path: Step[];
  focus: Summary;
  notice: boolean;
  onNotice: (value: boolean) => void;
  read: (path: Step[], subset: PaperSubset) => void;
  onSelectRealm: (id: KnowledgeRealmId) => void;
}
export default function AtlasSummary({
  data,
  name,
  path,
  focus,
  notice,
  onNotice,
  read,
  onSelectRealm,
}: Props) {
  const { isEn: en } = useI18n();
  const scope = pathScope(path);
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const year = Number(scope.year || fullEnd);
  const activeYear = hoverYear ?? years.indexOf(year);
  const realm = scope.realm as KnowledgeRealmId | undefined;
  const examples = path.length === 1 && realm ? snapshot.realms[realm].examples : [];
  const highlights = useMemo(
    () => previewTopics(data, scope, 3),
    [data, scope.realm, scope.field, scope.subfield, scope.topic, scope.year, scope.type]
  );
  function goTopic(id: string) {
    const row = data.records.find((r) => r.topic === id);
    if (!row) return;
    const next = [...path];
    if (!scope.realm && !scope.field) next.push({ by: "realm", id: row.realm });
    if (!scope.field && snapshot.realms[row.realm].fields.length > 1)
      next.push({ by: "field", id: row.field });
    if (!scope.subfield) next.push({ by: "subfield", id: row.subfield });
    next.push({ by: "topic", id });
    read(next, "all");
  }
  return (
    <aside className="flex min-w-0 flex-col rounded-xl border border-neutral-200 bg-white px-4 py-4 sm:px-5 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="flex items-start justify-between gap-2">
        <h3 className="line-clamp-2 font-semibold tracking-tight sm:text-lg" title={name}>
          {name}
        </h3>
        {realm && (
          <button
            type="button"
            title={fieldMeta[realm][en ? 1 : 0]}
            onClick={() => onSelectRealm(realm)}
            className="inline-flex min-h-7 shrink-0 items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            {en ? "Explore topics" : "进入专题"}
            <ArrowUpRight size={14} />
          </button>
        )}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 border-b border-neutral-200 pb-3 tabular-nums dark:border-neutral-800">
        {(["total", "impact", "risk"] as const).map((metric, i) => {
          const n = [focus.total, focus.high, focus.retracted][i];
          const subset = (["all", "high", "retracted"] as const)[i];
          return (
            <button
              key={metric}
              type="button"
              onClick={() => read(path, subset)}
              title={(en ? "View records · " : "查看记录 · ") + formatInt(n)}
              className="group text-left"
            >
              <span className="text-[11px] text-neutral-600 group-hover:underline dark:text-neutral-400">
                {measureName(metric, en)}
              </span>
              <span
                className={`mt-0.5 block text-[17px] font-semibold leading-snug sm:text-xl ${i === 2 ? "text-amber-800 dark:text-amber-400" : i === 1 ? "text-blue-700 dark:text-blue-300" : ""}`}
              >
                {metricText(focus, metric, en)}
              </span>
              <span className="mt-0.5 block text-[10px] text-neutral-500 dark:text-neutral-400">
                {formatInt(n)}
                {en ? " works" : " 篇"}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-1 text-xs">
        <span className="font-medium tabular-nums">
          {years[activeYear]}
          {activeYear === years.length - 1 && "*"} · {formatInt(focus.series[activeYear])}{" "}
          {en ? "works" : "篇"}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-300">
          <TrendingUp size={14} />
          {year}{" "}
          {year === years.at(-1)
            ? en
              ? "* YTD"
              : "* 在途"
            : (en ? "YoY " : "同比 ") + metricText(focus, "growth", en)}
        </span>
      </div>
      <div className="mt-2 flex gap-3" onMouseLeave={() => setHoverYear(null)}>
        {focus.series.map((value, i) => (
          <button
            type="button"
            key={i}
            title={years[i] + " · " + formatInt(value)}
            aria-label={years[i] + " · " + formatInt(value)}
            onMouseEnter={() => setHoverYear(i)}
            onClick={() => setHoverYear(i)}
            onFocus={() => setHoverYear(i)}
            onBlur={() => setHoverYear(null)}
            className="flex min-w-0 flex-1 flex-col gap-1"
          >
            <span className="flex h-14 w-full items-end">
              <span
                className={`w-full rounded-t-sm transition-colors ${activeYear === i ? "bg-teal-700 dark:bg-teal-400" : "bg-teal-200/80 dark:bg-teal-900"}`}
                style={{
                  height: (100 * value) / Math.max(...focus.series, 1) + "%",
                  ...(i === years.length - 1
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
              {i === years.length - 1 && "*"}
            </span>
          </button>
        ))}
      </div>
      <div className="my-2 flex items-center gap-5 border-b border-neutral-200 text-xs dark:border-neutral-800">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={notice === v}
            onClick={() => onNotice(v)}
            className={`border-b-2 py-2 font-semibold ${v === notice ? "border-teal-600 text-teal-800 dark:text-teal-300" : "border-transparent text-neutral-500 dark:text-neutral-400"}`}
          >
            {v
              ? (en ? "Retractions" : "撤稿记录") + " · " + formatInt(focus.retracted)
              : en
                ? "Leading topics"
                : "研究重点"}
          </button>
        ))}
      </div>
      <div className="mb-3 space-y-1 text-xs">
        {notice ? (
          <>
            <p className="mb-2 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              {!focus.retracted
                ? en
                  ? "No retraction flag in this snapshot."
                  : "本次快照中未见撤稿标记。"
                : en
                  ? "Check original notices for reasons. Retraction is not a finding of misconduct."
                  : "撤稿原因请以原始通知为准，单凭撤稿无法判断是否造假。"}
            </p>
            {examples.map((x) => (
              <div className="flex items-center gap-2" key={x.id}>
                <a
                  href={"https://openalex.org/" + x.id}
                  target="_blank"
                  rel="noreferrer"
                  title={x.name}
                  className="min-w-0 flex-1 truncate hover:underline"
                >
                  {x.name}
                </a>
                <a
                  href={"https://openalex.org/" + x.notice}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-amber-800 hover:underline dark:text-amber-400"
                >
                  {en ? "Notice" : "通知"}
                  <ExternalLink size={11} />
                </a>
              </div>
            ))}
          </>
        ) : (
          highlights.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => goTopic(topic.id)}
              title={labelOf(data, topic, true)}
              className="group flex min-h-6 w-full items-center justify-between gap-2 text-left hover:text-teal-700 dark:hover:text-teal-300"
            >
              <span className="truncate">{labelOf(data, topic, en)}</span>
              <span className="flex shrink-0 items-center gap-1 text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                {formatInt(topic.total)}
                <ArrowUpRight size={12} />
              </span>
            </button>
          ))
        )}
      </div>
      <button
        type="button"
        className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-50 px-3 py-2.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-200 dark:hover:bg-teal-900/50"
        onClick={() => read(path, notice && focus.retracted ? "retracted" : "all")}
      >
        <BookOpen size={14} />
        {notice && focus.retracted
          ? en
            ? "View retracted papers"
            : "逐篇查看撤稿记录"
          : en
            ? "View individual papers"
            : "逐篇查看论文"}{" "}
        <ArrowUpRight size={13} />
      </button>
    </aside>
  );
}
