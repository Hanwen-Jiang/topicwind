export type WindowKey = "2022-2026" | "2021-2025";

export type TabKey =
  | "overview"
  | "yearly"
  | "dl"
  | "eeg"
  | "eeg-dl"
  | "emotion"
  | "taxonomy"
  | "explorer";

export interface CategoryStat {
  key: string;
  name: string;
  en: string;
  description?: string;
  primaryCount: number;
  primaryShare: number;
  multiCount: number;
  multiShare: number;
  byYearPrimary: Record<string, number>;
  byYearMulti: Record<string, number>;
  growthPct: number | null;
  cagrPct: number | null;
}

export interface DlCategoryStat {
  key: string;
  name: string;
  en: string;
  count: number;
  shareOfDl: number;
  normalizedShare: number;
  byYear: Record<string, number>;
  growthPct: number | null;
}

export interface DomainStat {
  key: string;
  name: string;
  short: string;
  totalCount: number;
  journalCount: number;
  confCount: number;
  dlCount: number;
  dlPenetrationPct: number;
  eegCount: number;
  eegDlCount: number;
  emotionCount: number;
  byYear: Record<string, number>;
}

export interface YearFunnelRow {
  year: string;
  isPartial: boolean;
  ccfaTotal: number;
  journalTotal: number;
  confTotal: number;
  dlTotal: number;
  dlSharePct: number;
  eegTotal: number;
  eegSharePct: number;
  eegDlTotal: number;
  eegDlShareOfEegPct: number;
  emotionTotal: number;
  emotionDlTotal: number;
  emotionShareOfEegPct: number;
  emotionShareOfEegDlPct: number;
  // Base-100 indexed growth
  idxCcfa: number;
  idxDl: number;
  idxEeg: number;
  idxEegDl: number;
  idxEmotion: number;
}

export interface TopVenueRow {
  abbr: string;
  full: string;
  domain: string;
  domainShort: string;
  type: "journal" | "conference";
  count: number;
  sharePct: number;
  dlCount?: number;
}

export interface CooccurrenceCell {
  rowKey: string;
  rowName: string;
  colKey: string;
  colName: string;
  count: number;
}

export interface DatasetMentionStat {
  dataset: string;
  count: number;
  shareOfEmotionPct: number;
  byYear: Record<string, number>;
}

export interface WindowMetrics {
  windowKey: WindowKey;
  years: string[];
  label: string;
  summary: {
    ccfaTotal: number;
    journalTotal: number;
    confTotal: number;
    dlTotal: number;
    dlShareOfCcfaPct: number;
    eegTotal: number;
    eegShareOfCcfaPct: number;
    eegDlTotal: number;
    eegDlShareOfEegPct: number;
    eegDlShareOfDlPct: number;
    emotionTotal: number;
    emotionDlTotal: number;
    emotionShareOfEegPct: number;
    emotionShareOfEegDlPct: number;
    emotionShareOfCcfaPct: number;
    dlCategoryCount: number;
    eegCategoryCount: number;
    eegDlCategoryCount: number;
    emotionSubCategoryCount: number;
    ccfaGrowthFullYearsPct: number | null;
    dlGrowthFullYearsPct: number | null;
    eegGrowthFullYearsPct: number | null;
    eegDlGrowthFullYearsPct: number | null;
    emotionGrowthFullYearsPct: number | null;
  };
  yearlyFunnel: YearFunnelRow[];
  domains: DomainStat[];
  dlCategories: DlCategoryStat[];
  eegCategories: CategoryStat[];
  eegDlCategories: CategoryStat[];
  eegDlCooccurrence: CooccurrenceCell[];
  emotionCategories: CategoryStat[];
  emotionDatasets: DatasetMentionStat[];
  topEegVenues: TopVenueRow[];
  topEegDlVenues: TopVenueRow[];
  topEmotionVenues: TopVenueRow[];
  trendSynthesis: {
    title: string;
    metricBadge: string;
    summary: string;
    layer: "ccfa" | "dl" | "eeg" | "eeg-dl" | "emotion";
  }[];
}

export interface AnnualCategoryStat {
  key: string;
  name: string;
  en: string;
  primaryCount: number;
  primaryShare: number;
  multiCount: number;
  multiShare: number;
  yoyPct: number | null;
  multiYoyPct: number | null;
  shareDeltaPp: number | null;
}

export interface AnnualDlCategoryStat {
  key: string;
  name: string;
  en: string;
  count: number;
  shareOfDl: number;
  normalizedShare: number;
  yoyPct: number | null;
  shareDeltaPp: number | null;
}

