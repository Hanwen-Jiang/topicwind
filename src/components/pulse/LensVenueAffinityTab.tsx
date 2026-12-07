import { useMemo, useState } from "react";
import { Award } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable, type DataColumn, type DataRow, type TagTone } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TrendChart } from "@/components/ui/trend-chart";
import type { UniversalLensReport } from "../../types/lens";
import { formatInt, formatSignedPp } from "../../utils/format";

interface LensVenueAffinityTabProps {
  report: UniversalLensReport;
}

export function LensVenueAffinityTab({ report }: LensVenueAffinityTabProps) {
  const [sortBy, setSortBy] = useState<"affinity" | "volume">("affinity");

  const sorted = useMemo(
    () =>
      [...report.venueAffinity].sort((a, b) =>
        sortBy === "affinity" ? b.affinityPct - a.affinityPct : b.topicCount - a.topicCount
      ),
    [report.venueAffinity, sortBy]
  );

  const topBars = sorted.slice(0, 10);

  const columns: DataColumn[] = useMemo(
    () => [
      { key: "rankLabel", label: "排名", type: "tag", width: "78px" },
      { key: "abbr", label: "刊会简称", type: "title", width: "150px" },
      { key: "full", label: "刊会全称", type: "text", width: "260px" },
      { key: "kindTag", label: "类型", type: "tag", width: "90px" },
      { key: "domainShort", label: "领域", type: "text", width: "110px" },
      { key: "topicCount", label: "22–25 命中", type: "number", width: "110px" },
      { key: "poolTotalCount", label: "刊会基线总盘", type: "number", width: "120px" },
      {
        key: "affinityPct",
        label: "题材浓度",
        type: "number",
        width: "100px",
        format: (v) => `${v.toFixed(2)}%`,
      },
      { key: "deltaLabel", label: "近2年变化", type: "text", width: "110px" },
    ],
    []
  );

  const rows: DataRow[] = useMemo(
    () =>
      sorted.map((v, idx) => ({
        id: v.sourceId,
        rankLabel: `#${idx + 1}`,
        abbr: v.abbr,
        full: v.full,
        kindTag: v.type === "conference" ? "顶会" : "期刊",
        domainShort: v.domainShort,
        topicCount: v.topicCount,
        poolTotalCount: v.poolTotalCount,
        affinityPct: v.affinityPct,
        deltaLabel:
          v.recentAffinityDeltaPp === null
            ? "—"
            : formatSignedPp(v.recentAffinityDeltaPp, 2),
      })),
    [sorted]
  );

  const tagTones: Record<string, TagTone> = {
    "#1": "amber",
    "#2": "green",
    "#3": "blue",
    顶会: "violet",
    期刊: "blue",
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          icon={<Award className="h-4 w-4 text-teal-600" />}
          title={`投稿选会 / 选刊亲和度榜（${report.poolMeta.shortName}）`}
          description={
            report.poolMeta.kind === "venue_curated"
              ? "题材浓度 (Affinity %) = 命中文献 / 该刊会同期总发文量，避免大型水刊/扩招会议霸榜"
              : "开放全学科域下展示命中篇数最多的具体期刊或会议"
          }
          action={
            <SegmentedControl
              aria-label="排序维度"
              size="sm"
              variant="tray"
              value={sortBy}
              onChange={setSortBy}
              options={[
                { value: "affinity", label: "题材浓度 %" },
                { value: "volume", label: "绝对篇数" },
              ]}
            />
          }
        />
        <CardContent>
          {topBars.length === 0 ? (
            <EmptyState
              bare
              title="暂无细分刊会分布"
              text="当前底座或检索词在细分刊源上暂无足够样本。"
            />
          ) : (
            <TrendChart
              variant="bar"
              height={186}
              labels={topBars.map((v) => v.abbr)}
              tooltipLabels={topBars.map((v) => `${v.abbr} · ${v.full}`)}
              format={(n) =>
                sortBy === "affinity" ? `${n.toFixed(2)}%` : `${formatInt(n)} 篇`
              }
              series={[
                {
                  label: sortBy === "affinity" ? "题材浓度 (%)" : "22–25 命中篇数",
                  color: sortBy === "affinity" ? "#0d9488" : "#4f46e5",
                  values: topBars.map((v) =>
                    sortBy === "affinity" ? v.affinityPct : v.topicCount
                  ),
                },
              ]}
            />
          )}
        </CardContent>
      </Card>

      {rows.length > 0 && (
        <DataTable
          title="刊会亲和度与扩缩招明细表"
          icon={<Award className="h-4 w-4 text-slate-500" />}
          columns={columns}
          rows={rows}
          tagTones={tagTones}
          editable={false}
        />
      )}
    </div>
  );
}
