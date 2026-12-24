import { useState } from 'react';
import type { UnifiedPlayer as Player } from '../types/basketball';
import { fmtStat } from '../services/dataService';
import { metrics, metric, percentile, position, seasonName } from '../services/scouting';

export function PeerPanel({player, pool, compare}:{
  player: Player; pool: Player[]; compare: (other: Player) => void;
}) {
  const [samePos,setSamePos] = useState(!!player.position);
  const [grade,setGrade] = useState(false);
  const [age,setAge] = useState('any');
  const [opponent,setOpponent] = useState('');
  const peers = pool.filter(p =>
    p.id !== player.id && p.seasonKey === player.seasonKey && p.league === player.league &&
    p.sourceTag !== 'shared' && p.sourceTag !== 'user-imported' &&
    (!samePos || position(player) === position(p)) &&
    (!grade || p.classYearRank === player.classYearRank) &&
    (age === 'any' || (p.age != null && player.age != null && Math.abs(p.age - player.age) <= Number(age)))
  );
  const candidates = peers.filter(p => p.stats).sort((a,b) => (b.stats?.ppg ?? 0) - (a.stats?.ppg ?? 0));
  const other = candidates.find(p => p.id === opponent) ?? candidates[0];
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <h3 className="text-sm font-bold">{seasonName(player)} · {samePos ? position(player) : '全部位置'}</h3>
        <span className="text-xs text-slate-400">参照球员 {peers.length} 人</span>
      </div>
      <div className="scout-filters">
        <label><input type="checkbox" checked={samePos} disabled={!player.position} onChange={e=>setSamePos(e.target.checked)} /> 同位置</label>
        <label><input type="checkbox" checked={grade} disabled={!player.classYearRank} onChange={e=>setGrade(e.target.checked)} /> 同年级</label>
        <select value={age} disabled={player.age == null} aria-label="参照年龄" onChange={e=>setAge(e.target.value)}>
          <option value="any">不限年龄</option><option value="0">同龄</option><option value="1">相差 1 岁内</option><option value="2">相差 2 岁内</option>
        </select>
      </div>
      <p className="text-xs text-slate-400 leading-relaxed">
        {(!player.position || !player.classYearRank || player.age == null) && '球员缺失资料的筛选项已停用。'}
        百分位按同赛季其他球员的有效记录计算，同值按一半计，少于 2 人时留空。年龄为当前年龄，年级包含估算。
      </p>
      <div className="scout-surface px-3 py-2">
        <div className="peer-line text-slate-400"><span>指标</span><span>本人</span><span>百分位</span><span>样本</span></div>
        {metrics.map(([key,label,unit]) => {
          const value = metric(player,key);
          const {rank,count} = percentile(player, peers, key);
          return (
            <div key={key} className="peer-line">
              <span>{label}</span>
              <b>{value == null ? '—' : fmtStat(value, unit.trim() && unit !== '%' ? 0 : 1) + unit}</b>
              <span className="flex items-center gap-2">
                <span className="scout-track flex-1"><span style={{width: `${rank ?? 0}%`}} /></span>
                <strong className="scout-highlight w-7 text-right">{rank == null ? '—' : 'P'+rank}</strong>
              </span>
              <span className="text-slate-400">{count}</span>
            </div>
          );
        })}
      </div>
      {player.stats && other && <div className="scout-filters">
        <select className="flex-1 min-w-0" aria-label="对比对象" value={other.id} onChange={e=>setOpponent(e.target.value)}>
          {candidates.map(p => <option key={p.id} value={p.id}>{p.nameZh} · {p.teamNameZh} · {p.stats?.games} 场</option>)}
        </select>
        <button className="scout-action" onClick={() => compare(other)}>双人对比</button>
      </div>}
    </section>
  );
}
