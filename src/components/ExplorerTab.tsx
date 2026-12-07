import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  Search,
} from "lucide-react";
import type { CcfaDataset, EegPaper, WindowKey } from "../types/ccfa";
import {
  downloadTextFile,
  exportPapersCsv,
  formatInt,
  formatPct,
} from "../utils/format";

interface ExplorerTabProps {
  dataset: CcfaDataset;
  papers: EegPaper[];
  windowKey: WindowKey;
  selectedYear: string;
}

const PAGE_SIZE = 20;

export function ExplorerTab({
  dataset,
  papers,
  windowKey,
  selectedYear,
}: ExplorerTabProps) {
  const [subTab, setSubTab] = useState<"papers" | "venues">("papers");

  // Paper filters
  const [query, setQuery] = useState("");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [domainFilter, setDomainFilter] = useState<string>("all");
  const [eegCatFilter, setEegCatFilter] = useState<string>("all");
  const [dlFilter, setDlFilter] = useState<"all" | "dl" | "non-dl">("all");
  const [paradigmFilter, setParadigmFilter] = useState<string>("all");
  const [emotionOnly, setEmotionOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"citations" | "year">("citations");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Venue audit filters
  const [venueQuery, setVenueQuery] = useState("");
  const [venueDomain, setVenueDomain] = useState("all");
  const [venueType, setVenueType] = useState<"all" | "journal" | "conference">("all");
  const [venueSort, setVenueSort] = useState<"total" | "dl" | "eeg" | "emotion">("total");

  const activeYears = useMemo(() => {
    if (selectedYear !== "all") return new Set([Number(selectedYear)]);
    return new Set(dataset.windows[windowKey].years.map(Number));
  }, [dataset, windowKey, selectedYear]);

  const windowData = dataset.windows[windowKey];
  const effectiveYearLabel =
    selectedYear === "all"
      ? windowKey
      : selectedYear === "2026"
        ? "2026 至今"
        : `${selectedYear} 年`;

  const inlineAuditYears =
    windowKey === "2022-2026"
      ? ["2022", "2023", "2024", "2025", "2026"]
      : ["2021", "2022", "2023", "2024", "2025", "2026"];

  const filteredPapers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = papers.filter((p) => {
      if (!activeYears.has(p.year)) return false;
      if (selectedYear === "all" && yearFilter !== "all" && String(p.year) !== yearFilter) {
        return false;
      }
      if (domainFilter !== "all" && p.domain !== domainFilter) return false;
      if (
        eegCatFilter !== "all" &&
        p.eegPrimaryCat !== eegCatFilter &&
        !p.eegCats.includes(eegCatFilter)
      ) {
        return false;
      }
      if (dlFilter === "dl" && !p.isDl) return false;
      if (dlFilter === "non-dl" && p.isDl) return false;
      if (
        paradigmFilter !== "all" &&
        p.eegDlPrimaryCat !== paradigmFilter &&
        !p.eegDlCats.includes(paradigmFilter)
      ) {
        return false;
      }
      if (emotionOnly && !p.isEmotion) return false;
      if (q) {
        const hay = `${p.title} ${p.abstractSnippet} ${p.venueAbbr} ${p.authors.join(" ")} ${p.datasets.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "year") {
        if (b.year !== a.year) return b.year - a.year;
        return b.citations - a.citations;
      }
      if (b.citations !== a.citations) return b.citations - a.citations;
      return b.year - a.year;
    });
    return list;
  }, [
    papers,
    activeYears,
    selectedYear,
    yearFilter,
    domainFilter,
    eegCatFilter,
    dlFilter,
    paradigmFilter,
    emotionOnly,
    query,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPapers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredPapers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const getVenueCounts = (v: CcfaDataset["venueAudit"][number]) => {
    if (selectedYear !== "all") {
      return {
        tot: v.byYear[selectedYear] ?? 0,
        dl: v.dlByYear?.[selectedYear] ?? 0,
        eeg: v.eegByYear?.[selectedYear] ?? 0,
        emo: v.emotionByYear?.[selectedYear] ?? 0,
      };
    }
    return {
      tot: windowKey === "2022-2026" ? v.total2022_2026 : v.total2021_2025,
      dl: windowKey === "2022-2026" ? v.dl2022_2026 : v.dl2021_2025,
      eeg: windowKey === "2022-2026" ? v.eeg2022_2026 : v.eeg2021_2025,
      emo: windowKey === "2022-2026" ? v.emotion2022_2026 : v.emotion2021_2025,
    };
  };

  const filteredVenues = useMemo(() => {
    const q = venueQuery.trim().toLowerCase();
    const list = dataset.venueAudit.filter((v) => {
      if (venueDomain !== "all" && v.domain !== venueDomain) return false;
      if (venueType !== "all" && v.type !== venueType) return false;
      if (q) {
        const hay = `${v.abbr} ${v.full} ${v.sourceIds.join(" ")} ${v.sourceNames.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const ac = getVenueCounts(a);
      const bc = getVenueCounts(b);
      if (venueSort === "dl") return bc.dl - ac.dl;
      if (venueSort === "eeg") return bc.eeg - ac.eeg;
      if (venueSort === "emotion") return bc.emo - ac.emo;
      return bc.tot - ac.tot;
    });
    return list;
  }, [
    dataset.venueAudit,
    venueQuery,
    venueDomain,
    venueType,
    venueSort,
    windowKey,
    selectedYear,
  ]);

  return (
    <div className="space-y-5">
      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab("papers")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              subTab === "papers"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            CCF-A 脑电论文证据库 ({formatInt(filteredPapers.length)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("venues")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              subTab === "venues"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            CCF-A 顶会顶刊覆盖审计表 ({dataset.venueAudit.length})
          </button>
        </div>

        {subTab === "papers" && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportPapersCsv(
                  filteredPapers,
                  `ccfa_eeg_papers_${selectedYear === "all" ? windowKey : selectedYear}.csv`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              导出 CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `ccfa_eeg_papers_${selectedYear === "all" ? windowKey : selectedYear}.json`,
                  JSON.stringify(filteredPapers, null, 2),
                  "application/json"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              导出 JSON
            </button>
          </div>
        )}
      </div>

      {subTab === "papers" ? (
        <div className="space-y-4">
          {/* Faceted Filters */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="relative lg:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="搜索标题、摘要、刊会、作者或数据集 (如 SEED)..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              {selectedYear !== "all" ? (
                <div className="flex items-center rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-2 text-xs font-semibold text-indigo-800">
                  已锁定年份：{selectedYear === "2026" ? "2026 至今" : `${selectedYear} 年`}
                </div>
              ) : (
                <select
                  aria-label="按年份筛选"
                  value={yearFilter}
                  onChange={(e) => {
                    setYearFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
                >
                  <option value="all">全部年份 ({windowKey})</option>
                  {windowData.years.map((y) => (
                    <option key={y} value={y}>
                      {y === "2026" ? "2026 至今" : `${y} 年`}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="按 CCF 领域筛选"
                value={domainFilter}
                onChange={(e) => {
                  setDomainFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
              >
                <option value="all">全部 CCF 领域</option>
                {windowData.domains.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.short}
                  </option>
                ))}
              </select>

              <select
                aria-label="按 EEG 类别筛选"
                value={eegCatFilter}
                onChange={(e) => {
                  setEegCatFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
              >
                <option value="all">全部 EEG 类别 (8 类)</option>
                {windowData.eegCategories.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="按深度学习与范式筛选"
                value={paradigmFilter}
                onChange={(e) => {
                  setParadigmFilter(e.target.value);
                  if (e.target.value !== "all") setDlFilter("dl");
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
              >
                <option value="all">全部 EEG+DL 架构 (8 类)</option>
                {windowData.eegDlCategories.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
                  {(
                    [
                      ["all", "全部方法"],
                      ["dl", "仅深度学习"],
                      ["non-dl", "非深度学习"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setDlFilter(val);
                        if (val === "non-dl") setParadigmFilter("all");
                        setPage(1);
                      }}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        dlFilter === val
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-rose-700">
                  <input
                    type="checkbox"
                    checked={emotionOnly}
                    onChange={(e) => {
                      setEmotionOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-rose-600"
                  />
                  仅看情绪识别专项论文
                </label>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>排序：</span>
                <select
                  aria-label="排序方式"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "citations" | "year")}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs"
                >
                  <option value="citations">按被引数降序</option>
                  <option value="year">按发表年份降序</option>
                </select>
              </div>
            </div>
          </div>

          {/* Paper Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="py-2.5 pl-4 pr-2 font-medium">年份</th>
                    <th className="px-2 py-2.5 font-medium">CCF-A 刊会</th>
                    <th className="px-2 py-2.5 font-medium">论文标题与技术标签</th>
                    <th className="px-2 py-2.5 font-medium">主分类 / 架构 / 情绪子方向</th>
                    <th className="px-2 py-2.5 text-right font-medium">被引</th>
                    <th className="py-2.5 pl-2 pr-4 text-right font-medium">链接</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageItems.map((p) => {
                    const isOpen = expandedId === p.id;
                    return (
                      <tr key={p.id} className="group align-top hover:bg-slate-50/70">
                        <td className="py-3 pl-4 pr-2 font-semibold tabular-nums text-slate-700">
                          {p.year}
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">{p.venueAbbr}</div>
                          <div className="text-[11px] text-slate-400">{p.domainShort}</div>
                        </td>
                        <td className="max-w-lg px-2 py-3">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : p.id)}
                            className="flex w-full items-start justify-between gap-2 text-left font-medium text-slate-900 hover:text-indigo-700"
                          >
                            <span>{p.title}</span>
                            {isOpen ? (
                              <ChevronUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                            ) : (
                              <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                            )}
                          </button>
                          <div className="mt-1 text-[11px] text-slate-500">
                            {p.authors.slice(0, 3).join(", ")}
                            {p.authors.length > 3 ? " et al." : ""}
                          </div>
                          {p.datasets.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {p.datasets.map((ds) => (
                                <span
                                  key={ds}
                                  className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700"
                                >
                                  {ds}
                                </span>
                              ))}
                            </div>
                          )}
                          {isOpen && (
                            <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
                              <div className="font-semibold text-slate-800">摘要摘录：</div>
                              <p className="mt-1">
                                {p.abstractSnippet || "OpenAlex 未提供该篇论文摘要倒排索引。"}
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex flex-col gap-1">
                            <span className="inline-flex w-fit rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-800">
                              {p.eegPrimaryName}
                            </span>
                            {p.isDl && p.eegDlPrimaryName && (
                              <span className="inline-flex w-fit rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-800">
                                DL: {p.eegDlPrimaryName}
                              </span>
                            )}
                            {p.isEmotion && p.emotionPrimaryName && (
                              <span className="inline-flex w-fit rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-800">
                                情绪: {p.emotionPrimaryName}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {formatInt(p.citations)}
                        </td>
                        <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                          <div className="flex justify-end gap-1.5">
                            {p.doiUrl && (
                              <a
                                href={p.doiUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                              >
                                DOI <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                            <a
                              href={p.openAlexUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 rounded border border-indigo-200 bg-indigo-50/60 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                            >
                              OA <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {pageItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                        当前筛选条件下无匹配论文，请放宽关键词或筛选维度。
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
              <span className="tabular-nums">
                共 {formatInt(filteredPapers.length)} 篇匹配论文 · 第 {safePage} / {totalPages} 页
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> 上一页
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 disabled:opacity-40"
                >
                  下一页 <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Venue Audit Table */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={venueQuery}
                onChange={(e) => setVenueQuery(e.target.value)}
                placeholder="搜索刊会简称、全称或 OpenAlex Source ID..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <select
              aria-label="按 CCF 领域筛选刊会"
              value={venueDomain}
              onChange={(e) => setVenueDomain(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
            >
              <option value="all">全部 10 大领域</option>
              {windowData.domains.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.short}
                </option>
              ))}
            </select>

            <select
              aria-label="按刊会类型筛选"
              value={venueType}
              onChange={(e) =>
                setVenueType(e.target.value as "all" | "journal" | "conference")
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
            >
              <option value="all">期刊 + 会议</option>
              <option value="journal">仅 A 类期刊</option>
              <option value="conference">仅 A 类会议</option>
            </select>

            <select
              aria-label="刊会排序"
              value={venueSort}
              onChange={(e) =>
                setVenueSort(e.target.value as "total" | "dl" | "eeg" | "emotion")
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
            >
              <option value="total">按总论文数排序</option>
              <option value="dl">按 DL 论文数排序</option>
              <option value="eeg">按 EEG 论文数排序</option>
              <option value="emotion">按情绪识别篇数排序</option>
            </select>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="py-2.5 pl-4 pr-2 font-medium">刊会</th>
                    <th className="px-2 py-2.5 font-medium">领域 / 类型</th>
                    <th className="px-2 py-2.5 font-medium">Source ID</th>
                    {selectedYear === "all" &&
                      inlineAuditYears.map((yr) => (
                        <th
                          key={yr}
                          className={`px-1.5 py-2.5 text-right font-medium tabular-nums ${
                            yr === "2026" ? "bg-amber-50/70 text-amber-800" : ""
                          }`}
                        >
                          {yr === "2026" ? "26至今" : yr.slice(2)}
                        </th>
                      ))}
                    <th className="px-2 py-2.5 text-right font-medium">
                      总量 ({effectiveYearLabel})
                    </th>
                    <th className="px-2 py-2.5 text-right font-medium">DL (渗透率)</th>
                    <th className="px-2 py-2.5 text-right font-medium">EEG</th>
                    <th className="py-2.5 pl-2 pr-4 text-right font-medium">情绪</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filteredVenues.map((v) => {
                    const c = getVenueCounts(v);
                    const dlPct = c.tot > 0 ? (c.dl / c.tot) * 100 : 0;
                    return (
                      <tr key={v.dblpKey} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pl-4 pr-2">
                          <div className="font-semibold text-slate-900">{v.abbr}</div>
                          <div className="max-w-[200px] truncate text-[11px] text-slate-500" title={v.full}>
                            {v.full}
                          </div>
                          {v.note && (
                            <div className="mt-0.5 text-[10px] text-amber-700">{v.note}</div>
                          )}
                        </td>
                        <td className="px-2 py-2.5 whitespace-nowrap">
                          <div className="text-slate-800">{v.domainShort}</div>
                          <div className="text-[11px] text-slate-400">
                            {v.type === "journal" ? "期刊" : "会议"}
                          </div>
                        </td>
                        <td className="px-2 py-2.5 font-mono text-[11px] text-slate-600">
                          {v.sourceIds.length > 0 ? v.sourceIds.join(", ") : "未匹配"}
                        </td>
                        {selectedYear === "all" &&
                          inlineAuditYears.map((yr) => (
                            <td
                              key={yr}
                              className={`px-1.5 py-2.5 text-right text-[11px] text-slate-600 ${
                                yr === "2026" ? "bg-amber-50/40 font-medium text-amber-900" : ""
                              }`}
                            >
                              {formatInt(v.byYear[yr] ?? 0)}
                            </td>
                          ))}
                        <td className="px-2 py-2.5 text-right font-semibold text-slate-900">
                          {formatInt(c.tot)}
                        </td>
                        <td className="px-2 py-2.5 text-right text-indigo-700">
                          {formatInt(c.dl)}{" "}
                          <span className="text-[11px] text-slate-400">({formatPct(dlPct)})</span>
                        </td>
                        <td className="px-2 py-2.5 text-right font-medium text-teal-700">
                          {formatInt(c.eeg)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right font-medium text-rose-700">
                          {formatInt(c.emo)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
