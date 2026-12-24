import { useState } from 'react';
import { GameMinimum } from './GameMinimum';
import {
  ChevronRight,
  Fire,
  Info,
  Insights,
  Library,
  Person,
  SparkleFilled,
  TrophyFilled,
} from './Icons';
import type {
  CubalDataset,
  LeagueId,
  TeamStanding,
  UnifiedPlayer,
  UnifiedTeam,
} from '../types/basketball';
import { fmtStat, formatShortDate } from '../services/dataService';
import { PlayerAvatar } from './PlayerAvatar';
import { TeamBadge } from './TeamBadge';
import { SourceBadge } from './SourceBadge';
import { ClassYearBadge } from './ClassYearBadge';

interface OverviewPageProps {
  league: LeagueId;
  seasonLabel: string;
  syncedAt: string;
  teams: UnifiedTeam[];
  players: UnifiedPlayer[];
  standings: TeamStanding[];
  cubalData: CubalDataset;
  onSelectPlayer: (player: UnifiedPlayer) => void;
  onSelectTeam: (team: UnifiedTeam) => void;
  onGoToPlayers: () => void;
  onGoToTeams: () => void;
}

const LEADER_CATEGORIES: {
  key: 'ppg' | 'rpg' | 'apg' | 'spg' | 'bpg' | 'effPerGame';
  label: string;
  unit: string;
  accent: string;
}[] = [
  { key: 'ppg', label: '得分王', unit: 'PPG', accent: 'text-amber-400' },
  { key: 'rpg', label: '篮板王', unit: 'RPG', accent: 'text-sky-400' },
  { key: 'apg', label: '助攻王', unit: 'APG', accent: 'text-indigo-400' },
  { key: 'spg', label: '抢断王', unit: 'SPG', accent: 'text-emerald-400' },
  { key: 'bpg', label: '盖帽王', unit: 'BPG', accent: 'text-purple-400' },
  { key: 'effPerGame', label: '效率王', unit: 'EFF', accent: 'text-rose-400' },
];

