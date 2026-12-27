import { BookOpen, ChartNoAxesCombined, Search, X } from "lucide-react";
import { useI18n } from "../../i18n/context";
import type { ReactNode } from "react";

interface Props {
  trends: boolean;
  value: string;
  active: boolean;
  trendForm: ReactNode;
  autoFocus?: boolean;
  onChange: (s: string) => void;
  onMode: (trends: boolean) => void;
  onSearch: (q: string) => void;
}

export function PaperSearchBar({
  trends,
  value,
  active,
  trendForm,
  autoFocus,
  onChange,
  onMode,
  onSearch,
}: Props) {
  const { isEn: en } = useI18n();
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <div className="flex items-center justify-center gap-5">
        {[false, true].map((t) => {
          const Icon = t ? ChartNoAxesCombined : BookOpen;
          return (
            <button
              key={String(t)}
              type="button"
              aria-pressed={t === trends}
              onClick={() => onMode(t)}
              className={`flex items-center gap-1.5 border-b-2 px-1.5 pb-1.5 text-sm font-semibold transition-colors ${t === trends ? "border-teal-700 text-teal-800 dark:border-teal-400 dark:text-teal-300" : "border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"}`}
            >
              <Icon size={16} />
              {t ? (en ? "Explore trends" : "看趋势") : en ? "Find papers" : "找论文"}
            </button>
          );
        })}
      </div>
      {trends ? (
        trendForm
      ) : (
        <>
          <form
            className="mx-auto flex max-w-3xl items-center gap-2 rounded-2xl border border-neutral-300/90 bg-white p-1.5 pl-3.5 shadow-[0_6px_24px_-12px_rgba(15,80,77,.28)] transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-700/10 sm:pl-5 dark:border-neutral-700 dark:bg-neutral-950"
            onSubmit={(e) => {
              e.preventDefault();
              if (value.trim().length > 1) onSearch(value.trim());
            }}
          >
            <Search size={19} className="shrink-0 text-teal-700 dark:text-teal-400" />
            <input
              className="h-10 min-w-0 flex-1 bg-transparent px-0.5 text-base outline-none placeholder:text-neutral-500 sm:h-11 sm:px-1.5 sm:text-[15px] dark:placeholder:text-neutral-400"
              name="papers"
              autoFocus={autoFocus}
              autoComplete="off"
              required
              minLength={2}
              maxLength={350}
              aria-label={en ? "Search papers" : "搜索论文"}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={en ? "Topic, title or DOI" : "研究主题、题名或 DOI"}
            />
            {value && (
              <button
                type="button"
                className="rounded p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                onClick={(e) => {
                  onChange("");
                  e.currentTarget.form?.querySelector("input")?.focus();
                }}
                aria-label={en ? "Clear search" : "清空检索词"}
              >
                <X size={16} />
              </button>
            )}
            <button
              type="submit"
              disabled={value.trim().length < 2}
              className="h-10 shrink-0 rounded-[11px] bg-teal-800 px-4 text-sm font-semibold text-white transition hover:bg-teal-900 disabled:cursor-default disabled:bg-teal-700 sm:h-11 sm:px-6 dark:bg-teal-500 dark:text-black dark:disabled:bg-teal-400"
            >
              {en ? "Search" : "检索"}
            </button>
          </form>
          {!active && (
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs text-neutral-600 dark:text-neutral-400">
              <span className="text-neutral-500 dark:text-neutral-400">{en ? "Try" : "试试"}</span>
              {(en
                ? [
                    "Higher-order topology and LLM post-training",
                    "Entropic optimal transport",
                    "Attention Is All You Need",
                  ]
                : ["高阶拓扑与后训练", "最优传输与熵正则化", "Attention Is All You Need"]
              ).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSearch(s)}
                  className="rounded py-1 underline decoration-neutral-300 underline-offset-4 transition hover:text-teal-700 hover:decoration-teal-700 dark:decoration-neutral-700 dark:hover:text-teal-300"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
