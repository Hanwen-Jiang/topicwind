import { AlertTriangle, ArrowRight, Layers, Radar, Sparkles, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CompactBreakdown } from "@/components/ui/compact-breakdown";
import { KpiChart } from "@/components/ui/kpi-chart";
import { StatCard } from "@/components/ui/stat-card";
import { TrendChart } from "@/components/ui/trend-chart";
import { WINDOW_YEARS } from "../../shared/analytics";
import type { LensTabKey, UniversalLensReport, WindowKey } from "../../types/lens";
import { formatCompact, formatInt, formatPct, formatSignedPp } from "../../utils/format";

interface LensOverviewTabProps {
  report: UniversalLensReport;
  windowKey: WindowKey;
  onNavigateTab: (tab: LensTabKey) => void;
  onOpenLegacyCcfa: () => void;
}

export function LensOverviewTab({
  report,
  windowKey,
  onNavigateTab,
  onOpenLegacyCcfa,
}: LensOverviewTabProps) {
  const years = WINDOW_YEARS[windowKey];
  const shortYears = years.map((y) => (y === report.partialYear ? `${y}*` : y));
  const poolLayer = report.funnel[0];
  const mainLayer = report.funnel[1] || poolLayer;
  const overlayLayer = report.funnel[2];

  const poolSeriesVals = years.map((y) => poolLayer.byYearCount[y] || 0);
  const mainSeriesVals = years.map((y) => mainLayer.byYearCount[y] || 0);

  const base100Series = report.funnel.map((layer) => ({
    label: layer.label,
    color: layer.color,
    values: years.map((y) => layer.byYearBase100ByWindow[windowKey]?.[y] ?? 0),
  }));

  const breakdownItems =
    report.domainsBreakdown.length > 0
      ? report.domainsBreakdown
          .filter((d) => d.topicCount > 0)
          .slice(0, 7)
          .map((d) => ({ id: d.domainKey, label: d.short, value: d.topicCount }))
      : report.quadrantTopics.slice(0, 7).map((qt) => ({
          id: qt.topicId,
          label: qt.name,
          value: qt.count,
        }));

  return (
    <div className="space-y-6">
      {windowKey === "2022-2026" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>未完结年份保护：</strong>
              {report.partialYear} 年（标 *）在 OpenAlex 仍在持续收录，同比与复合增速（CAGR）严格基于完整自然年计算。
            </span>
          </div>
          <Badge tone="warning">在途监控</Badge>
        </div>
      )}

      {report.hasLegacyEegDeepDive && (
        <Card>
          <CardHeader
            icon={<Sparkles className="h-4 w-4 text-indigo-600" />}
            title="本赛道包含 R11 专题完整增强版"
            description="包含 447 篇精筛脑电全文分类、R11 正交 6 家族 17 篇权威综述审计与 95 刊会覆盖明细。"
            action={
              <Button
                variant="primary"
                size="sm"
                iconRight={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={onOpenLegacyCcfa}
              >
                打开 R11 深度专刊
              </Button>
            }
          />
        </Card>
      )}

      {/* 4 Rolling StatCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Layers className="h-4 w-4 text-slate-500" />}
          label={`底座总发文 (${windowKey})`}
          value={poolLayer.totalCountByWindow[windowKey]}
          format={(n) => formatCompact(n)}
          change={poolLayer.yoyLatestFullPct ?? undefined}
          changeLabel="25年同比"
          footer={`${report.poolMeta.shortName} · ${report.poolMeta.edition}`}
          chart={
            <TrendChart
              variant="sparkline"
              height={38}
              tooltip={false}
              labels={shortYears}
              series={[{ label: "底座发文", values: poolSeriesVals, color: "#64748b" }]}
            />
          }
        />

        <StatCard
          icon={<Target className="h-4 w-4 text-teal-600" />}
          label="目标方向命中"
          value={mainLayer.totalCountByWindow[windowKey]}
          format={(n) => formatCompact(n)}
          change={mainLayer.yoyLatestFullPct ?? undefined}
          changeLabel="25年同比"
          footer={`占底座 ${formatPct(mainLayer.shareOfPoolPctByWindow[windowKey], 2)} · 25份额 ${formatSignedPp(mainLayer.shareDeltaLatestPp, 3)}`}
          chart={
            <TrendChart
              variant="sparkline"
              height={38}
              tooltip={false}
              labels={shortYears}
              series={[{ label: "目标方向", values: mainSeriesVals, color: "#0d9488" }]}
            />
          }
        />

        {overlayLayer ? (
          <StatCard
            icon={<Sparkles className="h-4 w-4 text-indigo-600" />}
            label={overlayLayer.label}
            value={overlayLayer.totalCountByWindow[windowKey]}
            format={(n) => formatCompact(n)}
            change={overlayLayer.cagrFullYearsPctByWindow[windowKey] ?? undefined}
            changeLabel="完整年 CAGR"
            footer={`本方向渗透率 ${formatPct(overlayLayer.shareOfParentPctByWindow[windowKey])}`}
            chart={
              <TrendChart
                variant="sparkline"
                height={38}
                tooltip={false}
                labels={shortYears}
                series={[
                  {
                    label: overlayLayer.label,
                    values: years.map((y) => overlayLayer.byYearCount[y] || 0),
                    color: "#6366f1",
                  },
                ]}
              />
            }
          />
        ) : (
          <StatCard
            icon={<Target className="h-4 w-4 text-indigo-600" />}
            label="主学科聚焦纯度"
            value={Number(report.audit.primaryDomainPurityPct.toFixed(1))}
            format={(n) => `${n.toFixed(1)}%`}
            change={mainLayer.cagrFullYearsPctByWindow[windowKey] ?? undefined}
            changeLabel="完整年 CAGR"
            footer={`${report.audit.topPrimaryDomains[0]?.name || "跨学科"} · 采样 ${report.audit.sampledDocsCount} 篇`}
          />
        )}

        <StatCard
          icon={<Radar className="h-4 w-4 text-amber-600" />}
          label={report.preprintLeadLag.enabled ? "arXiv 前哨剪刀差" : "识别子方向聚类"}
          value={
            report.preprintLeadLag.enabled
              ? `${report.preprintLeadLag.preprintSurgeRatio ?? "—"}x`
              : `${report.quadrantTopics.length} 个`
          }
          change={
            report.preprintLeadLag.enabled
              ? report.preprintLeadLag.arxivLatestFullGrowthPct ?? undefined
              : undefined
          }
          changeLabel={report.preprintLeadLag.enabled ? "arXiv 25增速" : undefined}
          footer={
            report.preprintLeadLag.enabled
              ? `arXiv ${formatCompact(report.preprintLeadLag.arxivTotalByWindow[windowKey])} 篇`
              : "点击「四象限风向盘」探索细分方向"
          }
        />
      </div>

      {/* Charts Row: KpiChart Base-100 + Bar Volume */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <KpiChart
            title="去通胀相对增速对比（首年基期 = 100）"
            value={`CAGR ${mainLayer.cagrFullYearsPctByWindow[windowKey] !== null ? `${mainLayer.cagrFullYearsPctByWindow[windowKey]}%` : "—"}`}
            delta={mainLayer.yoyLatestFullPct ?? undefined}
            labels={shortYears}
            series={base100Series}
            format={(n) => `${Math.round(n)}`}
            footer="曲线高于底座灰线，说明该方向正在真实抢占顶会版面份额"
          />
        </div>

        <Card className="lg:col-span-6">
          <CardHeader
            title="逐年命中篇数与池内渗透率"
            description="柱状为绝对命中篇数；底部胶囊展示各年占底座总发文百分比"
          />
          <CardContent className="space-y-4">
            <TrendChart
              variant="bar"
              height={176}
              labels={shortYears}
              format={(n) => `${formatInt(n)} 篇`}
              series={[
                {
                  label: mainLayer.label,
                  values: mainSeriesVals,
                  color: "#0d9488",
                },
                ...(overlayLayer
                  ? [
                      {
                        label: overlayLayer.label,
                        values: years.map((y) => overlayLayer.byYearCount[y] || 0),
                        color: "#6366f1",
                      },
                    ]
                  : []),
              ]}
            />
            <div className="grid grid-cols-5 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
              {years.map((y) => (
                <div key={y} className="rounded-lg bg-slate-50 px-2 py-1.5">
                  <div className="text-[11px] font-medium text-slate-500">
                    {y === report.partialYear ? `${y}*` : y}
                  </div>
                  <div className="font-mono font-semibold tabular-nums text-teal-700">
                    {(mainLayer.byYearSharePct[y] || 0).toFixed(2)}%
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Funnel + CompactBreakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title={`多级交叉漏斗（${windowKey}）`}
            description="从底座全集逐层下钻到目标方向与交叉方法"
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigateTab("quadrant")}>
                看四象限
              </Button>
            }
          />
          <CardContent>
            <div className="space-y-3.5">
              {report.funnel.map((layer, idx) => {
                const cnt = layer.totalCountByWindow[windowKey];
                const widthPct =
                  idx === 0
                    ? 100
                    : Math.max(10, Math.min(100, Math.log10(Math.max(10, cnt)) * 18));
                return (
                  <div key={layer.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        L{idx + 1} · {layer.label}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {formatInt(cnt)} 篇
                      </span>
                    </div>
                    <div className="h-7 w-full overflow-hidden rounded-lg bg-slate-100">
                      <div
                        className="flex h-full items-center px-2.5 text-[11px] font-medium text-white transition-all"
                        style={{ width: `${widthPct}%`, backgroundColor: layer.color }}
                      >
                        {idx === 0
                          ? "100% 底座全集"
                          : `占比 ${formatPct(layer.shareOfPoolPctByWindow[windowKey], 2)} · 较上层 ${formatPct(layer.shareOfParentPctByWindow[windowKey])}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-6">
          <CompactBreakdown
            title={
              report.domainsBreakdown.length > 0
                ? "CCF 官方子领域交叉分布（Top 7）"
                : "主要聚簇子方向体量拆分（Top 7）"
            }
            items={breakdownItems}
            format={(n) => `${formatInt(n)} 篇`}
            totalLabel="Top 7 合计命中"
          />
        </div>
      </div>
    </div>
  );
}
