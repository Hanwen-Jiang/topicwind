import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Compass, Search, SlidersHorizontal, Wind } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Select, type SelectOption } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TagInput } from "@/components/ui/tag-input";
import { TextField } from "@/components/ui/text-field";
import { METHOD_OVERLAY_PRESETS } from "../../shared/analytics";
import type { LensQuerySpec, VenuePoolMeta } from "../../types/lens";

interface ThreeSlotLensBarProps {
  pools: VenuePoolMeta[];
  spec: LensQuerySpec;
  loading: boolean;
  onRunQuery: (nextSpec: LensQuerySpec) => void;
  showQuickTry?: boolean;
  onSelectPack?: (packId: string) => void;
}

interface SuggestItem {
  id: string;
  displayName: string;
  worksCount: number;
}

const POOL_GROUP_LABELS: Record<VenuePoolMeta["group"], string> = {
  cs_venues: "计算机顶会与顶刊",
  cross_flagship: "跨学科旗舰顶刊",
  global_fields: "OpenAlex 开放全学科域",
};

const QUICK_TRY_EXAMPLES = [
  { label: "大模型推理 · RL", packId: "llm-reasoning-rl" },
  { label: "具身智能 · VLA", packId: "embodied-vla" },
  { label: "空间单细胞 · CNS", packId: "spatial-single-cell" },
  { label: "钙钛矿与固态电池", packId: "perovskite-solid-battery" },
  { label: "AI 蛋白设计", packId: "ai4science-protein" },
  { label: "生成式 AI × 劳动经济学", packId: "genai-econ-labor" },
];