export interface AnnualDomainStat {
  key: string;
  name: string;
  short: string;
  totalCount: number;
  journalCount: number;
  confCount: number;
  dlCount: number;
  dlPenetrationPct: number;
  eegCount: number;
  eegDlCount: number;
  emotionCount: number;
  yoyPct: number | null;
}

export interface AnnualTopPaper {
  id: string;
  title: string;
  venueAbbr: string;
  citations: number;
  isDl: boolean;
  isEmotion: boolean;
  eegPrimaryName: string;
  eegDlPrimaryName: string | null;
  emotionPrimaryName: string | null;
  doiUrl: string | null;
  openAlexUrl: string;
}

export interface AnnualReport {
  year: string;
  prevYear: string | null;
  isPartial: boolean;
  summary: {
    ccfaTotal: number;
    journalTotal: number;
    confTotal: number;
    dlTotal: number;
    dlShareOfCcfaPct: number;
    eegTotal: number;
    eegShareOfCcfaPct: number;
    eegDlTotal: number;
    eegDlShareOfEegPct: number;
    eegDlShareOfDlPct: number;
    emotionTotal: number;
    emotionDlTotal: number;
    emotionShareOfEegPct: number;
    emotionShareOfEegDlPct: number;
    emotionShareOfCcfaPct: number;
    ccfaYoyPct: number | null;
    dlYoyPct: number | null;
    dlShareDeltaPp: number | null;
    eegYoyPct: number | null;
    eegDlYoyPct: number | null;
    eegDlRateDeltaPp: number | null;
    emotionYoyPct: number | null;
    emotionShareDeltaPp: number | null;
  };
  domains: AnnualDomainStat[];
  dlCategories: AnnualDlCategoryStat[];
  eegCategories: AnnualCategoryStat[];
  eegDlCategories: AnnualCategoryStat[];
  eegDlCooccurrence: CooccurrenceCell[];
  emotionCategories: AnnualCategoryStat[];
  emotionDatasets: { dataset: string; count: number; shareOfEmotionPct: number }[];
  topEegVenues: TopVenueRow[];
  topEegDlVenues: TopVenueRow[];
  topEmotionVenues: TopVenueRow[];
  topPapers: AnnualTopPaper[];
  narrative: {
    headline: string;
    verdict: string;
    bullets: {
      layer: "ccfa" | "dl" | "eeg" | "eeg-dl" | "emotion";
      label: string;
      text: string;
    }[];
  };
}

export interface VenueAuditRow {
  abbr: string;
  full: string;
  dblpKey: string;
  domain: string;
  domainShort: string;
  type: "journal" | "conference";
  resolved: boolean;
  sourceIds: string[];
  sourceNames: string[];
  note?: string;
  byYear: Record<string, number>;
  dlByYear: Record<string, number>;
  eegByYear: Record<string, number>;
  emotionByYear: Record<string, number>;
  total2022_2026: number;
  total2021_2025: number;
  dl2022_2026: number;
  dl2021_2025: number;
  eeg2022_2026: number;
  eeg2021_2025: number;
  emotion2022_2026: number;
  emotion2021_2025: number;
}

export interface EegPaper {
  id: string;
  openAlexUrl: string;
  doiUrl: string | null;
  title: string;
  abstractSnippet: string;
  year: number;
  citations: number;
  venueAbbr: string;
  venueFull: string;
  venueType: "journal" | "conference";
  domain: string;
  domainShort: string;
  authors: string[];
  eegPrimaryCat: string;
  eegPrimaryName: string;
  eegCats: string[];
  isDl: boolean;
  eegDlPrimaryCat: string | null;
  eegDlPrimaryName: string | null;
  eegDlCats: string[];
  isEmotion: boolean;
  emotionPrimaryCat: string | null;
  emotionPrimaryName: string | null;
  emotionCats: string[];
  datasets: string[];
}

export interface CcfaDataset {
  metadata: {
    generatedAt: string;
    catalogSource: string;
    catalogEdition: string;
    dataSource: string;
    totalVenuesInCatalog: number;
    resolvedVenuesCount: number;
    uniqueSourceIdsCount: number;
    rawEegDownloaded: number;
    validatedEegPapers: number;
    falsePositivesFiltered: number;
    dlTopicsTop: { id: string; name: string; count: number }[];
    partialYearNote: string;
  };
  windows: Record<WindowKey, WindowMetrics>;
  byYear: Record<string, AnnualReport>;
  venueAudit: VenueAuditRow[];
}
