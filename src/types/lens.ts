export type WindowKey = "2022-2026" | "2021-2025";

export type TimeGranularity = "month" | "year";

export interface TimeAxisConfig {
  granularity: TimeGranularity; // "month" | "year"
  bucketSize: number; // 1 for month; 1..100 for year (1 = annual, x = x-year buckets)
  startYear: number; // default 2022 (5Y: 2022..2026*), min 1500
  endYear: number; // default 2026
  startMonth?: string; // "YYYY-MM", default `${startYear}-01`
  endMonth?: string; // "YYYY-MM", default "2026-12" when endYear === 2026 else `${endYear}-12`
}

export interface TimeBucketMeta {
  key: string; // e.g. "2026", "2025-2026", "2026-12"
  label: string; // e.g. "2026*", "2025–26*", "2026-12*"
  tooltipLabelZh: string;
  tooltipLabelEn: string;
  isPartial: boolean;
  spanYears: number; // 1 for single year, bucket width for xY, 1/12 for month
  midpointYear: number; // numeric year midpoint for annualized CAGR
  rawKeys: string[]; // underlying year keys or month key
}

export interface MonthlyRawSeries {
  poolByMonth: Record<string, number>;
  topicByMonth: Record<string, number>;
  overlayByMonth?: Record<string, number>;
  arxivByMonth?: Record<string, number>;
  arxivPoolByMonth?: Record<string, number>;
}

export type AcademicDomainId =
  | "ai_ml"
  | "cs_sys"
  | "robotics_eng"
  | "life_bio"
  | "med_neuro"
  | "phys_chem_energy"
  | "econ_soc";

export type ImpactWeightPreset =
  | "balanced"
  | "venue_if"
  | "cite_fwci"
  | "yoy_surge";

export interface DomainClassificationResult {
  primaryDomain: AcademicDomainId;
  secondaryDomain?: AcademicDomainId | null;
  confidence: number; // 0..1
  isInterdisciplinary: boolean;
  scores: Record<AcademicDomainId, number>;
  matchedSignals: string[];
  recommendedPoolId: string;
}

export interface TrackImpactMetrics {
  compositeScore: number; // 0..100 under balanced default
  presetScores: Record<ImpactWeightPreset, number>;
  meanVenueIf2Yr: number;
  meanVenueHIndex: number;
  medianPaperFwci: number;
  meanPaperFwci: number;
  meanCitations: number;
  top10PctRate: number; // 0..100 (%)
  top1PctRate: number; // 0..100 (%)
  weightedPaperCount: number;
  components: {
    venueImpact: number; // 0..100
    citationImpact: number; // 0..100
    fwciQuality: number; // 0..100
    momentumGrowth: number; // 0..100
  };
}

export type QuadrantLabel = "breakout" | "emerging" | "mainstream" | "cooling";

export type PoolGroupKey = "cs_venues" | "cross_flagship" | "global_fields";

export type BasePoolKind = "venue_curated" | "openalex_field";

export type GalleryCategoryKey =
  | "all"
  | "cs_ai"
  | "bio_med_neuro"
  | "nat_phys_mat_chem"
  | "econ_soc";

export type LensTabKey =
  | "overview"
  | "quadrant"
  | "leadlag"
  | "methods"
  | "venues"
  | "audit";

export interface VenuePoolMeta {
  id: string;
  group: PoolGroupKey;
  kind: BasePoolKind;
  name: string;
  shortName: string;
  disciplineTag: string;
  description: string;
  edition: string;
  venueCount: number;
  uniqueSourceIds: string[];
  fieldIds: string[];
  hasDomainsBreakdown: boolean;
  totalByYear: Record<string, number>;
}

export interface VenueSourceMeta {
  abbr: string;
  full: string;
  domain: string;
  domainShort: string;
  type: "journal" | "conference";
  poolIds?: string[];
  if2Yr?: number;
  hIndex?: number;
  citesPerWork?: number;
  domainId?: AcademicDomainId;
}

export interface VenueBaselineCatalog {
  generatedAt: string;
  years: string[];
  partialYear: string;
  pools: VenuePoolMeta[];
  sourceOwner: Record<string, VenueSourceMeta>;
  sourceYearCounts: Record<string, Record<string, number>>;
  domainYearCounts: Record<string, Record<string, number>>;
  arxivYearCounts: Record<string, number>;
}

export interface MethodOverlayPreset {
  id: string;
  group: "ai_computing" | "science_methods";
  label: string;
  shortLabel: string;
  query: string;
  patterns: string[];
}

export interface LensQuerySpec {
  packId?: string;
  poolId: string;
  topicQuery: string;
  topicLabel?: string;
  excludeTerms: string[];
  overlayMethodId?: string;
  overlayQuery?: string;
  includeArxiv: boolean;
  windowKey: WindowKey;
  granularity?: TimeGranularity;
  bucketSize?: number;
  startYear?: number;
  endYear?: number;
  startMonth?: string;
  endMonth?: string;
}

