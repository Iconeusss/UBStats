interface ClassYearBadgeProps {
  classYear: string | null;
  estimated?: boolean;
  compact?: boolean;
}

function getBadgeStyle(classYear: string): React.CSSProperties {
  if (classYear.includes('大一')) {
    return {
      backgroundColor: 'var(--badge-fresh-bg)',
      color: 'var(--badge-fresh-fg)',
      borderColor: 'var(--badge-fresh-bd)',
    };
  }
  if (classYear.includes('大二')) {
    return {
      backgroundColor: 'var(--badge-soph-bg)',
      color: 'var(--badge-soph-fg)',
      borderColor: 'var(--badge-soph-bd)',
    };
  }
  if (classYear.includes('大三')) {
    return {
      backgroundColor: 'var(--badge-jun-bg)',
      color: 'var(--badge-jun-fg)',
      borderColor: 'var(--badge-jun-bd)',
    };
  }
  if (classYear.includes('大四')) {
    return {
      backgroundColor: 'var(--badge-sen-bg)',
      color: 'var(--badge-sen-fg)',
      borderColor: 'var(--badge-sen-bd)',
    };
  }
  if (classYear.includes('研') || classYear.includes('高年级') || classYear.includes('大五')) {
    return {
      backgroundColor: 'var(--badge-grad-bg)',
      color: 'var(--badge-grad-fg)',
      borderColor: 'var(--badge-grad-bd)',
    };
  }
  if (classYear.includes('毕业') || classYear.includes('职业') || classYear.includes('校友')) {
    return {
      backgroundColor: 'var(--badge-alum-bg)',
      color: 'var(--badge-alum-fg)',
      borderColor: 'var(--badge-alum-bd)',
    };
  }
  return {
    backgroundColor: 'var(--bg-control)',
    color: 'var(--text-secondary)',
    borderColor: 'var(--border-subtle)',
  };
}

export function ClassYearBadge({ classYear, estimated = false, compact = false }: ClassYearBadgeProps) {
  if (!classYear) {
    return <span className="text-slate-500 text-[11px]">—</span>;
  }

  const title = estimated
    ? `${classYear}（按出生年月与标准入学年龄推算）`
    : `年级或状态：${classYear}`;

  return (
    <span
      title={title}
      style={getBadgeStyle(classYear)}
      className={`inline-flex items-center rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-1.5 py-0.2 text-[10px] leading-4' : 'px-2.5 py-0.5 text-[11px]'
      }`}
    >
      <span>{classYear}{estimated ? ' · 估' : ''}</span>
    </span>
  );
}
