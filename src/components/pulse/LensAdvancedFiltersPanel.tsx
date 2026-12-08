import "@/deferred-ui.css";
import { useMemo } from "react";
import { AnimatedCollapse } from "@/components/ui/animated-collapse";
import { Select, type SelectOption } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TagInput } from "@/components/ui/tag-input";
import { TextField } from "@/components/ui/text-field";
import { METHOD_OVERLAY_PRESETS } from "../../shared/analytics";
import {
  PREPRINT_SERVERS,
  PREPRINT_SERVER_IDS,
  resolvePoolPreprintServer,
} from "../../shared/realmsPreprints";
import { METHOD_GROUP_I18N } from "../../i18n/catalog";
import type {
  AnyAcademicDomainId,
  PreprintServerId,
  TimeAxisConfig,
} from "../../types/lens";
import { TimeGranularityBar } from "./TimeGranularityBar";

interface LensAdvancedFiltersPanelProps {
  variant: "hero" | "explore";
  isEn: boolean;
  poolId: string;
  primaryDomain?: AnyAcademicDomainId | null;
  overlayMethodId: string;
  onChangeOverlayMethodId: (val: string) => void;
  customOverlayQuery: string;
  onChangeCustomOverlayQuery: (val: string) => void;
  excludeTerms: string[];
  onChangeExcludeTerms: (vals: string[]) => void;
  includeArxiv: boolean;
  onChangeIncludeArxiv: (checked: boolean) => void;
  preprintServer: PreprintServerId | "auto";
  onChangePreprintServer: (val: PreprintServerId | "auto") => void;
  timeCfg: TimeAxisConfig;
  onChangeTimeCfg: (cfg: TimeAxisConfig) => void;
  loading: boolean;
}

export function LensAdvancedFiltersPanel({
  variant,
  isEn,
  poolId,
  primaryDomain,
  overlayMethodId,
  onChangeOverlayMethodId,
  customOverlayQuery,
  onChangeCustomOverlayQuery,
  excludeTerms,
  onChangeExcludeTerms,
  includeArxiv,
  onChangeIncludeArxiv,
  preprintServer,
  onChangePreprintServer,
  timeCfg,
  onChangeTimeCfg,
  loading,
}: LensAdvancedFiltersPanelProps) {
  const isHero = variant === "hero";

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

  const routed = PREPRINT_SERVERS[resolvePoolPreprintServer(poolId, primaryDomain, preprintServer)];
  const autoRouted = PREPRINT_SERVERS[resolvePoolPreprintServer(poolId, primaryDomain, "auto")];

  return (
    <div
      className={
        isHero
          ? "mt-2 rounded-xl border-t border-neutral-100 bg-neutral-50 px-3 py-3 text-left dark:border-neutral-800 dark:bg-neutral-900"
          : "border-t border-neutral-100 pt-3 dark:border-neutral-800"
      }
    >
      <div className="fp-disclosure-grid">
        <div className="space-y-2">
          <Select
            label={isEn ? "Method Overlay (Optional)" : "交叉方法范式（可选）"}
            size="sm"
            options={methodOptions}
            value={overlayMethodId || "__none__"}
            onChange={(val) => onChangeOverlayMethodId(val === "__none__" ? "" : val)}
          />
          <AnimatedCollapse open={overlayMethodId === "custom"}>
            <TextField
              size="sm"
              value={customOverlayQuery}
              onChange={(e) => onChangeCustomOverlayQuery(e.target.value)}
              placeholder={
                isEn
                  ? "Custom overlay query, e.g. causal OR Bayesian"
                  : "输入自定义交叉词，如 causal OR Bayesian"
              }
            />
          </AnimatedCollapse>
        </div>

        <TagInput
          label={
            isHero
              ? isEn
                ? "Exclude Terms"
                : "排除干扰词（防歧义）"
              : isEn
                ? "Exclude Terms"
                : "排除干扰词（防跨学科歧义）"
          }
          optional
          optionalText={isEn ? "Optional" : "可选"}
          value={excludeTerms}
          onChange={onChangeExcludeTerms}
          max={6}
          placeholder={
            isHero
              ? isEn
                ? "Type term & press Enter"
                : "输入词按回车"
              : isEn
                ? "Type term & press Enter, e.g. survey"
                : "输入词按回车，如 survey"
          }
        />

        {isHero ? (
          <div className="space-y-1.5 pt-1">
            <Switch
              placement="end"
              label={
                isEn
                  ? `Preprint Lead-Lag (${preprintServer === "auto" ? `Auto: ${routed.label}` : routed.label})`
                  : `叠加预印本前哨 (${preprintServer === "auto" ? `自动路由: ${routed.labelZh}` : routed.labelZh})`
              }
              description={
                isEn
                  ? "Auto-routes arXiv / bioRxiv / medRxiv / ChemRxiv / SSRN / PsyArXiv"
                  : "按底座自动匹配 arXiv / bioRxiv / medRxiv / ChemRxiv / SSRN / PsyArXiv"
              }
              checked={includeArxiv}
              onChange={(e) => onChangeIncludeArxiv(e.target.checked)}
            />
            <AnimatedCollapse open={includeArxiv}>
              <div className="flex flex-wrap items-center gap-1.5 pl-0.5 pt-0.5">
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  {isEn ? "Source:" : "预印本源："}
                </span>
                <select
                  aria-label={isEn ? "Preprint repository override" : "选择预印本仓库"}
                  value={preprintServer}
                  onChange={(e) =>
                    onChangePreprintServer(e.target.value as PreprintServerId | "auto")
                  }
                  className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-800 focus:border-teal-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  <option value="auto">
                    {isEn
                      ? `Auto (${autoRouted.label})`
                      : `自动 (${autoRouted.labelZh})`}
                  </option>
                  {PREPRINT_SERVER_IDS.map((sid) => (
                    <option key={sid} value={sid}>
                      {PREPRINT_SERVERS[sid].label}
                    </option>
                  ))}
                </select>
              </div>
            </AnimatedCollapse>
          </div>
        ) : (
          <div className="pt-1">
            <Switch
              placement="end"
              label={
                isEn
                  ? `Preprint (${preprintServer === "auto" ? `Auto: ${routed.label}` : routed.label})`
                  : `预印本 (${preprintServer === "auto" ? `自动: ${routed.labelZh}` : routed.labelZh})`
              }
              description={
                isEn
                  ? "Benchmark preprints vs. peer-reviewed venue acceptance pace"
                  : "同步对比预印本与正式刊会节奏"
              }
              checked={includeArxiv}
              onChange={(e) => onChangeIncludeArxiv(e.target.checked)}
            />
          </div>
        )}
      </div>
      <div className="mt-3">
        <TimeGranularityBar
          compact
          config={timeCfg}
          onChange={onChangeTimeCfg}
          loading={loading}
        />
      </div>
    </div>
  );
}

export default LensAdvancedFiltersPanel;
