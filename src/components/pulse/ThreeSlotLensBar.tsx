import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, Compass, Search, SlidersHorizontal, Sparkles, Wind } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Select, type SelectOption } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TagInput } from "@/components/ui/tag-input";
import { TextField } from "@/components/ui/text-field";
import {
  DEFAULT_END_YEAR,
  DEFAULT_START_YEAR,
  METHOD_OVERLAY_PRESETS,
  normalizeTimeAxisConfig,
} from "../../shared/analytics";
import { DOMAIN_BY_ID, classifyAcademicDomain } from "../../shared/domainClassifier";
import { useI18n } from "../../i18n/context";
import { METHOD_GROUP_I18N, PACK_EN_MAP, POOL_GROUP_I18N, localizePool, localizePoolShortName } from "../../i18n/catalog";
import type { LensQuerySpec, TimeAxisConfig, VenuePoolMeta } from "../../types/lens";
import { TimeGranularityBar } from "./TimeGranularityBar";

interface ThreeSlotLensBarProps {
  variant?: "hero" | "explore";
  pools: VenuePoolMeta[];
  spec: LensQuerySpec;
  loading: boolean;
  onRunQuery: (nextSpec: LensQuerySpec) => void;
  onSelectPack?: (packId: string) => void;
  onBackToGallery?: () => void;
}

interface SuggestItem {
  id: string;
  displayName: string;
  worksCount: number;
}

const QUICK_TRY_EXAMPLES = [
  { packId: "llm-reasoning-rl", labelZh: "大模型推理与 RL" },
  { packId: "embodied-vla", labelZh: "具身智能 VLA" },
  { packId: "spatial-single-cell", labelZh: "空间单细胞组学" },
  { packId: "perovskite-solid-battery", labelZh: "钙钛矿与固态电池" },
  { packId: "ai4science-protein", labelZh: "AI 蛋白设计" },
  { packId: "quantum-error-computing", labelZh: "量子纠错计算" },
];

