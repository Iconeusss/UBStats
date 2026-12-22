import { useState } from 'react';

interface PlayerAvatarProps {
  headshot?: string | null;
  name: string;
  jerseyNumber?: string | null;
  teamColor: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

export function PlayerAvatar({
  headshot,
  name,
  jerseyNumber,
  teamColor,
  size = 'md',
  className = '',
}: PlayerAvatarProps) {
  const [err, setErr] = useState(false);

  if (headshot && !err) {
    return (
      <div
        className={`${SIZE_MAP[size]} shrink-0 rounded-full overflow-hidden border border-white/20 bg-slate-800 shadow-md ${className}`}
      >
        <img
          src={headshot}
          alt={name}
          loading="lazy"
          className="w-full h-full object-cover object-top"
          onError={() => setErr(true)}
        />
      </div>
    );
  }

  const fallbackText = jerseyNumber ? `#${jerseyNumber}` : (name || '?').slice(0, 1);

  return (
    <div
      className={`${SIZE_MAP[size]} shrink-0 rounded-full flex items-center justify-center font-black tracking-tight text-white border border-white/20 shadow-md ${className}`}
      style={{
        background: `linear-gradient(145deg, ${teamColor || '#334155'} 0%, #0f172a 120%)`,
      }}
    >
      {fallbackText}
    </div>
  );
}
