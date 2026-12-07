export const LAYER_COLORS = {
  ccfa: "#334155",     // Slate-700
  dl: "#4F46E5",       // Indigo-600
  eeg: "#0D9488",      // Teal-600
  eegDl: "#0284C7",    // Sky-600
  emotion: "#E11D48",  // Rose-600
};

export const SERIES_PALETTE = [
  "#4F46E5", // Indigo
  "#0D9488", // Teal
  "#0284C7", // Sky
  "#E11D48", // Rose
  "#D97706", // Amber
  "#7C3AED", // Violet
  "#059669", // Emerald
  "#EA580C", // Orange
  "#2563EB", // Blue
  "#64748B", // Slate
];

export const LAYER_BADGE_STYLES: Record<
  "ccfa" | "dl" | "eeg" | "eeg-dl" | "emotion",
  string
> = {
  ccfa: "bg-slate-100 text-slate-700 border-slate-200",
  dl: "bg-indigo-50 text-indigo-700 border-indigo-200",
  eeg: "bg-teal-50 text-teal-700 border-teal-200",
  "eeg-dl": "bg-sky-50 text-sky-700 border-sky-200",
  emotion: "bg-rose-50 text-rose-700 border-rose-200",
};
