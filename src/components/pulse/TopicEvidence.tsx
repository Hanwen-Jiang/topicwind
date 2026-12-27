import { ArrowUpRight, ChevronDown, ExternalLink, Search } from "lucide-react";
import data from "../../data/topicEvidence.json";
import { useI18n } from "../../i18n/context";
import { formatInt } from "../../utils/format";
import type { RepresentativePaper, UniversalLensReport } from "../../types/lens";
import { isWithdrawn } from "../../types/discovery";

export function cohort(id: string) {
  return Object.prototype.hasOwnProperty.call(data.tracks, id)
    ? data.tracks[id as keyof typeof data.tracks]
    : undefined;
}

export function TopicIndicators({ id }: { id: string }) {
  const { isEn: en } = useI18n();
  const counts = cohort(id);
  if (!counts?.total) return null;
  const share = (counts.high / counts.total) * 100;
  return (
    <div className="w-full space-y-1.5 border-t border-neutral-100 pt-2 text-[11px] tabular-nums dark:border-neutral-800">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-neutral-600 dark:text-neutral-400">
          {data.period.join("–")} · {formatInt(counts.total)} {en ? "papers" : "篇"}
        </span>
        <span className="font-medium text-blue-800 dark:text-blue-300">
          {en ? "Top 10%" : "高引"}{" "}
          {counts.total < 30 ? `${counts.high}/${counts.total}` : share.toFixed(1) + "%"}
        </span>
        <span
          className={
            counts.retracted
              ? "font-semibold text-amber-800 dark:text-amber-400"
              : "text-neutral-500 dark:text-neutral-400"
          }
        >
          {en ? "Retracted" : "撤稿"} {counts.retracted}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div className="h-full bg-blue-500/80" style={{ width: share + "%" }} />
      </div>
    </div>
  );
}

