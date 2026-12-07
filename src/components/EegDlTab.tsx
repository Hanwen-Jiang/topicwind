import { useState } from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CcfaDataset, WindowKey } from "../types/ccfa";
import { formatInt, formatPct, formatSignedPct } from "../utils/format";
import { LAYER_COLORS, SERIES_PALETTE } from "../utils/palette";

interface EegDlTabProps {
  dataset: CcfaDataset;
  windowKey: WindowKey;
  selectedYear: string;
}

export function EegDlTab({ dataset, windowKey, selectedYear }: EegDlTabProps) {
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
    ? annual.eegDlCategories.map((c) => ({
        key: c.key,
        name: c.name,
        en: c.en,
        primaryCount: c.primaryCount,
        primaryShare: c.primaryShare,
        multiCount: c.multiCount,
        multiShare: c.multiShare,
        delta: labelMode === "primary" ? c.yoyPct : c.multiYoyPct,
      }))
    : w.eegDlCategories.map((c) => ({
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

  const adoptionSeries = timelineRows.map((y) => ({
    year: y.year,
    dlCount: y.eegDlTotal,
    nonDlCount: Math.max(0, y.eegTotal - y.eegDlTotal),
    dlRate: y.eegDlShareOfEegPct,
  }));

  const yearlyParadigmData = timelineYears.map((yr) => {
    const row: Record<string, string | number> = { year: yr };
    for (const c of w.eegDlCategories) {
      const item = dataset.byYear[yr].eegDlCategories.find((x) => x.key === c.key);
      row[c.key] =
        labelMode === "primary"
          ? (item?.primaryCount ?? 0)
          : (item?.multiCount ?? 0);
    }
    return row;
  });

  const pieData = activeCats.map((c, idx) => ({
    name: c.name,
    value: labelMode === "primary" ? c.primaryCount : c.multiCount,
    share: labelMode === "primary" ? c.primaryShare : c.multiShare,
    color: SERIES_PALETTE[idx % SERIES_PALETTE.length],
  }));

  const SHORT_LABELS: Record<string, string> = {
    foundation_ssl: "基础模型",
    multimodal_llm: "多模态",
    cnn_hybrid: "CNN/RNN",
    domain_transfer: "域适应",
    generative_diff: "生成扩散",
    gnn_topo: "图网络",
    transformer: "Transf.",
    ssm_snn_eff: "Mamba",
  };
  const catOrder = w.eegDlCategories.map((c) => ({
    key: c.key,
    name: c.name,
    short: SHORT_LABELS[c.key] ?? c.en.split(" ")[0],
  }));

  const coCells = annual ? annual.eegDlCooccurrence : w.eegDlCooccurrence;
  const coMap = new Map<string, number>();
  let maxCo = 1;
  for (const cell of coCells) {
    coMap.set(`${cell.rowKey}__${cell.colKey}`, cell.count);
    if (cell.rowKey !== cell.colKey && cell.count > maxCo) {
      maxCo = cell.count;
    }
  }

  const topGrowth = [...activeCats]
    .filter((c) => c.delta !== null)
    .sort((a, b) => (b.delta ?? -999) - (a.delta ?? -999))[0];

  return (
    <div className="space-y-6">
      {/* KPI Header */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            EEG + 深度学习论文数 ({yearLabel})
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatInt(s.eegDlTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            占 CCF-A EEG 论文{" "}
            <span className="font-semibold text-sky-700">{formatPct(s.eegDlShareOfEegPct)}</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">EEG + DL 架构范式类别</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            8 种
          </div>
          <div className="mt-1 text-xs text-slate-500">
            涵盖 GNN / Transformer / 基础模型 / 域适应等
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">第一大主导范式</div>
          <div className="mt-2 truncate text-lg font-bold text-slate-900">
            {activeCats[0]?.name ?? "—"}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-500">
            主类占 {formatPct(activeCats[0]?.primaryShare)} · 覆盖率{" "}
            {formatPct(activeCats[0]?.multiShare)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            {annual ? `同比增速最快 (${annual.prevYear ?? ""}→${annual.year})` : "完整年增速最猛范式"}
          </div>
          <div className="mt-2 truncate text-lg font-bold text-slate-900">
            {topGrowth?.name ?? activeCats[0]?.name ?? "—"}
          </div>
          <div className="mt-1 text-xs tabular-nums text-emerald-700">
            {topGrowth ? formatSignedPct(topGrowth.delta) : "起始基准年"}
          </div>
        </div>
      </div>

      {/* Row 1: Adoption Curve + 8 Paradigm Donut & Ranked Share Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">
            EEG 研究中深度学习 vs 传统方法逐年演化
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            堆叠柱显示深度学习与非深度学习 EEG 篇数，折线显示 DL 渗透率（%）
          </p>

          <div className="mt-4 h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={adoptionSeries} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#E11D48" }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number, name: string) =>
                    name.includes("率") ? [`${v.toFixed(1)}%`, name] : [formatInt(v), name]
                  }
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="dlCount" name="EEG + DL" stackId="a" fill={LAYER_COLORS.eegDl}>
                  {adoptionSeries.map((entry) => (
                    <Cell
                      key={entry.year}
                      fill={selectedYear === entry.year ? "#0369a1" : LAYER_COLORS.eegDl}
                      fillOpacity={selectedYear !== "all" && selectedYear !== entry.year ? 0.35 : 0.95}
                    />
                  ))}
                </Bar>
                <Bar
                  yAxisId="left"
                  dataKey="nonDlCount"
                  name="传统/非 DL EEG"
                  stackId="a"
                  fill="#cbd5e1"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="dlRate"
                  name="DL 渗透率 (%)"
                  stroke="#E11D48"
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
                EEG + 深度学习 8 大技术架构类别及占比（{yearLabel}）
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                可切换「主架构独占（8 类求和 = 100%）」或「多标签覆盖（揭示真实混合范式）」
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
                主范式 (100%)
              </button>
              <button
                type="button"
                onClick={() => setLabelMode("multi")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  labelMode === "multi" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                多标签组合
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-4 md:grid-cols-12">
            <div className="h-[250px] md:col-span-5">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                    formatter={(v: number, name: string, item: { payload?: { share?: number } }) => [
                      `${formatInt(v)} 篇 (${(item.payload?.share ?? 0).toFixed(1)}%)`,
                      name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto md:col-span-7">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5 pr-2 font-medium">架构范式</th>
                    <th className="py-1.5 px-2 text-right font-medium">篇数</th>
                    <th className="py-1.5 px-2 text-right font-medium">占比</th>
                    <th className="py-1.5 pl-2 text-right font-medium">
                      {annual ? "同比" : "完整年增速"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeCats.map((c, idx) => {
                    const cnt = labelMode === "primary" ? c.primaryCount : c.multiCount;
                    const pct = labelMode === "primary" ? c.primaryShare : c.multiShare;
                    return (
                      <tr key={c.key} className="hover:bg-slate-50/80">
                        <td className="py-2 pr-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: SERIES_PALETTE[idx % SERIES_PALETTE.length] }}
                            />
                            <span className="font-medium text-slate-900">{c.name}</span>
                          </div>
                        </td>
                        <td className="px-2 py-2 text-right font-semibold tabular-nums text-slate-900">
                          {formatInt(cnt)}
                        </td>
                        <td className="px-2 py-2 text-right font-medium tabular-nums text-sky-700">
                          {formatPct(pct)}
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums">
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
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: 8 Paradigms Trend + 8x8 Co-occurrence Matrix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">
            EEG + DL 八大范式逐年趋势演变
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            观察 Transformer、自监督基础模型、图神经网络与扩散模型对经典 CNN/RNN 的替代进程
          </p>

          <div className="mt-4 h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={yearlyParadigmData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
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
                {w.eegDlCategories.map((c, idx) => (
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

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">
            EEG + DL 架构范式 8×8 共现矩阵（{yearLabel}）
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            单元格数值表示同时采用两种架构/学习范式的论文篇数（对角线为该范式总出现次数）
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-[11px]">
              <thead>
                <tr>
                  <th className="w-20 p-1 text-left text-[10px] font-medium text-slate-500">范式</th>
                  {catOrder.map((c) => (
                    <th
                      key={c.key}
                      className="p-0.5 text-center text-[10px] font-medium text-slate-600"
                      title={c.name}
                    >
                      {c.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {catOrder.map((r) => (
                  <tr key={r.key}>
                    <td
                      className="truncate py-1.5 pr-1.5 font-medium text-slate-700"
                      title={r.name}
                    >
                      {r.short}
                    </td>
                    {catOrder.map((c) => {
                      const val = coMap.get(`${r.key}__${c.key}`) ?? 0;
                      const isDiag = r.key === c.key;
                      const alpha = isDiag
                        ? 0.16
                        : Math.min(0.85, (val / Math.max(1, maxCo)) * 0.85);
                      return (
                        <td
                          key={c.key}
                          className="border border-white p-1 text-center tabular-nums"
                          style={{
                            backgroundColor: isDiag
                              ? "rgba(15, 23, 42, 0.08)"
                              : val > 0
                                ? `rgba(2, 132, 199, ${alpha})`
                                : "#f8fafc",
                            color: !isDiag && alpha > 0.48 ? "#ffffff" : "#1e293b",
                            fontWeight: isDiag || val > 0 ? 600 : 400,
                          }}
                        >
                          {val}
                        </td>
                      );
                    })}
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
