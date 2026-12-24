import type { DataSourceTag } from '../types/basketball';

interface SourceBadgeProps {
  sourceTag: DataSourceTag;
  compact?: boolean;
}

const CONFIG: Record<
  DataSourceTag,
  { label: string; shortLabel: string; className: string }
> = {
  'aubl-official': {
    label: 'AUBL 官方 API',
    shortLabel: '官方API',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  'cubal-box': {
    label: '全国赛 · 直播吧',
    shortLabel: '全国赛',
    className: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  'cubal-roster': {
    label: '学体联公示名单',
    shortLabel: '名单',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  shared: {
    label: '局域网共享',
    shortLabel: '共享',
    className: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  },
  'user-imported': {
    label: '用户导入数据',
    shortLabel: '已导入',
    className: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
};

export function SourceBadge({ sourceTag, compact = false }: SourceBadgeProps) {
  const cfg = CONFIG[sourceTag];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${cfg.className}`}
    >
      {compact ? cfg.shortLabel : cfg.label}
    </span>
  );
}
