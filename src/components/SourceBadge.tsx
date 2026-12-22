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
  'dual-linked': {
    label: 'AUBL×CUBAL 双栖联动',
    shortLabel: '双栖联动',
    className: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  'cubal-report': {
    label: 'CUBAL 公开战报',
    shortLabel: '公开战报',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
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
