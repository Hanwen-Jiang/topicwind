import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useI18n } from "../../i18n/context";

interface Props {
  value: string;
  onChange: (s: string) => void;
  onExplore: () => void;
  onSearch: (q: string) => void;
}

// Paper results use the same field and actions as the gallery's original lens.
export function PaperSearchBar({ value, onChange, onExplore, onSearch }: Props) {
  const { isEn } = useI18n();
  return (
    <form
      className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm dark:border-neutral-800 dark:bg-neutral-950"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim().length >= 2) onSearch(value.trim());
      }}
    >
      <Button type="button" variant="ghost" size="md" onClick={onExplore} icon={<ArrowLeft size={14} />}>
        {isEn ? "Explore trends" : "看趋势"}
      </Button>
      <TextField
        className="min-w-0 flex-1 max-sm:order-first max-sm:basis-full"
        aria-label={isEn ? "Search papers" : "搜索论文"}
        type="search"
        name="papers"
        value={value}
        clearable
        autoComplete="off"
        maxLength={350}
        minLength={2}
        required
        prefix={<Search className="h-4 w-4 text-teal-700" />}
        onClear={() => onChange("")}
        onChange={e => onChange(e.target.value)}
        placeholder={isEn ? "Topic, title or DOI" : "研究主题、题名或 DOI"}
      />
      <Button type="submit" variant="primary" size="md" className="ml-auto" disabled={value.trim().length < 2}>
        {isEn ? "Search" : "检索"}
      </Button>
    </form>
  );
}
