import { useEffect, useState } from 'react';
import { Close, CloseFullscreen, Flag, OpenInFull, Place, StarFilled } from './Icons';
import type { UnifiedPlayer, UnifiedTeam } from '../types/basketball';
import { fmtPct, fmtStat } from '../services/dataService';
import { TeamBadge } from './TeamBadge';
import { PlayerAvatar } from './PlayerAvatar';
import { SourceBadge } from './SourceBadge';
import { ClassYearBadge } from './ClassYearBadge';

interface TeamDetailModalProps {
  team: UnifiedTeam;
  players: UnifiedPlayer[];
  isTopLayer?: boolean;
  onClose: () => void;
  onSelectPlayer: (player: UnifiedPlayer) => void;
}

export function TeamDetailModal({
  team,
  players,
  isTopLayer = true,
  onClose,
  onSelectPlayer,
}: TeamDetailModalProps) {
  const [isFullScreen, setIsFullScreen] = useState(false);

  useEffect(() => {
    if (!isFullScreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullScreen]);

  useEffect(() => {
    if (!isTopLayer) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isFullScreen) {
        setIsFullScreen(false);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen, isTopLayer, onClose]);

  const roster = [...players]
    .filter((p) => p.teamId === team.id)
    .sort((a, b) => (b.stats?.ppg ?? -1) - (a.stats?.ppg ?? -1));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={team.nameZh}
      className={
        isFullScreen
          ? 'fixed inset-0 z-50 overflow-y-auto'
          : 'fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4'
      }
      style={isFullScreen ? { backgroundColor: 'var(--bg-surface-strong)' } : undefined}
      onClick={isFullScreen ? undefined : onClose}
    >
      <div
        className={
          isFullScreen
            ? 'w-full min-h-full flex flex-col'
            : 'w-full sm:max-w-4xl max-h-[92vh] luminous-modal rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden'
        }
        style={isFullScreen ? { paddingBottom: 'var(--safe-bottom)' } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {isFullScreen && (
          <div className="sticky top-0 z-20 luminous-header">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <TeamBadge
                  logo={team.logo}
                  name={team.nameZh}
                  shortCode={team.shortCode}
                  primaryColor={team.primaryColor}
                  secondaryColor={team.secondaryColor}
                  size="xs"
                />
                <span className="text-sm font-black text-white truncate">{team.nameZh}</span>
                {team.rankBadge && (
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/35 text-[10px] font-bold shrink-0">
                    {team.rankBadge}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFullScreen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full luminous-control hover:border-amber-500/50 text-xs font-bold transition cursor-pointer"
                  title="切回弹窗视图"
                  aria-label="切回弹窗"
                >
                  <CloseFullscreen size={15} />
                  <span>切回弹窗</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-full luminous-control hover:border-amber-500/50 transition cursor-pointer"
                  aria-label="关闭"
                  title="关闭"
                >
                  <Close size={17} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Hero Header */}
        <div
          className={
            isFullScreen
              ? 'relative border-b border-theme'
              : 'relative p-5 sm:p-6 border-b border-white/10'
          }
          style={{
            background: `linear-gradient(135deg, ${team.primaryColor}55 0%, ${team.secondaryColor}22 45%, var(--bg-surface-strong) 100%)`,
          }}
        >
          <div className={isFullScreen ? 'max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8' : ''}>
            {!isFullScreen && (
              <div className="flex items-center justify-end gap-2 mb-3 sm:mb-0 sm:absolute sm:top-4 sm:right-4">
                <button
                  type="button"
                  onClick={() => setIsFullScreen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full luminous-control hover:border-amber-500/50 text-xs font-bold transition cursor-pointer"
                  title="切换为全屏页面"
                  aria-label="切换为全屏页面"
                >
                  <OpenInFull size={15} />
                  <span>全屏页面</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-full luminous-control hover:border-amber-500/50 transition cursor-pointer"
                  aria-label="关闭"
                >
                  <Close size={17} />
                </button>
              </div>
            )}

            <div className={`flex items-center gap-4 ${isFullScreen ? '' : 'sm:pr-40'}`}>
              <TeamBadge
                logo={team.logo}
                name={team.nameZh}
                shortCode={team.shortCode}
                primaryColor={team.primaryColor}
                secondaryColor={team.secondaryColor}
                size="xl"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-white">{team.nameZh}</h2>
                  {team.rankBadge && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/35 text-[11px] font-bold">
                      {team.rankBadge}
                    </span>
                  )}
                  {team.cubalDual && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-500/35 text-[11px] font-bold">
                      CUBAL×AUBL 双栖
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-300 mt-1">{team.nameEn}</div>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    {team.flag ? <span>{team.flag}</span> : <Place size={15} />}
                    <span>
                      {team.groupLabel}
                      {team.city ? ` · ${team.city}` : ''}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Flag size={15} />
                    <span>{team.shortCode}</span>
                  </span>
                  {team.avgAge != null && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-900/70 border border-white/10 text-[11px] font-semibold tabular-nums">
                      {team.knownAges != null && team.knownAges < team.rosterCount && `已知 ${team.knownAges} 人 · `}
                      均龄 {team.avgAge.toFixed(1)} 岁
                    </span>
                  )}
                </div>
              </div>
            </div>

            {team.honors && team.honors.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-4">
                {team.honors.map((h) => (
                  <span
                    key={h}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/70 border border-white/10 text-[11px] text-amber-200"
                  >
                    <StarFilled size={14} className="text-amber-400" />
                    <span>{h}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          className={
            isFullScreen
              ? 'max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6'
              : 'overflow-y-auto p-5 sm:p-6 space-y-5 flex-1'
          }
        >
          {team.summary && (
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
              {team.summary}
            </p>
          )}

          {/* Team Stats Grid */}
          {team.stats && (
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                {team.league === 'cubal' ? `全国赛团队统计 · 已收录 ${team.stats.games} 场` : '赛季团队技术统计'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {[
                  { label: '战绩', value: `${team.stats.wins}-${team.stats.losses}`, cls: 'text-white' },
                  { label: '场均得分', value: fmtStat(team.stats.ppg), cls: 'text-amber-400' },
                  { label: '场均失分', value: fmtStat(team.stats.oppPpg), cls: 'text-rose-300' },
                  { label: '场均篮板', value: fmtStat(team.stats.rpg), cls: 'text-sky-400' },
                  { label: '场均助攻', value: fmtStat(team.stats.apg), cls: 'text-indigo-400' },
                  { label: '场均抢断', value: fmtStat(team.stats.spg), cls: 'text-emerald-400' },
                  { label: '场均盖帽', value: fmtStat(team.stats.bpg), cls: 'text-purple-400' },
                  { label: '场均失误', value: fmtStat(team.stats.tpg), cls: 'text-slate-300' },
                  { label: '投篮%', value: fmtPct(team.stats.fgPct), cls: 'text-white' },
                  { label: '三分%', value: fmtPct(team.stats.threePct), cls: 'text-sky-300' },
                  { label: '罚球%', value: fmtPct(team.stats.ftPct), cls: 'text-amber-300' },
                  { label: '有效命中%', value: fmtPct(team.stats.efgPct), cls: 'text-emerald-300' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-slate-900/75 border border-slate-800 px-3 py-2.5 text-center"
                  >
                    <div className={`text-base font-black tabular-nums ${item.cls}`}>{item.value}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!!team.fixtures?.length && (
            <details className="rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-3">
              <summary className="cursor-pointer text-sm font-bold text-slate-200">
                全国赛赛果 · {team.fixtures.length} 场
              </summary>
              <ul className="mt-2 divide-y divide-slate-800/60 text-xs">
                {team.fixtures.map((game) => (
                  <li key={game.fixtureId} className="flex items-center gap-3 py-2">
                    <time dateTime={game.fixtureDate} className="text-slate-400">{game.fixtureDate.slice(5)}</time>
                    <span className="flex-1 text-slate-200">{game.opponentName}</span>
                    <span className={game.result === 'W' ? 'text-emerald-400' : 'text-rose-400'}>
                      {game.result === 'W' ? '胜' : '负'}
                    </span>
                    <span className="font-mono text-slate-100">{game.scoreText}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {/* Last Five Form */}
          {team.standing && team.standing.lastFive.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                近 5 场战绩
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {team.standing.lastFive.map((m, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-slate-900/60 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-200 truncate">vs {m.opponentName}</div>
                      <div className="text-[10px] text-slate-500">
                        {m.date ? m.date.slice(0, 10) : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="tabular-nums text-slate-300 font-bold">
                        {m.scoreFor ?? '-'}:{m.scoreAgainst ?? '-'}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center ${
                          m.result === 'W'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {m.result}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Roster Table */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
              球队大名单（{roster.length} 人）
              {team.rosterPage && <span className="font-normal"> · 学体联公示第 {team.rosterPage} 页</span>}
            </h3>
            {roster.length > 0 ? (
              <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/40">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">球员</th>
                        <th className="py-2.5 px-2 font-semibold text-center">位置</th>
                        <th className="py-2.5 px-2 font-semibold text-center">年龄</th>
                        <th className="py-2.5 px-2 font-semibold text-center">年级(估)</th>
                        <th className="py-2.5 px-2 font-semibold text-center">身高</th>
                        <th className="py-2.5 px-2 font-semibold text-center">出场</th>
                        <th className="py-2.5 px-2 font-semibold text-center">PPG</th>
                        <th className="py-2.5 px-2 font-semibold text-center">RPG</th>
                        <th className="py-2.5 px-2 font-semibold text-center">APG</th>
                        <th className="py-2.5 px-2 font-semibold text-center hidden sm:table-cell">FG%</th>
                        <th className="py-2.5 px-3 font-semibold text-right hidden md:table-cell">来源</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {roster.map((p) => (
                        <tr
                          key={p.id}
                          onClick={() => onSelectPlayer(p)}
                          className="hover:bg-slate-800/50 transition cursor-pointer"
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <PlayerAvatar
                                headshot={p.headshot}
                                name={p.nameZh}
                                jerseyNumber={p.jerseyNumber}
                                teamColor={p.teamColor}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-100 truncate">
                                  {p.jerseyNumber && (
                                    <span className="text-amber-400 mr-1 tabular-nums">
                                      #{p.jerseyNumber}
                                    </span>
                                  )}
                                  {p.nameZh}
                                </div>
                                <div
                                  className={`text-[10px] text-slate-500 truncate ${
                                    isFullScreen ? 'max-w-[260px]' : 'max-w-[180px]'
                                  }`}
                                >
                                  {p.roleTag || p.nameEn}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center text-slate-300">{p.position || '—'}</td>
                          <td className="py-2.5 px-2 text-center tabular-nums text-slate-200 whitespace-nowrap">
                            {p.age != null ? `${p.age}岁` : '—'}
                          </td>
                          <td className="py-2.5 px-2 text-center whitespace-nowrap">
                            <ClassYearBadge
                              classYear={p.classYear}
                              estimated={p.classYearEstimated}
                              compact
                            />
                          </td>
                          <td className="py-2.5 px-2 text-center tabular-nums text-slate-300">
                            {p.heightCm ? `${p.heightCm}cm` : '—'}
                          </td>
                          <td className="py-2.5 px-2 text-center text-slate-300">{p.stats?.games ?? '—'}</td>
                          <td className="py-2.5 px-2 text-center tabular-nums font-black text-amber-400">
                            {fmtStat(p.stats?.ppg)}
                          </td>
                          <td className="py-2.5 px-2 text-center tabular-nums text-sky-300">
                            {fmtStat(p.stats?.rpg)}
                          </td>
                          <td className="py-2.5 px-2 text-center tabular-nums text-indigo-300">
                            {fmtStat(p.stats?.apg)}
                          </td>
                          <td className="py-2.5 px-2 text-center tabular-nums text-slate-300 hidden sm:table-cell">
                            {fmtPct(p.stats?.fgPct)}
                          </td>
                          <td className="py-2.5 px-3 text-right hidden md:table-cell">
                            <SourceBadge sourceTag={p.sourceTag} compact />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-8 text-center text-xs text-slate-400">
                该球队暂无公开结构化个人名单。你可以在顶部「数据中心」通过 CSV / JSON 导入完整球员数据。
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
