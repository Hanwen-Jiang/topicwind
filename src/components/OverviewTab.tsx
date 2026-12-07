import {
  ArrowRight,
  Brain,
  Cpu,
  HeartHandshake,
  Layers,
  Sparkles,
  TrendingUp,
} from "lucide-react";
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
import type { CcfaDataset, TabKey, WindowKey } from "../types/ccfa";
import { formatCompact, formatInt, formatPct } from "../utils/format";
import { LAYER_BADGE_STYLES, LAYER_COLORS } from "../utils/palette";
import { KpiCard } from "./KpiCard";

interface OverviewTabProps {
  dataset: CcfaDataset;
  windowKey: WindowKey;
  selectedYear: string;
  onSelectYear: (yr: string) => void;
  onNavigateTab: (tab: TabKey) => void;
}

const LAYER_ICONS = {
  ccfa: Layers,
  dl: Cpu,
  eeg: Brain,
  "eeg-dl": Sparkles,
  emotion: HeartHandshake,
};

export function OverviewTab({
  dataset,
  windowKey,
  selectedYear,
  onSelectYear,
  onNavigateTab,
}: OverviewTabProps) {
  const w = dataset.windows[windowKey];
  const annual = selectedYear !== "all" ? dataset.byYear[selectedYear] : undefined;
  const s = annual ? annual.summary : w.summary;
  const isSingle = Boolean(annual);
  const yearBadgeText = annual
    ? annual.year === "2026"
      ? "2026 至今"
      : `${annual.year} 年`
    : w.label;

  const fullYearNote = annual
    ? annual.prevYear
      ? `较 ${annual.prevYear} 年同比`
      : "起始基准年"
    : windowKey === "2022-2026"
      ? "2022→2025 完整年份对比（2026 单独列示）"
      : "2021→2025 首尾完整年份对比";

  const activeDomains = annual ? annual.domains : w.domains;
  const domainChartData = [...activeDomains]
    .sort((a, b) => b.totalCount - a.totalCount)
    .map((d) => ({
      name: d.short,
      fullName: d.name,
      nonDl: Math.max(0, d.totalCount - d.dlCount),
      dl: d.dlCount,
      total: d.totalCount,
      dlPct: d.dlPenetrationPct,
    }));

  const funnelSteps = [
    {
      label: "CCF-A 顶会顶刊总论文",
      count: s.ccfaTotal,
      shareText: "100% 基准全集",
      color: LAYER_COLORS.ccfa,
      tab: "explorer" as TabKey,
    },
    {
      label: "深度学习 (DL) 相关",
      count: s.dlTotal,
      shareText: `占 CCF-A ${formatPct(s.dlShareOfCcfaPct)} · 10 大类`,
      color: LAYER_COLORS.dl,
      tab: "dl" as TabKey,
    },
    {
      label: "EEG 脑电研究论文",
      count: s.eegTotal,
      shareText: `占 CCF-A ${formatPct(s.eegShareOfCcfaPct, 2)} · 8 大类`,
      color: LAYER_COLORS.eeg,
      tab: "eeg" as TabKey,
    },
    {
      label: "EEG + 深度学习交叉",
      count: s.eegDlTotal,
      shareText: `占 EEG ${formatPct(s.eegDlShareOfEegPct)} · 8 种架构`,
      color: LAYER_COLORS.eegDl,
      tab: "eeg-dl" as TabKey,
    },
    {
      label: "脑电情绪识别专项",
      count: s.emotionTotal,
      shareText: `占 EEG ${formatPct(s.emotionShareOfEegPct)} / 情绪+DL占EEG+DL ${formatPct(s.emotionShareOfEegDlPct)} · 7 子类`,
      color: LAYER_COLORS.emotion,
      tab: "emotion" as TabKey,
    },
  ];

  // If user clicked 2026 while in 2021-2025 window, show 2022-2026 series so 2026 is visible on timeline
  const timelineRows =
    selectedYear === "2026" && windowKey === "2021-2025"
      ? dataset.windows["2022-2026"].yearlyFunnel
      : w.yearlyFunnel;

  return (
    <div className="space-y-6">
      {!isSingle && windowKey === "2022-2026" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
          <span>
            <strong>时间窗说明：</strong> 当前为近 5 年汇总（2022–2026 至今）。点击顶部年份条或进入{" "}
            <button
              type="button"
              onClick={() => onNavigateTab("yearly")}
              className="font-semibold underline hover:text-amber-700"
            >
              「逐年专项分析」
            </button>{" "}
            可单独查看 2022、2023、2024、2025 及「2026 至今」的逐年精细拆解。
          </span>
        </div>
      )}

      {/* 5-Layer KPI Strip */}
      <section aria-label="五层研究漏斗核心指标" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          title={isSingle ? `CCF-A ${yearBadgeText}总论文` : "CCF-A 近 5 年总论文"}
          value={formatInt(s.ccfaTotal)}
          subtitle={`期刊 ${formatCompact(s.journalTotal)} · 会议 ${formatCompact(s.confTotal)}`}
          shareBadge={`${dataset.metadata.resolvedVenuesCount} 刊会`}
          growthPct={annual ? annual.summary.ccfaYoyPct : w.summary.ccfaGrowthFullYearsPct}
          growthLabel={fullYearNote}
          accentColor={LAYER_COLORS.ccfa}
          sparkline={timelineRows.map((y) => ({ year: y.year, val: y.ccfaTotal }))}
        />
        <KpiCard
          title="深度学习 (DL) 相关"
          value={formatInt(s.dlTotal)}
          subtitle="细分 10 大技术类别"
          shareBadge={`占 CCF-A ${formatPct(s.dlShareOfCcfaPct)}`}
          growthPct={annual ? annual.summary.dlYoyPct : w.summary.dlGrowthFullYearsPct}
          growthLabel={fullYearNote}
          accentColor={LAYER_COLORS.dl}
          sparkline={timelineRows.map((y) => ({ year: y.year, val: y.dlTotal }))}
          onClick={() => onNavigateTab("dl")}
        />
        <KpiCard
          title="EEG 脑电研究论文"
          value={formatInt(s.eegTotal)}
          subtitle="涵盖 8 大应用类别"
          shareBadge={`占 CCF-A ${formatPct(s.eegShareOfCcfaPct, 2)}`}
          growthPct={annual ? annual.summary.eegYoyPct : w.summary.eegGrowthFullYearsPct}
          growthLabel={fullYearNote}
          accentColor={LAYER_COLORS.eeg}
          sparkline={timelineRows.map((y) => ({ year: y.year, val: y.eegTotal }))}
          onClick={() => onNavigateTab("eeg")}
        />
        <KpiCard
          title="EEG + 深度学习交叉"
          value={formatInt(s.eegDlTotal)}
          subtitle="8 种主架构范式"
          shareBadge={`占 EEG ${formatPct(s.eegDlShareOfEegPct)}`}
          growthPct={annual ? annual.summary.eegDlYoyPct : w.summary.eegDlGrowthFullYearsPct}
          growthLabel={fullYearNote}
          accentColor={LAYER_COLORS.eegDl}
          sparkline={timelineRows.map((y) => ({ year: y.year, val: y.eegDlTotal }))}
          onClick={() => onNavigateTab("eeg-dl")}
        />
        <KpiCard
          title="情绪识别 (Emotion)"
          value={formatInt(s.emotionTotal)}
          subtitle="7 个研究子方向"
          shareBadge={`占 EEG ${formatPct(s.emotionShareOfEegPct)}`}
          growthPct={annual ? annual.summary.emotionYoyPct : w.summary.emotionGrowthFullYearsPct}
          growthLabel={fullYearNote}
          accentColor={LAYER_COLORS.emotion}
          sparkline={timelineRows.map((y) => ({ year: y.year, val: y.emotionTotal }))}
          onClick={() => onNavigateTab("emotion")}
        />
      </section>

      {/* Funnel Strip + Base-100 Indexed Growth */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              五层研究穿透漏斗（{yearBadgeText}）
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              从 CCF-A 全集到脑电情绪识别的逐层比例与渗透路径
            </p>
          </div>

          <div className="mt-4 space-y-3">
            {funnelSteps.map((step, idx) => {
              const logRatio =
                s.ccfaTotal > 0
                  ? Math.max(
                      12,
                      (Math.log10(Math.max(1, step.count) + 1) /
                        Math.log10(s.ccfaTotal + 1)) *
                        100
                    )
                  : 15;
              return (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => onNavigateTab(step.tab)}
                  className="group block w-full rounded-lg border border-slate-100 bg-slate-50/60 p-3 text-left transition-colors hover:border-slate-200 hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800">
                      L{idx + 1} · {step.label}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      {formatInt(step.count)} 篇
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${logRatio}%`,
                        backgroundColor: step.color,
                      }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="tabular-nums">{step.shareText}</span>
                    <span className="inline-flex items-center gap-0.5 font-medium text-indigo-600 opacity-0 transition-opacity group-hover:opacity-100">
                      下钻分析 <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            注：漏斗条采用对数比例映射以直观展示跨数量级渗透，右侧数字为严格实测篇数。
          </p>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                五层赛道逐年相对增速（首年 = 100 标准化指数）
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                消除体量量级差异，直接比较 CCF-A、深度学习、EEG、EEG+DL 与情绪识别的逐年扩张斜率
              </p>
            </div>
            <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium tabular-nums text-slate-600">
              基准年：{timelineRows[0]?.year} = 100
            </span>
          </div>

          <div className="mt-4 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineRows} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 12, fill: "#475569" }} />
                <ReferenceLine y={100} stroke="#cbd5e1" strokeDasharray="4 4" />
                {selectedYear !== "all" && (
                  <ReferenceLine
                    x={selectedYear}
                    stroke="#4F46E5"
                    strokeWidth={2}
                    strokeDasharray="3 3"
                  />
                )}
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    borderColor: "#e2e8f0",
                    fontSize: 12,
                  }}
                  formatter={(val: number, name: string) => [
                    `${val.toFixed(1)} (首年=100)`,
                    name,
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="idxCcfa"
                  name="CCF-A 全集"
                  stroke={LAYER_COLORS.ccfa}
                  strokeWidth={2}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="idxDl"
                  name="深度学习 (DL)"
                  stroke={LAYER_COLORS.dl}
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="idxEeg"
                  name="EEG 脑电"
                  stroke={LAYER_COLORS.eeg}
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="idxEegDl"
                  name="EEG + DL"
                  stroke={LAYER_COLORS.eegDl}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="idxEmotion"
                  name="情绪识别"
                  stroke={LAYER_COLORS.emotion}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* CCF-A Annual Volume + 10 Domains Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                CCF-A 论文逐年规模与刊会结构
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                点击任意年份可同步切换全站视图（2026 为至今收录）
              </p>
            </div>
          </div>

          <div className="mt-4 h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={timelineRows}
                margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
                onClick={(state) => {
                  const lbl = state?.activeLabel;
                  if (lbl) onSelectYear(String(lbl));
                }}
              >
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
                  tick={{ fontSize: 11, fill: LAYER_COLORS.dl }}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                />
                {selectedYear !== "all" && (
                  <ReferenceLine
                    yAxisId="left"
                    x={selectedYear}
                    stroke="#4F46E5"
                    strokeDasharray="3 3"
                  />
                )}
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(value: number, name: string) =>
                    name.includes("占比") ? [`${value.toFixed(1)}%`, name] : [formatInt(value), name]
                  }
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="journalTotal" name="CCF-A 期刊" stackId="a" fill="#475569">
                  {timelineRows.map((entry) => (
                    <Cell
                      key={entry.year}
                      fill={selectedYear === entry.year ? "#312e81" : "#475569"}
                      fillOpacity={selectedYear !== "all" && selectedYear !== entry.year ? 0.4 : 1}
                    />
                  ))}
                </Bar>
                <Bar yAxisId="left" dataKey="confTotal" name="CCF-A 会议" stackId="a" fill="#94a3b8" radius={[4, 4, 0, 0]}>
                  {timelineRows.map((entry) => (
                    <Cell
                      key={entry.year}
                      fill={selectedYear === entry.year ? "#6366f1" : "#94a3b8"}
                      fillOpacity={
                        selectedYear !== "all" && selectedYear !== entry.year
                          ? 0.35
                          : entry.isPartial
                            ? 0.65
                            : 0.95
                      }
                    />
                  ))}
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="dlSharePct"
                  name="DL 占比 (%)"
                  stroke={LAYER_COLORS.dl}
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="text-sm font-semibold text-slate-900">
            CCF 十大领域发文总量与深度学习渗透情况（{yearBadgeText}）
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            覆盖官方 10 个 CCF 学科方向在该{isSingle ? "年度" : " 5 年窗口"}的论文规模与 DL 占比
          </p>

          <div className="mt-4 h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={domainChartData}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickFormatter={(v) => formatCompact(Number(v))}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  interval={0}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(val: number, name: string) => [formatInt(val), name]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="dl" name="深度学习相关" stackId="dom" fill={LAYER_COLORS.dl} />
                <Bar dataKey="nonDl" name="其他研究方向" stackId="dom" fill="#cbd5e1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Overall Trend Synthesis OR Single-Year Narrative */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              {annual ? `${yearBadgeText} 五层独立档案研判` : "总体趋势研判（回答：总体趋势是什么）"}
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            全部结论由实测聚合指标（{yearBadgeText}）自动提炼
          </span>
        </div>

        {annual ? (
          <div className="mt-4 space-y-3">
            <p className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800">
              {annual.narrative.verdict}
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
              {annual.narrative.bullets.map((b) => {
                const Icon = LAYER_ICONS[b.layer];
                return (
                  <div
                    key={b.label}
                    className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="h-4 w-4 text-slate-600" />
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          LAYER_BADGE_STYLES[b.layer]
                        }`}
                      >
                        {b.label}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-700">{b.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-5">
            {w.trendSynthesis.map((item) => {
              const Icon = LAYER_ICONS[item.layer];
              return (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="h-4 w-4 text-slate-600" />
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          LAYER_BADGE_STYLES[item.layer]
                        }`}
                      >
                        {item.metricBadge}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-xs font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {item.summary}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
