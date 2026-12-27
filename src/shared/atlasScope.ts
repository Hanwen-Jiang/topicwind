import type { KnowledgeRealmId } from "../types/lens";
import type { DiscoveryPaper } from "../types/discovery";
import { fullEnd, snapshot, years } from "./fieldEvidence";

export const dimensions = ["realm", "field", "subfield", "topic", "year", "type"] as const;
export type Dimension = (typeof dimensions)[number];
export type Scope = Partial<Record<Dimension, string>>;
export type PaperSubset = "all" | "high" | "retracted";
export type PaperOrder = "cited" | "recent";
export const pageSize = 12;

export interface AtlasPaper extends Omit<
  DiscoveryPaper,
  "paths" | "matched" | "score" | "match" | "sources"
> {
  topic: string;
  topicId: string;
  fieldId: string;
  subfieldId: string;
  authorCount: number;
  date: string;
}

export interface PaperPage {
  total: number;
  papers: AtlasPaper[];
  nextCursor: string | null;
  asOf: string;
}

// Each segment is the actual OpenAlex field of the primary topic. Display
// names are deliberately never used as query clauses.
export function scopeParams(scope: Scope) {
  const params = new URLSearchParams();
  for (const key of dimensions) if (scope[key]) params.set(key, scope[key]!);
  return params;
}

export function readScope(params: URLSearchParams): Scope | null {
  const scope: Scope = {};
  for (const key of dimensions) {
    const value = params.get(key);
    if (value == null) continue;
    if (key === "realm" && !Object.prototype.hasOwnProperty.call(snapshot.realms, value)) return null;
    if (key === "field" && !Object.prototype.hasOwnProperty.call(snapshot.fields, value)) return null;
    if (key === "subfield" && !/^[1-3]\d{3}$/.test(value)) return null;
    if (key === "topic" && !/^T\d{4,8}$/.test(value)) return null;
    if (key === "year" && !years.map(String).includes(value)) return null;
    if (key === "type" && !snapshot.types.includes(value)) return null;
    scope[key] = value;
  }
  const field = scope.field || scope.subfield?.slice(0, 2);
  if (scope.field && scope.subfield && !scope.subfield.startsWith(scope.field)) return null;
  if (
    field &&
    scope.realm &&
    !snapshot.realms[scope.realm as KnowledgeRealmId].fields.includes(Number(field))
  )
    return null;
  return scope;
}

export function worksFilter(scope: Scope, subset: PaperSubset) {
  const fields = scope.field
    ? [scope.field]
    : scope.realm
      ? snapshot.realms[scope.realm as KnowledgeRealmId].fields
      : Object.keys(snapshot.fields);
  const conditions = [
    "type:" + (scope.type || snapshot.types.join("|")),
    "publication_year:" + (scope.year || `${years[0]}-${fullEnd}`),
    "primary_topic.field.id:" + fields.join("|"),
  ];
  if (scope.subfield) conditions.push("primary_topic.subfield.id:" + scope.subfield);
  if (scope.topic) conditions.push("primary_topic.id:" + scope.topic);
  if (subset === "high")
    conditions.push(
      "citation_normalized_percentile.is_in_top_10_percent:true",
      "is_pulled:false",
      "is_retracted:false"
    );
  if (subset === "retracted") conditions.push("is_retracted:true");
  return conditions.join(",");
}
