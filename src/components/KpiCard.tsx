import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Line, LineChart, ResponsiveContainer } from "recharts";

interface KpiCardProps {
  title: string;
  value: string;
  subtitle: string;
  shareBadge?: string;
  growthPct?: number | null;
  growthLabel?: string;
  accentColor: string;
  sparkline?: { year: string; val: number }[];
  onClick?: () => void;
}

export function KpiCard({
  title,
  value,
  subtitle,
  shareBadge,
  growthPct,
  growthLabel,
  accentColor,
  sparkline,
  onClick,
}: KpiCardProps) {
  const isPositive = growthPct !== null && growthPct !== undefined && growthPct >= 0;

  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all ${
        onClick ? "cursor-pointer hover:border-slate-300 hover:shadow-sm" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
          <span className="text-xs font-medium text-slate-600">{title}</span>
        </div>
        {shareBadge && (
          <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-700">
            {shareBadge}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <div className="text-2xl font-bold tracking-tight tabular-nums text-slate-900">
            {value}
          </div>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>

        {sparkline && sparkline.length > 1 && (
          <div className="h-10 w-20 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkline}>
                <Line
                  type="monotone"
                  dataKey="val"
                  stroke={accentColor}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {growthPct !== null && growthPct !== undefined && (
        <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5 text-xs">
          <span
            className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium tabular-nums ${
              isPositive
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {isPositive ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            {growthPct > 0 ? `+${growthPct.toFixed(1)}%` : `${growthPct.toFixed(1)}%`}
          </span>
          <span className="text-slate-400">{growthLabel ?? "完整首尾年变化"}</span>
        </div>
      )}
    </div>
  );
}
