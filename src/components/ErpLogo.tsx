export function ErpLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-col items-center select-none">
      <svg
        width={compact ? 42 : 68}
        height={compact ? 42 : 68}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="شعار مكتبة الجمال"
      >
        <defs>
          <linearGradient id="erpBlueTop" x1="12" y1="8" x2="68" y2="72" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4A89C8" />
            <stop offset="100%" stopColor="#123B63" />
          </linearGradient>
          <linearGradient id="erpBlueSide" x1="40" y1="28" x2="68" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2B629B" />
            <stop offset="100%" stopColor="#0E345A" />
          </linearGradient>
        </defs>
        <path
          d="M40 8L68 23V34L40 19L18 30.5V49.5L40 61L62 49.5V40H42V31H70V54L40 72L10 54V23L40 8Z"
          fill="url(#erpBlueTop)"
        />
        <path
          d="M40 31H70V54L40 72V61L62 49.5V40H40V31Z"
          fill="url(#erpBlueSide)"
          opacity="0.92"
        />
      </svg>
      {!compact && (
        <div className="mt-1.5 flex items-center gap-2 w-full justify-center">
          <span className="h-[1px] w-6 bg-[#9BB6D0]" />
          <span className="text-[12px] font-bold tracking-wide text-[#0E345A]">
            مكتبة الجمال
          </span>
          <span className="h-[1px] w-6 bg-[#9BB6D0]" />
        </div>
      )}
    </div>
  );
}
