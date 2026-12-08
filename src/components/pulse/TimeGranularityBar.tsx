import "@/deferred-ui.css";
import { useEffect, useState } from "react";
import { Calendar, Clock, RotateCcw } from "lucide-react";
import {
  CURRENT_MONTH_KEY,
  DEFAULT_END_YEAR,
  DEFAULT_START_YEAR,
  DEFAULT_TIME_CONFIG,
  MIN_START_YEAR,
  PARTIAL_YEAR,
  normalizeMonthKey,
  normalizeTimeAxisConfig,
} from "../../shared/analytics";
import { useI18n } from "../../i18n/context";
import type { TimeAxisConfig } from "../../types/lens";

interface TimeGranularityBarProps {
  config: TimeAxisConfig;
  onChange: (next: TimeAxisConfig) => void;
  loading?: boolean;
  partialYear?: string;
  compact?: boolean;
  className?: string;
}

const YEAR_LOOKBACK_PRESETS = [
  { years: 5, startYear: 2022, zh: "近5年(默认)", en: "Last 5Y (Default)" },
  { years: 10, startYear: 2017, zh: "近10年", en: "10Y" },
  { years: 20, startYear: 2007, zh: "近20年", en: "20Y" },
  { years: 50, startYear: 1977, zh: "近50年", en: "50Y" },
  { years: 100, startYear: 1927, zh: "近100年", en: "100Y" },
];

const MONTH_LOOKBACK_PRESETS = [
  { startMonth: "2025-01", zh: "近24个月", en: "Last 24M" },
  { startMonth: "2022-01", zh: "近5年(60月)", en: "5Y (60M)" },
  { startMonth: "2017-01", zh: "近10年(月度)", en: "10Y Monthly" },
];

const STEP_PRESETS = [
  { step: 1, zh: "按年", en: "1Y" },
  { step: 2, zh: "2年", en: "2Y" },
  { step: 3, zh: "3年", en: "3Y" },
  { step: 5, zh: "5年", en: "5Y" },
  { step: 10, zh: "10年", en: "10Y" },
];