export function TopicEvidence({
  report,
  samples,
  onFind,
}: {
  report: UniversalLensReport;
  samples: RepresentativePaper[];
  onFind: () => void;
}) {
  const { isEn: en } = useI18n();
  const all =
    report.mode === "static_pack" && report.query.packId ? cohort(report.query.packId) : undefined;
  const high = all ? all.high : samples.filter((p) => p.isTop10Pct && !isWithdrawn(p.status)).length;
  const total = all ? all.total : samples.length;
  const withdrawn = all ? all.retracted : samples.filter((p) => isWithdrawn(p.status)).length;
  const unknown = samples.filter((p) => !p.status || p.status === "unknown").length;
  const fraction = total > 0 ? (100 * high) / total : 0;
  const risk = total > 0 ? (10000 * withdrawn) / total : 0;
  const scope = all
    ? data.period.join("–") + (en ? " · Matching publications" : " · 专题全量核查")
    : en
      ? "Selected sample only"
      : "仅代表作样本";
  return (
    <section
      className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
      aria-label={en ? "Publication evidence" : "论文质量线索"}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">
          {scope}{" "}
          <span className="ml-1 font-normal text-neutral-500 dark:text-neutral-400">
            · {formatInt(total)} {en ? "papers" : "篇"}
          </span>
        </h3>
        <button
          type="button"
          onClick={onFind}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300"
        >
          <Search size={14} />
          {en ? "Find papers across venues and years" : "跨刊会、跨年份找论文"}
          <ArrowUpRight size={13} />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-4 text-xs sm:grid-cols-3 sm:gap-6">
        <div>
          <span className="text-neutral-600 dark:text-neutral-400">
            {en ? "Top 10% by citations" : "同组被引前 10%"}
          </span>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
            <strong className="text-lg font-semibold text-blue-700 dark:text-blue-300">
              {formatInt(high)} {en ? "" : "篇"}
            </strong>
            <span>{total >= 30 ? fraction.toFixed(1) + "%" : en ? "Small sample" : "小样本"}</span>
          </div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div className="h-full bg-blue-500" style={{ width: fraction + "%" }} />
          </div>
        </div>
        <div>
          <span className="text-neutral-600 dark:text-neutral-400">
            {all
              ? en
                ? "Recorded retractions"
                : "撤稿记录"
              : en
                ? "Retractions / withdrawals"
                : "撤稿或撤回"}
          </span>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
            <strong
              className={`text-lg font-semibold ${withdrawn ? "text-amber-800 dark:text-amber-300" : ""}`}
            >
              {formatInt(withdrawn)} {en ? "" : "篇"}
            </strong>
            {all && total >= 1000 && (
              <span>
                {risk.toFixed(1)}
                {en ? " per 10k" : " / 万篇"}
              </span>
            )}
          </div>
        </div>
        <div className="col-span-2 text-[11px] leading-relaxed text-neutral-600 sm:col-span-1 dark:text-neutral-400">
          {all
            ? en
              ? "Fixed period for articles, reviews and conference papers in this pool. Independent of the chart window."
              : "本栏固定统计所选刊会或学科内的文章、综述和会议论文，不随上方时间窗切换。"
            : en
              ? "The selected sample overrepresents recent or highly cited works. Do not extrapolate."
              : "样本偏向近期和高被引论文，不能推算全部命中文献的高引率或撤稿率。"}
        </div>
      </div>
      <details className="group mt-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 hover:text-teal-700 dark:hover:text-teal-300">
          {withdrawn && all
            ? en
              ? "See retracted records & methodology"
              : "查看撤稿原文、通知与统计口径"
            : en
              ? "Coverage and method"
              : "数据覆盖与统计口径"}{" "}
          <ChevronDown size={14} className="group-open:rotate-180" />
        </summary>
        {all && all.notices.length > 0 && (
          <ol className="my-2 space-y-2">
            {all.notices.map((w) => (
              <li
                key={w.id}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg bg-amber-50/70 p-2 dark:bg-amber-900/15"
              >
                <a
                  className="min-w-0 flex-1 basis-48 font-medium hover:underline"
                  href={"https://openalex.org/" + w.id}
                  target="_blank"
                  rel="noreferrer"
                >
                  {w.year} · {w.title}
                </a>
                {w.links.length ? (
                  w.links.map((id) => (
                    <a
                      key={id}
                      href={"https://openalex.org/" + id}
                      className="inline-flex items-center gap-1 text-amber-800 hover:underline dark:text-amber-300"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {en ? "Notice" : "撤稿通知"}
                      <ExternalLink size={12} />
                    </a>
                  ))
                ) : (
                  <span>{en ? "Index flag only" : "仅有索引标记，未关联通知"}</span>
                )}
              </li>
            ))}
          </ol>
        )}
        <p className="mt-2">
          {en
            ? "Citations reflect reach within a subfield, year and publication type. A retraction can have many causes. An absent flag does not certify a paper."
            : "高引标记按同一子学科、发表年和文献类型归一化。撤稿原因以原通知为准。未见标记也无法证明研究真实或严谨。"}
        </p>
        {all && (
          <p className="mt-1">
            {en ? "OpenAlex cohort as of " : "OpenAlex 核查日期 "}
            {data.asOf} ·{" "}
            <a
              className="underline"
              href={
                "https://api.openalex.org/works?" +
                new URLSearchParams({
                  filter: all.filter,
                  include_pulled: "true",
                  group_by: "is_retracted",
                })
              }
              target="_blank"
              rel="noreferrer"
            >
              {en ? "Reproduce counts" : "复核统计"}
            </a>
          </p>
        )}
        <p className="mt-1">
          {en
            ? `Status checked for ${samples.length - unknown} of ${samples.length} example papers`
            : `代表作中 ${samples.length - unknown} / ${samples.length} 篇有状态信息`}{" "}
          · {report.statusAsOf || report.generatedAt.slice(0, 10)}
        </p>
      </details>
    </section>
  );
}
