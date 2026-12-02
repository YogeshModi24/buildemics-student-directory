export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <defs>
          <linearGradient id="bd-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#BA8CEE" />
            <stop offset="1" stopColor="#2F1AA3" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="13" height="13" rx="4" fill="url(#bd-logo)" />
        <rect x="17" y="2" width="13" height="13" rx="6.5" fill="#5C1FD0" />
        <rect x="2" y="17" width="13" height="13" rx="6.5" fill="#5C1FD0" />
        <rect x="17" y="17" width="13" height="13" rx="4" fill="url(#bd-logo)" />
      </svg>
      <span className="text-[17px] font-bold tracking-tight whitespace-nowrap text-ink">
        buildemics <span className="hidden font-medium text-muted min-[420px]:inline">students</span>
      </span>
    </span>
  );
}
