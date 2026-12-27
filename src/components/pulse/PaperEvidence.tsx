import { AlertTriangle, ArrowUpRight } from "lucide-react";
import type { PublicationStatus } from "../../types/discovery";
import { isWithdrawn } from "../../types/discovery";
import { useI18n } from "../../i18n/context";

export function StatusChip({
  status = "unknown",
  notices = [],
}: {
  status?: PublicationStatus;
  notices?: string[];
}) {
  const { isEn: en } = useI18n();
  const label = {
    retracted: en ? "Retracted" : "已撤稿",
    pulled: en ? "Withdrawn / removed" : "已撤回或移除",
    unknown: en ? "Status unknown" : "撤稿状态未知",
    unflagged: en ? "No withdrawal flag" : "未见撤稿标记",
  }[status];
  if (!isWithdrawn(status))
    return (
      <span
        className={
          status === "unknown"
            ? "text-amber-800 dark:text-amber-400"
            : "text-neutral-500 dark:text-neutral-400"
        }
      >
        {label}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-1 font-semibold text-rose-900 dark:bg-rose-950 dark:text-rose-200">
      <AlertTriangle size={13} />
      {label}
      {notices[0] && (
        <a
          href={notices[0]}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center underline"
        >
          {en ? "Notice" : "查看通知"}
          <ArrowUpRight size={12} />
        </a>
      )}
    </span>
  );
}

export function publicationType(type: string, en: boolean) {
  const known: Record<string, [string, string]> = {
    "conference-paper": ["会议论文", "Conference"],
    article: ["文章", "Article"],
    review: ["综述", "Review"],
    preprint: ["预印本", "Preprint"],
    "book-chapter": ["书籍章节", "Chapter"],
    book: ["专著", "Book"],
    dissertation: ["学位论文", "Dissertation"],
    other: ["其他", "Other"],
  };
  return known[type]?.[en ? 1 : 0] || type;
}
