import { Cpu, Database, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CompactBreakdown } from "@/components/ui/compact-breakdown";
import { EmptyState } from "@/components/ui/empty-state";
import type { UniversalLensReport } from "../../types/lens";

interface LensMethodBenchmarkTabProps {
  report: UniversalLensReport;
  onApplyOverlayMethod: (methodId: string) => void;
}

export function LensMethodBenchmarkTab({
  report,
  onApplyOverlayMethod,
}: LensMethodBenchmarkTabProps) {
  const methods = report.methodPenetration;
  const benchmarks = report.extractedBenchmarks;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {methods.length === 0 ? (
            <EmptyState
              icon={<Cpu className="h-5 w-5" />}
              title="样本摘要内未匹配预设方法词"
              text="可在顶部「交叉与纠偏」中选择自定义第二交叉词做任意方法叠加分析。"
            />
          ) : (
            <>
              <CompactBreakdown
                title={`跨学科方法范式共现（采样 ${report.audit.sampledDocsCount} 篇代表作）`}
                items={methods.slice(0, 7).map((m) => ({
                  id: m.key,
                  label: m.label,
                  value: m.count,
                }))}
                format={(n) => `${Math.round(n)} 篇`}
                totalLabel="方法共现总人次"
              />

              <Card>
                <CardHeader
                  icon={<Sparkles className="h-4 w-4 text-indigo-600" />}
                  title="一键叠加方法重算精确漏斗"
                  description="下方基于高引样本共现排序；点击任意方法立即向 OpenAlex 发起全周期精确计数"
                />
                <CardContent>
                  <div className="divide-y divide-slate-100">
                    {methods.slice(0, 8).map((m) => (
                      <div
                        key={m.key}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">{m.label}</span>
                          <Badge tone="neutral" count={m.count} />
                          <span className="tabular-nums text-slate-400">
                            ({m.shareOfHitsPct}%)
                          </span>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onApplyOverlayMethod(m.key)}
                        >
                          叠加重算
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          {benchmarks.length === 0 ? (
            <EmptyState
              icon={<Database className="h-5 w-5" />}
              title="未抽取出高频公开 Benchmark"
              text="当前采样摘要内未出现预设数据集/基准缩写，可在「白盒审计与文献」查看代表作原文。"
            />
          ) : (
            <>
              <CompactBreakdown
                title="高频评测基准与数据集雷达"
                items={benchmarks.slice(0, 7).map((b) => ({
                  id: b.key,
                  label: b.label,
                  value: b.count,
                }))}
                format={(n) => `${Math.round(n)} 篇`}
                totalLabel="基准提及总频次"
              />

              <Card>
                <CardHeader
                  icon={<Database className="h-4 w-4 text-teal-600" />}
                  title="代表作例证摘要"
                  description="各基准在代表作标题或摘要中的首次命中来源"
                />
                <CardContent>
                  <div className="divide-y divide-slate-100">
                    {benchmarks.map((b) => (
                      <div key={b.key} className="py-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">{b.label}</span>
                          <span className="font-mono tabular-nums text-teal-700">
                            {b.count} 篇 ({b.shareOfHitsPct}%)
                          </span>
                        </div>
                        {b.sampleTitles?.[0] && (
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                            {b.sampleTitles[0]}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
