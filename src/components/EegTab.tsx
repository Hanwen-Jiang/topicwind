import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CcfaDataset, WindowKey } from "../types/ccfa";
import { formatInt, formatPct, formatSignedPct } from "../utils/format";
import { LAYER_COLORS, SERIES_PALETTE } from "../utils/palette";

interface EegTabProps {
  dataset: CcfaDataset;
  windowKey: WindowKey;
  selectedYear: string;
}

export function EegTab({ dataset, windowKey, selectedYear }: EegTabProps) {
  const [labelMode, setLabelMode] = useState<"primary" | "multi">("primary");
  const w = dataset.windows[windowKey];
  const annual = selectedYear !== "all" ? dataset.byYear[selectedYear] : undefined;
  const s = annual ? annual.summary : w.summary;
  const yearLabel = annual
    ? annual.year === "2026"
      ? "2026 至今"
      : `${annual.year} 年`
    : w.label;

  const activeEegCats = annual
    ? annual.eegCategories.map((c) => ({
        key: c.key,
        name: c.name,
        en: c.en,
        primaryCount: c.primaryCount,
        primaryShare: c.primaryShare,
        multiCount: c.multiCount,
        multiShare: c.multiShare,
        delta: labelMode === "primary" ? c.yoyPct : c.multiYoyPct,
      }))
    : w.eegCategories.map((c) => ({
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

  const yearlyCatData = timelineYears.map((yr) => {
    const row: Record<string, string | number> = { year: yr };
    for (const c of w.eegCategories) {
      const item = dataset.byYear[yr].eegCategories.find((x) => x.key === c.key);
      row[c.key] =
        labelMode === "primary"
          ? (item?.primaryCount ?? 0)
          : (item?.multiCount ?? 0);
    }
    return row;
  });

  const sortedVenues = [...(annual ? annual.topEegVenues : w.topEegVenues)].slice(0, 15);

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            CCF-A EEG 论文总数 ({yearLabel})
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatInt(s.eegTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            占 CCF-A 全集 <span className="font-semibold text-teal-700">{formatPct(s.eegShareOfCcfaPct, 2)}</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">EEG 研究大类数量</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            8 种
          </div>
          <div className="mt-1 text-xs text-slate-500">
            含情绪计算 / BCI / 临床 / 神经解码等
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">第一大 EEG 研究方向</div>
          <div className="mt-2 truncate text-lg font-bold text-slate-900">
            {activeEegCats[0]?.name ?? "—"}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-500">
            主类 {formatInt(activeEegCats[0]?.primaryCount)} 篇 ({formatPct(activeEegCats[0]?.primaryShare)})
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">EEG 中的深度学习采用率</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-sky-700">
            {formatPct(s.eegDlShareOfEegPct)}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-500">
            {formatInt(s.eegDlTotal)} / {formatInt(s.eegTotal)} 篇采用深度方法
          </div>
        </div>
      </div>

      {/* Row 1: EEG Yearly Volume + 8 Categories Table/Bar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">
            CCF-A 脑电（EEG）论文逐年发表量与占比
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            近五年及 2026 至今 CCF-A 顶会顶刊中 EEG 脑电研究的逐年规模及占比（%）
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
                  tick={{ fontSize: 11, fill: "#0F766E" }}
                  tickFormatter={(v) => `${Number(v).toFixed(2)}%`}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number, name: string) =>
                    name.includes("占比") ? [`${v.toFixed(3)}%`, name] : [formatInt(v), name]
                  }
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="eegTotal" name="EEG 论文篇数" fill={LAYER_COLORS.eeg} radius={[5, 5, 0, 0]}>
                  {timelineRows.map((entry) => (
                    <Cell
                      key={entry.year}
                      fill={selectedYear === entry.year ? "#115e59" : LAYER_COLORS.eeg}
                      fillOpacity={selectedYear !== "all" && selectedYear !== entry.year ? 0.35 : 0.95}
                    />
                  ))}
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="eegSharePct"
                  name="占 CCF-A 比例 (%)"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                EEG 脑电 8 大研究类别分布（{yearLabel}）
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                支持切换「主类别独占（100% 互斥求和）」与「多标签覆盖（体现跨任务交叉）」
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
                主类别 (100%)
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
                  <th className="py-2 pr-3 font-medium">EEG 研究方向</th>
                  <th className="py-2 px-2 text-right font-medium">篇数</th>
                  <th className="py-2 px-2 text-right font-medium">占比</th>
                  <th className="py-2 px-2 text-right font-medium">
                    {annual ? "较上年同比" : "完整年增速"}
                  </th>
                  <th className="py-2 pl-2 font-medium w-28">份额条</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeEegCats.map((c, idx) => {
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
                      <td className="px-2 py-2.5 text-right tabular-nums text-slate-700">
                        {formatPct(pct)}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-medium ${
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

      {/* Row 2: 8 EEG Categories Trend + Top 15 Venues */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="text-sm font-semibold text-slate-900">
            EEG 8 大研究方向逐年演进曲线
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            按「{labelMode === "primary" ? "主类别独占" : "多标签覆盖"}」口径统计各方向逐年发表量
          </p>

          <div className="mt-4 h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={yearlyCatData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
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
                {w.eegCategories.map((c, idx) => (
                  <Area
                    key={c.key}
                    type="monotone"
                    dataKey={c.key}
                    name={c.name}
                    stackId="1"
                    stroke={SERIES_PALETTE[idx % SERIES_PALETTE.length]}
                    fill={SERIES_PALETTE[idx % SERIES_PALETTE.length]}
                    fillOpacity={0.75}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">
            CCF-A 脑电论文高产刊会 Top 15（{yearLabel}）
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            展现 EEG 论文在 CCF-A 期刊与会议中的核心发表阵地
          </p>

          <div className="mt-4 h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sortedVenues}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 5, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis
                  type="category"
                  dataKey="abbr"
                  width={108}
                  interval={0}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number) => [formatInt(v), "EEG 论文"]}
                />
                <Bar
                  dataKey="count"
                  name="EEG 论文数"
                  fill={LAYER_COLORS.eeg}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
