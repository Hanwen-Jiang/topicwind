import { useState } from "react";
import { ArrowLeft, Calendar, Languages, RotateCcw } from "lucide-react";
import { useI18n } from "./i18n/context";
import rawDataset from "./data/ccfa_dataset.json";
import rawPapers from "./data/eeg_papers.json";
import type { CcfaDataset, EegPaper, TabKey, WindowKey } from "./types/ccfa";
import { Header } from "./components/Header";
import { OverviewTab } from "./components/OverviewTab";
import { AnnualBreakdownTab } from "./components/AnnualBreakdownTab";
import { DeepLearningTab } from "./components/DeepLearningTab";
import { EegTab } from "./components/EegTab";
import { EegDlTab } from "./components/EegDlTab";
import { EmotionTab } from "./components/EmotionTab";
import { TaxonomyAuditTab } from "./components/TaxonomyAuditTab";
import { ExplorerTab } from "./components/ExplorerTab";
import { MethodologyDrawer } from "./components/MethodologyDrawer";

const dataset = rawDataset as unknown as CcfaDataset;
const papers = rawPapers as unknown as EegPaper[];

interface LegacyCcfaAppProps {
  onBackToFieldPulse?: () => void;
}

export function LegacyCcfaApp({ onBackToFieldPulse }: LegacyCcfaAppProps) {
  const { isEn, toggleLang } = useI18n();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [windowKey, setWindowKey] = useState<WindowKey>("2022-2026");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  const handleChangeWindow = (next: WindowKey) => {
    setWindowKey(next);
    if (
      selectedYear !== "all" &&
      selectedYear !== "2026" &&
      !dataset.windows[next].years.includes(selectedYear)
    ) {
      setSelectedYear("all");
    }
  };

  const activeAnnual =
    selectedYear !== "all" ? dataset.byYear[selectedYear] : undefined;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {onBackToFieldPulse && (
        <div className="border-b border-indigo-200 bg-indigo-950 px-4 py-2 text-xs text-indigo-100">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              {isEn ? (
                <>
                  Viewing the <strong className="text-white">CCF-A × EEG Affective Computing R11 Archival Special Issue</strong> (Chinese Monograph · 6 orthogonal families, 17 surveys &amp; 447 curated papers)
                </>
              ) : (
                <>
                  当前处于 <strong className="text-white">CCF-A × EEG 情绪识别 R11 专题深度版</strong>（含 6 正交家族 17 篇综述审计与 447 篇精筛全库）
                </>
              )}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-300/40 bg-indigo-900/70 px-2.5 py-1 font-medium text-white transition hover:bg-indigo-800"
              >
                <Languages className="h-3.5 w-3.5" />
                <span>{isEn ? "中文" : "EN"}</span>
              </button>
              <button
                type="button"
                onClick={onBackToFieldPulse}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 font-semibold text-indigo-900 shadow-xs transition hover:bg-indigo-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {isEn ? "Back to TopicWind (topicwind.com)" : "返回 TopicWind · 知风 (topicwind.com)"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        windowKey={windowKey}
        onChangeWindow={handleChangeWindow}
        selectedYear={selectedYear}
        onSelectYear={setSelectedYear}
        onOpenMethodology={() => setMethodologyOpen(true)}
        resolvedVenuesCount={dataset.metadata.resolvedVenuesCount}
        totalVenuesInCatalog={dataset.metadata.totalVenuesInCatalog}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeAnnual && activeTab !== "yearly" && (
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
              activeAnnual.isPartial
                ? "border-amber-300 bg-amber-50/90 text-amber-950"
                : "border-indigo-200 bg-indigo-50/80 text-indigo-950"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0" />
              <span className="font-semibold">
                {activeAnnual.isPartial
                  ? "当前为「2026 至今（截至 2026 年 12 月）」单年深度分析"
                  : `当前为「${activeAnnual.year} 年」单年深度分析`}
              </span>
              <span className="text-slate-600">
                · {activeAnnual.prevYear ? `同比基准：较 ${activeAnnual.prevYear} 年` : "起始基准年"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedYear("all")}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 shadow-xs hover:bg-slate-50"
            >
              <RotateCcw className="h-3 w-3" />
              返回 5 年汇总
            </button>
          </div>
        )}

        {activeTab === "overview" && (
          <OverviewTab
            dataset={dataset}
            windowKey={windowKey}
            selectedYear={selectedYear}
            onSelectYear={setSelectedYear}
            onNavigateTab={setActiveTab}
          />
        )}
        {activeTab === "yearly" && (
          <AnnualBreakdownTab
            dataset={dataset}
            windowKey={windowKey}
            onSelectYear={setSelectedYear}
            onNavigateTab={setActiveTab}
          />
        )}
        {activeTab === "dl" && (
          <DeepLearningTab
            dataset={dataset}
            windowKey={windowKey}
            selectedYear={selectedYear}
          />
        )}
        {activeTab === "eeg" && (
          <EegTab
            dataset={dataset}
            windowKey={windowKey}
            selectedYear={selectedYear}
          />
        )}
        {activeTab === "eeg-dl" && (
          <EegDlTab
            dataset={dataset}
            windowKey={windowKey}
            selectedYear={selectedYear}
          />
        )}
        {activeTab === "emotion" && (
          <EmotionTab
            dataset={dataset}
            windowKey={windowKey}
            selectedYear={selectedYear}
          />
        )}
        {activeTab === "taxonomy" && (
          <TaxonomyAuditTab
            dataset={dataset}
            windowKey={windowKey}
            selectedYear={selectedYear}
          />
        )}
        {activeTab === "explorer" && (
          <ExplorerTab
            dataset={dataset}
            papers={papers}
            windowKey={windowKey}
            selectedYear={selectedYear}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white/80 py-4 text-center text-xs text-slate-500">
        CCF-A Pulse (R11 深度专题) · 文献元数据来源{" "}
        <a
          href="https://help.openalex.org/"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-slate-700 underline hover:text-indigo-600"
        >
          OpenAlex
        </a>{" "}
        · 刊会目录依据 CCF 2026 第七版 (CCFrank4dblp) · 快照生成于{" "}
        {dataset.metadata.generatedAt}
      </footer>

      <MethodologyDrawer
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        metadata={dataset.metadata}
      />
    </div>
  );
}

export default LegacyCcfaApp;