export function ThreeSlotLensBar({
  pools,
  spec,
  loading,
  onRunQuery,
  showQuickTry = false,
  onSelectPack,
}: ThreeSlotLensBarProps) {
  const [poolId, setPoolId] = useState(spec.poolId);
  const [topicQuery, setTopicQuery] = useState(spec.topicQuery);
  const [excludeTerms, setExcludeTerms] = useState<string[]>(spec.excludeTerms);
  const [overlayMethodId, setOverlayMethodId] = useState(spec.overlayMethodId || "");
  const [customOverlayQuery, setCustomOverlayQuery] = useState(
    spec.overlayMethodId === "custom" ? spec.overlayQuery || "" : ""
  );
  const [includeArxiv, setIncludeArxiv] = useState(spec.includeArxiv);
  const [expanded, setExpanded] = useState(false);

  const [suggestions, setSuggestions] = useState<SuggestItem[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);

  useEffect(() => {
    setPoolId(spec.poolId);
    setTopicQuery(spec.topicQuery);
    setExcludeTerms(spec.excludeTerms);
    setOverlayMethodId(spec.overlayMethodId || "");
    if (spec.overlayMethodId === "custom") {
      setCustomOverlayQuery(spec.overlayQuery || "");
    }
    setIncludeArxiv(spec.includeArxiv);
  }, [spec]);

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
      pools.map((p) => ({
        value: p.id,
        label: p.shortName,
        hint: p.kind === "openalex_field" ? p.disciplineTag : `${p.venueCount} 刊`,
        group: POOL_GROUP_LABELS[p.group],
        keywords: `${p.name} ${p.disciplineTag} ${p.edition}`,
      })),
    [pools]
  );

  const methodOptions: SelectOption[] = useMemo(
    () => [
      { value: "__none__", label: "不叠加交叉方法", description: "仅分析目标研究方向与底座池" },
      ...METHOD_OVERLAY_PRESETS.map((m) => ({
        value: m.id,
        label: m.shortLabel,
        description: m.group === "ai_computing" ? "AI 与计算范式" : "跨学科研究方法",
      })),
      { value: "custom", label: "自定义第二交叉词", description: "手动输入 Topic B 布尔式" },
    ],
    []
  );

  const activeAdvancedCount =
    (overlayMethodId ? 1 : 0) + (excludeTerms.length > 0 ? 1 : 0) + (includeArxiv ? 1 : 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicQuery.trim()) return;
    setShowSuggest(false);
    const preset = METHOD_OVERLAY_PRESETS.find((m) => m.id === overlayMethodId);
    onRunQuery({
      poolId,
      topicQuery: topicQuery.trim(),
      topicLabel: topicQuery.replace(/[()"]/g, "").trim().slice(0, 32),
      excludeTerms,
      overlayMethodId: overlayMethodId || undefined,
      overlayQuery:
        overlayMethodId === "custom"
          ? customOverlayQuery.trim() || undefined
          : preset?.query,
      includeArxiv,
      windowKey: spec.windowKey,
    });
  };

  return (
    <div className="mb-6 space-y-2.5">
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]">
        <form onSubmit={handleSubmit}>
          {/* 21st-style unified joined command bar */}
          <div className="tw-command-bar p-2">
            {/* Slot 1: Base Pool */}
            <div className="min-w-0 px-2 py-1 lg:border-r lg:border-slate-200/80 lg:pr-3">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500">
                <Compass className="h-3 w-3 text-teal-700" />
                <span>01 · 刊会 / 学科底座</span>
              </div>
              <Combobox
                aria-label="底座刊会 / 学科域"
                options={poolOptions}
                multiple={false}
                value={poolId ? [poolId] : []}
                onChange={(vals) => {
                  if (vals[0]) setPoolId(vals[0]);
                }}
                placeholder="选择底座池..."
              />
            </div>

            {/* Slot 2: Topic Query + Live Autocomplete */}
            <div className="relative min-w-0 px-2 py-1 lg:px-3">
              <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wider text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Search className="h-3 w-3 text-teal-700" />
                  <span>02 · 研究方向 / 英文布尔检索式</span>
                </span>
                <span className="hidden font-normal text-slate-400 sm:inline">
                  支持 AND / OR / 引号短语
                </span>
              </div>
              <TextField
                aria-label="研究方向 / 英文布尔检索式"
                type="search"
                size="md"
                value={topicQuery}
                clearable
                onClear={() => setTopicQuery("")}
                onFocus={() => setShowSuggest(true)}
                onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
                onChange={(e) => {
                  setTopicQuery(e.target.value);
                  setShowSuggest(true);
                }}
                placeholder='如 "spatial transcriptomics" OR organoid OR embodied AI'
              />
              {showSuggest && suggestions.length > 0 && (
                <div className="absolute left-2 right-2 top-full z-40 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-xl">
                  <div className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                    OpenAlex 权威主题联想（点击填入）
                  </div>
                  {suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onMouseDown={() => {
                        setTopicQuery(`"${s.displayName}"`);
                        setShowSuggest(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-teal-50/70"
                    >
                      <span className="font-medium text-slate-800">{s.displayName}</span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {s.worksCount.toLocaleString()} 篇
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Slot 3: Advanced Disclosure + Primary Action */}
            <div className="flex items-end gap-2 px-2 py-1 lg:border-l lg:border-slate-200/80 lg:pl-3">
              <Button
                type="button"
                variant="secondary"
                size="md"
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
                <span>交叉与纠偏</span>
                {activeAdvancedCount > 0 && (
                  <Badge tone="info" count={activeAdvancedCount} size="sm" />
                )}
              </Button>

              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={loading}
                disabled={!topicQuery.trim()}
                icon={<Wind className="h-3.5 w-3.5" />}
              >
                测风向
              </Button>
            </div>
          </div>

          {expanded && (
            <div className="border-t border-slate-100 bg-slate-50/55 px-4 py-3.5 rounded-b-2xl">
              <div className="fp-disclosure-grid">
                <div className="space-y-2">
                  <Select
                    label="03 · 交叉方法范式（可选）"
                    size="md"
                    options={methodOptions}
                    value={overlayMethodId || "__none__"}
                    onChange={(val) => setOverlayMethodId(val === "__none__" ? "" : val)}
                  />
                  {overlayMethodId === "custom" && (
                    <TextField
                      size="sm"
                      value={customOverlayQuery}
                      onChange={(e) => setCustomOverlayQuery(e.target.value)}
                      placeholder="输入自定义交叉词，如 causal OR Bayesian"
                    />
                  )}
                </div>

                <TagInput
                  label="排除干扰词（防跨学科歧义）"
                  optional
                  value={excludeTerms}
                  onChange={setExcludeTerms}
                  max={6}
                  placeholder="输入词按回车，如 seizure"
                />

                <div className="pt-1">
                  <Switch
                    placement="end"
                    label="叠加 arXiv 前哨时滞"
                    description="对比预印本增速与正刊录用，识别 6–12 个月早鸟风口"
                    checked={includeArxiv}
                    onChange={(e) => setIncludeArxiv(e.target.checked)}
                  />
                </div>
              </div>
            </div>
          )}
        </form>
      </div>

      {showQuickTry && onSelectPack && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs">
          <span className="font-medium text-slate-400">一键试看：</span>
          {QUICK_TRY_EXAMPLES.map((item) => (
            <button
              key={item.packId}
              type="button"
              onClick={() => onSelectPack(item.packId)}
              className="rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-0.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50/70 hover:text-teal-800"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
