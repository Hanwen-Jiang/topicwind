import { useI18n } from "../../i18n/context";

interface TopicWindMarkProps {
  size?: number;
  className?: string;
}

export function TopicWindMark({ size = 28, className = "" }: TopicWindMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="28" height="28" rx="7.5" fill="#0A0A0A" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      <path
        d="M8.5 13.5C13 13.5 16.2 11.2 22.5 8.5"
        stroke="#14B8A6"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M8.5 18.5C13.8 18.5 17.5 15.8 23.5 13"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
      <path
        d="M8.5 23.2C14.2 23.2 18 21 22.5 18.5"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

interface TopicWindLogoProps {
  compact?: boolean;
  showDomain?: boolean;
}

export function TopicWindLogo({ compact = false }: TopicWindLogoProps) {
  const { isEn } = useI18n();
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <TopicWindMark size={compact ? 24 : 28} />
      <span className="inline-flex items-center gap-2 leading-none">
        <span
          className={`${compact ? "text-[15px]" : "text-[16.5px]"} font-bold tracking-[-0.03em] text-neutral-950 dark:text-white`}
        >
          Topic<span className="text-teal-700 dark:text-teal-400">Wind</span>
        </span>
        {!isEn && (
          <>
            <span className="h-3.5 w-px bg-neutral-300 dark:bg-neutral-700" aria-hidden="true" />
            <span
              className={`font-editorial ${compact ? "text-[14px]" : "text-[15px]"} font-semibold tracking-wide text-neutral-800 dark:text-neutral-200`}
            >
              知风
            </span>
          </>
        )}
      </span>
    </span>
  );
}
