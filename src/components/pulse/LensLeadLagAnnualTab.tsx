import { useMemo } from "react";
import { Activity, AlertCircle, Radar, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataColumn, type DataRow } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { KpiChart } from "@/components/ui/kpi-chart";
import { StatCard } from "@/components/ui/stat-card";
import { ALL_YEARS, WINDOW_YEARS } from "../../shared/analytics";
import type { UniversalLensReport, WindowKey } from "../../types/lens";
import { formatCompact, formatSignedPp } from "../../utils/format";

interface LensLeadLagAnnualTabProps {
  report: UniversalLensReport;
  windowKey: WindowKey;
  onEnableArxivAndRun: () => void;
}

export function LensLeadLagAnnualTab({
  report,
  windowKey,
  onEnableArxivAndRun,
}: LensLeadLagAnnualTabProps) {
  const ll = report.preprintLeadLag;
  const mainLayer = report.funnel[1] || report.funnel[0];
  const overlayLayer = report.funnel[2];
  const years = WINDOW_YEARS[windowKey];
  const shortYears = years.map((y) => (y === report.partialYear ? `${y}*` : y));

  const columns: DataColumn[] = useMemo(() => {
    const cols: DataColumn[] = [
      { key: "yearLabel", label: "年份", type: "title", width: "150px" },
      { key: "poolCnt", label: "底座池总盘", type: "number", width: "120px" },
      { key: "mainCnt", label: "目标方向命中", type: "number", width: "130px" },
      {
        key: "sharePct",
        label: "占底座份额",
        type: "number",
        width: "120px",
        format: (v) => `${v.toFixed(3)}%`,
      },
      { key: "deltaLabel", label: "份额同比", type: "tag", width: "120px" },
    ];
    if (overlayLayer) {
      cols.push({ key: "overlayCnt", label: "叠加方法交叉", type: "number", width: "130px" });
    }
    if (ll.enabled) {
      cols.push({ key: "arxivCnt", label: "arXiv 同步发文", type: "number", width: "130px" });
    }
    return cols;
  }, [overlayLayer, ll.enabled]);

  const rows: DataRow[] = useMemo(
    () =>
      ALL_YEARS.map((y, idx) => {
        const prevY = idx > 0 ? ALL_YEARS[idx - 1] : null;
        const share = mainLayer.byYearSharePct[y] || 0;
        const prevShare = prevY ? mainLayer.byYearSharePct[prevY] || 0 : null;
        const deltaPp = prevShare !== null ? share - prevShare : null;
        const isPartial = y === report.partialYear;

        const r: DataRow = {
          id: y,
          yearLabel: isPartial ? `${y} 至今（在途）` : `${y} 年`,
          poolCnt: report.funnel[0].byYearCount[y] || 0,
          mainCnt: mainLayer.byYearCount[y] || 0,
          sharePct: share,
          deltaLabel: deltaPp === null ? "基准年" : formatSignedPp(deltaPp, 3),
        };
        if (overlayLayer) {
          r.overlayCnt = overlayLayer.byYearCount[y] || 0;
        }
        if (ll.enabled) {
          r.arxivCnt = ll.arxivByYearCount[y] || 0;
        }
        return r;
      }),
    [ALL_YEARS, mainLayer, overlayLayer, ll, report.funnel, report.partialYear]
  );

  return (
    <div className="space-y-6">
      {ll.enabled ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              icon={<Radar className="h-4 w-4 text-rose-600" />}
              label="前哨剪刀差指数 (PSR)"
              value={ll.preprintSurgeRatio !== null ? `${ll.preprintSurgeRatio}x` : "—"}
              footer={
                ll.leadSignal === "strong_lead"
                  ? "预印本强势领先正刊（早鸟风口）"
                  : ll.leadSignal === "venue_dominant"
                    ? "正刊集中消化期"
                    : "预印本与正刊节奏同步"
              }
            />
            <StatCard
              icon={<TrendingUp className="h-4 w-4 text-indigo-600" />}
              label={`arXiv 同步命中 (${windowKey})`}
              value={ll.arxivTotalByWindow[windowKey]}
              format={(n) => formatCompact(n)}
              change={ll.arxivLatestFullGrowthPct ?? undefined}
              changeLabel="24→25 同比"
              footer="采用 locations.source.id 全量追踪"
            />
            <StatCard
              icon={<Activity className="h-4 w-4 text-teal-600" />}
              label={`${report.poolMeta.shortName} 25年同比`}
              value={
                ll.venueLatestFullGrowthPct !== null
                  ? `${ll.venueLatestFullGrowthPct > 0 ? "+" : ""}${ll.venueLatestFullGrowthPct}%`
                  : "—"
              }
              footer={
                <span className="inline-flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 text-slate-400" />
                  PSR &gt; 1.25 提示大量论文尚在审稿池
                </span>
              }
            />
          </div>

          <KpiChart
            title="arXiv 预印本 vs 正式刊会底座（Base-100 时滞对比）"
            value={ll.preprintSurgeRatio !== null ? `PSR ${ll.preprintSurgeRatio}x` : "同步演进"}
            delta={ll.arxivLatestFullGrowthPct ?? undefined}
            labels={shortYears}
            series={[
              {
                label: "arXiv 预印本 (Base-100)",
                color: "#e11d48",
                values: years.map((y) => ll.arxivByYearBase100ByWindow[windowKey]?.[y] ?? 0),
              },
              {
                label: `${report.poolMeta.shortName} (Base-100)`,
                color: "#0d9488",
                values: years.map((y) => ll.venueByYearBase100ByWindow[windowKey]?.[y] ?? 0),
              },
            ]}
            format={(n) => `${Math.round(n)}`}
            footer="红色预印本曲线若显著上穿青色正刊曲线，表明 6–12 个月后顶会录用将迎来集中放量"
          />
        </>
      ) : (
        <EmptyState
          icon={<Radar className="h-5 w-5" />}
          title="尚未叠加 arXiv 预印本前哨对比"
          text="由于顶会审稿存在 6–12 个月滞后，叠加 arXiv 曲线可提前识别早鸟风口。"
          action={
            <Button variant="primary" size="md" onClick={onEnableArxivAndRun}>
              立即开启 arXiv 实时对比
            </Button>
          }
        />
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            2021–2026 逐年全口径明细（支持单元格选区复制进 Excel / 组会文档）
          </span>
          <Badge tone="neutral">支持方向键选区与排序</Badge>
        </div>
        <DataTable
          title="逐年文献计量明细"
          icon={<Activity className="h-4 w-4 text-teal-600" />}
          columns={columns}
          rows={rows}
          editable={false}
        />
      </div>
    </div>
  );
}
