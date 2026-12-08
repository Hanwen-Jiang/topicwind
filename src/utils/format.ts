import type { EegPaper } from "../types/ccfa";

export function formatInt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  return formatInt(n);
}

export function formatPct(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return `${n.toFixed(digits)}%`;
}

export function formatSignedPct(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(digits)}%`;
}

export function formatSignedPp(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(digits)} pp`;
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportPapersCsv(papers: EegPaper[], filename: string): void {
  const headers = [
    "Year",
    "Venue",
    "Domain",
    "Citations",
    "Title",
    "Authors",
    "EEG_Primary",
    "Is_DL",
    "EEG_DL_Primary",
    "Is_Emotion",
    "Emotion_Primary",
    "Datasets",
    "DOI",
    "OpenAlex_URL",
  ];
  const esc = (v: string | number | boolean | null | undefined) => {
    const s = String(v ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [headers.join(",")];
  for (const p of papers) {
    lines.push(
      [
        p.year,
        p.venueAbbr,
        p.domainShort,
        p.citations,
        p.title,
        p.authors.join("; "),
        p.eegPrimaryName,
        p.isDl ? "Yes" : "No",
        p.eegDlPrimaryName ?? "",
        p.isEmotion ? "Yes" : "No",
        p.emotionPrimaryName ?? "",
        p.datasets.join("; "),
        p.doiUrl ?? "",
        p.openAlexUrl,
      ]
        .map(esc)
        .join(",")
    );
  }
  downloadTextFile(filename, "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
}
