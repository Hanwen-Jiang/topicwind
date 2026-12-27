import { identityKeys, normalizeText } from "../src/shared/paperIdentity";
import {
  isWithdrawn,
  type DiscoveryPaper,
  type DiscoveryPlan,
  type RecallPath,
} from "../src/types/discovery";
import { reconstructAbstract } from "../src/shared/analytics";

export interface Work {
  id: string;
  display_name?: string;
  ids?: { arxiv?: string };
  alternate_titles?: string[];
  doi?: string;
  authorships?: { author?: { display_name?: string } }[];
  publication_year?: number;
  publication_date?: string;
  authors_count?: number;
  primary_topic?: { id?: string; display_name?: string; field?: { id?: string }; subfield?: { id?: string } };
  primary_location?: { source?: { display_name?: string }; landing_page_url?: string };
  abstract_inverted_index?: Record<string, number[]> | null;
  type?: string;
  cited_by_count?: number;
  fwci?: number;
  citation_normalized_percentile?: { value?: number; is_in_top_10_percent?: boolean };
  is_retracted?: boolean;
  is_pulled?: boolean;
  pull_notice_works?: { id?: string }[];
}

export interface CrossrefWork {
  DOI?: string;
  title?: string[];
  author?: { family?: string; given?: string }[];
  issued?: { "date-parts"?: number[][] };
  "container-title"?: string[];
  type?: string;
  "is-referenced-by-count"?: number;
  "update-to"?: { type: string; DOI: string }[];
  "updated-by"?: { type: string; DOI: string }[];
}

export interface SourcePage {
  path: RecallPath;
  count: number | null;
  results: Work[];
  crossref?: CrossrefWork[];
}

function doiOf(raw?: string) {
  const value = (raw || "").replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").toLowerCase();
  return /^10\.\d{4,9}\/[^\s<>"]+$/.test(value) ? value : null;
}

function oaLink(id?: string) {
  return id && /^https:\/\/openalex\.org\/W\d+$/i.test(id) ? id : "";
}

function matches(text: string, word: string) {
  const term = normalizeText(word);
  if (!term) return false;
  if (/[\u3400-\u9fff]/.test(term)) return text.includes(term);
  return (
    (" " + text + " ").includes(" " + term + " ") ||
    (" " + text + " ").includes(" " + term + "s ") ||
    (term.endsWith("y") && (" " + text + " ").includes(" " + term.slice(0, -1) + "ies "))
  );
}

export function fromOpenAlex(w: Work, path?: RecallPath): DiscoveryPaper | null {
  const openAlexUrl = oaLink(w.id);
  if (!openAlexUrl || !w.display_name || !w.display_name.trim()) return null;
  const doi = doiOf(w.doi);
  const landing = w.primary_location?.landing_page_url;
  const url =
    landing && /^https:\/\/[\w.-]+\//.test(landing)
      ? landing
      : doi
        ? "https://doi.org/" + doi
        : openAlexUrl;
  const cnp = w.citation_normalized_percentile;
  return {
    id: w.id.split("/").pop()!,
    title: w.display_name.slice(0, 700),
    authors: (w.authorships || [])
      .slice(0, 5)
      .map((a) => a.author?.display_name || "")
      .filter(Boolean),
    year: w.publication_year ?? null,
    venue: w.primary_location?.source?.display_name || "",
    doi,
    openAlexUrl,
    url,
    type: w.type || "other",
    arxivUrl:
      w.ids?.arxiv && /^https:\/\/arxiv\.org\/abs\/[\w./-]+$/.test(w.ids.arxiv)
        ? w.ids.arxiv
        : undefined,
    alternateTitles: w.alternate_titles?.slice(0, 5).map((t) => t.slice(0, 500)),
    abstract: reconstructAbstract(w.abstract_inverted_index, 360).slice(0, 2800),
    citations: w.cited_by_count ?? null,
    fwci: w.fwci ?? null,
    percentile: cnp?.value ?? null,
    top10: cnp?.is_in_top_10_percent ?? null,
    status: w.is_retracted
      ? "retracted"
      : w.is_pulled
        ? "pulled"
        : w.is_retracted === false && w.is_pulled === false
          ? "unflagged"
          : "unknown",
    notices: (w.pull_notice_works || []).map((x) => oaLink(x.id)).filter(Boolean),
    sources: ["OpenAlex"],
    paths: path ? [path] : [],
    matched: [],
    match: "index",
    score: 0,
  };
}

function fromCrossref(w: CrossrefWork, path: RecallPath): DiscoveryPaper | null {
  const doi = doiOf(w.DOI);
  const title = w.title?.[0]
    ?.replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, 700);
  // An update-to points from the notice to the original, not the other way around.
  if (
    !doi ||
    !title ||
    w["update-to"]?.length ||
    /^(retraction|corrigendum|erratum|withdrawal|correction)\b/i.test(title)
  )
    return null;
  const type = (
    {
      "journal-article": "article",
      "proceedings-article": "conference-paper",
      "posted-content": "preprint",
      "book-chapter": "book-chapter",
      book: "book",
    } as Record<string, string>
  )[w.type || ""];
  if (!type && path !== "identifier") return null;
  const changes = new Map<string, { type: string; url: string }>();
  for (const update of w["updated-by"] || []) {
    const notice = doiOf(update.DOI);
    if (notice && update.type)
      changes.set(notice, { type: update.type, url: "https://doi.org/" + notice });
  }
  const updates = [...changes.values()];
  const withdrawn = updates.filter((u) => ["retraction", "withdrawal", "removal"].includes(u.type));
  const reinstated = updates.some((u) => u.type === "reinstatement");
  const retracted = withdrawn.some((u) => u.type === "retraction");
  return {
    id: doi,
    doi,
    title,
    url: "https://doi.org/" + doi,
    type: type || "other",
    authors: (w.author || [])
      .slice(0, 5)
      .map((a) => [a.given, a.family].filter(Boolean).join(" "))
      .filter(Boolean),
    year: w.issued?.["date-parts"]?.[0]?.[0] || null,
    venue: w["container-title"]?.[0] || "",
    abstract: "",
    citations: w["is-referenced-by-count"] ?? null,
    fwci: null,
    percentile: null,
    top10: null,
    status: reinstated || !withdrawn.length ? "unknown" : retracted ? "retracted" : "pulled",
    notices: reinstated ? [] : withdrawn.map((u) => u.url),
    updates,
    sources: ["Crossref"],
    paths: [path],
    matched: [],
    match: "index",
    score: 0,
  };
}

