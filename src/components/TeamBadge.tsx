import { useState } from 'react';

interface TeamBadgeProps {
  logo?: string | null;
  name: string;
  shortCode: string;
  primaryColor: string;
  secondaryColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-6 h-6 text-[9px] rounded-md',
  sm: 'w-8 h-8 text-[10px] rounded-lg',
  md: 'w-11 h-11 text-xs rounded-xl',
  lg: 'w-14 h-14 text-sm rounded-2xl',
  xl: 'w-20 h-20 text-lg rounded-2xl',
};

export function TeamBadge({
  logo,
  name,
  shortCode,
  primaryColor,
  secondaryColor,
  size = 'md',
  className = '',
}: TeamBadgeProps) {
  const [imgError, setImgError] = useState(false);

  if (logo && !imgError) {
    return (
      <div
        className={`${SIZE_MAP[size]} shrink-0 bg-white/95 p-1 flex items-center justify-center overflow-hidden border border-white/20 shadow-sm ${className}`}
        title={name}
      >
        <img
          src={logo}
          alt={name}
          loading="lazy"
          className="w-full h-full object-contain"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  const label = (shortCode || name.slice(0, 2)).slice(0, 4);
  return (
    <div
      className={`${SIZE_MAP[size]} shrink-0 flex items-center justify-center font-extrabold tracking-tight text-white border border-white/20 shadow-inner ${className}`}
      style={{
        background: `linear-gradient(135deg, ${primaryColor || '#334155'} 0%, ${secondaryColor || '#0f172a'} 100%)`,
      }}
      title={name}
    >
      {label}
    </div>
  );
}