export function TimeGranularityBar({
  config,
  onChange,
  loading = false,
  partialYear = PARTIAL_YEAR,
  compact = false,
  className = "",
}: TimeGranularityBarProps) {
  const { isEn } = useI18n();
  const [startYearDraft, setStartYearDraft] = useState(String(config.startYear));
  const [startMonthDraft, setStartMonthDraft] = useState(
    config.startMonth || `${String(config.startYear).padStart(4, "0")}-01`
  );
  const [stepDraft, setStepDraft] = useState(String(config.bucketSize || 1));

  useEffect(() => {
    setStartYearDraft(String(config.startYear));
    setStartMonthDraft(
      config.startMonth || `${String(config.startYear).padStart(4, "0")}-01`
    );
    setStepDraft(String(config.bucketSize || 1));
  }, [config.startYear, config.startMonth, config.bucketSize]);

  const applyConfig = (patch: Partial<TimeAxisConfig>) => {
    const merged = normalizeTimeAxisConfig({ ...config, ...patch });
    onChange(merged);
  };

  const applyYearGranularity = (nextStepRaw: number) => {
    const x = Math.max(1, Math.min(100, Math.round(nextStepRaw || 1)));
    const endY = config.endYear || DEFAULT_END_YEAR;
    let nextStart = config.startYear;
    if (x === 2 && endY - nextStart + 1 < 6) {
      nextStart = Math.max(MIN_START_YEAR, endY - 5);
    } else if (x >= 3 && endY - nextStart + 1 < x * 2) {
      nextStart = Math.max(MIN_START_YEAR, endY - x * 4 + 1);
    }
    applyConfig({
      granularity: "year",
      bucketSize: x,
      startYear: nextStart,
      endYear: endY,
    });
  };

  const handleApplyCustomStart = () => {
    if (config.granularity === "month") {
      const cleaned = normalizeMonthKey(
        startMonthDraft,
        DEFAULT_START_YEAR,
        `${DEFAULT_START_YEAR}-01`
      );
      setStartMonthDraft(cleaned);
      applyConfig({
        granularity: "month",
        startMonth: cleaned,
        endMonth: config.endMonth || CURRENT_MONTH_KEY,
        startYear: Number(cleaned.slice(0, 4)),
      });
      return;
    }

    const parsed = Number(startYearDraft.trim());
    if (!Number.isFinite(parsed)) {
      setStartYearDraft(String(config.startYear));
      return;
    }
    const clamped = Math.max(MIN_START_YEAR, Math.min(config.endYear, Math.round(parsed)));
    setStartYearDraft(String(clamped));
    applyConfig({
      granularity: "year",
      startYear: clamped,
    });
  };

  const handleApplyCustomStep = () => {
    const parsed = Number(stepDraft.trim());
    if (!Number.isFinite(parsed) || parsed < 1) {
      setStepDraft(String(config.bucketSize));
      return;
    }
    applyYearGranularity(parsed);
  };

  const isDefault =
    config.granularity === "year" &&
    config.bucketSize === 1 &&
    config.startYear === DEFAULT_START_YEAR &&
    config.endYear === DEFAULT_END_YEAR;

  const pillClass = (active: boolean) =>
    active
      ? "inline-flex items-center rounded-md border border-teal-700 bg-teal-700 px-2 py-1 text-[11px] font-semibold text-white transition cursor-pointer dark:border-teal-500 dark:bg-teal-600 dark:text-white"
      : "inline-flex items-center rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 transition hover:border-teal-600/40 hover:text-teal-800 cursor-pointer dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:border-teal-500/40 dark:hover:text-teal-300";

  return (
    <div
      className={`rounded-xl border border-neutral-200 bg-neutral-50/90 dark:border-neutral-800 dark:bg-neutral-900/75 ${
        compact ? "space-y-2.5 p-3" : "space-y-2.5 p-3 sm:p-3.5"
      } ${className}`}
    >
      {/* Row 1: Statistical Start Date (Lookback) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
            <span>{isEn ? "Start Date:" : "统计起始："}</span>
          </span>

          {config.granularity === "month"
            ? MONTH_LOOKBACK_PRESETS.map((p) => {
                const active = config.startMonth === p.startMonth;
                return (
                  <button
                    key={p.startMonth}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      applyConfig({
                        granularity: "month",
                        startMonth: p.startMonth,
                        endMonth: config.endMonth || CURRENT_MONTH_KEY,
                        startYear: Number(p.startMonth.slice(0, 4)),
                      })
                    }
                    className={pillClass(active)}
                  >
                    {isEn ? p.en : p.zh}
                  </button>
                );
              })
            : YEAR_LOOKBACK_PRESETS.map((p) => {
                const active =
                  config.startYear === p.startYear && config.endYear === DEFAULT_END_YEAR;
                return (
                  <button
                    key={p.years}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      applyConfig({
                        granularity: "year",
                        startYear: p.startYear,
                        endYear: DEFAULT_END_YEAR,
                      })
                    }
                    className={pillClass(active)}
                  >
                    {isEn ? p.en : p.zh}
                  </button>
                );
              })}
        </div>

        {/* Unlimited Custom Lookback Input */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {isEn ? "Trace back:" : "自定义起始："}
          </span>
          {config.granularity === "month" ? (
            <input
              type="text"
              inputMode="numeric"
              aria-label={isEn ? "Custom start month YYYY-MM" : "自定义起始年月 YYYY-MM"}
              value={startMonthDraft}
              onChange={(e) => setStartMonthDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApplyCustomStart();
                }
              }}
              placeholder="YYYY-MM"
              className="font-mono-num h-7 w-24 rounded-md border border-neutral-200 bg-white px-2 text-[11px] text-neutral-900 focus:border-teal-600 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-teal-500"
            />
          ) : (
            <input
              type="number"
              min={MIN_START_YEAR}
              max={config.endYear}
              aria-label={isEn ? "Custom start year" : "自定义起始年份"}
              value={startYearDraft}
              onChange={(e) => setStartYearDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApplyCustomStart();
                }
              }}
              placeholder="1950"
              className="font-mono-num h-7 w-[72px] rounded-md border border-neutral-200 bg-white px-2 text-[11px] text-neutral-900 focus:border-teal-600 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-teal-500"
            />
          )}
          <span className="font-mono-num text-[11px] text-neutral-500 dark:text-neutral-400">
            →{" "}
            {config.granularity === "month"
              ? `${config.endMonth}${config.endMonth === CURRENT_MONTH_KEY ? "*" : ""}`
              : `${config.endYear}${config.endYear >= Number(partialYear) ? "*" : ""}`}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={handleApplyCustomStart}
            className="inline-flex h-7 items-center rounded-md border border-neutral-300 bg-white px-2.5 text-[11px] font-semibold text-neutral-800 transition hover:border-teal-600/50 hover:bg-teal-50 hover:text-teal-800 cursor-pointer disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:border-teal-500/50 dark:hover:bg-teal-500/15 dark:hover:text-teal-300"
          >
            {isEn ? "Apply" : "追溯"}
          </button>
          {!isDefault && (
            <button
              type="button"
              disabled={loading}
              onClick={() => onChange({ ...DEFAULT_TIME_CONFIG })}
              title={isEn ? "Reset to default 5Y (2022–2026*)" : "重置为默认近五年 (2022–2026*)"}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-[11px] font-medium text-neutral-600 transition hover:border-neutral-400 hover:text-neutral-900 cursor-pointer dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-100"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{isEn ? "5Y Default" : "恢复5年"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Partition Granularity (1M / 1Y / xY) + Unclosed * Note */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/70 pt-2 dark:border-neutral-800">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
            <Clock className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
            <span>{isEn ? "Granularity:" : "时间颗粒度："}</span>
          </span>

          <button
            type="button"
            disabled={loading}
            onClick={() =>
              applyConfig({
                granularity: "month",
                bucketSize: 1,
              })
            }
            className={pillClass(config.granularity === "month")}
          >
            {isEn ? "Monthly (1M)" : "按月 (1M)"}
          </button>

          {STEP_PRESETS.map((s) => {
            const active = config.granularity === "year" && config.bucketSize === s.step;
            return (
              <button
                key={s.step}
                type="button"
                disabled={loading}
                onClick={() => applyYearGranularity(s.step)}
                className={pillClass(active)}
              >
                {isEn ? s.en : s.zh}
              </button>
            );
          })}

          <div className="inline-flex items-center gap-1 pl-0.5">
            <input
              type="number"
              min={1}
              max={100}
              aria-label={isEn ? "Custom x-year bucket width" : "自定义 x 年划分颗粒度"}
              value={stepDraft}
              onChange={(e) => setStepDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApplyCustomStep();
                }
              }}
              className="font-mono-num h-6 w-12 rounded-md border border-neutral-200 bg-white px-1.5 text-center text-[11px] text-neutral-900 focus:border-teal-600 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-teal-500"
            />
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {isEn ? "Y step" : "年/段"}
            </span>
            <button
              type="button"
              disabled={loading}
              onClick={handleApplyCustomStep}
              className="inline-flex h-6 items-center rounded-md border border-neutral-300 bg-white px-2 text-[11px] font-medium text-neutral-700 transition hover:border-teal-600/50 hover:text-teal-800 cursor-pointer dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:text-teal-300"
            >
              {isEn ? "Set" : "按x年"}
            </button>
          </div>
        </div>

        <div className="text-[10.5px] font-medium text-neutral-500 dark:text-neutral-400">
          {isEn
            ? "* Unclosed YTD/MTD period (included in stats)"
            : "* 代表未完全收盘在途时段（已计入全站统计）"}
        </div>
      </div>
    </div>
  );
}
