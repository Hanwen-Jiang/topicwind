import { Activity, BookOpen, Calendar, CalendarRange } from "lucide-react";
import type { TabKey, WindowKey } from "../types/ccfa";

interface HeaderProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  windowKey: WindowKey;
  onChangeWindow: (w: WindowKey) => void;
  selectedYear: string;
  onSelectYear: (yr: string) => void;
  onOpenMethodology: () => void;
  resolvedVenuesCount: number;
  totalVenuesInCatalog: number;
}

const TABS: { key: TabKey; label: string; sub: string }[] = [
  { key: "overview", label: "总览与漏斗", sub: "5层全景与总体趋势" },
  { key: "yearly", label: "逐年专项分析", sub: "2021–2026 至今逐年拆解" },
  { key: "dl", label: "深度学习生态", sub: "10大方向与渗透率" },
  { key: "eeg", label: "EEG 脑电研究", sub: "8大应用版图" },
  { key: "eeg-dl", label: "EEG + 深度学习", sub: "8大架构占比与共现" },
  { key: "emotion", label: "情绪识别专项", sub: "7大子方向与数据集" },
  { key: "taxonomy", label: "R11 家族审计与综述", sub: "正交6家族(17) · 权威综述" },
  { key: "explorer", label: "论文证据与期刊审计", sub: "实证检索与顶会覆盖" },
];

export function Header({
  activeTab,
  onSelectTab,
  windowKey,
  onChangeWindow,
  selectedYear,
  onSelectYear,
  onOpenMethodology,
  resolvedVenuesCount,
  totalVenuesInCatalog,
}: HeaderProps) {
  const windowYears =
    windowKey === "2022-2026"
      ? ["2022", "2023", "2024", "2025"]
      : ["2021", "2022", "2023", "2024", "2025"];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 py-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
              <Activity className="h-5 w-5 text-sky-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                  CCF-A Pulse
                </h1>
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                  CCF 2026 第七版 A 类 · {resolvedVenuesCount}/{totalVenuesInCatalog} 刊会已对齐
                </span>
              </div>
              <p className="text-xs text-slate-500">
                顶会顶刊五年及逐年文献计量分析 · 深度学习 × EEG 脑电 × 情绪识别演进图谱
              </p>
            </div>
          </div>

          {/* Global Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="统计时间窗口切换"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            >
              <CalendarRange className="ml-2 mr-1.5 h-3.5 w-3.5 text-slate-500" />
              <button
                type="button"
                onClick={() => onChangeWindow("2022-2026")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  windowKey === "2022-2026"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                近 5 年 (2022–2026)
              </button>
              <button
                type="button"
                onClick={() => onChangeWindow("2021-2025")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  windowKey === "2021-2025"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                完整 5 年 (2021–2025)
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenMethodology}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <BookOpen className="h-3.5 w-3.5 text-slate-500" />
              口径与数据源
            </button>
          </div>
        </div>

        {/* Single-Year Focus Strip (always lists 2026 至今 separately!) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 py-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="单年聚焦切换">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              分析粒度：
            </span>
            <button
              type="button"
              onClick={() => onSelectYear("all")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedYear === "all"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              5 年汇总
            </button>
            {windowYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => onSelectYear(yr)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                  selectedYear === yr
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                }`}
              >
                {yr}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onSelectYear("2026")}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                selectedYear === "2026"
                  ? "border-amber-500 bg-amber-600 text-white shadow-xs"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              2026 至今
            </button>
          </div>
          <span className="hidden text-[11px] text-slate-400 md:inline">
            点选任意年份可让全站 6 大专题视图同步切换至该年度独立分析
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav
          role="tablist"
          aria-label="分析视图导航"
          className="-mb-px flex gap-1 overflow-x-auto border-t border-slate-100 pb-px"
        >
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectTab(t.key)}
                className={`group shrink-0 border-b-2 px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                <div className="text-xs font-semibold sm:text-[13px]">{t.label}</div>
                <div
                  className={`text-[11px] ${
                    active ? "text-indigo-500" : "text-slate-400 group-hover:text-slate-500"
                  }`}
                >
                  {t.sub}
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