function evaluate(p: DiscoveryPaper, plan: DiscoveryPlan, position: number, path: RecallPath) {
  const title = normalizeText(p.title);
  const aliases = (p.alternateTitles || []).map(normalizeText);
  const allTitles = [title, ...aliases].join(" ");
  const full = allTitles + " " + normalizeText(p.abstract);
  const related = path === "related";
  const groups = (related ? plan.relatedGroups : undefined) || plan.groups;
  const titleTerms = groups.map((g) => g.find((term) => matches(allTitles, term))).filter(Boolean);
  const evidence = groups
    .map((g) => g.find((term) => matches(full, term)))
    .filter((t): t is string => !!t);
  const coverage = evidence.length / Math.max(1, groups.length);
  const titleCoverage = titleTerms.length / Math.max(1, groups.length);
  const phrase = normalizeText(plan.input.replace(/^"|"$/g, ""));
  const exact =
    title === phrase ||
    aliases.includes(phrase) ||
    (groups.length === 1 && groups[0].some((v) => normalizeText(v) === title));
  const compound = groups.length > 1 && plan.query.includes(" AND ");
  const sideTopic =
    !!plan.relatedQuery &&
    /training free|without (?:re)?training|without (?:any )?parameter updates|post training quantization/.test(
      full
    );
  const contextual = related || sideTopic || (compound && coverage < 1);
  p.match = plan.identifier
    ? "identifier"
    : contextual
      ? "related"
      : exact
        ? "exact"
        : compound && coverage === 1
          ? "intersection"
          : titleTerms.length
            ? "title"
            : evidence.length
              ? "abstract"
              : "index";
  p.matched = evidence;
  const age = Math.max(1, new Date().getUTCFullYear() - (p.year || 0) + 1);
  const impact = 9 * (p.percentile || 0) + Math.min(11, Math.log1p((p.citations || 0) / age) * 1.35);
  const research = ["article", "review", "conference-paper"].includes(p.type)
    ? 5
    : p.type === "preprint"
      ? 1
      : 0;
  const relevance = (path === "relevance" || related ? 17 : 7) / (1 + position / 9);
  const titleBonus = phrase.length > 8 && matches(title, phrase) ? 7 : 0;
  const literalTitle = (title === phrase || aliases.includes(phrase)) && phrase.split(" ").length >= 4;
  // Content carries more weight than the citation signal. A bare subject label
  // is weak title evidence; a long verbatim title is a strong lookup signal.
  p.score =
    (plan.identifier ? 200 : 0) +
    (exact ? (literalTitle ? 65 : 3) : 0) +
    titleCoverage * 22 +
    coverage * 30 +
    titleBonus +
    relevance +
    research +
    impact -
    (contextual ? 15 : 0) -
    (sideTopic ? 18 : 0) -
    (p.status === "unknown" ? 5 : 0);
}

