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
      <div className="space-y-4 text-[13px] leading-relaxed text-slate-700">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-900">
            {isEn ? "1. Active Baseline Pool" : "1. 当前底座口径"}
          </div>
          <p>
            <strong>{isEn ? "Pool:" : "底座池："}</strong>{" "}
            {isEn
              ? `${localizedPool.name} (${localizedPool.edition})`
              : `${localizedPool.name}（${localizedPool.edition}）`}
          </p>
          <p className="text-slate-600">
            {localizedPool.kind === "venue_curated"
              ? isEn
                ? `Curated flagship conference/journal list (deduplicated by canonical OpenAlex Source IDs, ${localizedPool.uniqueSourceIds.length} unique IDs total to prevent double-counting shared volumes such as PACMPL).`
                : `精选顶会/顶刊列表（按 OpenAlex 规范 Source ID 全局去重，共 ${localizedPool.uniqueSourceIds.length} 个独立 Source ID，彻底规避如 PACMPL 等共享卷册翻倍计数）。`
              : `OpenAlex ${isEn ? "official Level-1 discipline corpus" : "官方一级学科全库域"} (primary_topic.field.id:${localizedPool.fieldIds.join("|")}, has_doi:true).`}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-900">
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
          <div className="text-xs font-semibold text-slate-900">
            {isEn ? "3. Core Statistical Metrics" : "3. 核心统计口径"}
          </div>
          <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
            <li>
              <strong>{isEn ? "Pool Share (%):" : "池内份额（Share %）："}</strong>
              {isEn
                ? "Annual topic hits divided by total publication output of the selected baseline pool in that year, neutralizing overall venue growth inflation."
                : "每年命中篇数除以所选底座池同年度总发文分母，消除整体扩招通胀。"}
            </li>
            <li>
              <strong>{isEn ? "Quadrant Momentum (log2):" : "四象限动量（Momentum log2）："}</strong>
              {isEn
                ? "Full-year ratio between recent and prior 2-year windows: "
                : "严格采用完整自然年对比 "}
              <code className="rounded bg-slate-100 px-1">
                log2((Share_2024_2025 + ε) / (Share_2022_2023 + ε))
              </code>
              {isEn ? "." : "。"}
            </li>
            <li>
              <strong>{isEn ? "arXiv Lead-Lag Ratio (PSR):" : "arXiv 前哨剪刀差（PSR）："}</strong>
              {isEn ? "Tracks all works ever hosted on arXiv via " : "采用 "}
              <code className="rounded bg-slate-100 px-1">locations.source.id:S4306400194</code>
              {isEn
                ? " (including papers later accepted into peer-reviewed venues)."
                : " 追踪全部曾发布于 arXiv 的文献（含后续正式见刊版本）。"}
            </li>
            <li>
              <strong>{isEn ? "Partial-Year Guard:" : "未完结年份保护："}</strong>
              {isEn
                ? `Current calendar year (${report.partialYear}*) is marked YTD only and excluded from CAGR and YoY growth rankings.`
                : `当前自然年（${report.partialYear}）仅做在途观测，不参与 CAGR 与完整年同比排名。`}
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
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