export function ThreeSlotLensBar({
  variant = "hero",
  pools,
  spec,
  loading,
  onRunQuery,
  onSelectPack,
  onBackToGallery,
}: ThreeSlotLensBarProps) {
  const { lang, isEn } = useI18n();
  const isHero = variant === "hero";
  const [poolId, setPoolId] = useState(spec.poolId);
  const [topicQuery, setTopicQuery] = useState(() => (isHero ? "" : spec.topicQuery));
  const [excludeTerms, setExcludeTerms] = useState<string[]>(() =>
    isHero ? [] : spec.excludeTerms
  );
  const [overlayMethodId, setOverlayMethodId] = useState(() =>
    isHero ? "" : spec.overlayMethodId || ""
  );
  const [customOverlayQuery, setCustomOverlayQuery] = useState(
    spec.overlayMethodId === "custom" ? spec.overlayQuery || "" : ""
  );
  const [includeArxiv, setIncludeArxiv] = useState(spec.includeArxiv);
  const [timeCfg, setTimeCfg] = useState<TimeAxisConfig>(() =>
    normalizeTimeAxisConfig(spec, spec.windowKey)
  );
  const [expanded, setExpanded] = useState(false);

  const [suggestions, setSuggestions] = useState<SuggestItem[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);

  useEffect(() => {
    setPoolId(spec.poolId);
    if (!isHero) {
      setTopicQuery(spec.topicQuery);
      setExcludeTerms(spec.excludeTerms);
      setOverlayMethodId(spec.overlayMethodId || "");
      if (spec.overlayMethodId === "custom") {
        setCustomOverlayQuery(spec.overlayQuery || "");
      }
    } else {
      setTopicQuery("");
      setExcludeTerms([]);
      setOverlayMethodId("");
    }
    setIncludeArxiv(spec.includeArxiv);
    setTimeCfg(normalizeTimeAxisConfig(spec, spec.windowKey));
  }, [spec, isHero]);

  useEffect(() => {
    const trimmed = topicQuery.trim();
    if (!showSuggest || trimmed.length < 3 || trimmed.includes(" OR ") || trimmed.includes('"')) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const resp = await fetch(`/api/suggest?q=${encodeURIComponent(trimmed)}`);
        if (resp.ok) {
          const data = (await resp.json()) as { results?: SuggestItem[] };
          setSuggestions(data.results || []);
        }
      } catch {
        // Ignore offline suggest failures
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [topicQuery, showSuggest]);

  const poolOptions: ComboboxOption[] = useMemo(
    () =>
      pools.map((raw) => {
        const p = localizePool(raw, lang);
        const grp = POOL_GROUP_I18N[p.group];
        return {
          value: p.id,
          label: p.shortName,
          hint:
            p.kind === "openalex_field"
              ? p.disciplineTag
              : isEn
                ? `${p.venueCount} venues`
                : `${p.venueCount} 刊`,
          group: isEn ? grp.en : grp.zh,
          keywords: `${raw.shortName} ${raw.name} ${p.name} ${p.disciplineTag} ${p.edition}`,
        };
      }),
    [pools, lang, isEn]
  );

  const methodOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "__none__",
        label: isEn ? "No method overlay" : "不叠加交叉方法",
        description: isEn ? "Analyze target topic & baseline pool only" : "仅分析目标方向与底座池",
      },
      ...METHOD_OVERLAY_PRESETS.map((m) => ({
        value: m.id,
        label: m.shortLabel,
        description: isEn ? METHOD_GROUP_I18N[m.group].en : METHOD_GROUP_I18N[m.group].zh,
      })),
      {
        value: "custom",
        label: isEn ? "Custom secondary overlay" : "自定义第二交叉词",
        description: isEn ? "Enter Topic B boolean query manually" : "手动输入 Topic B 布尔式",
      },
    ],
    [isEn]
  );

  const isCustomTime =
    timeCfg.granularity !== "year" ||
    timeCfg.bucketSize !== 1 ||
    timeCfg.startYear !== DEFAULT_START_YEAR ||
    timeCfg.endYear !== DEFAULT_END_YEAR;

  const activeAdvancedCount =
    (overlayMethodId ? 1 : 0) +
    (excludeTerms.length > 0 ? 1 : 0) +
    (includeArxiv ? 1 : 0) +
    (isCustomTime ? 1 : 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicQuery.trim()) return;
    setShowSuggest(false);
    const preset = METHOD_OVERLAY_PRESETS.find((m) => m.id === overlayMethodId);
    onRunQuery({
      poolId,
      topicQuery: topicQuery.trim(),
      topicLabel: topicQuery.replace(/[()"]/g, "").trim().slice(0, 36),
      excludeTerms,
      overlayMethodId: overlayMethodId || undefined,
      overlayQuery:
        overlayMethodId === "custom"
          ? customOverlayQuery.trim() || undefined
          : preset?.query,
      includeArxiv,
      windowKey:
        timeCfg.startYear === 2021 && timeCfg.endYear === 2025 ? "2021-2025" : "2022-2026",
      granularity: timeCfg.granularity,
      bucketSize: timeCfg.bucketSize,
      startYear: timeCfg.startYear,
      endYear: timeCfg.endYear,
      startMonth: timeCfg.startMonth,
      endMonth: timeCfg.endMonth,
    });
  };

  const liveDomainHint = useMemo(() => {
    const q = topicQuery.trim();
    if (q.length < 3) return null;
    return classifyAcademicDomain({ text: q });
  }, [topicQuery]);

  if (isHero) {
    return (
      <div className="relative z-30 mx-auto w-full max-w-4xl space-y-3.5">
        <div className="relative z-30 rounded-2xl border border-neutral-200/95 bg-white p-2 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.12)] dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-[0_18px_42px_-16px_rgba(0,0,0,0.75)]">
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-0">
              <div className="relative z-30 w-full md:w-60 md:shrink-0 md:border-r md:border-neutral-200 md:pr-2 dark:md:border-neutral-800">
                <Combobox
                  aria-label={isEn ? "Select venue pool or field" : "选择刊会或学科底座"}
                  options={poolOptions}
                  multiple={false}
                  value={poolId ? [poolId] : []}
                  onChange={(vals) => {
                    if (vals[0]) setPoolId(vals[0]);
                  }}
                  placeholder={isEn ? "Select venue pool..." : "选择刊会底座..."}
                  emptyText={isEn ? "No matching pools" : "无匹配底座"}
                  selectedLabel={isEn ? "selected" : "项已选"}
                  moveKeyLabel={isEn ? "to move" : "移动"}
                  pickKeyLabel={isEn ? "to pick" : "选择"}
                />
              </div>

              <div className="relative z-20 min-w-0 flex-1 md:px-2">
                <TextField
                  aria-label={isEn ? "Enter English research topic query" : "输入研究方向英文关键词"}
                  type="search"
                  size="md"
                  prefix={<Search className="h-4 w-4 text-teal-700" />}
                  value={topicQuery}
                  clearable
                  onClear={() => setTopicQuery("")}
                  onFocus={() => setShowSuggest(true)}
                  onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
                  onChange={(e) => {
                    setTopicQuery(e.target.value);
                    setShowSuggest(true);
                  }}
                  placeholder={
                    isEn
                      ? 'Search any topic, e.g. Embodied AI, "spatial transcriptomics", Perovskite...'
                      : '输入任意研究方向，如 Embodied AI、"spatial transcriptomics"、Perovskite...'
                  }
                />
                {showSuggest && suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 text-left shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
                      {isEn
                        ? "OpenAlex Topic Suggestions (click to fill)"
                        : "OpenAlex 权威主题联想（点击填入）"}
                    </div>
                    {suggestions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onMouseDown={() => {
                          setTopicQuery(`"${s.displayName}"`);
                          setShowSuggest(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-teal-50 dark:hover:bg-teal-500/15"
                      >
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">{s.displayName}</span>
                        <span className="font-mono-num text-[11px] text-neutral-500 dark:text-neutral-400">
                          {s.worksCount.toLocaleString("en-US")} {isEn ? "works" : "篇"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end md:pl-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                  onClick={() => setExpanded((v) => !v)}
                  title={isEn ? "Advanced: method overlay & exclusions" : "高级筛选：交叉方法与排除词"}
                >
                  <span className="text-xs">{isEn ? "Filters" : "筛选"}</span>
                  {activeAdvancedCount > 0 && (
                    <Badge tone="info" count={activeAdvancedCount} size="sm" />
                  )}
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="flex-1 sm:flex-none"
                  loading={loading}
                  disabled={!topicQuery.trim()}
                  icon={<Wind className="h-3.5 w-3.5" />}
                >
                  {isEn ? "Explore" : "探索趋势"}
                </Button>
              </div>
            </div>

            {expanded && (
              <div className="mt-2 rounded-xl border-t border-neutral-100 bg-neutral-50 px-3 py-3 text-left dark:border-neutral-800 dark:bg-neutral-900">
                <div className="fp-disclosure-grid">
                  <div className="space-y-2">
                    <Select
                      label={isEn ? "Method Overlay (Optional)" : "交叉方法范式（可选）"}
                      size="sm"
                      options={methodOptions}
                      value={overlayMethodId || "__none__"}
                      onChange={(val) => setOverlayMethodId(val === "__none__" ? "" : val)}
                    />
                    {overlayMethodId === "custom" && (
                      <TextField
                        size="sm"
                        value={customOverlayQuery}
                        onChange={(e) => setCustomOverlayQuery(e.target.value)}
                        placeholder={
                          isEn
                            ? "Custom overlay query, e.g. causal OR Bayesian"
                            : "输入自定义交叉词，如 causal OR Bayesian"
                        }
                      />
                    )}
                  </div>

                  <TagInput
                    label={isEn ? "Exclude Terms" : "排除干扰词（防歧义）"}
                    optional
                    optionalText={isEn ? "Optional" : "可选"}
                    value={excludeTerms}
                    onChange={setExcludeTerms}
                    max={6}
                    placeholder={isEn ? "Type term & press Enter" : "输入词按回车"}
                  />

                  <div className="pt-1">
                    <Switch
                      placement="end"
                      label={isEn ? "Compare arXiv Lead-Lag" : "叠加 arXiv 前哨时滞"}
                      description={
                        isEn
                          ? "Track 6–12 mo preprint surge ahead of published venues"
                          : "测算预印本提前正刊 6–12 个月的领先剪刀差"
                      }
                      checked={includeArxiv}
                      onChange={(e) => setIncludeArxiv(e.target.checked)}
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <TimeGranularityBar
                    compact
                    config={timeCfg}
                    onChange={setTimeCfg}
                    loading={loading}
                  />
                </div>
              </div>
            )}
          </form>
        </div>

        {liveDomainHint && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
              <Sparkles className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="text-neutral-500 dark:text-neutral-400">
                {isEn ? "Predicted Domain:" : "识别领域："}
              </span>
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                {isEn
                  ? DOMAIN_BY_ID[liveDomainHint.primaryDomain].labelEn
                  : DOMAIN_BY_ID[liveDomainHint.primaryDomain].labelZh}
              </span>
              <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                ({Math.round(liveDomainHint.confidence * 100)}%)
              </span>
            </span>
            {liveDomainHint.recommendedPoolId !== poolId && (
              <button
                type="button"
                onClick={() => setPoolId(liveDomainHint.recommendedPoolId)}
                className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800 hover:bg-teal-100 transition-colors cursor-pointer dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
              >
                {isEn
                  ? `Use Recommended Pool: ${localizePoolShortName(
                      liveDomainHint.recommendedPoolId,
                      liveDomainHint.recommendedPoolId,
                      lang
                    )}`
                  : `切换推荐池：${localizePoolShortName(
                      liveDomainHint.recommendedPoolId,
                      pools.find((p) => p.id === liveDomainHint.recommendedPoolId)?.shortName ||
                        liveDomainHint.recommendedPoolId,
                      lang
                    )}`}
              </button>
            )}
          </div>
        )}

        {onSelectPack && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
            <span className="text-neutral-500 dark:text-neutral-400">{isEn ? "Trending:" : "热门风向："}</span>
            {QUICK_TRY_EXAMPLES.map((item) => (
              <button
                key={item.packId}
                type="button"
                onClick={() => onSelectPack(item.packId)}
                className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 transition hover:border-teal-600/40 hover:bg-teal-50/60 hover:text-teal-800 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:border-teal-500/40 dark:hover:bg-teal-500/15 dark:hover:text-teal-300"
              >
                {isEn ? PACK_EN_MAP[item.packId]?.shortPill || item.labelZh : item.labelZh}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative z-30 mb-5 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative z-30 flex min-w-0 items-center gap-2">
            {onBackToGallery && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={<ArrowLeft className="h-3.5 w-3.5" />}
                onClick={onBackToGallery}
              >
                {isEn ? "Trends" : "广场"}
              </Button>
            )}
            <div className="min-w-0 flex-1 lg:w-56 lg:flex-none">
              <Combobox
                aria-label={isEn ? "Venue pool / discipline" : "底座刊会 / 学科域"}
                options={poolOptions}
                multiple={false}
                value={poolId ? [poolId] : []}
                onChange={(vals) => {
                  if (vals[0]) setPoolId(vals[0]);
                }}
                placeholder={isEn ? "Select pool..." : "选择底座池..."}
                emptyText={isEn ? "No matching pools" : "无匹配底座"}
                selectedLabel={isEn ? "selected" : "项已选"}
                moveKeyLabel={isEn ? "to move" : "移动"}
                pickKeyLabel={isEn ? "to pick" : "选择"}
              />
            </div>
          </div>

          <div className="relative z-20 min-w-0 flex-1">
            <TextField
              aria-label={isEn ? "Research topic boolean query" : "研究方向布尔检索式"}
              type="search"
              size="sm"
              prefix={<Compass className="h-3.5 w-3.5 text-teal-700" />}
              value={topicQuery}
              clearable
              onClear={() => setTopicQuery("")}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
              onChange={(e) => {
                setTopicQuery(e.target.value);
                setShowSuggest(true);
              }}
              placeholder={
                isEn
                  ? "Modify or enter a new English research topic query..."
                  : "修改或输入新的研究方向英文关键词..."
              }
            />
            {showSuggest && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => {
                      setTopicQuery(`"${s.displayName}"`);
                      setShowSuggest(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-teal-50 dark:hover:bg-teal-500/15"
                  >
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">{s.displayName}</span>
                    <span className="font-mono-num text-[11px] text-neutral-500 dark:text-neutral-400">
                      {s.worksCount.toLocaleString("en-US")} {isEn ? "works" : "篇"}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              iconRight={
                expanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )
              }
              onClick={() => setExpanded((v) => !v)}
            >
              <span>{isEn ? "Overlay & Exclude" : "交叉与排除"}</span>
              {activeAdvancedCount > 0 && (
                <Badge tone="info" count={activeAdvancedCount} size="sm" />
              )}
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={loading}
              disabled={!topicQuery.trim()}
              icon={<Wind className="h-3.5 w-3.5" />}
            >
              {isEn ? "Analyze" : "测风向"}
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="border-t border-neutral-100 pt-3 dark:border-neutral-800">
            <div className="fp-disclosure-grid">
              <div className="space-y-2">
                <Select
                  label={isEn ? "Method Overlay (Optional)" : "交叉方法范式（可选）"}
                  size="sm"
                  options={methodOptions}
                  value={overlayMethodId || "__none__"}
                  onChange={(val) => setOverlayMethodId(val === "__none__" ? "" : val)}
                />
                {overlayMethodId === "custom" && (
                  <TextField
                    size="sm"
                    value={customOverlayQuery}
                    onChange={(e) => setCustomOverlayQuery(e.target.value)}
                    placeholder={
                      isEn
                        ? "Custom overlay query, e.g. causal OR Bayesian"
                        : "输入自定义交叉词，如 causal OR Bayesian"
                    }
                  />
                )}
              </div>

              <TagInput
                label={isEn ? "Exclude Terms" : "排除干扰词（防跨学科歧义）"}
                optional
                optionalText={isEn ? "Optional" : "可选"}
                value={excludeTerms}
                onChange={setExcludeTerms}
                max={6}
                placeholder={isEn ? "Type term & press Enter, e.g. survey" : "输入词按回车，如 survey"}
              />

              <div className="pt-1">
                  <Switch
                    placement="end"
                    label={isEn ? "Compare arXiv Lead-Lag" : "叠加 arXiv 前哨时滞"}
                    description={
                      isEn
                        ? "Benchmark preprints vs. peer-reviewed venue acceptance pace"
                        : "同步对比预印本与正式刊会节奏"
                    }
                    checked={includeArxiv}
                    onChange={(e) => setIncludeArxiv(e.target.checked)}
                  />
                </div>
              </div>
              <div className="mt-3">
                <TimeGranularityBar
                  compact
                  config={timeCfg}
                  onChange={setTimeCfg}
                  loading={loading}
                />
              </div>
            </div>
          )}
      </form>
    </div>
  );
}
