import { useLayoutEffect, useRef, useState } from 'react';
import type { MatchBoxScore } from '../types/basketball';

const metrics = { points: '得分', rebounds: '篮板', assists: '助攻', steals: '抢断', blocks: '盖帽' };
type Metric = keyof typeof metrics;

export function GameTrend({ logs }: { logs: MatchBoxScore[] }) {
  const [metric, setMetric] = useState<Metric>('points');
  const [limit, setLimit] = useState(5);
  const [selected, setSelected] = useState('');
  const games = logs.slice(0, limit).reverse();
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = scroller.current;
    if (row) row.scrollLeft = row.scrollWidth;
  }, [limit, logs.length]);
  if (!games.length) return null;
  const active = games.find(g => g.fixtureId === selected) ?? games[games.length - 1];
  const values = games.map(g => g[metric]);
  const avg = values.reduce((a, b) => a + b, 0) / games.length;
  const peak = Math.max(...values);
  const title = metrics[metric];
  return (
    <section className="rounded-2xl border border-slate-700/60 p-4 space-y-3" id="game-trend" aria-label="逐场表现">
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <h3 className="font-bold text-sm text-white">{logs.length > limit ? '最近 ' : '已收录 '}{games.length} 场表现</h3>
        {logs.length > 5 && (
          <select className="luminous-control px-2 py-1 rounded-lg text-xs" aria-label="趋势场次"
            value={limit} onChange={e => { setLimit(Number(e.target.value)); setSelected(''); }}>
            <option value={5}>近 5 场</option>
            {logs.length > 10 && <option value={10}>近 10 场</option>}
            <option value={logs.length}>全部 {logs.length} 场</option>
          </select>
        )}
      </div>
      <div className="flex gap-1 flex-wrap">
        {(Object.keys(metrics) as Metric[]).map(key => (
          <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}
            className={`px-2.5 py-1.5 text-xs rounded-lg cursor-pointer ${key === metric
              ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'}`}>
            {metrics[key]}
          </button>
        ))}
      </div>
      <div className="flex gap-4 items-baseline text-xs text-slate-400">
        <span>场均{title} <b className="text-xl tabular-nums text-amber-400">{avg.toFixed(1)}</b></span>
        <span>最高 <b className="text-slate-100">{peak}</b></span>
        {games.length === 1 && <span>只有一场记录</span>}
      </div>
      <div ref={scroller} className="overflow-x-auto">
        <div className="flex gap-1 items-end min-w-full" style={{ width: `max(100%, ${games.length * 39}px)` }}>
          {games.map(g => (
            <button key={g.fixtureId} aria-pressed={g.fixtureId === active.fixtureId}
              aria-label={`${g.fixtureDate} 对阵 ${g.opponentName}，${title} ${g[metric]}`}
              onClick={() => setSelected(g.fixtureId)} className="flex flex-col items-center flex-1 gap-1 cursor-pointer text-xs">
              <b className="text-slate-200 tabular-nums">{g[metric]}</b>
              <span className={`block w-2/3 max-w-12 rounded-t-md ${g.fixtureId === active.fixtureId ? 'bg-amber-400' : 'bg-indigo-400/70'}`}
                style={{height: Math.max(3, g[metric] / Math.max(peak, 1) * 76)}} />
              <span className="text-[10px] text-slate-400 whitespace-nowrap">{g.fixtureDate?.slice(5, 10)}</span>
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite" className="border-t border-slate-700/50 pt-3 text-xs flex flex-wrap gap-x-3 gap-y-1 text-slate-300">
        <b>{active.fixtureDate?.slice(0, 10)} · 对阵 {active.opponentName}</b>
        <span>{active.result === 'W' ? '胜 ' : active.result === 'L' ? '负 ' : ''}{active.scoreText}</span>
        <span>{active.points} 分 · {active.rebounds} 篮板 · {active.assists} 助攻</span>
      </div>
    </section>
  );
}