export interface FunnelLayerSeries {
  layerIndex: number;
  id: string;
  label: string;
  color: string;
  totalCountByWindow: Record<WindowKey, number>;
  shareOfPoolPctByWindow: Record<WindowKey, number>;
  shareOfParentPctByWindow: Record<WindowKey, number>;
  cagrFullYearsPctByWindow: Record<WindowKey, number | null>;
  yoyLatestFullPct: number | null;
  shareDeltaLatestPp: number | null;
  byYearCount: Record<string, number>;
  byYearSharePct: Record<string, number>;
  byYearBase100ByWindow: Record<WindowKey, Record<string, number>>;
}

export interface SubTopicQuadrantItem {
  topicId: string;
  name: string;
  count: number;
  shareOfPoolPct: number;
  momentumLog2: number;
  recentSharePct: number;
  priorSharePct: number;
  quadrant: QuadrantLabel;
}

export interface PreprintLeadLagMetrics {
  enabled: boolean;
  arxivTotalByWindow: Record<WindowKey, number>;
  arxivSharePctByWindow: Record<WindowKey, number>;
  arxivByYearCount: Record<string, number>;
  arxivPoolByYear?: Record<string, number>;
  arxivByYearSharePct: Record<string, number>;
  arxivByYearBase100ByWindow: Record<WindowKey, Record<string, number>>;
  venueByYearBase100ByWindow: Record<WindowKey, Record<string, number>>;
  preprintSurgeRatio: number | null;
  arxivLatestFullGrowthPct: number | null;
  venueLatestFullGrowthPct: number | null;
  leadSignal: "strong_lead" | "aligned" | "venue_dominant";
}

export interface VenueAffinityItem {
  sourceId: string;
  abbr: string;
  full: string;
  type: "journal" | "conference";
  domainShort: string;
  topicCount: number;
  poolTotalCount: number;
  affinityPct: number;
  recentAffinityDeltaPp: number | null;
  byYearTopic?: Record<string, number>;
  if2Yr?: number;
  hIndex?: number;
}

export interface ExtractedTermStat {
  key: string;
  label: string;
  count: number;
  shareOfHitsPct: number;
  sampleTitles?: string[];
}

export interface RepresentativePaper {
  id: string;
  openAlexUrl: string;
  doiUrl: string | null;
  title: string;
  abstractSnippet: string;
  matchedTerms: string[];
  year: number;
  citations: number;
  venueAbbr: string;
  domainShort: string;
  primaryTopicName: string;
  primaryFieldName: string;
  isOverlayMatched: boolean;
  fwci?: number | null;
  citationPercentile?: number | null;
  isTop1Pct?: boolean;
  isTop10Pct?: boolean;
  impactScore?: number;
  impactWeight?: number;
  venueIf2Yr?: number;
  citesPerYear?: number;
  classifiedDomain?: AcademicDomainId;
}

export interface WhiteBoxAuditSummary {
  compiledOpenAlexFilter: string;
  resolvedVenuesCount: number;
  uniqueSourceIdsCount: number;
  poolKind: BasePoolKind;
  primaryDomainPurityPct: number;
  topMatchedTerms: { term: string; docCount: number }[];
  suggestedExclusions: { term: string; reason: string }[];
  topPrimaryDomains: { name: string; count: number; sharePct: number }[];
  sampledDocsCount: number;
}

export interface DomainBreakdownRow {
  domainKey: string;
  name: string;
  short: string;
  poolTotalByWindow: Record<WindowKey, number>;
  topicCount: number;
  penetrationPct: number;
  overlayCount: number;
}

export interface CuratedPackCardMeta {
  packId: string;
  category: Exclude<GalleryCategoryKey, "all">;
  categoryLabel: string;
  poolId: string;
  poolShortName: string;
  title: string;
  subtitle: string;
  topicQuery: string;
  excludeTerms: string[];
  overlayMethodId?: string;
  includeArxiv: boolean;
  totalHitsRecent: number;
  sharePctRecent: number;
  cagrFullYearsPct: number | null;
  yoyLatestFullPct: number | null;
  quadrantBadge: QuadrantLabel;
  sparkline: number[];
  highlightTag: string;
  hasLegacyEegDeepDive?: boolean;
  classifiedDomain?: AcademicDomainId;
  domainConfidence?: number;
  impactSummary?: TrackImpactMetrics;
}

export interface UniversalLensReport {
  schemaVersion: "2.0";
  mode: "static_pack" | "live_edge";
  generatedAt: string;
  cacheStatus?: "HIT_L1" | "HIT_L2" | "MISS" | "STATIC";
  query: LensQuerySpec;
  poolMeta: VenuePoolMeta;
  years: string[];
  partialYear: string;
  timeConfig?: TimeAxisConfig;
  monthlySeries?: MonthlyRawSeries;
  funnel: FunnelLayerSeries[];
  domainsBreakdown: DomainBreakdownRow[];
  quadrantTopics: SubTopicQuadrantItem[];
  preprintLeadLag: PreprintLeadLagMetrics;
  venueAffinity: VenueAffinityItem[];
  methodPenetration: ExtractedTermStat[];
  extractedBenchmarks: ExtractedTermStat[];
  topCitedPapers: RepresentativePaper[];
  latestPapers: RepresentativePaper[];
  audit: WhiteBoxAuditSummary;
  domainClassification?: DomainClassificationResult;
  impactSummary?: TrackImpactMetrics;
  hasLegacyEegDeepDive?: boolean;
}
