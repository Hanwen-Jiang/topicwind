import { isWithdrawn, type DiscoveryPaper, type DiscoveryResponse } from "../types/discovery";

export function normalizeText(s: string) {
  return s
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function identityKeys(p: DiscoveryPaper) {
  const keys = ["id:" + p.id];
  if (p.doi) keys.push("doi:" + p.doi);
  if (p.arxivUrl && !isWithdrawn(p.status)) keys.push("arxiv:" + p.arxivUrl);
  const title = normalizeText(p.title);
  const author = normalizeText(p.authors[0] || "");
  // A title match alone could conflate independent studies or editions.
  if (author && title.length >= 24) keys.push(`title:${title}:${author}:${isWithdrawn(p.status)}`);
  return keys;
}

export function extendCandidates(previous: DiscoveryResponse, next: DiscoveryResponse) {
  if (previous.plan.input !== next.plan.input || previous.plan.query !== next.plan.query) {
    throw new Error("Search terms changed");
  }
  const papers = [...previous.papers];
  const index = new Map<string, number>();
  papers.forEach((p, i) => identityKeys(p).forEach((k) => index.set(k, i)));
  let duplicates = 0;
  for (const candidate of next.papers) {
    const keys = identityKeys(candidate);
    const i = keys.map((k) => index.get(k)).find((n) => n !== undefined);
    if (i === undefined) {
      keys.forEach((k) => index.set(k, papers.length));
      papers.push(candidate);
      continue;
    }
    duplicates++;
    const old = papers[i];
    const preferNew =
      isWithdrawn(candidate.status) ||
      (!isWithdrawn(old.status) && !old.openAlexUrl && candidate.openAlexUrl);
    papers[i] = {
      ...(preferNew ? candidate : old),
      sources: [...new Set([...old.sources, ...candidate.sources])],
      paths: [...new Set([...old.paths, ...candidate.paths])],
      notices: [...new Set([...old.notices, ...candidate.notices])],
      updates: old.updates || candidate.updates,
      arxivUrl: candidate.arxivUrl || old.arxivUrl,
    };
    for (const key of keys) index.set(key, i);
  }
  return {
    ...previous,
    papers,
    nextPage: next.nextPage,
    candidates: previous.candidates + next.candidates,
    merged: previous.merged + next.merged + duplicates,
  };
}
