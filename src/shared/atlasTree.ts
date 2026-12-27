import type { KnowledgeRealmId } from "../types/lens";
import {
  fieldMeta,
  fieldNames,
  fieldNamesEn,
  pct,
  snapshot,
  sum,
  topicLabels,
  years,
} from "./fieldEvidence";
import { type Dimension, type Scope, readScope } from "./atlasScope";
import zhSubfields from "../data/subfields.zh.json";

type RawTopic = [number, number, string, number[], number[], number[]];
export interface RawAtlas {
  date: string;
  years: number[];
  types: string[];
  subfields: Record<string, [number, number, string]>;
  topics: RawTopic[];
}
export type TopicRecord = {
  realm: KnowledgeRealmId;
  field: string;
  subfield: string;
  topic: string;
  volume: number[];
  high: number[];
  retracted: number[];
};
export type AtlasIndex = {
  records: TopicRecord[];
  labels: Record<string, [string, string]>;
};
export type Step = { by: Dimension; id: string };
export type Summary = {
  total: number;
  high: number;
  retracted: number;
  growth: number | null;
  impact: number;
  risk: number;
  series: number[];
  prior: number;
};
export type Branch = Summary &
  Step & {
    scope: Scope;
    mini: { id: string; total: number }[];
    more?: number;
  };
export type Measure = "total" | "growth" | "impact" | "risk";
export const groups: Record<Dimension, [string, string]> = {
  realm: ["学科板块", "Discipline"],
  field: ["一级学科", "Field"],
  subfield: ["子学科", "Subfield"],
  topic: ["研究主题", "Topic"],
  year: ["发表年份", "Year"],
  type: ["文献类型", "Publication type"],
};
const typeLabels: Record<string, [string, string]> = {
  article: ["期刊文章", "Articles"],
  review: ["综述", "Reviews"],
  "conference-paper": ["会议论文", "Conference papers"],
};
const nTypes = snapshot.types.length;
const byField = new Map<string, KnowledgeRealmId>();
for (const [key, value] of Object.entries(snapshot.realms)) {
  for (const f of value.fields) byField.set(String(f), key as KnowledgeRealmId);
}

export function indexAtlas(data: RawAtlas, topicZh: Record<string, string> = {}): AtlasIndex {
  if (
    data.date !== snapshot.asOf ||
    data.years.join() !== [years[0] - 1, ...years].join() ||
    data.types.join() !== snapshot.types.join()
  )
    throw Error("Mismatched atlas snapshot");
  const labels: AtlasIndex["labels"] = { ...fieldMeta, ...typeLabels };
  for (const f of byField.keys()) labels[f] = [fieldNames[+f - 11], fieldNamesEn[+f - 11]];
  for (const [sid, meta] of Object.entries(data.subfields)) {
    labels["S" + sid] = [zhSubfields[sid as keyof typeof zhSubfields] || meta[2], meta[2]];
  }
  const records: TopicRecord[] = [];
  for (const [id, sid, name, volume, high, retracted] of data.topics) {
    const field = String(data.subfields[sid][0]),
      realm = byField.get(field);
    if (!realm || volume.length !== nTypes * data.years.length) throw Error("Invalid taxonomy");
    const topic = "T" + id;
    labels[topic] = [topicZh[id] || topicLabels[name] || name, name];
    records.push({ realm, field, subfield: String(sid), topic, volume, high, retracted });
  }
  return { records, labels };
}

export function labelOf(index: AtlasIndex, step: Step, en: boolean): string {
  if (step.by === "year") return step.id + (+step.id === years.at(-1) ? "*" : "") + (en ? "" : " 年");
  return index.labels[(step.by === "subfield" ? "S" : "") + step.id]?.[en ? 1 : 0] || step.id;
}
export function pathScope(path: Step[]): Scope {
  return Object.fromEntries(path.map((s) => [s.by, s.id]));
}

export function available(scope: Scope): Dimension[] {
  if (scope.topic) return [];
  const options: Dimension[] = [];
  if (scope.subfield) options.push("topic");
  else if (
    scope.field ||
    (scope.realm && snapshot.realms[scope.realm as KnowledgeRealmId].fields.length === 1)
  ) {
    // Singleton fields such as Computer Science don't require a second click.
    options.push("subfield");
  } else if (scope.realm) options.push("field");
  else options.push("realm", "field");
  if (!scope.year) options.push("year");
  if (!scope.type) options.push("type");
  return options;
}

function inScope(row: TopicRecord, scope: Scope): boolean {
  return (
    (!scope.realm || scope.realm === row.realm) &&
    (!scope.field || scope.field === row.field) &&
    (!scope.subfield || scope.subfield === row.subfield) &&
    (!scope.topic || scope.topic === row.topic)
  );
}
const visibleYears = years.slice(0, -1).map(String);
export function summarize(records: TopicRecord[], scope: Scope): Summary {
  // Bin 0 is the preceding baseline, bins 1..5 are completed years,
  // and the last bin is shown only as a provisional chart point.
  const all = Array(years.length + 1).fill(0) as number[];
  const end = scope.year ? years.indexOf(+scope.year) + 1 : years.length - 1;
  const start = scope.year ? end : 1;
  const offset = scope.type ? snapshot.types.indexOf(scope.type) : 0;
  const width = scope.type ? 1 : nTypes;
  let high = 0,
    retracted = 0;
  for (const row of records) {
    for (let bin = 0; bin < all.length; bin++) {
      const first = bin * nTypes + offset;
      for (let k = first; k < first + width; k++) {
        all[bin] += row.volume[k];
        if (bin >= start && bin <= end) {
          high += row.high[k];
          retracted += row.retracted[k];
        }
      }
    }
  }
  const total = sum(all.slice(start, end + 1));
  return {
    total,
    high,
    retracted,
    growth: end === years.length ? null : pct(all[end - 1], all[end]),
    prior: all[end - 1],
    impact: total ? (high * 100) / total : 0,
    risk: total ? (retracted * 10000) / total : 0,
    series: all.slice(1),
  };
}

