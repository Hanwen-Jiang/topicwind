import { useId, useMemo, useState, useRef } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { useI18n } from "../../i18n/context";
import { labelOf, locate, type AtlasIndex, type Step } from "../../shared/atlasTree";
import { formatInt } from "../../utils/format";

interface Props {
  index: AtlasIndex;
  onChoose: (path: Step[]) => void;
  onFind: (term: string) => void;
}

export function AtlasLocator({ index, onChoose, onFind }: Props) {
  const { isEn: en } = useI18n();
  const [text, setText] = useState("");
  const [open, show] = useState(false);
  const [selected, select] = useState(0);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(() => locate(index, text, {}), [text, index]);
  const display = open && !!text.trim();
  const label = en ? "Find a field or topic" : "定位学科或研究主题";
  const count = results.length + Number(text.trim().length >= 2);
  function pick(i: number) {
    show(false);
    if (results[i]) onChoose(results[i].path);
    else if (text.trim().length >= 2) onFind(text.trim());
  }
  function change(i: number) {
    select(i);
    document.getElementById(id + "-" + i)?.scrollIntoView({ block: "nearest" });
  }
  return (
    <div
      className="relative w-full sm:w-64"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) show(false);
      }}
    >
      <div className="flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 focus-within:border-teal-600 dark:border-neutral-700 dark:bg-neutral-950">
        <Search size={14} className="shrink-0 text-teal-700 dark:text-teal-400" />
        <input
          ref={input}
          className="min-w-0 flex-1 bg-transparent text-xs outline-none"
          type="text"
          role="combobox"
          autoComplete="off"
          aria-label={label}
          aria-controls={id}
          aria-expanded={display}
          aria-autocomplete="list"
          aria-activedescendant={display && count ? id + "-" + selected : undefined}
          value={text}
          maxLength={150}
          placeholder={en ? "Find a field, topic or ID" : "定位主题，如拓扑、脑电、T12536"}
          onChange={(e) => {
            setText(e.target.value);
            select(0);
            show(true);
          }}
          onFocus={() => show(true)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") {
              show(false);
              return;
            }
            if (!count) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              show(true);
              change((selected + count + (e.key === "ArrowDown" ? 1 : -1)) % count);
            }
            if (e.key === "Enter" && display) {
              e.preventDefault();
              pick(selected);
            }
          }}
        />
        {text && (
          <button
            type="button"
            onClick={() => {
              setText("");
              input.current?.focus();
            }}
            aria-label={en ? "Clear" : "清空定位词"}
          >
            <X size={14} />
          </button>
        )}
      </div>
      {display && (
        <div
          role="listbox"
          id={id}
          aria-label={label}
          className="absolute right-0 top-full z-30 mt-1.5 max-h-[min(370px,50vh)] w-full overflow-y-auto overscroll-contain rounded-xl border border-neutral-200 bg-white p-1.5 text-xs shadow-xl sm:w-96 dark:border-neutral-700 dark:bg-neutral-950"
        >
          {results.map(({ step, path, total }, i) => (
            <button
              key={step.by + step.id}
              type="button"
              id={id + "-" + i}
              role="option"
              aria-selected={selected === i}
              onPointerEnter={() => select(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(i)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg p-2.5 text-left ${selected === i ? "bg-teal-50 dark:bg-teal-950" : ""}`}
            >
              <span className="min-w-0">
                <span className="block font-semibold">{labelOf(index, step, en)}</span>
                <span className="mt-1 block text-[11px] text-neutral-500 dark:text-neutral-400">
                  {[
                    ...path.slice(0, -1).map((s) => labelOf(index, s, en)),
                    step.by === "topic" ? step.id : "",
                  ]
                    .filter(Boolean)
                    .join(" › ")}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-[11px] tabular-nums">
                {formatInt(total)} <ArrowRight size={13} />
              </span>
            </button>
          ))}
          {!results.length && (
            <p className="p-2.5 text-neutral-500 dark:text-neutral-400">
              {en ? "No matching label. Try paper search." : "没有匹配的主题名称，可以改用论文检索。"}
            </p>
          )}
          {text.trim().length >= 2 && (
            <button
              type="button"
              id={id + "-" + results.length}
              role="option"
              aria-selected={selected === results.length}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(results.length)}
              className={`block w-full truncate rounded-lg px-2.5 py-2 text-left font-semibold text-teal-700 dark:text-teal-300 ${selected === results.length ? "bg-teal-50 dark:bg-teal-950" : ""}`}
            >
              {en ? "Find papers for " : "找论文 · "}
              {text.trim()}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
