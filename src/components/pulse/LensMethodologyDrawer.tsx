import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { Dialog } from "@/components/ui/dialog";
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
  if (!report) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      size="lg"
      title="TopicWind 知风 · 方法学与白盒口径说明"
      description="公开可复现的 OpenAlex 检索条件、去通胀计算公式与数据元信息"
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          关闭
        </Button>
      }
    >
      <div className="space-y-4 text-[13px] leading-relaxed text-slate-700">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-900">1. 当前底座口径</div>
          <p>
            <strong>底座池：</strong>
            {report.poolMeta.name}（{report.poolMeta.edition}）
          </p>
          <p className="text-slate-600">
            {report.poolMeta.kind === "venue_curated"
              ? `精选顶会/顶刊列表（按 OpenAlex 规范 Source ID 全局去重，共 ${report.poolMeta.uniqueSourceIds.length} 个独立 Source ID，彻底规避如 PACMPL 等共享卷册翻倍计数）。`
              : `OpenAlex 官方一级学科全库域（primary_topic.field.id:${report.poolMeta.fieldIds.join("|")}, has_doi:true）。`}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-900">2. 编译后的 OpenAlex 过滤表达式</div>
          <CodeBlock
            filename="openalex-filter.txt"
            wrap
            code={report.audit.compiledOpenAlexFilter}
          />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-900">3. 核心统计口径</div>
          <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
            <li>
              <strong>池内份额（Share %）：</strong>每年命中篇数除以所选底座池同年度总发文分母，消除整体扩招通胀。
            </li>
            <li>
              <strong>四象限动量（Momentum log2）：</strong>
              严格采用完整自然年对比 <code className="rounded bg-slate-100 px-1">log2((Share_2024_2025 + ε) / (Share_2022_2023 + ε))</code>。
            </li>
            <li>
              <strong>arXiv 前哨剪刀差（PSR）：</strong>
              采用 <code className="rounded bg-slate-100 px-1">locations.source.id:S4306400194</code> 追踪全部曾发布于 arXiv 的文献（含后续正式见刊版本）。
            </li>
            <li>
              <strong>未完结年份保护：</strong>
              当前自然年（{report.partialYear}）仅做在途观测，不参与 CAGR 与完整年同比排名。
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <Badge tone="neutral">
            {report.mode === "static_pack" ? "周级预聚合包" : "边缘实时聚合"}
          </Badge>
          <Badge tone="info">{report.cacheStatus || "STATIC"}</Badge>
          <span>生成时间：{report.generatedAt}</span>
        </div>
      </div>
    </Dialog>
  );
}
