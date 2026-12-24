import { careerHighs, type Career } from '../services/scouting';
import type { Book } from '../services/useScoutBook';
import { CareerPanel, DraftResult } from './CareerPanel';
import { WatchButton } from './ScoutBoard';
import { ScoutNotes } from './ScoutNotes';
import { PeerPanel } from './PeerPanel';
import { GameTrend } from './GameTrend';
import { useState } from 'react';
import {
  Calendar,
  Close,
  Equalizer,
  Info,
  Shuffle,
  Speed,
  Star,
  TrophyFilled,
  UnfoldMore,
} from './Icons';
import type { StatsViewMode, UnifiedPlayer } from '../types/basketball';
import {
  computeRadarAxes,
  fmtPct,
  fmtStat,
  formatShortDate,
  normalizePosGroup,
} from '../services/dataService';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';
import { SourceBadge } from './SourceBadge';
import { ClassYearBadge } from './ClassYearBadge';
import { RadarChart } from './RadarChart';
import { StatTooltip } from './StatTooltip';

const panels = ['赛季数据', '生涯', '同类对比', '球探笔记'] as const;
export type DetailTab = typeof panels[number];

interface PlayerDetailModalProps {
  player: UnifiedPlayer;
  allPlayersPool: UnifiedPlayer[];
  career: Career;
  book: Book;
  initialTab: DetailTab;
  onOpenSeason: (p: UnifiedPlayer) => void;
  onComparePeer: (other: UnifiedPlayer) => void;
  inCompare: boolean;
  onToggleCompare: (player: UnifiedPlayer) => void;
  onClose: () => void;
}

