import { useState } from 'react';
import { Close, Shuffle } from './Icons';
import type { StatsViewMode, UnifiedPlayer } from '../types/basketball';
import { computeRadarAxes, fmtPct, fmtStat } from '../services/dataService';
import { PlayerAvatar } from './PlayerAvatar';
import { RadarChart } from './RadarChart';
import { ClassYearBadge } from './ClassYearBadge';
import { StatTooltip } from './StatTooltip';
import { ADVANCED_STAT_GLOSSARY } from '../constants/statGlossary';

interface ComparePageProps {
  allComparablePlayers: UnifiedPlayer[];
  selectedIds: [string, string];
  onChangeSelected: (index: 0 | 1, playerId: string) => void;
  onSelectPlayer: (player: UnifiedPlayer) => void;
}

interface CompareMetric {
  label: string;
  key:
    | 'ppg'
    | 'rpg'
    | 'apg'
    | 'spg'
    | 'bpg'
    | 'effPerGame'
    | 'fgPct'
    | 'threePct'
    | 'ftPct'
    | 'mpg'
    | 'orebPg'
    | 'drebPg'
    | 'tpg'
    | 'fpg'
    | 'plusMinus'
    | 'points'
    | 'tsPct'
    | 'efgPct'
    | 'usgPct'
    | 'tovPct'
    | 'astToRatio'
    | 'threePar'
    | 'ftr'
    | 'gmSc'
    | 'ptsPer40'
    | 'rebPer40'
    | 'astPer40';
  isPct?: boolean;
  digits?: number;
  lowerIsBetter?: boolean;
}

const COMPARE_METRICS_BY_MODE: Record<StatsViewMode, CompareMetric[]> = {
  basic: [
    { label: '场均得分 PPG', key: 'ppg' },
    { label: '场均篮板 RPG', key: 'rpg' },
    { label: '场均助攻 APG', key: 'apg' },
    { label: '场均抢断 SPG', key: 'spg' },
    { label: '场均盖帽 BPG', key: 'bpg' },
    { label: '场均效率 EFF', key: 'effPerGame' },
    { label: '投篮命中率 FG%', key: 'fgPct', isPct: true },
    { label: '三分命中率 3P%', key: 'threePct', isPct: true },
    { label: '罚球命中率 FT%', key: 'ftPct', isPct: true },
    { label: '场均出场 MIN', key: 'mpg' },
  ],
  full: [
    { label: '场均得分 PPG', key: 'ppg' },
    { label: '场均前板 OREB', key: 'orebPg' },
    { label: '场均后板 DREB', key: 'drebPg' },
    { label: '场均总板 RPG', key: 'rpg' },
    { label: '场均助攻 APG', key: 'apg' },
    { label: '场均抢断 SPG', key: 'spg' },
    { label: '场均盖帽 BPG', key: 'bpg' },
    { label: '场均失误 TPG (低优)', key: 'tpg', lowerIsBetter: true },
    { label: '场均犯规 FPG (低优)', key: 'fpg', lowerIsBetter: true },
    { label: '累计正负值 +/-', key: 'plusMinus', digits: 0 },
    { label: '累计得分 PTS', key: 'points', digits: 0 },
  ],
  advanced: [
    { label: '真实命中率 TS%', key: 'tsPct', isPct: true },
    { label: '有效命中率 eFG%', key: 'efgPct', isPct: true },
    { label: '球权使用率 USG%', key: 'usgPct', isPct: true },
    { label: '失误率 TOV% (低优)', key: 'tovPct', isPct: true, lowerIsBetter: true },
    { label: '助攻失误比 AST/TO', key: 'astToRatio', digits: 2 },
    { label: '三分占比 3PAr', key: 'threePar', isPct: true },
    { label: '造罚球率 FTr', key: 'ftr', isPct: true },
    { label: '综合评分 GmSc', key: 'gmSc' },
    { label: '得分 / 40分', key: 'ptsPer40' },
    { label: '篮板 / 40分', key: 'rebPer40' },
    { label: '助攻 / 40分', key: 'astPer40' },
  ],
};

