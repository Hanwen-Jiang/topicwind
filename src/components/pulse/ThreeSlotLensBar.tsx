import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Search, SlidersHorizontal, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

export function ThreeSlotLensBar({
  pools,
  spec,
  loading,
  onRunQuery,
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
    <Card className="mb-6">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="fp-composer-grid">
          {/* Slot 1: Base Pool */}
          <div className="min-w-0">
            <Combobox
              label="底座刊会 / 学科域"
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
          <div className="relative min-w-0">
            <TextField
              label="研究方向 / 英文布尔检索式"
              type="search"
              size="md"
              prefix={<Search className="h-3.5 w-3.5 text-slate-400" />}
              value={topicQuery}
              clearable
              onClear={() => setTopicQuery("")}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
              onChange={(e) => {
                setTopicQuery(e.target.value);
                setShowSuggest(true);
              }}
              placeholder='如 organoid OR "spatial transcriptomics" OR embodied AI'
            />
            {showSuggest && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-lg">
                <div className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                  OpenAlex 权威话题联想
                </div>
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => {
                      setTopicQuery(`"${s.displayName}"`);
                      setShowSuggest(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-slate-100"
                  >
                    <span className="font-medium text-slate-800">{s.displayName}</span>
                    <span className="tabular-nums text-[11px] text-slate-400">
                      {s.worksCount.toLocaleString()} 篇
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Progressive Disclosure Toggle */}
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

          {/* Primary Submit */}
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={loading}
            disabled={!topicQuery.trim()}
            icon={<Zap className="h-3.5 w-3.5" />}
          >
            实时分析
          </Button>
        </div>

        {expanded && (
          <div className="border-t border-slate-100 pt-3.5">
            <div className="fp-disclosure-grid">
              <div className="space-y-2">
                <Select
                  label="交叉方法范式（可选）"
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
                label="排除干扰词（防假阳性）"
                optional
                value={excludeTerms}
                onChange={setExcludeTerms}
                max={6}
                placeholder="输入关键词按回车，如 seizure"
              />

              <div className="pt-1">
                <Switch
                  placement="end"
                  label="叠加 arXiv 前哨对比"
                  description="同步拉取 arXiv 预印本增长，测算 6–12 个月领先剪刀差"
                  checked={includeArxiv}
                  onChange={(e) => setIncludeArxiv(e.target.checked)}
                />
              </div>
            </div>
          </div>
        )}
      </form>
    </Card>
  );
}
