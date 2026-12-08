import "@/deferred-ui.css";
import { useMemo } from "react";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { useI18n } from "../../i18n/context";
import { localizePool } from "../../i18n/catalog";
import type { VenuePoolMeta } from "../../types/lens";

export interface PoolSelectorComboboxProps {
  selectorVariant: "hero" | "explore";
  pools: VenuePoolMeta[];
  poolId: string;
  onSelectPool: (nextPoolId: string) => void;
}

export default function PoolSelectorCombobox({
  selectorVariant,
  pools,
  poolId,
  onSelectPool,
}: PoolSelectorComboboxProps) {
  const { lang, isEn } = useI18n();

  const visibleTreePools = useMemo(
    () =>
      pools
        .filter((p) => !p.hiddenFromTree)
        .sort((a, b) => (a.treeOrder ?? 999) - (b.treeOrder ?? 999)),
    [pools]
  );

  const defaultExpandedPoolIds = useMemo(() => {
    const byId = new Map(visibleTreePools.map((p) => [p.id, p]));
    const expanded = new Set<string>(["field-all-global"]);
    let cur = byId.get(poolId);
    const guard = new Set<string>();
    while (cur?.parentId && !guard.has(cur.id)) {
      guard.add(cur.id);
      expanded.add(cur.parentId);
      cur = byId.get(cur.parentId);
    }
    return Array.from(expanded);
  }, [visibleTreePools, poolId]);

  const poolOptions: ComboboxOption[] = useMemo(() => {
    const childrenByParent = new Map<string, VenuePoolMeta[]>();
    for (const p of visibleTreePools) {
      if (p.parentId) {
        const list = childrenByParent.get(p.parentId) ?? [];
        list.push(p);
        childrenByParent.set(p.parentId, list);
      }
    }

    const groupName = isEn
      ? "Global Root ⊃ 8 Realms ⊃ Flagships ⊃ Subfields"
      : "全球全学科总库 ⊃ 八大知识总域 ⊃ 域顶刊全集 ⊃ 细分顶刊";

    return visibleTreePools.map((raw) => {
      const p = localizePool(raw, lang);
      const children = childrenByParent.get(raw.id) ?? [];
      const tot25 = raw.totalByYear?.["2025"] || 0;

      let hint: string;
      if (raw.id === "field-all-global") {
        hint = isEn ? "250M+ works" : "2.5亿+";
      } else if (raw.kind === "openalex_field") {
        hint = isEn
          ? tot25 >= 1_000_000
            ? `${(tot25 / 1_000_000).toFixed(2)}M/yr`
            : `${Math.round(tot25 / 1000)}k/yr`
          : tot25 >= 1_000_000
            ? `${(tot25 / 10_000).toFixed(0)}万/年`
            : `${(tot25 / 10_000).toFixed(1)}万/年`;
      } else {
        hint = isEn ? `${p.venueCount} venues` : `${p.venueCount} 刊`;
      }

      let branchBadge: string | undefined;
      if (raw.id === "field-all-global") {
        branchBadge = isEn ? "CNS + 8 Realms" : "CNS + 8大总域";
      } else if (raw.treeDepth === 1 && children.length > 0) {
        const flagship = children[0];
        branchBadge = isEn
          ? `Top ${flagship.venueCount}`
          : `顶刊 ${flagship.venueCount}刊`;
      } else if (children.length > 0) {
        branchBadge = isEn ? `${children.length} subfields` : `${children.length}个细分`;
      }

      const glossaryWords = (raw.issnGlossary || [])
        .slice(0, 12)
        .map((g) => g.name)
        .join(" ");

      return {
        value: p.id,
        label: p.shortName,
        hint,
        group: groupName,
        parentValue: raw.parentId || undefined,
        branchBadge,
        keywords: `${raw.shortName} ${raw.name} ${p.name} ${p.disciplineTag} ${p.edition} ${glossaryWords}`,
      };
    });
  }, [visibleTreePools, lang, isEn]);

  return (
    <Combobox
      defaultOpen
      aria-label={
        selectorVariant === "hero"
          ? isEn
            ? "Select venue pool or field"
            : "选择刊会或学科底座"
          : isEn
            ? "Venue pool / discipline"
            : "底座刊会 / 学科域"
      }
      options={poolOptions}
      multiple={false}
      value={poolId ? [poolId] : []}
      defaultExpandedValues={defaultExpandedPoolIds}
      onChange={(vals) => {
        if (vals[0]) onSelectPool(vals[0]);
      }}
      placeholder={
        selectorVariant === "hero"
          ? isEn
            ? "Select venue pool..."
            : "选择刊会底座..."
          : isEn
            ? "Select pool..."
            : "选择底座池..."
      }
      emptyText={isEn ? "No matching pools" : "无匹配底座"}
      selectedLabel={isEn ? "selected" : "项已选"}
      moveKeyLabel={isEn ? "to move" : "移动"}
      pickKeyLabel={isEn ? "to pick" : "选择"}
      branchToggleLabel={(exp, cnt) =>
        isEn ? (exp ? "Hide" : `${cnt} items`) : exp ? "收起" : `${cnt}项`
      }
    />
  );
}
