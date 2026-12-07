import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { Dialog } from "@/components/ui/dialog";
import { useI18n } from "../../i18n/context";
import { localizePool } from "../../i18n/catalog";
import type { UniversalLensReport } from "../../types/lens";

interface LensMethodologyDrawerProps {
  open: boolean;
  onClose: () => void;
  report: UniversalLensReport | null;
}

export function LensMethodologyDrawer({
  open,
  onClose,
  report,
}: LensMethodologyDrawerProps) {
  const { lang, isEn } = useI18n();
  if (!report) return null;

  const localizedPool = localizePool(report.poolMeta, lang);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      size="lg"
      title={isEn ? "TopicWind · Methodology & White-Box Definitions" : "TopicWind 知风 · 方法学与白盒口径说明"}
      description={
        isEn
          ? "Reproducible OpenAlex query filters, deflated share formulas, and metadata audit"
          : "公开可复现的 OpenAlex 检索条件、去通胀计算公式与数据元信息"
      }
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {isEn ? "Close" : "关闭"}
        </Button>
      }
    >
      <div className="space-y-4 text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            {isEn ? "1. Active Baseline Pool" : "1. 当前底座口径"}
          </div>
          <p>
            <strong>{isEn ? "Pool:" : "底座池："}</strong>{" "}
            {isEn
              ? `${localizedPool.name} (${localizedPool.edition})`
              : `${localizedPool.name}（${localizedPool.edition}）`}
          </p>
          <p className="text-neutral-600 dark:text-neutral-400">
            {localizedPool.kind === "venue_curated"
              ? isEn
                ? `Curated flagship conference/journal list (deduplicated by canonical OpenAlex Source IDs, ${localizedPool.uniqueSourceIds.length} unique IDs total to prevent double-counting shared volumes such as PACMPL).`
                : `精选顶会/顶刊列表（按 OpenAlex 规范 Source ID 全局去重，共 ${localizedPool.uniqueSourceIds.length} 个独立 Source ID，彻底规避如 PACMPL 等共享卷册翻倍计数）。`
              : `OpenAlex ${isEn ? "official Level-1 discipline corpus" : "官方一级学科全库域"} (primary_topic.field.id:${localizedPool.fieldIds.join("|")}, has_doi:true).`}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            {isEn ? "2. Compiled OpenAlex Filter Expression" : "2. 编译后的 OpenAlex 过滤表达式"}
          </div>
          <CodeBlock
            filename="openalex-filter.txt"
            wrap
            copyLabel={isEn ? "Copy query" : "复制检索式"}
            copiedLabel={isEn ? "Copied" : "已复制"}
            code={report.audit.compiledOpenAlexFilter}
          />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            {isEn ? "3. Core Statistical Metrics" : "3. 核心统计口径"}
          </div>
          <ul className="list-disc space-y-1 pl-4 text-xs text-neutral-600 dark:text-neutral-400">
            <li>
              <strong>{isEn ? "Pool Share (%):" : "池内份额（Share %）："}</strong>
              {isEn
                ? "Annual topic hits divided by total publication output of the selected baseline pool in that year, neutralizing overall venue growth inflation."
                : "每年命中篇数除以所选底座池同年度总发文分母，消除整体扩招通胀。"}
            </li>
            <li>
              <strong>{isEn ? "Quadrant Momentum (log2):" : "四象限动量（Momentum log2）："}</strong>
              {isEn
                ? "Compares recent half (including " + report.partialYear + "*) vs. prior half normalized by pool output: "
                : "采用所选统计窗前半程与后半程（含 " + report.partialYear + "* 在途年）按底座总盘归一化后的占比对比 "}
              <code className="rounded bg-neutral-100 px-1 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
                log2((Share_recent + ε) / (Share_prior + ε))
              </code>
              {isEn ? "." : "。"}
            </li>
            <li>
              <strong>{isEn ? "arXiv Lead-Lag Ratio (PSR):" : "arXiv 前哨剪刀差（PSR）："}</strong>
              {isEn ? "Tracks all works ever hosted on arXiv via " : "采用 "}
              <code className="rounded bg-neutral-100 px-1 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">locations.source.id:S4306400194</code>
              {isEn
                ? " (including papers later accepted into peer-reviewed venues)."
                : " 追踪全部曾发布于 arXiv 的文献（含后续正式见刊版本）。"}
            </li>
            <li>
              <strong>{isEn ? "Unclosed Period Marker (*):" : "未完全收盘标识（*）："}</strong>
              {isEn
                ? `Current calendar year (${report.partialYear}*) and current month (MTD) are marked with * to denote ongoing indexing and ARE fully included across trajectories, shares, CAGR, YoY/period growth, and rankings.`
                : `当前自然年（${report.partialYear}*）及当月数据以星号 * 标示「未完全收盘 / 在途累计」，并完整计入主曲线、份额、复合增速、同比与全站榜单。`}
            </li>
            <li>
              <strong>
                {isEn
                  ? "Multi-Granularity & Unlimited Lookback:"
                  : "多颗粒度切分与历史无限追溯："}
              </strong>
              {isEn
                ? "Defaults to the last 5 years (2022–2026*, Annual 1Y). Supports Monthly (1M via OpenAlex publication_date_precision:day|month calibrated to exact annual totals), Annual (1Y), x-Year bucket aggregation (2Y/3Y/5Y/10Y/custom xY), and unlimited backward historical lookback with dynamic OpenAlex pool denominators."
                : "默认框选近五年（2022–2026*，按年 1Y）；支持切换按月（1M，基于 OpenAlex 日/月级精度分布并对齐完整年总量校准）、按年（1Y）与任意 x 年（2/3/5/10/自定义 x 年）分组，同时支持向历史任意起始年份/月份无限追溯并动态拉取对应年代底座分母。"}
            </li>
          </ul>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            {isEn
              ? "4. Scientometric Impact Weighting & 7-Domain Classifier"
              : "4. 论文影响力白盒加权公式与七大学科分类器"}
          </div>
          <ul className="list-disc space-y-1 pl-4 text-xs text-neutral-600 dark:text-neutral-400">
            <li>
              <strong>{isEn ? "Paper & Track Impact Weighting:" : "论文与赛道多维加权："}</strong>
              {isEn
                ? "Normalizes OpenAlex Venue 2-Year Impact Factor (2yr_mean_citedness), venue h-index, age-adjusted citation rate (cites/yr), field-normalized FWCI / Top 10% rate, and recent momentum into a 0–100 score (multiplier 1.0x–15.0x) across 4 presets (Balanced 0.35/0.25/0.25/0.15, Venue 2Y-IF, Citations & FWCI, and Momentum Surge)."
                : "将 OpenAlex 期刊/顶会两年影响因子 (2Y-IF)、h-index、发表年限归一化年均引用率 (cites/yr)、学科归一化 FWCI / Top 10% 占比与近年动能压缩至 0–100 分（单篇权重 1.0x–15.0x），支持均衡、IF优先、高引FWCI、爆发增速四套方案即时重算。"}
            </li>
            <li>
              <strong>{isEn ? "7-Domain Academic Classifier:" : "七大学科智能分类器："}</strong>
              {isEn
                ? "Fuses OpenAlex primary_topic taxonomy, venue tier priors, and bilingual keyword lexicons to classify any query or paper into 7 domains (AI/ML, Systems/Security, Robotics/Eng, Life/Bio, Clinical Med/Neuro, Physics/Chem/Energy, Econ/Social) with interdisciplinary confidence scores."
                : "综合 OpenAlex 学科树、刊会先验与中英双语特征词库，将任意课题或单篇论文自动划归七大学科并给出跨学科置信分布与推荐底座。"}
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-3 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          <Badge tone="neutral">
            {report.mode === "static_pack"
              ? isEn
                ? "Pre-aggregated Pack"
                : "周级预聚合包"
              : isEn
                ? "Edge Live Query"
                : "边缘实时聚合"}
          </Badge>
          <Badge tone="info">{report.cacheStatus || "STATIC"}</Badge>
          <span>
            {isEn ? "Generated:" : "生成时间："} {report.generatedAt}
          </span>
        </div>
      </div>
    </Dialog>
  );
}
