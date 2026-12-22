interface ClassYearBadgeProps {
  classYear: string | null;
  estimated?: boolean;
  compact?: boolean;
}

function getBadgeClass(classYear: string): string {
  if (classYear.includes('大一')) {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  }
  if (classYear.includes('大二')) {
    return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  }
  if (classYear.includes('大三')) {
    return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
  }
  if (classYear.includes('大四')) {
    return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }
  if (classYear.includes('研') || classYear.includes('高年级') || classYear.includes('大五')) {
    return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
  }
  if (classYear.includes('毕业') || classYear.includes('职业') || classYear.includes('校友')) {
    return 'bg-slate-600/25 text-amber-200 border-amber-500/25';
  }
  return 'bg-slate-700/40 text-slate-300 border-slate-600/50';
}

export function ClassYearBadge({ classYear, estimated = false, compact = false }: ClassYearBadgeProps) {
  if (!classYear) {
    return <span className="text-slate-500 text-[11px]">—</span>;
  }

  const title = estimated
    ? `${classYear}（按出生年月与标准入学年龄推算；官方API未公布注册学籍年级）`
    : `已核实学籍/状态：${classYear}`;

  return (
    <span
      title={title}
      className={`inline-flex items-center gap-0.5 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-1.5 py-0.2 text-[10px] leading-4' : 'px-2 py-0.5 text-[11px]'
      } ${getBadgeClass(classYear)}`}
    >
      <span>{classYear}</span>
    </span>
  );
}