export function ComparePage({
  allComparablePlayers,
  selectedIds,
  onChangeSelected,
  onSelectPlayer,
}: ComparePageProps) {
  const [statsMode, setStatsMode] = useState<StatsViewMode>('basic');

  const playersWithStats = allComparablePlayers.filter((p) => p.stats);
  const selectedB = playersWithStats.find((p) => p.id === selectedIds[1]);
  const pA = playersWithStats.find((p) => p.id === selectedIds[0] && p !== selectedB)
    ?? playersWithStats.find((p) => p !== selectedB);
  const pB = selectedB ?? playersWithStats.find((p) => p !== pA);

  const radarSeries = [];
  if (pA) {
    radarSeries.push({
      name: `${pA.nameZh} · ${pA.seasonKey || pA.teamShortCode}`,
      color: '#f59e0b',
      axes: computeRadarAxes(pA, allComparablePlayers),
    });
  }
  if (pB) {
    radarSeries.push({
      name: `${pB.nameZh} · ${pB.seasonKey || pB.teamShortCode}`,
      color: '#6366f1',
      axes: computeRadarAxes(pB, allComparablePlayers),
    });
  }

  const metrics = COMPARE_METRICS_BY_MODE[statsMode];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-black text-white flex items-center gap-2">
          <Shuffle size={20} className="text-amber-400" />
          <span>球员横向对比</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          支持跨联赛对比。CUBAL 仅统计已收录的全国赛，比较场均时请留意出场数。
        </p>
      </div>

      {/* Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { idx: 0 as const, player: pA, accent: 'border-amber-500/40', dot: 'bg-amber-500', label: '球员 A' },
          { idx: 1 as const, player: pB, accent: 'border-indigo-500/40', dot: 'bg-indigo-500', label: '球员 B' },
        ].map(({ idx, player, accent, dot, label }) => (
          <div key={label} className={`glass-card rounded-2xl p-4 border ${accent} space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
                <span className={`w-2.5 h-2.5 rounded-full ${dot}`} />
                <span>{label}</span>
              </span>
              {player && (
                <button
                  onClick={() => onChangeSelected(idx, '')}
                  className="text-slate-500 hover:text-slate-300 p-0.5 cursor-pointer"
                  title="重选"
                >
                  <Close size={15} />
                </button>
              )}
            </div>

            <select
              value={player?.id || ''}
              onChange={(e) => onChangeSelected(idx, e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              {playersWithStats.map((opt) => (
                <option key={opt.id} value={opt.id} disabled={opt.id === (idx === 0 ? pB : pA)?.id}>
                  [{opt.league.toUpperCase()}
                  {opt.seasonKey ? ` ${opt.seasonKey}` : ''}] {opt.teamNameZh} - {opt.nameZh} ({fmtStat(opt.stats?.ppg)}分)
                </option>
              ))}
            </select>

            {player && (
              <button
                onClick={() => onSelectPlayer(player)}
                className="w-full flex items-center gap-3 text-left hover:bg-slate-800/40 rounded-xl p-2 transition cursor-pointer"
              >
                <PlayerAvatar
                  headshot={player.headshot}
                  name={player.nameZh}
                  jerseyNumber={player.jerseyNumber}
                  teamColor={player.teamColor}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-base font-black text-white truncate">{player.nameZh}</div>
                  <div className="text-xs text-slate-400 truncate">
                    {player.league.toUpperCase()} {player.seasonKey} · {player.teamNameZh} · {player.position || '—'}
                    {player.stats?.games != null && ` · ${player.stats.games} 场`}
                    {player.jerseyNumber ? ` · #${player.jerseyNumber}` : ''}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap items-center gap-1.5 tabular-nums">
                    <span>年龄 {player.age != null ? `${player.age}岁` : '—'}</span>
                    {player.classYear && (
                      <ClassYearBadge
                        classYear={player.classYear}
                        estimated={player.classYearEstimated}
                        compact
                      />
                    )}
                    <span className="text-slate-500">
                      · {player.heightCm ? `${player.heightCm}cm` : '—'} /{' '}
                      {player.weightKg ? `${player.weightKg}kg` : '—'}
                    </span>
                  </div>
                </div>
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Radar + Head-to-Head Bars */}
      {pA && pB && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 glass-card rounded-2xl p-5 flex flex-col items-center justify-center">
            <h2 className="text-sm font-bold text-white mb-2">六维能力叠加雷达图</h2>
            <RadarChart series={radarSeries} size={300} />
          </div>

          <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-sm font-bold text-white">基础档案与核心数据逐项对比</h2>
              <div className="flex p-0.5 rounded-lg bg-slate-900 border border-slate-700/80">
                {([
                  { id: 'basic', label: '基础' },
                  { id: 'full', label: '完整' },
                  { id: 'advanced', label: '高阶' },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setStatsMode(m.id)}
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      statsMode === m.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-900/60 border border-slate-800 rounded-xl p-2.5 mb-2">
              <div>
                <div className="font-bold text-amber-300 tabular-nums">
                  {pA.age != null ? `${pA.age}岁` : '—'} · {pA.classYear || '—'}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {pA.heightCm ? `${pA.heightCm}cm` : '—'} / {pA.weightKg ? `${pA.weightKg}kg` : '—'}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 flex flex-col justify-center">
                <span>年龄 · 年级(估)</span>
                <span>身高 / 体重</span>
              </div>
              <div>
                <div className="font-bold text-indigo-300 tabular-nums">
                  {pB.age != null ? `${pB.age}岁` : '—'} · {pB.classYear || '—'}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {pB.heightCm ? `${pB.heightCm}cm` : '—'} / {pB.weightKg ? `${pB.weightKg}kg` : '—'}
                </div>
              </div>
            </div>

            {metrics.map((m) => {
              const va = pA.stats?.[m.key] ?? null;
              const vb = pB.stats?.[m.key] ?? null;
              const max = Math.max(Math.abs(va ?? 0), Math.abs(vb ?? 0), 0.1);
              const pctA = va != null ? Math.max(4, Math.min(100, (Math.abs(va) / max) * 100)) : 0;
              const pctB = vb != null ? Math.max(4, Math.min(100, (Math.abs(vb) / max) * 100)) : 0;
              const winA =
                va != null && vb != null && (m.lowerIsBetter ? va < vb : va > vb);
              const winB =
                va != null && vb != null && (m.lowerIsBetter ? vb < va : vb > va);

              const renderVal = (v: number | null) => {
                if (m.isPct) return fmtPct(v);
                if (m.key === 'plusMinus' && v != null) return v > 0 ? `+${v}` : String(v);
                return fmtStat(v, m.digits ?? 1);
              };

              return (
                <div key={m.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className={winA ? 'font-black text-amber-400' : 'text-slate-300'}>
                      {renderVal(va)}
                    </span>
                    {ADVANCED_STAT_GLOSSARY[m.key] ? (
                      <StatTooltip statKey={m.key} className="cursor-help">
                        <span className="text-[11px] text-slate-300 font-medium border-b border-dotted border-slate-500/70 pb-px">
                          {m.label}
                        </span>
                      </StatTooltip>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-medium">{m.label}</span>
                    )}
                    <span className={winB ? 'font-black text-indigo-400' : 'text-slate-300'}>
                      {renderVal(vb)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 h-2">
                    <div className="flex justify-end bg-slate-800/80 rounded-l-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-l-full transition-all duration-500"
                        style={{ width: `${pctA}%`, opacity: winA ? 1 : 0.45 }}
                      />
                    </div>
                    <div className="flex justify-start bg-slate-800/80 rounded-r-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-r-full transition-all duration-500"
                        style={{ width: `${pctB}%`, opacity: winB ? 1 : 0.45 }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
