export type PublicationStatus = "unflagged" | "retracted" | "pulled" | "unknown";
export type PaperSource = "OpenAlex" | "Crossref";
export type RecallPath = "relevance" | "citations" | "recent" | "related" | "title" | "identifier";

export interface DiscoveryPlan {
  input: string;
  query: string;
  groups: string[][];
  relatedQuery?: string;
  relatedGroups?: string[][];
  identifier?: { kind: "doi" | "openalex" | "arxiv"; value: string };
  literalCjk?: boolean;
}

export interface DiscoveryPaper {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  venue: string;
  type: string;
  doi: string | null;
  url: string;
  openAlexUrl?: string;
  arxivUrl?: string;
  alternateTitles?: string[];
  abstract: string;
  citations: number | null;
  fwci: number | null;
  percentile: number | null;
  top10: boolean | null;
  status: PublicationStatus;
  notices: string[];
  updates?: { type: string; url: string }[];
  sources: PaperSource[];
  paths: RecallPath[];
  matched: string[];
  match: "identifier" | "exact" | "intersection" | "title" | "abstract" | "related" | "index";
  score: number;
}

export interface DiscoveryResponse {
  plan: DiscoveryPlan;
  asOf: string;
  papers: DiscoveryPaper[];
  nextPage?: number;
  candidates: number;
  merged: number;
  unavailable: RecallPath[];
  total: number | null;
}

export function isWithdrawn(status?: PublicationStatus) {
  return status === "retracted" || status === "pulled";
}

export interface BookRecord {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  publisher: string;
  editions: number;
}
