interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 36, className = '' }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ubs-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0b0f19" />
          <stop offset="100%" stopColor="#131b2e" />
        </linearGradient>
        <radialGradient id="ubs-logo-glow" cx="24%" cy="18%" r="68%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.09" />
          <stop offset="55%" stopColor="#64748b" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#0b0f19" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ubs-logo-white" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
        <linearGradient id="ubs-logo-orange" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="512" height="512" rx="116" fill="url(#ubs-logo-bg)" />
      <rect x="0" y="0" width="512" height="512" rx="116" fill="url(#ubs-logo-glow)" />
      <rect x="7" y="7" width="498" height="498" rx="109" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="2.5" />

      <path
        d="M114 130 Q114 114 130 114 H160 Q176 114 176 130 V256 A80 80 0 0 0 336 256 V243 L398 205 V256 A142 142 0 0 1 114 256 Z"
        fill="url(#ubs-logo-white)"
      />

      <path
        d="M336 130 Q336 114 352 114 H382 Q398 114 398 130 V181 L336 219 Z"
        fill="url(#ubs-logo-orange)"
      />
    </svg>
  );
}
