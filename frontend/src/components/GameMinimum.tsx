import type { UnifiedPlayer } from '../types/basketball';

export function GameMinimum({ players, value, onChange }: {
  players: UnifiedPlayer[];
  value: number;
  onChange: (n: number) => void;
}) {
  const maximum = Math.max(value, ...players.map(p => p.stats?.games ?? 0));
  return (
    <label className="inline-flex gap-2 items-center text-xs text-slate-400">
      最低出场
      <select
        aria-label="最低出场场次" value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="bg-slate-900/90 text-slate-200 py-1.5 pl-2 pr-1 border border-slate-700 rounded-lg cursor-pointer"
      >
        <option value={0}>不限场次</option>
        {Array.from({length: Math.min(100, maximum)}, (_, i) => i + 1).map(n =>
          <option key={n} value={n}>至少 {n} 场</option>
        )}
      </select>
    </label>
  );
}