export function rankPapers(pages: SourcePage[], plan: DiscoveryPlan) {
  const index = new Map<string, DiscoveryPaper>();
  const records = new Set<DiscoveryPaper>();
  let candidates = 0;
  for (const page of pages) {
    const papers = [
      ...page.results.map((w) => fromOpenAlex(w, page.path)),
      ...(page.crossref || []).map((w) => fromCrossref(w, page.path)),
    ];
    papers.forEach((p, i) => {
      if (!p) return;
      if (
        !plan.identifier &&
        !isWithdrawn(p.status) &&
        ([
          "paratext",
          "dataset",
          "software",
          "erratum",
          "editorial",
          "peer-review",
          "retraction",
          "other",
        ].includes(p.type) ||
          /^(retraction notice|retraction:|erratum:|corrigendum:|correction:)/i.test(p.title))
      )
        return;
      evaluate(p, plan, i, page.path);
      if (
        p.sources[0] === "Crossref" &&
        !plan.identifier &&
        (!p.matched.length || p.matched.length < Math.ceil(plan.groups.length * 0.7))
      )
        return;
      candidates++;
      const keys = identityKeys(p);
      const existing = keys.map((k) => index.get(k)).find(Boolean);
      const target = existing || p;
      if (existing) {
        // Reward a landmark only when its title actually covers the query.
        const extra =
          !existing.paths.includes(page.path) &&
          page.path === "citations" &&
          i < 4 &&
          plan.groups.length &&
          plan.groups.every((g) => g.some((t) => matches(normalizeText(p.title), t)))
            ? 10 / (1 + i)
            : 0;
        const arxivUrl = existing.arxivUrl || p.arxivUrl;
        const sources = [...new Set([...existing.sources, ...p.sources])];
        const paths = [...new Set([...existing.paths, ...p.paths])];
        const notices = [...new Set([...p.notices, ...existing.notices])];
        const updates = p.updates?.length ? p.updates : existing.updates;
        const status = [existing.status, p.status].sort(
          (a, b) =>
            ["retracted", "pulled", "unflagged", "unknown"].indexOf(a) -
            ["retracted", "pulled", "unflagged", "unknown"].indexOf(b)
        )[0];
        if (
          (p.openAlexUrl && !existing.openAlexUrl) ||
          (Boolean(p.openAlexUrl) === Boolean(existing.openAlexUrl) && p.score > existing.score)
        )
          Object.assign(existing, p);
        Object.assign(existing, {
          sources,
          paths,
          status,
          notices,
          updates,
          arxivUrl,
          score: existing.score + extra,
        });
      }
      records.add(target);
      for (const key of keys) index.set(key, target);
    });
  }
  const papers = [...records];
  for (const p of papers) p.score = Math.round(p.score + 3 * (p.paths.length - 1));
  papers.sort(
    (a, b) =>
      Number(isWithdrawn(a.status)) - Number(isWithdrawn(b.status)) ||
      b.score - a.score ||
      (b.citations || 0) - (a.citations || 0) ||
      a.id.localeCompare(b.id)
  );
  return { candidates, merged: candidates - papers.length, papers };
}
