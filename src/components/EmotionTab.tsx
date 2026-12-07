import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CcfaDataset, WindowKey } from "../types/ccfa";
import { formatInt, formatPct, formatSignedPct } from "../utils/format";
import { LAYER_COLORS, SERIES_PALETTE } from "../utils/palette";

interface EmotionTabProps {
  dataset: CcfaDataset;
  windowKey: WindowKey;
  selectedYear: string;
}

export function EmotionTab({
  dataset,
  windowKey,
  selectedYear,
}: EmotionTabProps) {
  const [labelMode, setLabelMode] = useState<"primary" | "multi">("primary");
  const w = dataset.windows[windowKey];
  const annual = selectedYear !== "all" ? dataset.byYear[selectedYear] : undefined;
  const s = annual ? annual.summary : w.summary;
  const yearLabel = annual
    ? annual.year === "2026"
      ? "2026 至今"
      : `${annual.year} 年`
    : w.label;

  const activeCats = annual
    ? annual.emotionCategories.map((c) => ({
        key: c.key,
        name: c.name,
        en: c.en,
        primaryCount: c.primaryCount,
        primaryShare: c.primaryShare,
        multiCount: c.multiCount,
        multiShare: c.multiShare,
        delta: labelMode === "primary" ? c.yoyPct : c.multiYoyPct,
      }))
    : w.emotionCategories.map((c) => ({
        key: c.key,
        name: c.name,
        en: c.en,
        primaryCount: c.primaryCount,
        primaryShare: c.primaryShare,
        multiCount: c.multiCount,
        multiShare: c.multiShare,
        delta: c.growthPct,
      }));

  const timelineRows =
    selectedYear === "2026" && windowKey === "2021-2025"
      ? dataset.windows["2022-2026"].yearlyFunnel
      : w.yearlyFunnel;
  const timelineYears = timelineRows.map((r) => r.year);

  const yearlySubData = timelineYears.map((yr) => {
    const row: Record<string, string | number> = { year: yr };
    for (const c of w.emotionCategories) {
      const item = dataset.byYear[yr].emotionCategories.find((x) => x.key === c.key);
      row[c.key] =
        labelMode === "primary"
          ? (item?.primaryCount ?? 0)
          : (item?.multiCount ?? 0);
    }
    return row;
  });

  const topVenues = [...(annual ? annual.topEmotionVenues : w.topEmotionVenues)].slice(0, 12);
  const topDatasets = [...(annual ? annual.emotionDatasets : w.emotionDatasets)].slice(0, 10);

  return (
    <div className="space-y-6">
      {/* KPI Header */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            CCF-A 脑电情绪识别篇数 ({yearLabel})
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatInt(s.emotionTotal)}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-500">
            占 CCF-A 全集 <span className="font-semibold text-rose-600">{formatPct(s.emotionShareOfCcfaPct, 3)}</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">占 EEG / EEG+DL 比重</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-rose-600">
            {formatPct(s.emotionShareOfEegPct)}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-500">
            情绪+DL ({formatInt(s.emotionDlTotal)} 篇) 占 EEG+DL{" "}
            <span className="font-semibold text-slate-800">{formatPct(s.emotionShareOfEegDlPct)}</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">情绪识别研究子类别</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            7 种
          </div>
          <div className="mt-1 text-xs text-slate-500">
            跨被试 / 脑网络 / 多模态 / 自监督 / 动态维度等
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">第一大情绪识别子方向</div>
          <div className="mt-2 truncate text-lg font-bold text-slate-900">
            {activeCats[0]?.name ?? "—"}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-500">
            主类占 {formatPct(activeCats[0]?.primaryShare)} · 多标签{" "}
            {formatPct(activeCats[0]?.multiShare)}
          </div>
        </div>
      </div>

      {/* Row 1: Annual Emotion Volume & Share + 7 Sub-categories Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">
            脑电情绪识别逐年规模与在 EEG 中占比
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            柱状图为情绪识别篇数，折线分别为其占 EEG 与情绪+DL 占 EEG+DL 的百分比
          </p>

          <div className="mt-4 h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={timelineRows} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#0284C7" }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number, name: string) =>
                    name.includes("占比") ? [`${v.toFixed(1)}%`, name] : [formatInt(v), name]
                  }
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar yAxisId="left" dataKey="emotionTotal" name="情绪识别篇数" fill={LAYER_COLORS.emotion} radius={[5, 5, 0, 0]}>
                  {timelineRows.map((entry) => (
                    <Cell
                      key={entry.year}
                      fill={selectedYear === entry.year ? "#9f1239" : LAYER_COLORS.emotion}
                      fillOpacity={selectedYear !== "all" && selectedYear !== entry.year ? 0.35 : 0.95}
                    />
                  ))}
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="emotionShareOfEegPct"
                  name="占 EEG 占比 (%)"
                  stroke={LAYER_COLORS.eeg}
                  strokeWidth={2}
                  dot={{ r: 3.5 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="emotionShareOfEegDlPct"
                  name="情绪+DL占EEG+DL (%)"
                  stroke={LAYER_COLORS.eegDl}
                  strokeWidth={2}
                  dot={{ r: 3.5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                情绪识别 7 大子类别精细拆解（{yearLabel}）
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                切换「主子类别（互斥 100%）」与「多标签覆盖（揭示如跨被试+图网络协同）」
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLabelMode("primary")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  labelMode === "primary" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                主子类别 (100%)
              </button>
              <button
                type="button"
                onClick={() => setLabelMode("multi")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  labelMode === "multi" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                多标签覆盖
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">情绪识别子方向</th>
                  <th className="py-2 px-2 text-right font-medium">篇数</th>
                  <th className="py-2 px-2 text-right font-medium">占比</th>
                  <th className="py-2 px-2 text-right font-medium">
                    {annual ? "较上年同比" : "完整年增速"}
                  </th>
                  <th className="py-2 pl-2 w-28 font-medium">分布条</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeCats.map((c, idx) => {
                  const cnt = labelMode === "primary" ? c.primaryCount : c.multiCount;
                  const pct = labelMode === "primary" ? c.primaryShare : c.multiShare;
                  const color = SERIES_PALETTE[idx % SERIES_PALETTE.length];
                  return (
                    <tr key={c.key} className="hover:bg-slate-50/80">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          <div>
                            <div className="font-medium text-slate-900">{c.name}</div>
                            <div className="text-[11px] text-slate-400">{c.en}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                        {formatInt(cnt)}
                      </td>
                      <td className="px-2 py-2.5 text-right font-medium tabular-nums text-rose-700">
                        {formatPct(pct)}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            (c.delta ?? 0) >= 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {formatSignedPct(c.delta)}
                        </span>
                      </td>
                      <td className="py-2.5 pl-2">
                        <div className="h-2 w-full rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.max(3, pct))}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Row 2: 7 Subcategories Trend + Benchmark Datasets + Top Venues */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">
            情绪识别 7 大子方向逐年趋势
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            追踪跨被试泛化、脑网络拓扑、自监督与多模态情感的动态变化
          </p>

          <div className="mt-4 h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={yearlySubData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                {selectedYear !== "all" && (
                  <ReferenceLine x={selectedYear} stroke="#1e293b" strokeWidth={2} strokeDasharray="3 3" />
                )}
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number, name: string) => [formatInt(v), name]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {w.emotionCategories.map((c, idx) => (
                  <Line
                    key={c.key}
                    type="monotone"
                    dataKey={c.key}
                    name={c.name}
                    stroke={SERIES_PALETTE[idx % SERIES_PALETTE.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
          <h2 className="text-sm font-semibold text-slate-900">
            高频基准数据集提及统计（{yearLabel}）
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            CCF-A 情绪识别摘要/标题中显式提及的公开脑电情绪数据集
          </p>

          <div className="mt-4 h-[310px] w-full">
            {topDatasets.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topDatasets}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 5, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis
                    type="category"
                    dataKey="dataset"
                    width={88}
                    interval={0}
                    tick={{ fontSize: 11, fill: "#334155" }}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                    formatter={(v: number) => [formatInt(v), "提及论文数"]}
                  />
                  <Bar
                    dataKey="count"
                    name="提及论文数"
                    fill={LAYER_COLORS.emotion}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                该年度摘要中暂无显式基准数据集关键词提及
              </div>
            )}
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
          <h2 className="text-sm font-semibold text-slate-900">
            高产刊会 Top 12（{yearLabel}）
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            情绪识别论文主力 CCF-A 发表源
          </p>

          <div className="mt-4 max-h-[310px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-slate-100">
                {topVenues.map((v, idx) => (
                  <tr key={v.abbr} className="hover:bg-slate-50/80">
                    <td className="py-2 pr-1.5 tabular-nums text-slate-400">{idx + 1}</td>
                    <td className="px-1.5 py-2">
                      <div className="font-semibold text-slate-900">{v.abbr}</div>
                      <div className="text-[11px] text-slate-400">{v.domainShort}</div>
                    </td>
                    <td className="py-2 pl-1.5 text-right font-semibold tabular-nums text-rose-700">
                      {formatInt(v.count)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
