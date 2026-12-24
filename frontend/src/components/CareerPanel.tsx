import { useState } from 'react';
import type { UnifiedPlayer as Player } from '../types/basketball';
import { fmtStat, fmtPct } from '../services/dataService';
import { careerHighs, draftSource, scores, seasonName, type Career, type Score } from '../services/scouting';

export function DraftResult({career}: {career: Career}) {
  const pick = career.pick;
  if (!pick) return null;
  return (
    <a href={draftSource} target="_blank" rel="noreferrer" className="scout-pick">
      <strong>{pick.year} CBA · {pick.number <= 20 ? '首轮' : '次轮'}总第 {pick.number} 顺位 · {pick.team}</strong>
      <span>体坛周报 ↗</span>
    </a>
  );
}

export function CareerPanel({career, player, open}: {
  career: Career; player: Player; open: (p: Player) => void;
}) {
  const [metric, setMetric] = useState<Score>('ppg');
  const { rows } = career;
  const values = rows.map(p => p.stats?.[metric] ?? 0);
  const min = Math.min(0, ...values);
  const extent = Math.max(1, Math.max(0, ...values) - min);
  const college = rows.find(p => p.league === 'cubal');
  const linked = college && rows.some(p => p.league === 'aubl');
  return (
    <section className="space-y-4">
      <DraftResult career={career} />
      <div className="flex items-center gap-2 justify-between flex-wrap">
        <h3 className="font-bold">生涯记录 · {rows.length} 条</h3>
        <span className="text-xs text-slate-400">{linked && (career.linkedByJersey ? '同校拼音与号码匹配' : '同校全名匹配')}</span>
      </div>
      <div className="scout-switch flex flex-wrap gap-1">
        {(Object.keys(scores) as Score[]).map(k => <button key={k} aria-pressed={metric === k} onClick={() => setMetric(k)}>{scores[k]}</button>)}
      </div>
      {career.linkedByJersey && (
        <p className="text-xs text-slate-400">{[...new Set(rows.map(p => p.nameNative))].join(' · ')} · #{college?.jerseyNumber}</p>
      )}
      <div className="scout-surface divide-y divide-slate-700/30">
        {rows.map(p => {
          const value = p.stats?.[metric];
          return (
            <button key={p.id} className="block w-full text-left p-3 cursor-pointer" onClick={() => open(p)}>
              <div className="flex gap-2 items-center text-xs flex-wrap">
                <strong className={player.id === p.id ? 'scout-highlight' : ''}>{seasonName(p)}</strong>
                <span className="text-slate-400">{p.teamNameZh} · {p.stats?.games != null ? `${p.stats.games} 场` : '名单'}</span>
                <span className="ml-auto font-bold tabular-nums">{fmtStat(value)} ›</span>
              </div>
              {value != null && <div className="scout-track mt-2 flex"><div style={{
                width: `${Math.abs(value) / extent * 100}%`,
                marginLeft: `${(Math.min(0, value) - min) / extent * 100}%`,
                backgroundColor: p.league === 'aubl' ? '#818cf8' : '#f59e0b',
              }} /></div>}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-400">按赛季展示场均{scores[metric]}，点选一行查看该季数据。{college && 'CUBAL 仅含已收录的全国赛。'}</p>
      <h3 className="font-bold text-sm">已收录单场最高</h3>
      <div className="grid grid-cols-3 gap-2">
        {careerHighs(rows).map(({label,winner,value}) => (
          <div key={label} className="scout-surface py-3 text-center">
            <span className="text-xs text-slate-400">{label}</span>
            <div className="scout-highlight font-black text-2xl">{value ?? '—'}</div>
            <div className="text-[10px] text-slate-400">{winner && seasonName(winner)}</div>
          </div>
        ))}
      </div>
      <div className="scout-surface overflow-x-auto">
        <table className="scout-table">
          <thead><tr>
            {['赛季','GP','MIN','PPG','RPG','APG','SPG','BPG','FG%','3P%','FT%','TS%','EFF'].map(key =>
              <th key={key}>{key}</th>)}
          </tr></thead>
          <tbody>
            {rows.map(p => {
              const s = p.stats;
              return (
                <tr key={p.id}>
                  <td><button className="scout-link" onClick={() => open(p)}>{seasonName(p)}</button></td>
                  <td>{s?.games ?? '—'}</td><td>{s?.mpgText || '—'}</td>
                  {(['ppg','rpg','apg','spg','bpg'] as const).map(k => <td key={k}>{fmtStat(s?.[k])}</td>)}
                  {(['fgPct','threePct','ftPct','tsPct'] as const).map(k => <td key={k}>{fmtPct(s?.[k])}</td>)}
                  <td>{fmtStat(s?.effPerGame)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
