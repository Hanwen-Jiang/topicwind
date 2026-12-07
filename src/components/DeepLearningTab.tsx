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
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CcfaDataset, WindowKey } from "../types/ccfa";
import { formatCompact, formatInt, formatPct, formatSignedPct } from "../utils/format";
import { LAYER_COLORS, SERIES_PALETTE } from "../utils/palette";

interface DeepLearningTabProps {
  dataset: CcfaDataset;
  windowKey: WindowKey;
  selectedYear: string;
}

export function DeepLearningTab({
  dataset,
  windowKey,
  selectedYear,
}: DeepLearningTabProps) {
  const [trendMode, setTrendMode] = useState<"area" | "line">("area");
  const w = dataset.windows[windowKey];
  const annual = selectedYear !== "all" ? dataset.byYear[selectedYear] : undefined;
  const s = annual ? annual.summary : w.summary;
  const yearLabel = annual
    ? annual.year === "2026"
      ? "2026 至今"
      : `${annual.year} 年`
    : w.label;

  const activeDlCats = annual
    ? annual.dlCategories.map((c) => ({
        key: c.key,
        name: c.name,
        en: c.en,
        count: c.count,
        shareOfDl: c.shareOfDl,
        normalizedShare: c.normalizedShare,
        delta: c.yoyPct,
      }))
    : w.dlCategories.map((c) => ({
        key: c.key,
        name: c.name,
        en: c.en,
        count: c.count,
        shareOfDl: c.shareOfDl,
        normalizedShare: c.normalizedShare,
        delta: c.growthPct,
      }));

  const timelineRows =
    selectedYear === "2026" && windowKey === "2021-2025"
      ? dataset.windows["2022-2026"].yearlyFunnel
      : w.yearlyFunnel;
  const timelineYears = timelineRows.map((r) => r.year);

  const yearlyDlCatData = timelineYears.map((yr) => {
    const row: Record<string, string | number> = { year: yr };
    for (const c of w.dlCategories) {
      row[c.key] = dataset.byYear[yr].dlCategories.find((x) => x.key === c.key)?.count ?? 0;
    }
    return row;
  });

  const activeDomains = annual ? annual.domains : w.domains;
  const domainPenetration = [...activeDomains].sort(
    (a, b) => b.dlPenetrationPct - a.dlPenetrationPct
  );

  const fastestCat = [...activeDlCats]
    .filter((c) => c.delta !== null)
    .sort((a, b) => (b.delta ?? -999) - (a.delta ?? -999))[0];

  return (
    <div className="space-y-6">
      {/* Top summary banner */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            CCF-A 深度学习篇数 ({yearLabel})
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {formatInt(s.dlTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            占 CCF-A 全集{" "}
            <span className="font-semibold text-indigo-600">{formatPct(s.dlShareOfCcfaPct)}</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">深度学习技术大类</div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            10 种
          </div>
          <div className="mt-1 text-xs text-slate-500">
            覆盖大模型/视觉/生成/GNN/理论等方向
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">第一大深度学习方向</div>
          <div className="mt-2 truncate text-lg font-bold text-slate-900">
            {activeDlCats[0]?.name ?? "—"}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-500">
            {formatInt(activeDlCats[0]?.count)} 篇 · 占 DL 论文 {formatPct(activeDlCats[0]?.shareOfDl)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">
            {annual ? `同比增速最快 (${annual.prevYear ?? ""}→${annual.year})` : "增速最快细分赛道"}
          </div>
          <div className="mt-2 truncate text-lg font-bold text-slate-900">
            {fastestCat?.name ?? activeDlCats[0]?.name ?? "—"}
          </div>
          <div className="mt-1 text-xs tabular-nums text-emerald-700">
            {fastestCat
              ? `${annual ? "同比" : "完整首尾年"} ${formatSignedPct(fastestCat.delta)}`
              : "起始基准年"}
          </div>
        </div>
      </div>

      {/* Row 1: DL Annual Volume & Penetration + 10 DL Categories Ranked */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">
            深度学习论文逐年产出与全库渗透率
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            左轴为 CCF-A DL 论文篇数，右轴为 DL 在 CCF-A 中的占比（%）
          </p>

          <div className="mt-4 h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={timelineRows} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) => formatCompact(Number(v))}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: "#E11D48" }}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number, name: string) =>
                    name.includes("渗透率") ? [`${v.toFixed(1)}%`, name] : [formatInt(v), name]
                  }
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="dlTotal" name="DL 论文篇数" fill={LAYER_COLORS.dl} radius={[5, 5, 0, 0]}>
                  {timelineRows.map((entry) => (
                    <Cell
                      key={entry.year}
                      fill={selectedYear === entry.year ? "#312e81" : LAYER_COLORS.dl}
                      fillOpacity={selectedYear !== "all" && selectedYear !== entry.year ? 0.35 : 0.95}
                    />
                  ))}
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="dlSharePct"
                  name="CCF-A 渗透率 (%)"
                  stroke="#E11D48"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              深度学习 10 大类别分布（{yearLabel}）
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              同一篇论文可跨越多个子方向（如多模态 LLM），表格同步给出占 DL 总量覆盖率及归一化结构占比
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">类别</th>
                  <th className="py-2 px-2 text-right font-medium">论文数</th>
                  <th className="py-2 px-2 text-right font-medium">DL 覆盖率</th>
                  <th className="py-2 px-2 text-right font-medium">结构占比</th>
                  <th className="py-2 pl-2 text-right font-medium">
                    {annual ? "较上年同比" : "完整年增速"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeDlCats.map((c, idx) => (
                  <tr key={c.key} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: SERIES_PALETTE[idx % SERIES_PALETTE.length] }}
                        />
                        <div>
                          <div className="font-medium text-slate-900">{c.name}</div>
                          <div className="text-[11px] text-slate-400">{c.en}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatInt(c.count)}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-slate-700">
                      {formatPct(c.shareOfDl)}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-slate-500">
                      {formatPct(c.normalizedShare)}
                    </td>
                    <td className="py-2.5 pl-2 text-right tabular-nums">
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Row 2: 10 DL Categories 5-Year Trend */}
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              深度学习 10 大子方向逐年演化趋势
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              清晰观察大语言模型（LLM）、生成扩散、多模态、AI4Sci 与传统表征学习的消长轨迹
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTrendMode("area")}
              className={`rounded-md px-2.5 py-1 font-medium ${
                trendMode === "area" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              堆叠面积
            </button>
            <button
              type="button"
              onClick={() => setTrendMode("line")}
              className={`rounded-md px-2.5 py-1 font-medium ${
                trendMode === "line" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              多线对比
            </button>
          </div>
        </div>

        <div className="mt-4 h-[360px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {trendMode === "area" ? (
              <AreaChart data={yearlyDlCatData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) => formatCompact(Number(v))}
                />
                {selectedYear !== "all" && (
                  <ReferenceLine x={selectedYear} stroke="#1e293b" strokeWidth={2} strokeDasharray="3 3" />
                )}
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number, name: string) => [formatInt(v), name]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {w.dlCategories.map((c, idx) => (
                  <Area
                    key={c.key}
                    type="monotone"
                    dataKey={c.key}
                    name={c.name}
                    stackId="1"
                    stroke={SERIES_PALETTE[idx % SERIES_PALETTE.length]}
                    fill={SERIES_PALETTE[idx % SERIES_PALETTE.length]}
                    fillOpacity={0.72}
                  />
                ))}
              </AreaChart>
            ) : (
              <LineChart data={yearlyDlCatData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) => formatCompact(Number(v))}
                />
                {selectedYear !== "all" && (
                  <ReferenceLine x={selectedYear} stroke="#1e293b" strokeWidth={2} strokeDasharray="3 3" />
                )}
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number, name: string) => [formatInt(v), name]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {w.dlCategories.map((c, idx) => (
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
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Row 3: 10 CCF Domains DL Penetration + OpenAlex Native Topics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">
            CCF 十大领域的深度学习渗透率排名（{yearLabel}）
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            各学科方向中 DL 论文占该领域全部 CCF-A 论文的百分比
          </p>

          <div className="mt-4 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={domainPenetration}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="short"
                  width={108}
                  interval={0}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(v: number) => [`${v.toFixed(1)}%`, "DL 渗透率"]}
                />
                <Bar
                  dataKey="dlPenetrationPct"
                  name="DL 渗透率"
                  fill={LAYER_COLORS.dl}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">
            OpenAlex 原生高频深度学习 Topic 对照（2022–2026 至今）
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            直接来自 OpenAlex Topic 聚类索引，作为 10 大人工规则分类的客观交叉验证
          </p>

          <div className="mt-4 max-h-[320px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-medium">#</th>
                  <th className="py-2 px-2 font-medium">OpenAlex Primary Topic</th>
                  <th className="py-2 pl-2 text-right font-medium">CCF-A DL 篇数</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dataset.metadata.dlTopicsTop.slice(0, 15).map((t, idx) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="py-2 pr-2 tabular-nums text-slate-400">{idx + 1}</td>
                    <td className="px-2 py-2 font-medium text-slate-800">{t.name}</td>
                    <td className="py-2 pl-2 text-right font-semibold tabular-nums text-indigo-700">
                      {formatInt(t.count)}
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
