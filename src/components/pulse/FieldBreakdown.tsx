import { useState } from "react";
import { Download } from "lucide-react";
import {
  fieldMeta,
  fieldNames,
  fieldNamesEn,
  fieldRows,
  fullEnd,
  period,
  snapshot,
  years,
  type FieldMetric,
} from "../../shared/fieldEvidence";
import { downloadTextFile, formatInt, formatSignedPct } from "../../utils/format";
import { useI18n } from "../../i18n/context";

function exportFields(rows: typeof fieldRows) {
  const header = [
    "OpenAlex field ID",
    "Field",
    "学科",
    "Realm",
    "Snapshot",
    "Publication window",
    "Volume",
    "YoY % (" + fullEnd + ")",
    "Top 10% count",
    "Top 10% share (%)",
    "Retracted",
    "Retracted per 10k",
    ...years.flatMap((year, i) =>
      ["Volume", "Top-10% count", "Retracted"].map(
        (k) => year + (i === years.length - 1 ? "* partial " : " ") + k
      )
    ),
  ];
  const lines = rows.map((r) => [
    r.id,
    fieldNamesEn[r.id - 11],
    fieldNames[r.id - 11],
    r.realm,
    snapshot.asOf,
    period,
    r.total,
    r.growth.toFixed(3),
    r.high,
    r.impact.toFixed(3),
    r.retracted,
    r.risk.toFixed(3),
    ...years.flatMap((_, i) => [r.series[i], r.raw.high[i], r.raw.retracted[i]]),
  ]);
  const csv = [header, ...lines]
    .map((row) => row.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(","))
    .join("\r\n");
  downloadTextFile("TopicWind-fields-" + period + ".csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
}

export function FieldBreakdown({ selected, initial }: { selected: string; initial: FieldMetric }) {
  const { isEn: en } = useI18n();
  const [justSelected, toggle] = useState(false);
  const [sort, setSort] = useState(initial);
  const [descending, reverse] = useState(true);
  const rows = fieldRows
    .filter((r) => !justSelected || r.realm === selected)
    .sort((a, b) => (descending ? -1 : 1) * (a[sort] - b[sort]));
  const biggest = Math.max(...rows.map((r) => r.total));
  const labels: Record<FieldMetric, string> = en
    ? { total: "Volume", growth: "YoY", impact: "Top 10%", risk: "Ret. / 10k" }
    : { total: "总量", growth: "增速", impact: "高引率", risk: "撤稿/万" };
  return (
    <div
      id="field-table"
      className="mt-3 rounded-xl border border-neutral-200 p-3 sm:p-5 dark:border-neutral-800"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">
          {period} · {en ? "Primary fields" : "一级学科明细"} ({rows.length})
        </h3>
        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              className="accent-teal-700"
              checked={justSelected}
              onChange={(e) => toggle(e.target.checked)}
            />
            {en ? "Selected group only" : "仅当前板块"}
          </label>
          <button
            type="button"
            onClick={() => exportFields(rows)}
            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline dark:text-teal-300"
          >
            <Download size={13} />
            {en ? "Download CSV" : "下载明细 CSV"}
          </button>
        </div>
      </div>
      <div className="max-h-[440px] overflow-y-auto overscroll-contain">
        <table className="w-full table-fixed border-collapse text-right text-[10px] tabular-nums sm:text-xs">
          <thead className="sticky top-0 z-10 bg-neutral-100 dark:bg-neutral-900">
            <tr>
              <th className="w-[31%] p-1.5 text-left sm:w-[34%]">{en ? "Field" : "主学科"}</th>
              {(Object.keys(labels) as FieldMetric[]).map((k) => (
                <th
                  scope="col"
                  key={k}
                  className="py-2"
                  aria-sort={sort === k ? (descending ? "descending" : "ascending") : "none"}
                >
                  <button
                    type="button"
                    onClick={() => {
                      reverse(sort === k ? !descending : true);
                      setSort(k);
                    }}
                    className="px-0.5 py-1 sm:px-2"
                  >
                    {labels[k]}
                    {sort === k && (descending ? " ↓" : " ↑")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                className="border-t border-neutral-100 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
                key={r.id}
              >
                <th scope="row" className="break-words p-1.5 text-left font-medium sm:py-2">
                  {en ? fieldNamesEn[r.id - 11] : fieldNames[r.id - 11]}
                  <span className="mt-1 hidden text-[10px] font-normal text-neutral-500 sm:block dark:text-neutral-400">
                    {fieldMeta[r.realm][en ? 1 : 0]}
                  </span>
                </th>
                <td className="py-2 sm:px-2">
                  <span className="hidden sm:inline">{formatInt(r.total)}</span>
                  <span className="sm:hidden" title={formatInt(r.total)}>
                    {en ? (r.total / 1e3).toFixed(0) + "k" : (r.total / 1e4).toFixed(1) + "万"}
                  </span>
                  <div
                    className="mt-1 ml-auto h-1 rounded-full bg-teal-600/70"
                    style={{ width: (r.total / biggest) * 100 + "%" }}
                  />
                </td>
                <td className="sm:px-2">{formatSignedPct(r.growth)}</td>
                <td className="text-blue-800 sm:px-2 dark:text-blue-300">
                  {r.impact.toFixed(2)}%
                  <span className="hidden text-[10px] text-neutral-500 sm:block dark:text-neutral-400">
                    {formatInt(r.high)}
                  </span>
                </td>
                <td className="text-amber-800 sm:px-2 dark:text-amber-300">
                  {r.risk.toFixed(1)}
                  <span className="hidden text-[10px] text-neutral-500 sm:block dark:text-neutral-400">
                    {formatInt(r.retracted)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-neutral-500 dark:text-neutral-400">
        {en
          ? `Growth compares ${fullEnd} to ${fullEnd - 1}. The CSV includes each year's counts, including the partial year marked *.`
          : `增速为 ${fullEnd} 年同比。下载表包含逐年篇数，* 标记未完整年度。`}
      </p>
    </div>
  );
}
