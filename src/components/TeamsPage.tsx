import { useMemo, useState } from 'react';
import { Library, Person, Place } from './Icons';
import type { LeagueId, UnifiedTeam } from '../types/basketball';
import { fmtPct, fmtStat } from '../services/dataService';
import { TeamBadge } from './TeamBadge';

interface TeamsPageProps {
  league: LeagueId;
  teams: UnifiedTeam[];
  globalSearch: string;
  onSelectTeam: (team: UnifiedTeam) => void;
}

export function TeamsPage({ league, teams, globalSearch, onSelectTeam }: TeamsPageProps) {
  const [groupFilter, setGroupFilter] = useState<string>('ALL');

  const groups = useMemo(() => {
    const set = new Set<string>();
    teams.forEach((t) => set.add(t.groupLabel));
    return Array.from(set);
  }, [teams]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return teams.filter((t) => {
      if (groupFilter === '全国 32 强') {
        if (!t.fixtures?.length) return false;
      } else if (groupFilter !== 'ALL' && t.groupLabel !== groupFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.nameZh.toLowerCase().includes(q) ||
        t.nameEn.toLowerCase().includes(q) ||
        t.nameNative.toLowerCase().includes(q) ||
        t.shortCode.toLowerCase().includes(q) ||
        t.groupLabel.toLowerCase().includes(q)
      );
    });
  }, [teams, groupFilter, globalSearch]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-white flex items-center gap-2">
            <Library size={20} className="text-amber-400" />
            <span>{league === 'aubl' ? 'AUBL 参赛球队' : 'CUBAL 一级联赛男篮'}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            共 {filtered.length} 支球队 · 点击任意球队查看完整大名单与技术统计
          </p>
        </div>

        {/* Group Filter Chips */}
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setGroupFilter('ALL')}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
              groupFilter === 'ALL'
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                : 'bg-slate-900/70 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            全部 ({teams.length})
          </button>
          {(league === 'cubal' ? ['全国 32 强', ...groups] : groups).map((g) => (
            <button
              key={g}
              onClick={() => setGroupFilter(g)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                groupFilter === g
                  ? 'bg-indigo-500 text-white border-indigo-400 font-bold'
                  : 'bg-slate-900/70 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelectTeam(t)}
            className="glass-card glass-card-hover rounded-2xl overflow-hidden text-left cursor-pointer flex flex-col"
          >
            {/* Dynamic Team Color Ribbon */}
            <div
              className="h-1.5 w-full"
              style={{
                background: `linear-gradient(90deg, ${t.primaryColor} 0%, ${t.secondaryColor} 100%)`,
              }}
            />
            <div className="p-4 flex-1 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <TeamBadge
                  logo={t.logo}
                  name={t.nameZh}
                  shortCode={t.shortCode}
                  primaryColor={t.primaryColor}
                  secondaryColor={t.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-base font-black text-white truncate">{t.nameZh}</h3>
                    {t.cubalDual && (
                      <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold">
                        双栖
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">{t.league === 'cubal'
                    ? t.stats ? `全国赛已收录 ${t.stats.games} 场` : '暂无逐场统计'
                    : t.nameEn}</div>
                  <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      {t.flag ? <span>{t.flag}</span> : <Place size={14} className="text-slate-400" />}
                      <span>{t.city || t.groupLabel}</span>
                    </span>
                    {t.rankBadge && (
                      <span className="px-2 py-0.2 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
                        {t.rankBadge}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {t.stats ? (
                <div className="grid grid-cols-4 gap-1.5 bg-slate-900/60 border border-slate-800/80 rounded-xl p-2.5 text-center">
                  <div>
                    <div className="text-sm font-black text-white tabular-nums">
                      {t.stats.wins}-{t.stats.losses}
                    </div>
                    <div className="text-[10px] text-slate-500">战绩</div>
                  </div>
                  <div>
                    <div className="text-sm font-black text-amber-400 tabular-nums">
                      {fmtStat(t.stats.ppg)}
                    </div>
                    <div className="text-[10px] text-slate-500">场均得分</div>
                  </div>
                  <div>
                    <div className="text-sm font-black text-sky-400 tabular-nums">
                      {fmtStat(t.stats.rpg)}
                    </div>
                    <div className="text-[10px] text-slate-500">篮板</div>
                  </div>
                  <div>
                    <div className="text-sm font-black text-emerald-400 tabular-nums">
                      {fmtPct(t.stats.fgPct)}
                    </div>
                    <div className="text-[10px] text-slate-500">命中率</div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {t.summary || '点击查看球队名单和球员资料。'}
                </p>
              )}

              <div className="mt-auto pt-2 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Person size={15} />
                    <span>收录 {t.rosterCount} 人</span>
                  </span>
                  {t.avgAge != null && (t.knownAges == null || t.knownAges === t.rosterCount) && (
                    <span className="text-slate-300 tabular-nums">
                      · 均龄 {t.avgAge.toFixed(1)}岁
                    </span>
                  )}
                </span>
                <span className="text-amber-400 font-semibold">查看大名单 →</span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="glass-card rounded-2xl p-12 text-center text-sm text-slate-400">
          未找到符合筛选条件的球队
        </div>
      )}
    </div>
  );
}
