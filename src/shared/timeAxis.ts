import type { TimeAxisConfig, WindowKey } from "../types/lens";

export const ALL_YEARS = ["2021", "2022", "2023", "2024", "2025", "2026"] as const;
export const PARTIAL_YEAR = "2026";
export const MIN_START_YEAR = 1500;
export const DEFAULT_START_YEAR = 2022;
export const DEFAULT_END_YEAR = 2026;
export const CURRENT_MONTH_KEY = "2026-12";
export const ARXIV_SOURCE_ID = "S4306400194";

export const DEFAULT_TIME_CONFIG: TimeAxisConfig = {
  granularity: "year",
  bucketSize: 1,
  startYear: DEFAULT_START_YEAR,
  endYear: DEFAULT_END_YEAR,
  startMonth: "2022-01",
  endMonth: CURRENT_MONTH_KEY,
};

export const WINDOW_YEARS: Record<WindowKey, string[]> = {
  "2022-2026": ["2022", "2023", "2024", "2025", "2026"],
  "2021-2025": ["2021", "2022", "2023", "2024", "2025"],
};

export const WINDOW_FULL_YEARS: Record<WindowKey, string[]> = {
  "2022-2026": ["2022", "2023", "2024", "2025", "2026"],
  "2021-2025": ["2021", "2022", "2023", "2024", "2025"],
};

export function normalizeMonthKey(
  raw: string | undefined,
  fallbackYear = DEFAULT_END_YEAR,
  fallbackMonth = CURRENT_MONTH_KEY
): string {
  const m = /^(\d{4})-(\d{1,2})$/.exec((raw || "").trim());
  if (!m) {
    const fb = /^(\d{4})-(\d{2})$/.test(fallbackMonth)
      ? fallbackMonth
      : `${String(Math.max(MIN_START_YEAR, Math.min(DEFAULT_END_YEAR, fallbackYear))).padStart(4, "0")}-01`;
    return fb;
  }
  const yr = Math.max(MIN_START_YEAR, Math.min(DEFAULT_END_YEAR, Number(m[1])));
  let mo = Math.max(1, Math.min(12, Number(m[2])));
  if (yr === DEFAULT_END_YEAR) {
    const maxCurMo = Number(CURRENT_MONTH_KEY.slice(5, 7));
    mo = Math.min(maxCurMo, mo);
  }
  return `${String(yr).padStart(4, "0")}-${String(mo).padStart(2, "0")}`;
}

export function normalizeTimeAxisConfig(
  raw?: Partial<TimeAxisConfig>,
  legacyWindow?: WindowKey
): TimeAxisConfig {
  const granularity = raw?.granularity === "month" ? "month" : "year";
  const hasExplicitYears =
    raw?.startYear !== undefined ||
    raw?.endYear !== undefined ||
    Boolean(raw?.startMonth) ||
    Boolean(raw?.endMonth);

  const fallbackStart =
    !hasExplicitYears && legacyWindow === "2021-2025" ? 2021 : DEFAULT_START_YEAR;
  const fallbackEnd =
    !hasExplicitYears && legacyWindow === "2021-2025" ? 2025 : DEFAULT_END_YEAR;

  if (granularity === "month") {
    let rawEndYear = raw?.endYear ?? fallbackEnd;
    rawEndYear = Number.isFinite(rawEndYear)
      ? Math.max(MIN_START_YEAR, Math.min(DEFAULT_END_YEAR, Math.round(rawEndYear)))
      : fallbackEnd;
    let rawStartYear = raw?.startYear ?? fallbackStart;
    rawStartYear = Number.isFinite(rawStartYear)
      ? Math.max(MIN_START_YEAR, Math.min(rawEndYear, Math.round(rawStartYear)))
      : Math.min(fallbackStart, rawEndYear);

    const defEndMonth =
      rawEndYear >= DEFAULT_END_YEAR
        ? CURRENT_MONTH_KEY
        : `${String(rawEndYear).padStart(4, "0")}-12`;
    const endMonth = normalizeMonthKey(raw?.endMonth, rawEndYear, defEndMonth);
    const defStartMonth = `${String(rawStartYear).padStart(4, "0")}-01`;
    let startMonth = normalizeMonthKey(raw?.startMonth, rawStartYear, defStartMonth);
    if (startMonth > endMonth) {
      startMonth = endMonth;
    }
    return {
      granularity: "month",
      bucketSize: 1,
      startYear: Number(startMonth.slice(0, 4)),
      endYear: Number(endMonth.slice(0, 4)),
      startMonth,
      endMonth,
    };
  }

  let endYear = raw?.endYear ?? (raw?.endMonth ? Number(raw.endMonth.slice(0, 4)) : fallbackEnd);
  endYear = Number.isFinite(endYear)
    ? Math.max(MIN_START_YEAR, Math.min(DEFAULT_END_YEAR, Math.round(endYear)))
    : fallbackEnd;

  let startYear =
    raw?.startYear ?? (raw?.startMonth ? Number(raw.startMonth.slice(0, 4)) : fallbackStart);
  startYear = Number.isFinite(startYear)
    ? Math.max(MIN_START_YEAR, Math.min(endYear, Math.round(startYear)))
    : Math.min(fallbackStart, endYear);

  const bucketSize = Number.isFinite(raw?.bucketSize)
    ? Math.max(1, Math.min(100, Math.round(raw!.bucketSize!)))
    : 1;

  return {
    granularity: "year",
    bucketSize,
    startYear,
    endYear,
    startMonth: `${String(startYear).padStart(4, "0")}-01`,
    endMonth:
      endYear >= DEFAULT_END_YEAR ? CURRENT_MONTH_KEY : `${String(endYear).padStart(4, "0")}-12`,
  };
}

export function enumerateYears(startYear: number, endYear: number): string[] {
  const lo = Math.max(MIN_START_YEAR, Math.round(startYear));
  const hi = Math.max(lo, Math.min(DEFAULT_END_YEAR, Math.round(endYear)));
  const out: string[] = [];
  for (let y = lo; y <= hi && out.length < 600; y++) {
    out.push(String(y));
  }
  return out;
}

export function enumerateMonths(startMonth: string, endMonth: string): string[] {
  const s = normalizeMonthKey(startMonth, DEFAULT_START_YEAR, "2022-01");
  const e = normalizeMonthKey(endMonth, DEFAULT_END_YEAR, CURRENT_MONTH_KEY);
  let y = Number(s.slice(0, 4));
  let m = Number(s.slice(5, 7));
  const endY = Number(e.slice(0, 4));
  const endM = Number(e.slice(5, 7));
  const out: string[] = [];
  while ((y < endY || (y === endY && m <= endM)) && out.length < 2400) {
    out.push(`${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}