export function PlayerDetailModal({
  player,
  allPlayersPool,
  career, book, initialTab, onOpenSeason, onComparePeer,
  inCompare,
  onToggleCompare,
  onClose,
}: PlayerDetailModalProps) {
  const [panel, setPanel] = useState(initialTab);
  const [statsMode, setStatsMode] = useState<StatsViewMode>('basic');

  const st = player.stats;
  const highs = careerHighs([player]);

  function openSeason(row: UnifiedPlayer) {
    if (row.id === player.id) setPanel('赛季数据');
    else onOpenSeason(row);
  }

  const matchLogs = player.matchLogs;
  const cubal = player.league === 'cubal';
  const radarAxes = computeRadarAxes(player, allPlayersPool);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl max-h-[94dvh] luminous-modal player-detail rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dynamic Team-Colored Hero */}
        <div
          className="relative p-3.5 sm:p-6 border-b border-white/10"
          style={{
            background: `linear-gradient(135deg, ${player.teamColor}66 0%, ${player.teamColor}22 45%, #0e1628 100%)`,
          }}
        >
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <WatchButton career={career} book={book} />
            {st ? <button
              onClick={() => onToggleCompare(player)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                inCompare
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900/75 text-slate-200 border-white/15 hover:border-amber-400/60'
              }`}
            >
              <Shuffle size={15} />
              <span>{inCompare ? '已在对比中' : '加入对比'}</span>
            </button> : <span />}
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-slate-900/75 hover:bg-slate-800 text-slate-300 border border-white/15 cursor-pointer"
              aria-label="关闭"
            >
              <Close size={17} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 pr-2 sm:pr-48">
            <PlayerAvatar
              headshot={player.headshot}
              name={player.nameZh}
              jerseyNumber={player.jerseyNumber}
              teamColor={player.teamColor}
              size="xl"
              className="ring-2 ring-white/25 max-sm:!w-12 max-sm:!h-12 max-sm:!text-base"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {player.jerseyNumber && (
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black tabular-nums">
                    #{player.jerseyNumber}
                  </span>
                )}
                <h2 className="text-xl sm:text-2xl font-black text-white">{player.nameZh}</h2>
                {player.classYear && (
                  <ClassYearBadge
                    classYear={player.classYear}
                    estimated={player.classYearEstimated}
                  />
                )}
                <SourceBadge sourceTag={player.sourceTag} />
              </div>

              {player.nameEn !== player.nameZh && (
                <div className="text-xs text-slate-300 tracking-wide">{player.nameEn}</div>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-200 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <TeamBadge
                    logo={player.teamLogo}
                    name={player.teamNameZh}
                    shortCode={player.teamShortCode}
                    primaryColor={player.teamColor}
                    size="xs"
                  />
                  <span className="font-semibold">
                    {player.flag ? `${player.flag} ` : ''}
                    {player.teamNameZh}
                  </span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-semibold">
                  {player.position ? `${player.position} · ${normalizePosGroup(player.position)}` : '位置未标'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-300 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={15} className="text-amber-400" />
                  <span>
                    年龄：
                    <strong className="text-white tabular-nums">
                      {player.age != null ? `${player.age} 岁` : '—'}
                    </strong>
                    {player.dob ? `（${player.dob}）` : ''}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star size={15} className="text-emerald-400" />
                  <span>
                    年级：
                    <strong className="text-white">
                      {player.classYear || '—'}
                    </strong>
                    {player.classYearEstimated && (
                      <span className="text-slate-400 ml-1">（按出生年月推算）</span>
                    )}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <UnfoldMore size={15} className="text-sky-400" />
                  <span>身高：{player.heightCm ? `${player.heightCm} cm` : '—'}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Speed size={15} className="text-indigo-400" />
                  <span>体重：{player.weightKg ? `${player.weightKg} kg` : '—'}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <nav aria-label="球员档案" className="player-tabs">
          {panels.map(tab => <button key={tab} aria-pressed={panel === tab} onClick={() => setPanel(tab)}>{tab}</button>)}
        </nav>

        {/* Scrollable Body */}
        <div key={panel} className="overflow-y-auto p-3 sm:p-6 space-y-4 flex-1">
          {book.unsaved.has(career.id) && <p role="alert" className="text-rose-400 text-xs">保存失败，请导出笔记。</p>}
          {panel === '生涯' && <CareerPanel career={career} player={player} open={openSeason} />}
          {panel === '同类对比' && <PeerPanel player={player} pool={allPlayersPool} compare={onComparePeer} />}
          {panel === '球探笔记' && <ScoutNotes player={player} career={career} book={book} />}
          {panel === '赛季数据' && <>
          <DraftResult career={career} />
          {!!matchLogs?.length && (
            <button type="button" className="text-xs font-bold text-indigo-300 cursor-pointer py-1"
              onClick={() => document.getElementById('game-trend')?.scrollIntoView({block: 'start'})}>
              查看逐场走势与明细 ↓
            </button>
          )}
          {/* Verified Highlight / Role Tag for CUBAL */}
          {(player.roleTag || player.verifiedHighlight) && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-4 flex items-start gap-3">
              <TrophyFilled size={18} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                {player.roleTag && (
                  <div className="font-bold text-amber-300">{player.roleTag}</div>
                )}
                {player.verifiedHighlight && (
                  <p className="text-slate-200 leading-relaxed">{player.verifiedHighlight}</p>
                )}
              </div>
            </div>
          )}

          {player.sourceTag === 'cubal-box' && st?.note && <p className="text-xs leading-relaxed text-amber-300">{st.note}</p>}
          {!st && (
            <div className="rounded-xl border border-slate-700/60 p-4 text-sm leading-relaxed text-slate-300">
              {player.sourceTag === 'cubal-roster'
                ? '该球员已列入第 28 届男篮参赛公示名单。已收录的全国赛中暂无个人出场数据。'
                : '暂无个人出场数据。'}
            </div>
          )}
          {st && <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    {player.statsLabel || '核心场均统计'}
                  </h3>
                  {st?.games != null && (
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      ({st.games}场{st.gamesStarted != null ? `/${st.gamesStarted}首发` : ''})
                    </span>
                  )}
                </div>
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

              {statsMode === 'basic' && (
                <>
                  <div className="grid grid-cols-2 min-[360px]:grid-cols-4 gap-2">
                    {[
                      { label: '场均得分', unit: 'PPG', val: fmtStat(st?.ppg), cls: 'text-amber-400' },
                      { label: '场均篮板', unit: 'RPG', val: fmtStat(st?.rpg), cls: 'text-sky-400' },
                      { label: '场均助攻', unit: 'APG', val: fmtStat(st?.apg), cls: 'text-indigo-400' },
                      { label: '场均抢断', unit: 'SPG', val: fmtStat(st?.spg), cls: 'text-emerald-400' },
                      { label: '场均盖帽', unit: 'BPG', val: fmtStat(st?.bpg), cls: 'text-purple-400' },
                      { label: '场均效率', unit: 'EFF', val: fmtStat(st?.effPerGame), cls: 'text-rose-400' },
                      {
                        label: '正负值',
                        unit: '+/-',
                        val:
                          st?.plusMinus != null
                            ? st.plusMinus > 0
                              ? `+${st.plusMinus}`
                              : String(st.plusMinus)
                            : '—',
                        cls:
                          (st?.plusMinus ?? 0) > 0
                            ? 'text-emerald-300'
                            : (st?.plusMinus ?? 0) < 0
                              ? 'text-rose-300'
                              : 'text-slate-300',
                      },
                      { label: '出场时间', unit: 'MIN', val: st?.mpgText || '—', cls: 'text-slate-100' },
                    ].map((box) => (
                      <div
                        key={box.unit}
                        className="rounded-xl bg-slate-900/75 border border-slate-800 px-3 py-2.5 text-center"
                      >
                        <div className="text-[10px] text-slate-500 font-semibold">{box.unit}</div>
                        <div className={`text-xl font-black tabular-nums mt-0.5 ${box.cls}`}>
                          {box.val}
                        </div>
                        <div className="text-[10px] text-slate-400">{box.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Shooting Splits */}
                  <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 space-y-2.5">
                    <div className="text-xs font-bold text-slate-300 mb-1">投篮命中率分布</div>
                    {[
                      {
                        label: '投篮 FG%',
                        pct: st?.fgPct ?? null,
                        sub: st?.fga != null ? `${st.fgm ?? 0}/${st.fga}` : '',
                        color: '#f59e0b',
                      },
                      {
                        label: '两分 2P%',
                        pct: st?.twoPct ?? null,
                        sub: st?.twoPa != null ? `${st.twoPm ?? 0}/${st.twoPa}` : '',
                        color: '#38bdf8',
                      },
                      {
                        label: '三分 3P%',
                        pct: st?.threePct ?? null,
                        sub: st?.threePa != null ? `${st.threePm ?? 0}/${st.threePa}` : '',
                        color: '#818cf8',
                      },
                      {
                        label: '罚球 FT%',
                        pct: st?.ftPct ?? null,
                        sub: st?.fta != null ? `${st.ftm ?? 0}/${st.fta}` : '',
                        color: '#34d399',
                      },
                      {
                        label: '有效 eFG%',
                        pct: st?.efgPct ?? null,
                        sub: '',
                        color: '#fb7185',
                      },
                    ].map((bar) => (
                      <div key={bar.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300 font-medium">{bar.label}</span>
                          <span className="tabular-nums text-slate-200 font-bold">
                            {fmtPct(bar.pct)}
                            {bar.sub && (
                              <span className="ml-1.5 text-[10px] font-normal text-slate-500">
                                ({bar.sub})
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(0, Math.min(100, bar.pct ?? 0))}%`,
                              backgroundColor: bar.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {statsMode === 'full' && (
                <>
                  <div className="grid grid-cols-2 min-[360px]:grid-cols-4 gap-2">
                    {[
                      {
                        label: '出场 / 首发',
                        unit: 'GP/GS',
                        val: st?.games != null ? `${st.games}/${st.gamesStarted ?? 0}` : '—',
                        cls: 'text-slate-100',
                      },
                      { label: '总出场时间', unit: 'TOT MIN', val: st?.minutesTotalText || '—', cls: 'text-slate-200' },
                      { label: '累计得分', unit: 'PTS', val: st?.points != null ? String(st.points) : '—', cls: 'text-amber-400' },
                      { label: '场均前板', unit: 'OREB', val: fmtStat(st?.orebPg), cls: 'text-sky-300' },
                      { label: '场均后板', unit: 'DREB', val: fmtStat(st?.drebPg), cls: 'text-sky-400' },
                      { label: '场均失误', unit: 'TPG', val: fmtStat(st?.tpg), cls: 'text-orange-300' },
                      { label: '场均犯规', unit: 'FPG', val: fmtStat(st?.fpg), cls: 'text-slate-300' },
                      { label: '累计扣篮', unit: 'DNK', val: st?.dunks != null ? String(st.dunks) : '—', cls: 'text-purple-300' },
                      { label: '两双次数', unit: 'DD', val: st?.doubleDouble != null ? String(st.doubleDouble) : '—', cls: 'text-emerald-300' },
                      {
                        label: '胜-负战绩',
                        unit: 'W-L',
                        val: st?.wins != null && st?.losses != null ? `${st.wins}-${st.losses}` : '—',
                        cls: 'text-slate-200',
                      },
                      {
                        label: '累计正负值',
                        unit: '+/-',
                        val: st?.plusMinus != null ? (st.plusMinus > 0 ? `+${st.plusMinus}` : String(st.plusMinus)) : '—',
                        cls: (st?.plusMinus ?? 0) > 0 ? 'text-emerald-300' : (st?.plusMinus ?? 0) < 0 ? 'text-rose-300' : 'text-slate-300',
                      },
                      { label: '累计效率', unit: 'TOT EFF', val: st?.eff != null ? String(st.eff) : '—', cls: 'text-rose-400' },
                    ].map((box) => (
                      <div
                        key={box.unit}
                        className="rounded-xl bg-slate-900/75 border border-slate-800 px-3 py-2.5 text-center"
                      >
                        <div className="text-[10px] text-slate-500 font-semibold">{box.unit}</div>
                        <div className={`text-lg font-black tabular-nums mt-0.5 ${box.cls}`}>
                          {box.val}
                        </div>
                        <div className="text-[10px] text-slate-400">{box.label}</div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 grid grid-cols-3 gap-3 text-center text-xs">
                    <div>
                      <div className="text-slate-400 text-[11px]">两分球命中/出手</div>
                      <div className="text-base font-black text-sky-300 tabular-nums mt-1">
                        {st?.twoPa != null ? `${st.twoPm ?? 0}/${st.twoPa}` : '—'}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">{fmtPct(st?.twoPct)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[11px]">三分球命中/出手</div>
                      <div className="text-base font-black text-indigo-300 tabular-nums mt-1">
                        {st?.threePa != null ? `${st.threePm ?? 0}/${st.threePa}` : '—'}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">{fmtPct(st?.threePct)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[11px]">罚球命中/出手</div>
                      <div className="text-base font-black text-emerald-300 tabular-nums mt-1">
                        {st?.fta != null ? `${st.ftm ?? 0}/${st.fta}` : '—'}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">{fmtPct(st?.ftPct)}</div>
                    </div>
                  </div>
                </>
              )}

              {statsMode === 'advanced' && (
                <>
                  <div className="grid grid-cols-2 min-[360px]:grid-cols-4 gap-2">
                    {[
                      { statKey: 'tsPct', label: '真实命中率', unit: 'TS%', val: fmtPct(st?.tsPct), cls: 'text-amber-400' },
                      { statKey: 'efgPct', label: '有效命中率', unit: 'eFG%', val: fmtPct(st?.efgPct), cls: 'text-sky-300' },
                      { statKey: 'usgPct', label: '球权使用率', unit: 'USG%', val: fmtPct(st?.usgPct), cls: 'text-indigo-300' },
                      { statKey: 'tovPct', label: '失误率', unit: 'TOV%', val: fmtPct(st?.tovPct), cls: 'text-orange-300' },
                      { statKey: 'astToRatio', label: '助攻失误比', unit: 'AST/TO', val: fmtStat(st?.astToRatio, 2), cls: 'text-emerald-300' },
                      { statKey: 'threePar', label: '三分出手占比', unit: '3PAr', val: fmtPct(st?.threePar), cls: 'text-purple-300' },
                      { statKey: 'ftr', label: '造罚球率', unit: 'FTr', val: fmtPct(st?.ftr), cls: 'text-cyan-300' },
                      { statKey: 'gmSc', label: '场均综合评分', unit: 'GmSc', val: fmtStat(st?.gmSc), cls: 'text-rose-400' },
                    ].map((box) => (
                      <StatTooltip key={box.unit} statKey={box.statKey} className="w-full block">
                        <div className="relative w-full rounded-xl bg-slate-900/75 border border-slate-800 hover:border-amber-500/40 transition px-3 py-2.5 text-center cursor-help">
                          <Info size={13} className="text-slate-500 absolute top-1.5 right-1.5" />
                          <div className="text-[10px] text-slate-500 font-semibold">{box.unit}</div>
                          <div className={`text-xl font-black tabular-nums mt-0.5 ${box.cls}`}>
                            {box.val}
                          </div>
                          <div className="text-[10px] text-slate-400">{box.label}</div>
                        </div>
                      </StatTooltip>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 space-y-2.5">
                    <div className="text-xs font-bold text-slate-300">每 40 分钟换算产出</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                      {[
                        { statKey: 'ptsPer40', label: '得分 / 40分', val: fmtStat(st?.ptsPer40), cls: 'text-amber-400' },
                        { statKey: 'rebPer40', label: '篮板 / 40分', val: fmtStat(st?.rebPer40), cls: 'text-sky-400' },
                        { statKey: 'astPer40', label: '助攻 / 40分', val: fmtStat(st?.astPer40), cls: 'text-indigo-400' },
                        { statKey: 'defPer40', label: '断帽 / 40分', val: fmtStat(st?.defPer40), cls: 'text-emerald-400' },
                      ].map((box) => (
                        <StatTooltip key={box.statKey} statKey={box.statKey} className="w-full block">
                          <div className="relative w-full rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-amber-500/40 transition py-2 cursor-help">
                            <Info size={12} className="text-slate-500 absolute top-1.5 right-1.5" />
                            <div className={`text-lg font-black tabular-nums ${box.cls}`}>{box.val}</div>
                            <div className="text-[10px] text-slate-500">{box.label}</div>
                          </div>
                        </StatTooltip>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      提示：将鼠标悬停在任意指标卡片上即可查看详细含义与计算公式。
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* SVG 6-Axis Radar */}
            <div className="lg:col-span-5 glass-card rounded-2xl p-4 flex flex-col items-center justify-center">
              <div className="text-xs font-bold text-slate-300 mb-1">六维能力雷达（联盟归一化）</div>
              <RadarChart
                series={[
                  {
                    name: player.nameZh,
                    color: '#f59e0b',
                    axes: radarAxes,
                  },
                ]}
                size={260}
              />
              {highs.some(h => h.value != null) && (
                <div className="mt-2 pt-2 border-t border-slate-800/80 w-full grid grid-cols-3 text-center text-[11px]">
                  {highs.map(({label, value}) => (
                    <div key={label}>
                      <div className="font-black scout-highlight tabular-nums">{value ?? '—'}</div>
                      <div className="text-[10px] text-slate-500">单场最高{label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>}

          {matchLogs?.length ? <GameTrend logs={matchLogs} /> : null}
          {(player.aublPlayerId || Boolean(player.matchLogs?.length)) && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Equalizer size={16} className="text-emerald-400" />
                <span>{cubal ? '全国赛' : player.seasonKey} 逐场统计 · {matchLogs?.length ?? 0} 场</span>
              </h3>
              {matchLogs && matchLogs.length > 0 ? (
                <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/40">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-center">
                      <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2.5 px-3 text-left font-semibold">日期</th>
                          <th className="py-2.5 px-2 text-left font-semibold">对手</th>
                          <th className="py-2.5 px-2 font-semibold">比分</th>
                          <th className="py-2.5 px-2 font-semibold">MIN</th>
                          <th className="py-2.5 px-2 font-semibold">PTS</th>
                          <th className="py-2.5 px-2 font-semibold">REB</th>
                          {cubal && <th className="py-2.5 px-2 font-semibold">前/后板</th>}
                          <th className="py-2.5 px-2 font-semibold">AST</th>
                          <th className="py-2.5 px-2 font-semibold">STL</th>
                          <th className="py-2.5 px-2 font-semibold">BLK</th>
                          <th className="py-2.5 px-2 font-semibold">TOV</th>
                          {cubal && <th className="py-2.5 px-2 font-semibold">犯规</th>}
                          <th className="py-2.5 px-2 font-semibold">FG</th>
                          <th className="py-2.5 px-2 font-semibold">3P</th>
                          <th className="py-2.5 px-2 font-semibold">FT</th>
                          <th className="py-2.5 px-2 font-semibold">+/-</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 tabular-nums">
                        {matchLogs.map((log) => (
                          <tr key={log.fixtureId} className="hover:bg-slate-800/40">
                            <td className="py-2 px-3 text-left text-slate-400 whitespace-nowrap">
                              {formatShortDate(log.fixtureDate)}
                            </td>
                            <td className="py-2 px-2 text-left text-slate-200 font-medium whitespace-nowrap">
                              {log.opponentName || log.opponentCode}
                              {log.starter && <span className="ml-1 text-[10px] text-amber-300">首发</span>}
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap">
                              {log.result && (
                                <span
                                  className={`mr-1 inline-block px-1 py-0.2 rounded text-[10px] font-black ${
                                    log.result === 'W'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {log.result}
                                </span>
                              )}
                              <span className="text-slate-300">{log.scoreText}</span>
                            </td>
                            <td className="py-2 px-2 text-slate-400">{log.timeUncertain ? '—' : log.minutesText}</td>
                            <td className="py-2 px-2 font-black text-amber-400">{log.points}</td>
                            <td className="py-2 px-2 text-sky-300">{log.rebounds}</td>
                            {cubal && (
                              <td className="py-2 px-2 text-slate-300">{log.oreb}/{log.dreb}</td>
                            )}
                            <td className="py-2 px-2 text-indigo-300">{log.assists}</td>
                            <td className="py-2 px-2 text-emerald-300">{log.steals}</td>
                            <td className="py-2 px-2 text-purple-300">{log.blocks}</td>
                            <td className="py-2 px-2 text-slate-400">{log.turnovers}</td>
                            {cubal && <td className="py-2 px-2 text-slate-300">{log.fouls}</td>}
                            <td className="py-2 px-2 text-slate-300">{log.fgText}</td>
                            <td className="py-2 px-2 text-slate-300">{log.threeText}</td>
                            <td className="py-2 px-2 text-slate-300">{log.ftText}</td>
                            <td
                              className={`py-2 px-2 font-bold ${
                                (log.plusMinus ?? 0) > 0
                                  ? 'text-emerald-300'
                                  : (log.plusMinus ?? 0) < 0
                                    ? 'text-rose-300'
                                    : 'text-slate-400'
                              }`}
                            >
                              {log.plusMinus != null
                                ? log.plusMinus > 0
                                  ? `+${log.plusMinus}`
                                  : log.plusMinus
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-500 text-center">
                  该赛季暂无可核实的逐场记录，仅显示赛季汇总。
                </div>
              )}
            </div>
          )}
          </>}
        </div>
      </div>
    </div>
  );
}
