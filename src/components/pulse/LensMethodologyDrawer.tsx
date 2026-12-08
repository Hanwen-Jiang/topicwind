import "@/deferred-ui.css";
import React from "react";
import { BookOpen, Clock, Layers, Radar, ShieldCheck, X } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { localizePool } from "../../i18n/catalog";
import "../../i18n/poolDetailEnMap";
import type { UniversalLensReport } from "../../types/lens";
import { PREPRINT_SERVERS } from "../../shared/realmsPreprints";

interface LensMethodologyDrawerProps {
  open: boolean;
  onClose: () => void;
  report: UniversalLensReport | null;
}

export const LensMethodologyDrawer: React.FC<LensMethodologyDrawerProps> = ({
  open,
  onClose,
  report,
}) => {
  const { lang, isEn } = useI18n();
  if (!open || !report) return null;

  const localizedPool = localizePool(report.poolMeta, lang);
  const ppId = report.preprintLeadLag?.preprintServer ?? "arxiv";
  const ppSpec = PREPRINT_SERVERS[ppId] || PREPRINT_SERVERS.arxiv;
  const hl = report.impactSummary?.halfLifeMeta;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-neutral-950/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-neutral-200 pb-4 dark:border-neutral-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {isEn ? "Methodology & Data Contract" : "白盒统计口径与计算方法"}
              </span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-neutral-950 dark:text-neutral-50">
              {isEn
                ? "TopicWind · Multi-Realm Scientometric Engine"
                : "TopicWind · 全学科统计引擎说明"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? "Close methodology drawer" : "关闭统计口径抽屉"}
            className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-900 dark:hover:text-neutral-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
          {/* 1. Normalized Pool Penetration */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 font-semibold text-neutral-950 dark:text-neutral-50">
              <Layers className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>
                {isEn
                  ? "1. Normalized Share vs. Raw Counts (26 Benchmark Pools)"
                  : "1. 渗透率归一 vs. 绝对篇数（26 个去重刊会底座）"}
              </span>
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              {isEn
                ? `In ${localizedPool.shortName}, raw publication volume fluctuates due to annual conference expansion, new journal issues, or unclosed 2026* YTD ingestion. TopicWind divides topic hits by exact annual or monthly baseline totals per venue pool (`
                : `在「${localizedPool.shortName}」底座中，绝对发表量常受刊会扩招与 2026* 在途录入进度干扰。TopicWind 使用年度与月度精准分母归一化渗透率 (`}
              <code className="rounded bg-neutral-100 px-1 py-0.5 text-[11px] dark:bg-neutral-900">
                Share_t = Hits_t / PoolTotal_t
              </code>
              {isEn ? ")." : ")。"}
            </p>
          </section>

          {/* 2. Multi-Preprint Lead-Lag Routing */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 font-semibold text-neutral-950 dark:text-neutral-50">
              <Radar className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span>
                {isEn
                  ? `2. Multi-Preprint Lead-Lag Router (Active: ${ppSpec.label})`
                  : `2. 多预印本前哨时滞路由（当前路由：${ppSpec.labelZh}）`}
              </span>
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              {isEn
                ? "Peer-reviewed publication lags fast-moving research across every discipline, not only CS. TopicWind automatically routes the preprint comparison channel by realm & venue pool across 6 major repositories:"
                : "预印本先行效应存在于全部学科底座。系统依据刊会底座或手动覆写，自动路由六大预印本仓库计算前置剪刀差："}
            </p>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 text-[11px] dark:border-neutral-800 dark:bg-neutral-900">
              <div><strong className="text-neutral-900 dark:text-neutral-100">arXiv</strong> · Math / CS / Phys / Eng</div>
              <div><strong className="text-neutral-900 dark:text-neutral-100">bioRxiv</strong> · Life / Agri / Bio</div>
              <div><strong className="text-neutral-900 dark:text-neutral-100">medRxiv</strong> · Clinical Med / Health</div>
              <div><strong className="text-neutral-900 dark:text-neutral-100">ChemRxiv</strong> · Chem / Catalysis / Mat</div>
              <div><strong className="text-neutral-900 dark:text-neutral-100">SSRN</strong> · Econ / Law / Humanities</div>
              <div><strong className="text-neutral-900 dark:text-neutral-100">PsyArXiv</strong> · Psych / Cognitive Sci</div>
            </div>
            {report.preprintLeadLag?.enabled && (
              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2 text-[11px] font-mono-num text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/70 dark:text-neutral-300">
                {ppSpec.label} Source Filter:{" "}
                <code>
                  {ppSpec.sourceId
                    ? `locations.source.id:${ppSpec.sourceId}`
                    : `locations.source.issn:${ppSpec.issn || "dynamic"}`}
                </code>
              </div>
            )}
          </section>

          {/* 3. Half-Life Calibration & 8-Realm Classifier */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 font-semibold text-neutral-950 dark:text-neutral-50">
              <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>
                {isEn
                  ? "3. Discipline Half-Life Calibration & 8-Realm Taxonomy"
                  : "3. 学科引用半衰期校准 (γ_d) 与八大均衡总域"}
              </span>
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              {isEn
                ? "Standard 2-Year Impact Factor (2Y-IF) systematically undervalues slow-citation disciplines such as Pure Mathematics (H = 11.0y), Humanities (13.5y), Economics/Law (8.8y), and Core Engineering (6.8y) compared to CS/AI (3.2y). TopicWind calibrates venue & citation scores using:"
                : "传统 2 年影响因子 (2Y-IF) 窗口严重偏向计算机与医学等快速迭代学科，系统性低估纯粹数学 (半衰期 11.0 年)、人文历史 (13.5 年)、经管法政 (8.8 年) 与传统工科 (6.8 年)。本引擎引入半衰期修正系数进行跨界对标："}
            </p>
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono-num text-[11.5px] text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
              <div>γ_d = sqrt( max(1, H_d / 3.2y) ) ∈ [1.00×, 2.05×]</div>
              <div>w(age) = exp( -(ln 2 / H_d) · age )</div>
              {hl && (
                <div className="mt-1 text-teal-700 dark:text-teal-300">
                  {isEn
                    ? `Active Track Profile: H_d = ${hl.citedHalfLifeYears.toFixed(1)}y · γ_d = ${hl.calibrationMultiplier.toFixed(2)}×`
                    : `当前赛道半衰期参数：H_d = ${hl.citedHalfLifeYears.toFixed(1)} 年 · γ_d = ${hl.calibrationMultiplier.toFixed(2)}×`}
                </div>
              )}
            </div>
          </section>

          {/* 4. White-box Audit */}
          <section className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-800 dark:bg-neutral-900">
            <h3 className="flex items-center gap-2 text-xs font-semibold text-neutral-950 dark:text-neutral-50">
              <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>
                {isEn
                  ? "4. Auditable OpenAlex Query Inspection & Exclusion Rules"
                  : "4. 白盒 OpenAlex 检索式与消歧隔离规则"}
              </span>
            </h3>
            <p className="text-[11.5px] text-neutral-600 dark:text-neutral-400">
              {isEn
                ? "Every chart in TopicWind compiles verbatim OpenAlex API filters. Short polysemous acronyms (e.g. Transformer / Agent / Flow) are disambiguated inside venue pools or via explicit negative exclusions, and 2026* YTD/MTD unclosed data is clearly labeled with *"
                : "所有图表均由 OpenAlex 实时/静态可回放检索式生成，并通过刊会白名单或负向排除词消除多义词噪声；未完全收盘的 2026* 年度及最新月度数据均强制保留星号 * 警示标记。"}
            </p>
            <div className="break-all rounded border border-neutral-200 bg-white px-2.5 py-2 font-mono text-[10.5px] text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
              {report.audit?.compiledOpenAlexFilter || "title_and_abstract.search:..."}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