// Partitions are mutually exclusive: never add the same publication to two
// topics just because it has multiple secondary tags.
function partition(records: TopicRecord[], scope: Scope, by: Dimension) {
  const parts = new Map<string, TopicRecord[]>();
  if (by === "year" || by === "type") {
    for (const id of by === "year" ? visibleYears : snapshot.types) parts.set(id, records);
  } else {
    for (const row of records) {
      const id = row[by];
      const part = parts.get(id);
      if (part) part.push(row);
      else parts.set(id, [row]);
    }
  }
  return [...parts]
    .map(([id, rows]) => {
      const childScope = { ...scope, [by]: id };
      return { id, rows, scope: childScope, stats: summarize(rows, childScope) };
    })
    .filter((x) => x.stats.total > 0)
    .sort((a, b) => b.stats.total - a.stats.total || a.id.localeCompare(b.id));
}

export function buildLevel(index: AtlasIndex, scope: Scope, by: Dimension | undefined) {
  const records = index.records.filter((r) => inScope(r, scope));
  const summary = summarize(records, scope);
  const children: Branch[] = [];
  if (by) {
    for (const part of partition(records, scope, by)) {
      const next = available(part.scope)[0];
      const mini = !next
        ? []
        : partition(part.rows, part.scope, next).map((p) => ({ id: p.id, total: p.stats.total }));
      children.push({ by, id: part.id, scope: part.scope, ...part.stats, mini });
    }
  }
  return { summary, children };
}

export function previewTopics(index: AtlasIndex, scope: Scope, n: number) {
  return partition(
    index.records.filter((r) => inScope(r, scope)),
    scope,
    "topic"
  )
    .slice(0, n)
    .map((t) => ({ by: "topic" as const, id: t.id, total: t.stats.total }));
}

// The tail stays proportional and opens as another map, rather than getting
// lost as unselectable one-pixel cells. The table always shows every child.
export function mapPage(all: Branch[], offset: number, limit: number) {
  const items = all.slice(offset);
  if (items.length <= limit) return items;
  const head = items.slice(0, limit - 1),
    rest = items.slice(limit - 1);
  const total = sum(rest.map((n) => n.total)),
    high = sum(rest.map((n) => n.high)),
    retracted = sum(rest.map((n) => n.retracted));
  const series = years.map((_, i) => sum(rest.map((n) => n.series[i])));
  const prior = sum(rest.map((n) => n.prior));
  const end = rest[0].scope.year ? years.indexOf(Number(rest[0].scope.year)) : years.length - 2;
  head.push({
    by: rest[0].by,
    id: "remaining",
    scope: {},
    more: rest.length,
    total,
    high,
    retracted,
    series,
    prior,
    impact: (100 * high) / total,
    risk: (10000 * retracted) / total,
    growth: end === years.length - 1 ? null : pct(prior, series[end]),
    mini: rest.map((n) => ({ id: n.id, total: n.total })),
  });
  return head;
}

export function parseTrail(text: string, index: AtlasIndex): Step[] {
  const path: Step[] = [];
  if (!text) return path;
  const parts = text.split("~");
  if (parts.length > 6) return [];
  for (const pair of parts) {
    const [by, id] = pair.split(":") as [Dimension, string];
    if (!id || !available(pathScope(path)).includes(by)) return [];
    const step = { by, id };
    const scope = pathScope([...path, step]);
    if (!readScope(new URLSearchParams(scope)) || !index.records.some((row) => inScope(row, scope)))
      return [];
    path.push(step);
  }
  return path;
}

// Resolve a name to its actual taxonomy trail; no generative inference or
// fuzzy fallback is used to decide which papers belong to a layer.
export function locate(index: AtlasIndex, input: string, scope: Scope) {
  const q = input.trim().toLowerCase();
  if (!q) return [];
  const found = new Map<string, { step: Step; path: Step[]; rank: number; total: number }>();
  for (const row of index.records) {
    if (!inScope(row, scope)) continue;
    const target: Step[] = [];
    let amount: number | undefined;
    for (const by of ["realm", "field", "subfield", "topic"] as const) {
      if (scope[by] || (by === "realm" && scope.field)) continue;
      const id = row[by];
      // The field under a single-field branch is already implied.
      if (by === "field" && snapshot.realms[row.realm].fields.length === 1) continue;
      const step = { by, id };
      target.push(step);
      const titles = [id, labelOf(index, step, true), labelOf(index, step, false)];
      if (by === "realm" && snapshot.realms[row.realm].fields.length === 1) {
        titles.push(row.field, ...index.labels[row.field]);
      }
      const names = titles.map((s) => s.toLowerCase());
      if (!names.some((name) => name.includes(q))) continue;
      amount ??= summarize([row], scope).total;
      if (!amount) continue;
      const key = by + ":" + id;
      const existing = found.get(key);
      if (existing) {
        existing.total += amount;
        continue;
      }
      const rank = names.includes(q) ? 0 : names.some((name) => name.startsWith(q)) ? 1 : 2;
      found.set(key, { step, path: [...target], rank, total: amount });
    }
  }
  return [...found.values()].sort((a, b) => a.rank - b.rank || b.total - a.total).slice(0, 10);
}
