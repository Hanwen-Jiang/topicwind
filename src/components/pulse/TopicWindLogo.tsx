interface TopicWindMarkProps {
  size?: number;
  className?: string;
}

export function TopicWindMark({ size = 34, className = "" }: TopicWindMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="twm-bg" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0B192C" />
          <stop offset="100%" stopColor="#132A4A" />
        </linearGradient>
        <linearGradient id="twm-teal" x1="7" y1="27" x2="29" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="33" height="33" rx="9" fill="url(#twm-bg)" stroke="#1E3A5F" strokeWidth="1" />
      <path d="M7.5 26.5H28.5" stroke="#334155" strokeWidth="1.2" strokeLinecap="round" />
      <path
        d="M8 22.5C12.5 22.5 14.5 18.5 19.5 17.5C22.2 17 24.4 15.8 26 14"
        stroke="#2DD4BF"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8 18C12 18 14.8 14.2 19.2 12.6C22.4 11.4 24.8 10.6 27 9.2"
        stroke="url(#twm-teal)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M22.2 8.4L28 8.6L26.5 14.2"
        stroke="#F8FAFC"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.2" cy="12.6" r="2.1" fill="#F59E0B" stroke="#0B192C" strokeWidth="1" />
    </svg>
  );
}

interface TopicWindLogoProps {
  compact?: boolean;
  showDomain?: boolean;
}

export function TopicWindLogo({ compact = false, showDomain = false }: TopicWindLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <TopicWindMark size={compact ? 28 : 34} />
      <span className="flex flex-col leading-none">
        <span className="flex items-baseline gap-1.5">
          <span
            className={`${compact ? "text-[15px]" : "text-[17px]"} font-bold tracking-tight text-slate-950`}
          >
            Topic<span className="text-teal-700">Wind</span>
          </span>
          <span className="text-slate-300 font-light" aria-hidden="true">
            /
          </span>
          <span
            className={`font-editorial ${compact ? "text-[14px]" : "text-[15px]"} font-semibold tracking-wide text-slate-800`}
          >
            知风
          </span>
        </span>
        {showDomain && (
          <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] font-medium tracking-wide text-slate-500">
            <span className="font-mono-num text-teal-700/90">topicwind.com</span>
            <span className="text-slate-300">·</span>
            <span>学术趋势风向标</span>
          </span>
        )}
      </span>
    </span>
  );
}
