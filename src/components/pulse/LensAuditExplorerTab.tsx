import { useMemo, useState } from "react";
import { AlertTriangle, Download, ExternalLink, Filter, Search, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { CompactBreakdown } from "@/components/ui/compact-breakdown";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { TextField } from "@/components/ui/text-field";
import type { RepresentativePaper, UniversalLensReport } from "../../types/lens";
import { formatInt } from "../../utils/format";
import { exportLensPapersCsv } from "../../utils/slideExport";

interface LensAuditExplorerTabProps {
  report: UniversalLensReport;
  onAddExclusionAndRun: (term: string) => void;
}

export function LensAuditExplorerTab({
  report,
  onAddExclusionAndRun,
}: LensAuditExplorerTabProps) {
  const [listMode, setListMode] = useState<"topCited" | "latest">("topCited");
  const [searchText, setSearchText] = useState("");
  const [onlyOverlay, setOnlyOverlay] = useState(false);

  const sourceList: RepresentativePaper[] =
    listMode === "topCited" ? report.topCitedPapers : report.latestPapers;

  const filteredPapers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return sourceList.filter((p) => {
      if (onlyOverlay && !p.isOverlayMatched) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.abstractSnippet.toLowerCase().includes(q) ||
        p.venueAbbr.toLowerCase().includes(q) ||
        p.primaryTopicName.toLowerCase().includes(q)
      );
    });
  }, [sourceList, searchText, onlyOverlay]);

  const { audit } = report;

  return (
    <div className="space-y-6">
      {/* White-Box Audit Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <CompactBreakdown
            title={`首要学科分布与纯度（主学科纯度 ${audit.primaryDomainPurityPct.toFixed(1)}%）`}
            items={audit.topPrimaryDomains.map((d) => ({
              id: d.name,
              label: d.name,
              value: d.count,
            }))}
            format={(n) => `${Math.round(n)} 篇`}
            totalLabel={`已抽样 ${audit.sampledDocsCount} 篇代表作`}
          />
        </div>

        <Card className="lg:col-span-6">
          <CardHeader
            icon={<AlertTriangle className="h-4 w-4 text-amber-600" />}
            title="白盒检索式与防假阳性一键纠偏"
            description="检验是否存在跨学科同名歧义，并支持一键添加排除词重算"
            action={
              <Badge tone={audit.primaryDomainPurityPct >= 70 ? "success" : "warning"} dot>
                {audit.primaryDomainPurityPct >= 70 ? "口径聚焦" : "建议核对排除词"}
              </Badge>
            }
          />
          <CardContent className="space-y-4">
            <CodeBlock
              filename="openalex-filter.txt"
              wrap
              code={audit.compiledOpenAlexFilter}
            />

            {audit.topMatchedTerms.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">词根命中:</span>
                {audit.topMatchedTerms.map((t) => (
                  <Badge key={t.term} tone="neutral">
                    {t.term} ({t.docCount})
                  </Badge>
                ))}
              </div>
            )}

            <div className="border-t border-slate-100 pt-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                {audit.suggestedExclusions.length > 0
                  ? "检测到潜在歧义词，点击一键排除并重算："
                  : "未检测到高风险跨学科歧义词（可在顶部展开「交叉与纠偏」手动加排除词）"}
              </div>
              <div className="flex flex-wrap gap-2">
                {audit.suggestedExclusions.map((ex) => (
                  <Button
                    key={ex.term}
                    variant="destructive"
                    size="sm"
                    icon={<Filter className="h-3 w-3" />}
                    onClick={() => onAddExclusionAndRun(ex.term)}
                    title={ex.reason}
                  >
                    排除 -{ex.term}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Representative Papers */}
      <Card>
        <CardHeader
          title="实证代表作与摘要检索"
          description="可直接检索标题、刊会或 OpenAlex 主题并导出 CSV"
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() =>
                exportLensPapersCsv(
                  filteredPapers,
                  `FieldPulse-${report.query.poolId}-${listMode}.csv`
                )
              }
            >
              导出 CSV
            </Button>
          }
        />
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              aria-label="代表作排序"
              variant="tray"
              size="md"
              value={listMode}
              onChange={setListMode}
              options={[
                { value: "topCited", label: "领域高引基石", count: report.topCitedPapers.length },
                { value: "latest", label: "2025–2026 前沿", count: report.latestPapers.length },
              ]}
            />

            <div className="flex flex-wrap items-center gap-3">
              <div className="w-60">
                <TextField
                  aria-label="筛选文献"
                  size="sm"
                  type="search"
                  prefix={<Search className="h-3.5 w-3.5 text-slate-400" />}
                  clearable
                  value={searchText}
                  onClear={() => setSearchText("")}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="筛选标题、刊会或主题..."
                />
              </div>

              {report.query.overlayMethodId && (
                <Switch
                  size="sm"
                  label="仅看交叉命中方法"
                  checked={onlyOverlay}
                  onChange={(e) => setOnlyOverlay(e.target.checked)}
                />
              )}
            </div>
          </div>

          {filteredPapers.length === 0 ? (
            <EmptyState
              bare
              title="无匹配文献"
              text="清空右侧筛选条件或关闭方法过滤后可查看全部代表作。"
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredPapers.map((p) => (
                <article key={p.id} className="py-4 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="neutral">
                          {p.venueAbbr} · {p.year}
                        </Badge>
                        <Badge tone="info">{p.primaryTopicName}</Badge>
                        {p.isOverlayMatched && <Badge tone="purple">交叉方法命中</Badge>}
                      </div>
                      <h4 className="text-[14px] font-semibold leading-snug text-slate-900">
                        {p.title}
                      </h4>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone="neutral" count={p.citations} max={99999} />
                      <span className="text-[11px] text-slate-400">被引</span>
                      <a
                        href={p.doiUrl || p.openAlexUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        原文 <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  {p.abstractSnippet && (
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                      {p.abstractSnippet}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