export function OverviewPage({
  league,
  seasonLabel,
  syncedAt,
  teams,
  players,
  standings,
  cubalData,
  onSelectPlayer,
  onSelectTeam,
  onGoToPlayers,
  onGoToTeams,
}: OverviewPageProps) {
  const [minimum, setMinimum] = useState(league === 'cubal' ? 2 : 1);
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const statsPlayers = players.filter((p) => p.stats?.ppg != null && (league === 'aubl' || p.sourceTag === 'cubal-box'));
  const ranked = statsPlayers.filter(p => (p.stats?.games ?? 0) >= minimum);
  const criteria = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <GameMinimum players={statsPlayers} value={minimum} onChange={setMinimum} />
      <span className="text-xs text-slate-400">符合条件 {ranked.length} 人 · 按实际出场计算</span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Hero Summary Banner */}
      <section className="glass-card rounded-2xl p-5 sm:p-6 relative overflow-hidden">
        <div
          className="absolute -right-24 -top-24 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{
            background: league === 'aubl' ? '#6366f1' : '#f59e0b',
          }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  league === 'aubl'
                    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                {league === 'aubl' ? 'AUBL 亚洲大学生篮球联赛' : 'CUBAL 中国大学生篮球联赛'}
              </span>
              <span className="text-xs text-slate-400">{seasonLabel}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {league === 'aubl'
                ? '官方球员统计与联盟排行榜'
                : '第 28 届一级联赛男篮 · 全国赛数据'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              {league === 'aubl'
                ? '数据同步自 AUBL 官网（Sportradar 官方统计 API），覆盖亚洲顶尖高校队伍、完整个人场均/总计/投篮命中率与积分榜。'
                : `已收录全国 32 强的 ${cubalData.matchCount} 场比赛，球员场均按实际出场计算。`}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="rounded-xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Library size={15} className="text-amber-400" />
                <span>收录球队</span>
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">{teams.length}</div>
            </div>
            <div className="rounded-xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Person size={15} className="text-sky-400" />
                <span>收录球员</span>
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">{players.length}</div>
            </div>
            <div className="rounded-xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Fire size={15} className="text-emerald-400" />
                <span>{league === 'cubal' ? '全国赛出场球员' : '含场均数据'}</span>
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">
                {statsPlayers.length}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <SparkleFilled size={15} className="text-indigo-400" />
                <span>同步日期</span>
              </div>
              <div className="text-xs font-bold text-slate-200 tabular-nums mt-2">
                {formatShortDate(syncedAt)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {league === 'aubl' ? (
        <>
          {/* AUBL 6 Core Leaderboards */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <TrophyFilled size={18} className="text-amber-400" />
                <span>赛季核心数据榜</span>
              </h2>
              <button
                onClick={onGoToPlayers}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-0.5 font-medium cursor-pointer"
              >
                <span>查看全部球员</span>
                <ChevronRight size={15} />
              </button>
            </div>

            {criteria}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {LEADER_CATEGORIES.map((cat) => {
                const top5 = [...ranked]
                  .filter((p) => {
                    const val = p.stats?.[cat.key];
                    return typeof val === 'number' && Number.isFinite(val);
                  })
                  .sort((a, b) => (b.stats?.[cat.key] ?? -999) - (a.stats?.[cat.key] ?? -999))
                  .slice(0, 5);

                return (
                  <div key={cat.key} className="glass-card rounded-2xl overflow-hidden flex flex-col">
                    <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/40">
                      <span className="text-sm font-bold text-white">{cat.label}</span>
                      <span className={`text-[11px] font-black tracking-wider ${cat.accent}`}>
                        {cat.unit}
                      </span>
                    </div>
                    <div className="divide-y divide-slate-800/60 flex-1">
                      {top5.map((p, idx) => (
                        <button
                          key={`${cat.key}-${p.id}`}
                          onClick={() => onSelectPlayer(p)}
                          className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-800/45 transition text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 text-center text-xs font-black tabular-nums ${
                              idx === 0
                                ? 'text-amber-400'
                                : idx === 1
                                  ? 'text-slate-200'
                                  : idx === 2
                                    ? 'text-orange-400'
                                    : 'text-slate-500'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <PlayerAvatar
                            headshot={p.headshot}
                            name={p.nameZh}
                            jerseyNumber={p.jerseyNumber}
                            teamColor={p.teamColor}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5 min-w-0">
                              <span className="truncate">{p.nameZh}</span>
                              {p.position && (
                                <span className="text-[10px] font-medium text-slate-500 shrink-0">
                                  {p.position}
                                </span>
                              )}
                              {p.age != null && (
                                <span className="text-[10px] font-medium text-slate-400 tabular-nums shrink-0">
                                  {p.age}岁
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                              {p.flag && <span>{p.flag}</span>}
                              <span className="truncate">{p.teamNameZh}</span>
                              {p.classYear && (
                                <ClassYearBadge
                                  classYear={p.classYear}
                                  estimated={p.classYearEstimated}
                                  compact
                                />
                              )}
                            </div>
                          </div>
                          <div className={`text-base font-black tabular-nums ${idx === 0 ? cat.accent : 'text-white'}`}>
                            {fmtStat(p.stats?.[cat.key] ?? null)}
                            <div className="text-right text-[10px] font-normal text-slate-400">{p.stats?.games} 场</div>
                          </div>
                        </button>
                      ))}
                      {top5.length === 0 && (
                        <div className="p-6 text-center text-xs text-slate-500">暂无该项统计数据</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* AUBL Standings */}
          {standings.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Insights size={18} className="text-indigo-400" />
                  <span>积分榜与近期战绩</span>
                </h2>
                <button
                  onClick={onGoToTeams}
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5 font-medium cursor-pointer"
                >
                  <span>查看全部球队</span>
                  <ChevronRight size={15} />
                </button>
              </div>
              <div className="glass-card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-900/70 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4 font-semibold">#</th>
                        <th className="py-3 px-3 font-semibold">球队</th>
                        <th className="py-3 px-3 font-semibold hidden sm:table-cell">分区 / 小组</th>
                        <th className="py-3 px-3 font-semibold text-center">赛</th>
                        <th className="py-3 px-3 font-semibold text-center">胜-负</th>
                        <th className="py-3 px-3 font-semibold text-center">胜率</th>
                        <th className="py-3 px-3 font-semibold text-center hidden md:table-cell">得/失</th>
                        <th className="py-3 px-3 font-semibold text-center">净胜分</th>
                        <th className="py-3 px-4 font-semibold text-right hidden lg:table-cell">近5场</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {standings.map((st) => {
                        const team = teamById.get(st.teamId);
                        return (
                          <tr
                            key={st.id}
                            onClick={() => team && onSelectTeam(team)}
                            className="hover:bg-slate-800/40 transition cursor-pointer"
                          >
                            <td className="py-2.5 px-4 font-black text-slate-300 tabular-nums">
                              {st.position}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2.5">
                                <TeamBadge
                                  logo={team?.logo}
                                  name={team?.nameZh || st.teamId}
                                  shortCode={team?.shortCode || ''}
                                  primaryColor={team?.primaryColor || '#334155'}
                                  size="sm"
                                />
                                <div>
                                  <div className="font-bold text-slate-100 flex items-center gap-1">
                                    <span>{team?.flag}</span>
                                    <span>{team?.nameZh || st.teamId}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {team?.nameEn}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-slate-400 hidden sm:table-cell">
                              <div>{st.conference}</div>
                              {st.pool && <div className="text-[10px] text-slate-500">{st.pool}</div>}
                            </td>
                            <td className="py-2.5 px-3 text-center tabular-nums text-slate-300">
                              {st.gamesPlayed}
                            </td>
                            <td className="py-2.5 px-3 text-center tabular-nums font-bold text-white">
                              {st.wins}-{st.losses}
                            </td>
                            <td className="py-2.5 px-3 text-center tabular-nums text-slate-300">
                              {st.winPct.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-3 text-center tabular-nums text-slate-400 hidden md:table-cell">
                              {st.pointsFor}/{st.pointsAgainst}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-center tabular-nums font-bold ${
                                st.pointDiff > 0
                                  ? 'text-emerald-400'
                                  : st.pointDiff < 0
                                    ? 'text-rose-400'
                                    : 'text-slate-400'
                              }`}
                            >
                              {st.pointDiff > 0 ? `+${st.pointDiff}` : st.pointDiff}
                            </td>
                            <td className="py-2.5 px-4 hidden lg:table-cell">
                              <div className="flex items-center justify-end gap-1">
                                {st.lastFive.map((m, i) => (
                                  <span
                                    key={i}
                                    title={`${m.opponentName} ${m.scoreFor ?? ''}-${m.scoreAgainst ?? ''}`}
                                    className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center ${
                                      m.result === 'W'
                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                    }`}
                                  >
                                    {m.result || '-'}
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        <>
          {/* CUBAL Transparent Data Notice */}
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 px-4 py-3 text-xs text-amber-100/90 flex items-start gap-2.5">
            <Info size={18} className="text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{cubalData.dataDisclaimer}</p>
          </div>

          {/* CUBAL 28th Final Four Podium */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrophyFilled size={18} className="text-amber-400" />
              <span>第 28 届 CUBAL 全国四强</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {teams.slice(0, 4).map((t, idx) => {
                const medalStyles = [
                  'from-amber-500/25 via-amber-500/5 to-transparent border-amber-500/40',
                  'from-slate-300/20 via-slate-400/5 to-transparent border-slate-400/35',
                  'from-orange-500/20 via-orange-500/5 to-transparent border-orange-500/35',
                  'from-teal-500/20 via-teal-500/5 to-transparent border-teal-500/30',
                ];
                return (
                  <button
                    key={t.id}
                    onClick={() => onSelectTeam(t)}
                    className={`glass-card glass-card-hover rounded-2xl p-4 text-left bg-gradient-to-br ${medalStyles[idx]} cursor-pointer`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <TeamBadge
                        logo={t.logo}
                        name={t.nameZh}
                        shortCode={t.shortCode}
                        primaryColor={t.primaryColor}
                        secondaryColor={t.secondaryColor}
                        size="lg"
                      />
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-900/80 border border-white/15 text-amber-300">
                        {t.rankBadge}
                      </span>
                    </div>
                    <div className="mt-3">
                      <div className="text-base font-black text-white">{t.nameZh}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {t.groupLabel} · {t.city}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300/85 line-clamp-2 mt-2 leading-relaxed">
                      {t.summary}
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">收录球员 {t.rosterCount} 名</span>
                      <span className="text-indigo-300 font-semibold">已收录 {t.stats?.games} 场</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* National tournament scoring leaders */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <SparkleFilled size={18} className="text-indigo-400" />
                <span>全国赛场均得分前 8</span>
              </h2>
              <button
                onClick={onGoToPlayers}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-0.5 font-medium cursor-pointer"
              >
                <span>全部球员库</span>
                <ChevronRight size={15} />
              </button>
            </div>
            {criteria}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[...ranked]
                .sort((a, b) => (b.stats?.ppg ?? 0) - (a.stats?.ppg ?? 0))
                .slice(0, 8)
                .map((p) => (
                  <button
                    key={p.id}
                    onClick={() => onSelectPlayer(p)}
                    className="glass-card glass-card-hover rounded-2xl p-3.5 text-left cursor-pointer flex flex-col gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <PlayerAvatar
                        headshot={p.headshot}
                        name={p.nameZh}
                        jerseyNumber={p.jerseyNumber}
                        teamColor={p.teamColor}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-white truncate">{p.nameZh}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {p.teamNameZh} · {p.position || '—'}
                          {p.age != null ? ` · ${p.age}岁` : ''}
                        </div>
                        {p.classYear && (
                          <div className="mt-1">
                            <ClassYearBadge
                              classYear={p.classYear}
                              estimated={p.classYearEstimated}
                              compact
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center bg-slate-900/60 rounded-xl py-2 border border-slate-800/70">
                      <div>
                        <div className="text-sm font-black text-amber-400 tabular-nums">
                          {fmtStat(p.stats?.ppg)}
                        </div>
                        <div className="text-[10px] text-slate-500">PPG</div>
                      </div>
                      <div>
                        <div className="text-sm font-black text-sky-400 tabular-nums">
                          {fmtStat(p.stats?.rpg)}
                        </div>
                        <div className="text-[10px] text-slate-500">RPG</div>
                      </div>
                      <div>
                        <div className="text-sm font-black text-indigo-400 tabular-nums">
                          {fmtStat(p.stats?.apg)}
                        </div>
                        <div className="text-[10px] text-slate-500">APG</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <SourceBadge sourceTag={p.sourceTag} compact />
                      <span className="text-[10px] text-slate-500">
                        出场 {p.stats?.games} 场
                      </span>
                    </div>
                  </button>
                ))}
            </div>
          </section>

          {/* 32-Team Regional Matrix */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Library size={18} className="text-sky-400" />
              <span>第 28 届全国 32 强分区矩阵</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {cubalData.brackets32.map((group) => (
                <div key={group.division} className="glass-card rounded-2xl p-4">
                  <div className="text-xs font-bold text-slate-300 mb-3 pb-2 border-b border-slate-800">
                    {group.division}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {group.teams.map((tm) => {
                      const matchedTeam = teams.find((x) => x.nameZh === tm.name);
                      const pillStyle =
                        tm.tier === 'champion'
                          ? 'bg-amber-500/20 text-amber-200 border-amber-500/40 font-bold'
                          : tm.tier === 'finalist'
                            ? 'bg-indigo-500/20 text-indigo-200 border-indigo-500/40 font-bold'
                            : tm.tier === 'top4'
                              ? 'bg-orange-500/15 text-orange-200 border-orange-500/35 font-semibold'
                              : tm.tier === 'top8'
                                ? 'bg-sky-500/15 text-sky-200 border-sky-500/30'
                                : 'bg-slate-800/70 text-slate-300 border-slate-700/70';

                      return (
                        <button
                          key={tm.name}
                          onClick={() => matchedTeam && onSelectTeam(matchedTeam)}
                          disabled={!matchedTeam}
                          className={`px-2.5 py-1 rounded-lg text-xs border transition ${pillStyle} ${
                            matchedTeam ? 'hover:brightness-125 cursor-pointer' : 'opacity-80 cursor-default'
                          }`}
                        >
                          {tm.name}
                          {tm.tier !== 'top32' && (
                            <span className="ml-1 text-[10px] opacity-80">({tm.rankTag.replace('全国', '')})</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
