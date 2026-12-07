import { useState } from "react";
import { ArrowRight, CalendarCheck2, ExternalLink } from "lucide-react";
import type { CcfaDataset, TabKey, WindowKey } from "../types/ccfa";
import {
  formatInt,
  formatPct,
  formatSignedPct,
  formatSignedPp,
} from "../utils/format";
import { LAYER_BADGE_STYLES, LAYER_COLORS } from "../utils/palette";

interface AnnualBreakdownTabProps {
  dataset: CcfaDataset;
  windowKey: WindowKey;
  onSelectYear: (yr: string) => void;
  onNavigateTab: (tab: TabKey) => void;
}

type MatrixTaxonomy = "dl" | "eeg" | "eeg-dl" | "emotion";

export function AnnualBreakdownTab({
  dataset,
  windowKey,
  onSelectYear,
  onNavigateTab,
}: AnnualBreakdownTabProps) {
  const [matrixTax, setMatrixTax] = useState<MatrixTaxonomy>("dl");
  const [matrixMetric, setMatrixMetric] = useState<"count" | "share">("count");
  const [focusDossierYear, setFocusDossierYear] = useState<string>("all");

  const w = dataset.windows[windowKey];
  // Always ensure "2026" is listed separately even when viewing 2021-2025!
  const displayYears =
    windowKey === "2022-2026"
      ? ["2022", "2023", "2024", "2025", "2026"]
      : ["2021", "2022", "2023", "2024", "2025", "2026"];

  const dossierYears =
    focusDossierYear === "all" ? displayYears : [focusDossierYear];

  const handleJumpSingleYear = (yr: string) => {
    onSelectYear(yr);
    onNavigateTab("overview");
  };

  // Build Category x Year Matrix rows
  const matrixRows = (() => {
    if (matrixTax === "dl") {
      return w.dlCategories.map((cat) => ({
        key: cat.key,
        name: cat.name,
        en: cat.en,
        windowTotal: cat.count,
        windowShare: cat.shareOfDl,
        cells: displayYears.map((yr) => {
          const item = dataset.byYear[yr].dlCategories.find((x) => x.key === cat.key);
          return {
            year: yr,
            count: item?.count ?? 0,
            share: item?.shareOfDl ?? 0,
            yoyPct: item?.yoyPct ?? null,
          };
        }),
      }));
    }
    const sourceCats =
      matrixTax === "eeg"
        ? w.eegCategories
        : matrixTax === "eeg-dl"
          ? w.eegDlCategories
          : w.emotionCategories;
    const field =
      matrixTax === "eeg"
        ? "eegCategories"
        : matrixTax === "eeg-dl"
          ? "eegDlCategories"
          : "emotionCategories";
    return sourceCats.map((cat) => ({
      key: cat.key,
      name: cat.name,
      en: cat.en,
      windowTotal: cat.primaryCount,
      windowShare: cat.primaryShare,
      cells: displayYears.map((yr) => {
        const item = dataset.byYear[yr][field].find((x) => x.key === cat.key);
        return {
          year: yr,
          count: item?.primaryCount ?? 0,
          share: item?.primaryShare ?? 0,
          yoyPct: item?.yoyPct ?? null,
        };
      }),
    }));
  })();

  const maxCellCount = Math.max(
    1,
    ...matrixRows.flatMap((r) => r.cells.map((c) => c.count))
  );

  return (
    <div className="space-y-6">
      {/* Module 1: Master Year-by-Year Reconciliation Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              逐年全指标横向对账总表（2021–2026 至今）
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              每一年度均给出绝对篇数、占上层比例及相对上年的同比增速（点击任意年份表头可全站切换至该单年视图）
            </p>
          </div>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
            2026 至今（截至 2026-12 持续入库）均单独列示
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 pl-3 pr-2 font-semibold">指标层级</th>
                {displayYears.map((yr) => {
                  const is2026 = yr === "2026";
                  return (
                    <th key={yr} className="px-2.5 py-2.5 text-right font-semibold">
                      <button
                        type="button"
                        onClick={() => handleJumpSingleYear(yr)}
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors ${
                          is2026
                            ? "bg-amber-100/80 text-amber-900 hover:bg-amber-200"
                            : "text-slate-800 hover:bg-indigo-50 hover:text-indigo-700"
                        }`}
                        title={`点击全站切换至 ${yr} 年单年分析`}
                      >
                        <span className="tabular-nums">
                          {is2026 ? "2026 至今" : `${yr} 年`}
                        </span>
                      </button>
                    </th>
                  );
                })}
                <th className="py-2.5 pl-2.5 pr-3 text-right font-semibold text-slate-900">
                  {w.label}汇总
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {[
                {
                  label: "CCF-A 总论文",
                  color: LAYER_COLORS.ccfa,
                  val: (yr: string) => formatInt(dataset.byYear[yr].summary.ccfaTotal),
                  sub: (yr: string) =>
                    dataset.byYear[yr].summary.ccfaYoyPct !== null
                      ? `同比 ${formatSignedPct(dataset.byYear[yr].summary.ccfaYoyPct)}`
                      : "基准年",
                  winVal: formatInt(w.summary.ccfaTotal),
                  winSub: `${formatSignedPct(w.summary.ccfaGrowthFullYearsPct)} (首尾完整年)`,
                },
                {
                  label: "  其中：A 类期刊",
                  color: "#64748b",
                  val: (yr: string) => formatInt(dataset.byYear[yr].summary.journalTotal),
                  sub: (yr: string) => {
                    const s = dataset.byYear[yr].summary;
                    return `占 ${formatPct((s.journalTotal / Math.max(1, s.ccfaTotal)) * 100)}`;
                  },
                  winVal: formatInt(w.summary.journalTotal),
                  winSub: `占 ${formatPct((w.summary.journalTotal / Math.max(1, w.summary.ccfaTotal)) * 100)}`,
                },
                {
                  label: "  其中：A 类会议",
                  color: "#94a3b8",
                  val: (yr: string) => formatInt(dataset.byYear[yr].summary.confTotal),
                  sub: (yr: string) => {
                    const s = dataset.byYear[yr].summary;
                    return `占 ${formatPct((s.confTotal / Math.max(1, s.ccfaTotal)) * 100)}`;
                  },
                  winVal: formatInt(w.summary.confTotal),
                  winSub: `占 ${formatPct((w.summary.confTotal / Math.max(1, w.summary.ccfaTotal)) * 100)}`,
                },
                {
                  label: "深度学习 (DL) 相关",
                  color: LAYER_COLORS.dl,
                  val: (yr: string) => formatInt(dataset.byYear[yr].summary.dlTotal),
                  sub: (yr: string) => {
                    const s = dataset.byYear[yr].summary;
                    return s.dlYoyPct !== null
                      ? `占 ${formatPct(s.dlShareOfCcfaPct)} · ${formatSignedPct(s.dlYoyPct)}`
                      : `占 ${formatPct(s.dlShareOfCcfaPct)}`;
                  },
                  winVal: formatInt(w.summary.dlTotal),
                  winSub: `占 ${formatPct(w.summary.dlShareOfCcfaPct)} · ${formatSignedPct(w.summary.dlGrowthFullYearsPct)}`,
                },
                {
                  label: "EEG 脑电研究论文",
                  color: LAYER_COLORS.eeg,
                  val: (yr: string) => formatInt(dataset.byYear[yr].summary.eegTotal),
                  sub: (yr: string) => {
                    const s = dataset.byYear[yr].summary;
                    return s.eegYoyPct !== null
                      ? `占 ${formatPct(s.eegShareOfCcfaPct, 2)} · ${formatSignedPct(s.eegYoyPct)}`
                      : `占 ${formatPct(s.eegShareOfCcfaPct, 2)}`;
                  },
                  winVal: formatInt(w.summary.eegTotal),
                  winSub: `占 ${formatPct(w.summary.eegShareOfCcfaPct, 2)} · ${formatSignedPct(w.summary.eegGrowthFullYearsPct)}`,
                },
                {
                  label: "EEG + 深度学习交叉",
                  color: LAYER_COLORS.eegDl,
                  val: (yr: string) => formatInt(dataset.byYear[yr].summary.eegDlTotal),
                  sub: (yr: string) => {
                    const s = dataset.byYear[yr].summary;
                    return s.eegDlYoyPct !== null
                      ? `DL率 ${formatPct(s.eegDlShareOfEegPct)} · ${formatSignedPct(s.eegDlYoyPct)}`
                      : `DL率 ${formatPct(s.eegDlShareOfEegPct)}`;
                  },
                  winVal: formatInt(w.summary.eegDlTotal),
                  winSub: `DL率 ${formatPct(w.summary.eegDlShareOfEegPct)} · ${formatSignedPct(w.summary.eegDlGrowthFullYearsPct)}`,
                },
                {
                  label: "情绪识别专项 (Emotion)",
                  color: LAYER_COLORS.emotion,
                  val: (yr: string) => formatInt(dataset.byYear[yr].summary.emotionTotal),
                  sub: (yr: string) => {
                    const s = dataset.byYear[yr].summary;
                    return s.emotionYoyPct !== null
                      ? `占EEG ${formatPct(s.emotionShareOfEegPct)} · ${formatSignedPct(s.emotionYoyPct)}`
                      : `占EEG ${formatPct(s.emotionShareOfEegPct)}`;
                  },
                  winVal: formatInt(w.summary.emotionTotal),
                  winSub: `占EEG ${formatPct(w.summary.emotionShareOfEegPct)} · ${formatSignedPct(w.summary.emotionGrowthFullYearsPct)}`,
                },
                {
                  label: "  其中：情绪 + DL (占 EEG+DL)",
                  color: "#be123c",
                  val: (yr: string) => formatInt(dataset.byYear[yr].summary.emotionDlTotal),
                  sub: (yr: string) =>
                    `占EEG+DL ${formatPct(dataset.byYear[yr].summary.emotionShareOfEegDlPct)}`,
                  winVal: formatInt(w.summary.emotionDlTotal),
                  winSub: `占EEG+DL ${formatPct(w.summary.emotionShareOfEegDlPct)}`,
                },
              ].map((row) => (
                <tr key={row.label} className="hover:bg-slate-50/80">
                  <td className="py-2.5 pl-3 pr-2 font-medium text-slate-900 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      {row.label}
                    </span>
                  </td>
                  {displayYears.map((yr) => (
                    <td
                      key={yr}
                      className={`px-2.5 py-2.5 text-right ${
                        yr === "2026" ? "bg-amber-50/40" : ""
                      }`}
                    >
                      <div className="font-semibold text-slate-900">{row.val(yr)}</div>
                      <div className="text-[11px] text-slate-500">{row.sub(yr)}</div>
                    </td>
                  ))}
                  <td className="bg-slate-50/80 py-2.5 pl-2.5 pr-3 text-right">
                    <div className="font-bold text-slate-900">{row.winVal}</div>
                    <div className="text-[11px] text-slate-500">{row.winSub}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Module 2: Category x Year Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              各类别逐年演进矩阵（Category × Year）
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              直接对比四大分类体系中每个细分类别在 2021–2026 至今各年度的绝对篇数与当年份额变化
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              {(
                [
                  ["dl", "深度学习 10 类"],
                  ["eeg", "EEG 8 大方向"],
                  ["eeg-dl", "EEG+DL 8 大架构"],
                  ["emotion", "情绪识别 7 子类"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMatrixTax(k)}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    matrixTax === k
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMatrixMetric("count")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  matrixMetric === "count" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                篇数 + 同比
              </button>
              <button
                type="button"
                onClick={() => setMatrixMetric("share")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  matrixMetric === "share" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                当年占比 (%)
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2 pl-3 pr-2 font-semibold">子类别</th>
                {displayYears.map((yr) => (
                  <th
                    key={yr}
                    className={`px-2.5 py-2 text-right font-semibold tabular-nums ${
                      yr === "2026" ? "bg-amber-50/70 text-amber-900" : ""
                    }`}
                  >
                    {yr === "2026" ? "2026 至今" : `${yr} 年`}
                  </th>
                ))}
                <th className="py-2 pl-2.5 pr-3 text-right font-semibold">窗口汇总</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {matrixRows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50/60">
                  <td className="py-2.5 pl-3 pr-2">
                    <div className="font-medium text-slate-900">{row.name}</div>
                    <div className="text-[11px] text-slate-400">{row.en}</div>
                  </td>
                  {row.cells.map((cell) => {
                    const intensity = Math.min(0.22, (cell.count / maxCellCount) * 0.22);
                    return (
                      <td
                        key={cell.year}
                        className="px-2.5 py-2.5 text-right"
                        style={{
                          backgroundColor:
                            cell.year === "2026"
                              ? `rgba(245, 158, 11, ${Math.max(0.05, intensity)})`
                              : cell.count > 0
                                ? `rgba(79, 70, 229, ${intensity})`
                                : undefined,
                        }}
                      >
                        {matrixMetric === "count" ? (
                          <>
                            <div className="font-semibold text-slate-900">
                              {formatInt(cell.count)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {cell.yoyPct !== null ? formatSignedPct(cell.yoyPct) : "—"}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="font-semibold text-slate-900">
                              {formatPct(cell.share)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {formatInt(cell.count)} 篇
                            </div>
                          </>
                        )}
                      </td>
                    );
                  })}
                  <td className="bg-slate-50/70 py-2.5 pl-2.5 pr-3 text-right">
                    <div className="font-bold text-slate-900">{formatInt(row.windowTotal)}</div>
                    <div className="text-[11px] text-slate-500">{formatPct(row.windowShare)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Module 3: Individual Standalone Annual Dossiers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="h-4 w-4 text-indigo-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                逐年独立深度档案（2021–2026 至今每年单独拆解）
              </h2>
              <p className="text-xs text-slate-500">
                包含该年 5 层核心规模、同比变化、各层主导类别、情绪识别数据集及高引代表作
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFocusDossierYear("all")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                focusDossierYear === "all"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              全部展开 ({displayYears.length})
            </button>
            {displayYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setFocusDossierYear(yr)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums ${
                  focusDossierYear === yr
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-indigo-50"
                }`}
              >
                {yr === "2026" ? "2026 至今" : yr}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          {[...dossierYears].reverse().map((yr) => {
            const r = dataset.byYear[yr];
            const s = r.summary;
            return (
              <article
                key={yr}
                className={`rounded-xl border bg-white p-5 shadow-xs ${
                  r.isPartial ? "border-amber-300/90" : "border-slate-200"
                }`}
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums ${
                          r.isPartial
                            ? "bg-amber-100 text-amber-900"
                            : "bg-slate-900 text-white"
                        }`}
                      >
                        {r.isPartial ? "2026 至今（截至 12 月）" : `${yr} 年度报告`}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {r.narrative.headline}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">{r.narrative.verdict}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleJumpSingleYear(yr)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                  >
                    全站进入 {yr === "2026" ? "2026 至今" : `${yr} 年`} 单年视图
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 5-Layer Scorecard */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5 tabular-nums">
                  <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                    <div className="text-[11px] text-slate-500">CCF-A 总篇数</div>
                    <div className="mt-1 text-lg font-bold text-slate-900">
                      {formatInt(s.ccfaTotal)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {s.ccfaYoyPct !== null ? `同比 ${formatSignedPct(s.ccfaYoyPct)}` : "基准年"}
                    </div>
                  </div>
                  <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3">
                    <div className="text-[11px] text-indigo-700">深度学习 (DL)</div>
                    <div className="mt-1 text-lg font-bold text-slate-900">
                      {formatInt(s.dlTotal)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-indigo-700">
                      占 {formatPct(s.dlShareOfCcfaPct)}
                      {s.dlShareDeltaPp !== null ? ` (${formatSignedPp(s.dlShareDeltaPp)})` : ""}
                    </div>
                  </div>
                  <div className="rounded-lg border border-teal-100 bg-teal-50/40 p-3">
                    <div className="text-[11px] text-teal-700">EEG 脑电研究</div>
                    <div className="mt-1 text-lg font-bold text-slate-900">
                      {formatInt(s.eegTotal)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-teal-700">
                      {s.eegYoyPct !== null ? `同比 ${formatSignedPct(s.eegYoyPct)}` : `占 ${formatPct(s.eegShareOfCcfaPct, 2)}`}
                    </div>
                  </div>
                  <div className="rounded-lg border border-sky-100 bg-sky-50/40 p-3">
                    <div className="text-[11px] text-sky-700">EEG + DL 交叉</div>
                    <div className="mt-1 text-lg font-bold text-slate-900">
                      {formatInt(s.eegDlTotal)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-sky-700">
                      DL 率 {formatPct(s.eegDlShareOfEegPct)}
                      {s.eegDlRateDeltaPp !== null ? ` (${formatSignedPp(s.eegDlRateDeltaPp)})` : ""}
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-100 bg-rose-50/40 p-3">
                    <div className="text-[11px] text-rose-700">情绪识别专项</div>
                    <div className="mt-1 text-lg font-bold text-slate-900">
                      {formatInt(s.emotionTotal)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-rose-700">
                      占EEG {formatPct(s.emotionShareOfEegPct)} · 情绪+DL {s.emotionDlTotal}
                    </div>
                  </div>
                </div>

                {/* Narrative Bullets + Category Tops + Representative Papers */}
                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                  {/* Left: 5-layer structured takeaways */}
                  <div className="space-y-2 lg:col-span-4">
                    <div className="text-xs font-semibold text-slate-800">五层分项解析</div>
                    {r.narrative.bullets.map((b) => (
                      <div
                        key={b.label}
                        className="rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs"
                      >
                        <span
                          className={`mr-1.5 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            LAYER_BADGE_STYLES[b.layer]
                          }`}
                        >
                          {b.label}
                        </span>
                        <span className="text-slate-700">{b.text}</span>
                      </div>
                    ))}
                  </div>

                  {/* Middle: Top categories across DL / EEG / EEG+DL / Emotion */}
                  <div className="space-y-3 lg:col-span-4">
                    <div className="text-xs font-semibold text-slate-800">当年结构前列分布</div>
                    <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3 text-xs">
                      <div className="font-semibold text-indigo-800">DL 前 3 方向</div>
                      <div className="mt-1.5 space-y-1 tabular-nums">
                        {r.dlCategories.slice(0, 3).map((c) => (
                          <div key={c.key} className="flex justify-between gap-2">
                            <span className="truncate text-slate-700">{c.name}</span>
                            <span className="shrink-0 font-semibold text-slate-900">
                              {formatInt(c.count)} ({formatPct(c.shareOfDl)})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3 text-xs">
                      <div className="font-semibold text-sky-800">EEG+DL 主导架构 Top 4</div>
                      <div className="mt-1.5 space-y-1 tabular-nums">
                        {r.eegDlCategories.slice(0, 4).map((c) => (
                          <div key={c.key} className="flex justify-between gap-2">
                            <span className="truncate text-slate-700">{c.name}</span>
                            <span className="shrink-0 font-semibold text-slate-900">
                              {c.primaryCount} 篇 ({formatPct(c.primaryShare)})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3 text-xs">
                      <div className="font-semibold text-rose-800">情绪识别子方向 Top 3</div>
                      <div className="mt-1.5 space-y-1 tabular-nums">
                        {r.emotionCategories.slice(0, 3).map((c) => (
                          <div key={c.key} className="flex justify-between gap-2">
                            <span className="truncate text-slate-700">{c.name}</span>
                            <span className="shrink-0 font-semibold text-slate-900">
                              {c.primaryCount} 篇 ({formatPct(c.primaryShare)})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Representative Top-Cited EEG Papers of That Year */}
                  <div className="space-y-2 lg:col-span-4">
                    <div className="text-xs font-semibold text-slate-800">
                      当年 CCF-A 高引脑电代表作 Top 3
                    </div>
                    {r.topPapers.slice(0, 3).map((p) => (
                      <div
                        key={p.id}
                        className="rounded-lg border border-slate-100 bg-slate-50/60 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-indigo-700">{p.venueAbbr}</span>
                          <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-slate-700">
                            被引 {formatInt(p.citations)}
                          </span>
                        </div>
                        <div className="mt-1 line-clamp-2 font-medium text-slate-900">
                          {p.title}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] text-slate-500">
                            {p.eegPrimaryName}
                            {p.eegDlPrimaryName ? ` · ${p.eegDlPrimaryName}` : ""}
                          </span>
                          <a
                            href={p.doiUrl ?? p.openAlexUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 font-medium text-indigo-600 hover:underline"
                          >
                            原文 <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
