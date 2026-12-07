import { useMemo } from "react";
import { ArrowUpRight, Flame, Sprout, TrendingDown, Waves } from "lucide-react";
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable, type DataColumn, type DataRow, type TagTone } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";
import type { QuadrantLabel, SubTopicQuadrantItem, UniversalLensReport } from "../../types/lens";
import { formatInt } from "../../utils/format";

interface LensQuadrantTabProps {
  report: UniversalLensReport;
  onDrillTopic: (topicName: string) => void;
}

const QUAD_META: Record<
  QuadrantLabel,
  {
    label: string;
    color: string;
    tone: BadgeTone;
    tagTone: TagTone;
    desc: string;
    Icon: typeof Flame;
  }
> = {
  breakout: {
    label: "爆发风口",
    color: "#e11d48",
    tone: "danger",
    tagTone: "pink",
    desc: "高池内占比 + 正向份额扩张",
    Icon: Flame,
  },
  emerging: {
    label: "早期萌芽",
    color: "#059669",
    tone: "success",
    tagTone: "green",
    desc: "体量尚小但份额倍增（开题优选）",
    Icon: Sprout,
  },
  mainstream: {
    label: "主流大盘",
    color: "#2563eb",
    tone: "info",
    tagTone: "blue",
    desc: "基数庞大但边际份额趋稳",
    Icon: Waves,
  },
  cooling: {
    label: "增速放缓",
    color: "#64748b",
    tone: "neutral",
    tagTone: "gray",
    desc: "低占比且份额有所回落",
    Icon: TrendingDown,
  },
};

export function LensQuadrantTab({ report, onDrillTopic }: LensQuadrantTabProps) {
  const items = report.quadrantTopics;
  const sortedShares = [...items].map((i) => i.shareOfPoolPct).sort((a, b) => a - b);
  const medianShare = sortedShares[Math.floor(sortedShares.length / 2)] || 0;

  const columns: DataColumn[] = useMemo(
    () => [
      { key: "name", label: "OpenAlex 子方向", type: "title", width: "280px" },
      { key: "quadrantLabel", label: "象限", type: "tag", width: "110px" },
      { key: "count", label: "22–25 篇数", type: "number", width: "110px" },
      {
        key: "priorSharePct",
        label: "22–23 份额",
        type: "number",
        width: "110px",
        format: (v) => `${v.toFixed(3)}%`,
      },
      {
        key: "recentSharePct",
        label: "24–25 份额",
        type: "number",
        width: "110px",
        format: (v) => `${v.toFixed(3)}%`,
      },
      {
        key: "momentumLog2",
        label: "动量 (log2)",
        type: "number",
        width: "110px",
        format: (v) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}`,
      },
      { key: "action", label: "下钻", type: "text", width: "120px" },
    ],
    []
  );

  const rows: DataRow[] = useMemo(
    () =>
      items.map((item) => ({
        id: item.topicId,
        name: item.name,
        quadrantLabel: QUAD_META[item.quadrant].label,
        count: item.count,
        priorSharePct: item.priorSharePct,
        recentSharePct: item.recentSharePct,
        momentumLog2: item.momentumLog2,
        action: (
          <Button
            variant="ghost"
            size="sm"
            iconRight={<ArrowUpRight className="h-3.5 w-3.5" />}
            onClick={() => onDrillTopic(item.name)}
          >
            独立建镜
          </Button>
        ),
      })),
    [items, onDrillTopic]
  );

  const tagTones: Record<string, TagTone> = {
    爆发风口: "pink",
    早期萌芽: "green",
    主流大盘: "blue",
    增速放缓: "gray",
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(QUAD_META) as QuadrantLabel[]).map((qk) => {
          const m = QUAD_META[qk];
          const IconComp = m.Icon;
          const cnt = items.filter((i) => i.quadrant === qk).length;
          return (
            <StatCard
              key={qk}
              icon={<IconComp className="h-4 w-4" style={{ color: m.color }} />}
              label={m.label}
              value={cnt}
              format={(n) => `${Math.round(n)} 个`}
              footer={m.desc}
            />
          );
        })}
      </div>

      <Card>
        <CardHeader
          title={`子方向四象限风向盘（Top ${items.length}）`}
          description="横轴为 2022–2025 占底座池份额 (%)，纵轴为去通胀份额动量 log2(Share_24_25 / Share_22_23)，气泡大小对应命中文献数"
          action={<Badge tone="neutral">OpenAlex Topic 聚类</Badge>}
        />
        <CardContent>
          {items.length === 0 ? (
            <EmptyState
              bare
              title="子方向聚类样本不足"
              text="当前检索词命中篇数偏少，尝试放宽底座池或移除过严的限定词。"
            />
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-emerald-200/80 bg-emerald-50/90 px-2 py-0.5 font-semibold text-emerald-800">
                    ↖ 左上 · 早鸟萌芽（开题优选）
                  </span>
                  <span className="rounded-md border border-rose-200/80 bg-rose-50/90 px-2 py-0.5 font-semibold text-rose-800">
                    ↗ 右上 · 强风爆发风口
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-blue-200/80 bg-blue-50/90 px-2 py-0.5 font-medium text-blue-800">
                    ↘ 右下 · 稳健主流大盘
                  </span>
                  <span className="rounded-md border border-slate-200/80 bg-slate-50/90 px-2 py-0.5 font-medium text-slate-600">
                    ↙ 左下 · 降温整理
                  </span>
                </div>
              </div>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 16, right: 24, bottom: 16, left: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="shareOfPoolPct"
                    name="底座份额"
                    unit="%"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <YAxis
                    type="number"
                    dataKey="momentumLog2"
                    name="动量"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <ZAxis type="number" dataKey="count" range={[90, 860]} name="篇数" />
                  <ReferenceLine x={medianShare} stroke="#94a3b8" strokeDasharray="4 4" />
                  <ReferenceLine y={0} stroke="#475569" strokeWidth={1.2} />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as SubTopicQuadrantItem;
                      const qm = QUAD_META[item.quadrant];
                      return (
                        <div className="max-w-xs rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
                          <div className="font-semibold text-slate-900">{item.name}</div>
                          <div className="mt-1">
                            <Badge tone={qm.tone} dot>
                              {qm.label}
                            </Badge>
                          </div>
                          <div className="mt-2 space-y-0.5 text-slate-600 tabular-nums">
                            <div>22–25 累计：{formatInt(item.count)} 篇</div>
                            <div>底座份额：{item.shareOfPoolPct.toFixed(3)}%</div>
                            <div>
                              份额动量：{item.momentumLog2 >= 0 ? "+" : ""}
                              {item.momentumLog2}（{item.priorSharePct.toFixed(3)}% →{" "}
                              {item.recentSharePct.toFixed(3)}%）
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Scatter data={items}>
                    {items.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={QUAD_META[entry.quadrant].color}
                        fillOpacity={0.82}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {items.length > 0 && (
        <DataTable
          title="子话题细粒度数据与一键建镜"
          columns={columns}
          rows={rows}
          tagTones={tagTones}
          editable={false}
        />
      )}
    </div>
  );
}
