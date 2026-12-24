import { GameMinimum } from './GameMinimum';
import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Person,
  Shuffle,
  ViewCards,
  ViewList,
} from './Icons';
import type { LeagueId, StatsViewMode, UnifiedPlayer, UnifiedTeam } from '../types/basketball';
import { fmtPct, fmtStat } from '../services/dataService';
import { PlayerAvatar } from './PlayerAvatar';
import { SourceBadge } from './SourceBadge';
import { ClassYearBadge } from './ClassYearBadge';
import { StatTooltip } from './StatTooltip';
import { ADVANCED_STAT_GLOSSARY } from '../constants/statGlossary';

type SortKey =
  | 'age'
  | 'classYearRank'
  | 'games'
  | 'mpg'
  | 'ppg'
  | 'rpg'
  | 'apg'
  | 'spg'
  | 'bpg'
  | 'fgPct'
  | 'threePct'
  | 'ftPct'
  | 'effPerGame'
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

interface ColDef {
  key?: SortKey;
  label: string;
  title?: string;
  sortKey?: SortKey;
  render: (p: UnifiedPlayer) => React.ReactNode;
}

const MODE_LABELS: { id: StatsViewMode; label: string }[] = [
  { id: 'basic', label: '基础' },
  { id: 'full', label: '完整' },
  { id: 'advanced', label: '高阶' },
];

const fmtSigned = (v: number | null | undefined) => {
  if (v == null || !Number.isFinite(v)) return '—';
  return v > 0 ? `+${v}` : String(v);
};

const fmtMadeAtt = (m: number | null | undefined, a: number | null | undefined) => {
  if (m == null || a == null) return '—';
  return `${m}/${a}`;
};

const COMMON_META_COLS: { key: SortKey; label: string; title?: string }[] = [
  { key: 'age', label: '年龄' },
  { key: 'classYearRank', label: '年级(估)', title: '无学籍数据时按出生年月与标准入学年龄推算' },
];

function getColumns(mode: StatsViewMode): ColDef[] {
  if (mode === 'basic') {
    return [
      { key: 'games', label: '场次', render: (p) => <span className="text-slate-400">{p.stats?.games ?? '—'}</span> },
      { key: 'mpg', label: 'MIN', title: '场均出场时间', render: (p) => <span className="text-slate-400">{p.stats?.mpgText || '—'}</span> },
      { key: 'ppg', label: 'PPG', title: '场均得分', render: (p) => <span className="font-black text-amber-400">{fmtStat(p.stats?.ppg)}</span> },
      { key: 'rpg', label: 'RPG', title: '场均篮板', render: (p) => <span className="text-sky-300 font-semibold">{fmtStat(p.stats?.rpg)}</span> },
      { key: 'apg', label: 'APG', title: '场均助攻', render: (p) => <span className="text-indigo-300 font-semibold">{fmtStat(p.stats?.apg)}</span> },
      { key: 'spg', label: 'SPG', title: '场均抢断', render: (p) => <span className="text-emerald-300">{fmtStat(p.stats?.spg)}</span> },
      { key: 'bpg', label: 'BPG', title: '场均盖帽', render: (p) => <span className="text-purple-300">{fmtStat(p.stats?.bpg)}</span> },
      { key: 'fgPct', label: 'FG%', title: '投篮命中率', render: (p) => <span className="text-slate-200">{fmtPct(p.stats?.fgPct)}</span> },
      { key: 'threePct', label: '3P%', title: '三分命中率', render: (p) => <span className="text-slate-300">{fmtPct(p.stats?.threePct)}</span> },
      { key: 'ftPct', label: 'FT%', title: '罚球命中率', render: (p) => <span className="text-slate-300">{fmtPct(p.stats?.ftPct)}</span> },
      { key: 'effPerGame', label: 'EFF', title: '场均效率值', render: (p) => <span className="text-rose-300 font-semibold">{fmtStat(p.stats?.effPerGame)}</span> },
    ];
  }

  if (mode === 'full') {
    return [
      {
        key: 'games',
        label: '场次/首发',
        title: '出战场次 / 首发出场',
        render: (p) => (
          <span className="text-slate-300">
            {p.stats?.games ?? '—'}
            {p.stats?.gamesStarted != null ? `/${p.stats.gamesStarted}` : ''}
          </span>
        ),
      },
      { key: 'mpg', label: 'MIN', title: '场均出场时间', render: (p) => <span className="text-slate-400">{p.stats?.mpgText || '—'}</span> },
      { key: 'ppg', label: 'PPG', title: '场均得分', render: (p) => <span className="font-black text-amber-400">{fmtStat(p.stats?.ppg)}</span> },
      { key: 'orebPg', label: '前板', title: '场均前场篮板', render: (p) => <span className="text-sky-300">{fmtStat(p.stats?.orebPg)}</span> },
      { key: 'drebPg', label: '后板', title: '场均后场篮板', render: (p) => <span className="text-sky-200">{fmtStat(p.stats?.drebPg)}</span> },
      { key: 'rpg', label: 'RPG', title: '场均总篮板', render: (p) => <span className="text-sky-400 font-semibold">{fmtStat(p.stats?.rpg)}</span> },
      { key: 'apg', label: 'APG', title: '场均助攻', render: (p) => <span className="text-indigo-300 font-semibold">{fmtStat(p.stats?.apg)}</span> },
      { key: 'spg', label: 'SPG', title: '场均抢断', render: (p) => <span className="text-emerald-300">{fmtStat(p.stats?.spg)}</span> },
      { key: 'bpg', label: 'BPG', title: '场均盖帽', render: (p) => <span className="text-purple-300">{fmtStat(p.stats?.bpg)}</span> },
      { key: 'tpg', label: '失误', title: '场均失误 (TPG)', render: (p) => <span className="text-orange-300">{fmtStat(p.stats?.tpg)}</span> },
      { key: 'fpg', label: '犯规', title: '场均犯规 (FPG)', render: (p) => <span className="text-slate-300">{fmtStat(p.stats?.fpg)}</span> },
      {
        label: '投篮进/出',
        sortKey: 'fgPct',
        title: '累计投篮命中/出手总数',
        render: (p) => <span className="text-slate-300">{fmtMadeAtt(p.stats?.fgm, p.stats?.fga)}</span>,
      },
      {
        label: '三分进/出',
        sortKey: 'threePct',
        title: '累计三分命中/出手总数',
        render: (p) => <span className="text-slate-300">{fmtMadeAtt(p.stats?.threePm, p.stats?.threePa)}</span>,
      },
      {
        label: '罚球进/出',
        sortKey: 'ftPct',
        title: '累计罚球命中/出手总数',
        render: (p) => <span className="text-slate-300">{fmtMadeAtt(p.stats?.ftm, p.stats?.fta)}</span>,
      },
      {
        key: 'plusMinus',
        label: '+/-',
        title: '累计正负值',
        render: (p) => {
          const v = p.stats?.plusMinus ?? null;
          return (
            <span
              className={`font-semibold ${
                (v ?? 0) > 0 ? 'text-emerald-300' : (v ?? 0) < 0 ? 'text-rose-300' : 'text-slate-400'
              }`}
            >
              {fmtSigned(v)}
            </span>
          );
        },
      },
      { key: 'points', label: '总得分', title: '累计得分', render: (p) => <span className="text-amber-300 font-bold">{p.stats?.points ?? '—'}</span> },
    ];
  }

  return [
    { key: 'games', label: '场次', render: (p) => <span className="text-slate-400">{p.stats?.games ?? '—'}</span> },
    { key: 'mpg', label: 'MIN', title: '场均出场时间', render: (p) => <span className="text-slate-400">{p.stats?.mpgText || '—'}</span> },
    {
      key: 'tsPct',
      label: 'TS%',
      title: '真实命中率 = PTS ÷ [2 × (FGA + 0.44 × FTA)]',
      render: (p) => <span className="font-black text-amber-400">{fmtPct(p.stats?.tsPct)}</span>,
    },
    {
      key: 'efgPct',
      label: 'eFG%',
      title: '有效命中率 = (FGM + 0.5 × 3PM) ÷ FGA',
      render: (p) => <span className="text-sky-300 font-semibold">{fmtPct(p.stats?.efgPct)}</span>,
    },
    {
      key: 'usgPct',
      label: 'USG%',
      title: '球权使用率（累计出场≥3分钟计算）',
      render: (p) => <span className="text-indigo-300 font-semibold">{fmtPct(p.stats?.usgPct)}</span>,
    },
    {
      key: 'tovPct',
      label: 'TOV%',
      title: '失误率 = TOV ÷ (FGA + 0.44 × FTA + TOV)',
      render: (p) => <span className="text-orange-300">{fmtPct(p.stats?.tovPct)}</span>,
    },
    {
      key: 'astToRatio',
      label: 'AST/TO',
      title: '助攻失误比',
      render: (p) => <span className="text-emerald-300">{fmtStat(p.stats?.astToRatio, 2)}</span>,
    },
    {
      key: 'threePar',
      label: '3PAr',
      title: '三分出手占比 = 3PA ÷ FGA',
      render: (p) => <span className="text-slate-200">{fmtPct(p.stats?.threePar)}</span>,
    },
    {
      key: 'ftr',
      label: 'FTr',
      title: '造罚球率 = FTA ÷ FGA',
      render: (p) => <span className="text-slate-200">{fmtPct(p.stats?.ftr)}</span>,
    },
    {
      key: 'gmSc',
      label: 'GmSc',
      title: 'Hollinger 场均比赛综合评分',
      render: (p) => <span className="text-rose-300 font-semibold">{fmtStat(p.stats?.gmSc)}</span>,
    },
    {
      key: 'ptsPer40',
      label: '得分/40',
      title: '每40分钟得分（累计出场≥5分钟）',
      render: (p) => <span className="text-amber-300">{fmtStat(p.stats?.ptsPer40)}</span>,
    },
    {
      key: 'rebPer40',
      label: '篮板/40',
      title: '每40分钟篮板（累计出场≥5分钟）',
      render: (p) => <span className="text-sky-300">{fmtStat(p.stats?.rebPer40)}</span>,
    },
    {
      key: 'astPer40',
      label: '助攻/40',
      title: '每40分钟助攻（累计出场≥5分钟）',
      render: (p) => <span className="text-indigo-300">{fmtStat(p.stats?.astPer40)}</span>,
    },
  ];
}

interface PlayersPageProps {
  league: LeagueId;
  teams: UnifiedTeam[];
  players: UnifiedPlayer[];
  globalSearch: string;
  compareIds: string[];
  onToggleCompare: (player: UnifiedPlayer) => void;
  onSelectPlayer: (player: UnifiedPlayer) => void;
}

export function PlayersPage({
  league,
  teams,
  players,
  globalSearch,
  compareIds,
  onToggleCompare,
  onSelectPlayer,
}: PlayersPageProps) {
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [onlyWithStats, setOnlyWithStats] = useState(false);
  const [limit, setLimit] = useState(100);
  const [minimum, setMinimum] = useState(0);
  const [statsMode, setStatsMode] = useState<StatsViewMode>('basic');
  const [sortKey, setSortKey] = useState<SortKey>('ppg');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches ? 'grid' : 'table'
  );

  const columns = useMemo(() => getColumns(statsMode), [statsMode]);

  const handleModeChange = (next: StatsViewMode) => {
    setStatsMode(next);
    const nextCols = getColumns(next);
    const allowed = new Set<SortKey>(['age', 'classYearRank']);
    for (const c of nextCols) {
      if (c.key) allowed.add(c.key);
      if (c.sortKey) allowed.add(c.sortKey);
    }
    if (!allowed.has(sortKey)) {
      setSortKey(next === 'advanced' ? 'tsPct' : 'ppg');
      setSortDir('desc');
    }
  };

  const getMetric = (p: UnifiedPlayer, key: SortKey): number | null => {
    if (key === 'age') return p.age ?? null;
    if (key === 'classYearRank') return p.classYearRank ?? null;
    const val = p.stats?.[key];
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
  };

  const handleSort = (key?: SortKey) => {
    if (!key) return;
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const list = players.filter((p) => {
      if (teamFilter !== 'ALL' && p.teamId !== teamFilter) return false;
      if (posFilter !== 'ALL') {
        const pos = (p.position || '').toUpperCase();
        if (posFilter === 'G' && !(pos === 'G' || pos === 'PG' || pos === 'SG')) return false;
        if (posFilter === 'F' && !(pos === 'F' || pos === 'SF' || pos === 'PF')) return false;
        if (posFilter === 'C' && pos !== 'C') return false;
      }
      if (gradeFilter !== 'ALL') {
        if (gradeFilter === 'GRAD') {
          if (p.classYearRank !== 6) return false;
        } else if (String(p.classYearRank ?? '') !== gradeFilter) {
          return false;
        }
      }
      if (onlyWithStats && !p.stats) return false;
      if (minimum && (p.stats?.games ?? 0) < minimum) return false;
      if (!q) return true;
      return (
        p.nameZh.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.nameNative.toLowerCase().includes(q) ||
        p.teamNameZh.toLowerCase().includes(q) ||
        (p.jerseyNumber || '').toLowerCase().includes(q) ||
        (p.position || '').toLowerCase().includes(q) ||
        (p.classYear || '').toLowerCase().includes(q) ||
        (p.age != null ? `${p.age}岁`.includes(q) || String(p.age) === q : false)
      );
    });

    list.sort((a, b) => {
      const av = getMetric(a, sortKey);
      const bv = getMetric(b, sortKey);
      if (av === null && bv === null) return a.nameZh.localeCompare(b.nameZh);
      if (av === null) return 1;
      if (bv === null) return -1;
      return sortDir === 'desc' ? bv - av : av - bv;
    });

    return list;
  }, [players, teamFilter, posFilter, gradeFilter, onlyWithStats, minimum, globalSearch, sortKey, sortDir]);

  // Search and sort the full roster before limiting the number of mounted rows.
  const visible = league === 'cubal' ? filtered.slice(0, limit) : filtered;

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-black text-white flex items-center gap-2">
              <Person size={20} className="text-amber-400" />
              <span>{league === 'aubl' ? 'AUBL 球员数据库' : 'CUBAL 球员数据库'}</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              当前筛选共 <span className="text-white font-bold">{filtered.length}</span> 名球员 · {league === 'cubal'
                ? '场均只计已收录的全国赛出场，点击球员查看逐场数据'
                : '可切换基础 / 完整 / 高阶数据模式，点击列头排序'}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Stats View Mode Switcher */}
            <div className="flex p-1 rounded-xl bg-slate-900 border border-slate-700/80">
              {MODE_LABELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleModeChange(m.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    statsMode === m.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex p-1 rounded-xl bg-slate-900 border border-slate-700/80">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'table' ? 'bg-slate-700 text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
                title="表格视图"
              >
                <ViewList size={17} />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'grid' ? 'bg-slate-700 text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
                title="卡片视图"
              >
                <ViewCards size={17} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="ALL">全部球队 ({teams.length})</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.flag ? `${t.flag} ` : ''}
                {t.nameZh}
                {t.league === 'cubal' && t.stats && ` · ${t.stats.games} 场`}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/80 border border-slate-700/80">
            {[
              { id: 'ALL', label: '全位置' },
              { id: 'G', label: '后卫' },
              { id: 'F', label: '前锋' },
              { id: 'C', label: '中锋' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setPosFilter(item.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  posFilter === item.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
            aria-label="按年级筛选"
          >
            <option value="ALL">全年级</option>
            <option value="1">大一</option>
            <option value="2">大二</option>
            <option value="3">大三</option>
            <option value="4">大四</option>
            <option value="5">高年级 / 研</option>
            <option value="GRAD">已毕业 / 转职业</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 bg-slate-900/80 border border-slate-700/80 rounded-xl px-3 py-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyWithStats}
              onChange={(e) => setOnlyWithStats(e.target.checked)}
              className="accent-amber-500"
            />
            <span>仅看含场均数据</span>
          </label>
          <GameMinimum players={players} value={minimum} onChange={setMinimum} />
          {viewMode === 'grid' && (
            <select aria-label="卡片排序" value={sortKey}
              onChange={e => { setSortKey(e.target.value as SortKey); setSortDir('desc'); }}
              className="luminous-control text-xs rounded-lg px-2 py-1.5">
              <option value="ppg">场均得分</option>
              <option value="rpg">场均篮板</option>
              <option value="apg">场均助攻</option>
              <option value="games">出场次数</option>
              <option value="effPerGame">场均效率</option>
              <option value="tsPct">真实命中率</option>
              { !['ppg','rpg','apg','games','effPerGame','tsPct'].includes(sortKey) &&
                <option value={sortKey}>{sortKey.toUpperCase()}</option> }
            </select>
          )}
          {viewMode === 'grid' && (
            <button className="text-xs text-indigo-300 cursor-pointer p-2" onClick={() => handleSort(sortKey)}>
              {sortDir === 'desc' ? '降序 ↓' : '升序 ↑'}
            </button>
          )}
        </div>

        {statsMode === 'advanced' && (
          <div className="text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800/80 rounded-xl px-3 py-2">
            高阶说明：悬停列头可查看公式 · <span className="text-slate-300">USG%</span> 仅对累计出场 ≥3 分钟计算 ·{' '}
            <span className="text-slate-300">每40分钟</span> 仅对累计出场 ≥5 分钟计算（避免极小样本失真）
          </div>
        )}
      </div>

      {viewMode === 'grid' && !filtered.length && <p className="py-10 text-center text-sm text-slate-400">暂无符合条件的球员，试试减少筛选条件。</p>}
      {/* Table View */}
      {viewMode === 'table' ? (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="roster-scroll overflow-x-auto" tabIndex={0} aria-label="球员数据，可左右滑动">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-900/85 text-slate-400 border-b border-slate-800 sticky top-0">
                <tr>
                  <th className="py-3 px-4 font-semibold min-w-[150px] sm:min-w-[200px]">球员 / 球队</th>
                  <th className="py-3 px-2 font-semibold text-center">位置</th>
                  {COMMON_META_COLS.map((opt) => {
                    const active = sortKey === opt.key;
                    return (
                      <th
                        key={opt.key}
                        title={opt.title}
                        onClick={() => handleSort(opt.key)}
                        className={`py-3 px-2 font-semibold text-center cursor-pointer select-none whitespace-nowrap hover:text-white transition ${
                          active ? 'text-amber-400' : ''
                        }`}
                      >
                        <span className="inline-flex items-center gap-0.5">
                          <span>{opt.label}</span>
                          {active &&
                            (sortDir === 'desc' ? (
                              <ChevronDown size={14} />
                            ) : (
                              <ChevronUp size={14} />
                            ))}
                        </span>
                      </th>
                    );
                  })}
                  {columns.map((col) => {
                    const sk = col.key || col.sortKey;
                    const active = sk != null && sortKey === sk;
                    const hasGlossary = sk != null && Boolean(ADVANCED_STAT_GLOSSARY[sk]);
                    return (
                      <th
                        key={col.label}
                        title={hasGlossary ? undefined : col.title}
                        onClick={() => handleSort(sk)}
                        className={`py-3 px-2.5 font-semibold text-center select-none whitespace-nowrap transition ${
                          sk ? 'cursor-pointer hover:text-white' : ''
                        } ${active ? 'text-amber-400' : ''}`}
                      >
                        {hasGlossary && sk ? (
                          <StatTooltip statKey={sk} className="justify-center">
                            <span className="inline-flex items-center gap-0.5 border-b border-dotted border-slate-500/70 pb-px">
                              <span>{col.label}</span>
                              {active &&
                                (sortDir === 'desc' ? (
                                  <ChevronDown size={14} />
                                ) : (
                                  <ChevronUp size={14} />
                                ))}
                            </span>
                          </StatTooltip>
                        ) : (
                          <span className="inline-flex items-center gap-0.5">
                            <span>{col.label}</span>
                            {active &&
                              (sortDir === 'desc' ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronUp size={14} />
                              ))}
                          </span>
                        )}
                      </th>
                    );
                  })}
                  <th className="py-3 px-3 font-semibold text-center">对比</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {visible.map((p) => {
                  const inCompare = compareIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelectPlayer(p)}
                      className="hover:bg-slate-800/45 transition cursor-pointer"
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <PlayerAvatar
                            headshot={p.headshot}
                            name={p.nameZh}
                            jerseyNumber={p.jerseyNumber}
                            teamColor={p.teamColor}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-100 flex items-center gap-1.5 flex-wrap">
                              {p.jerseyNumber && (
                                <span className="text-[11px] text-amber-400 font-black tabular-nums">
                                  #{p.jerseyNumber}
                                </span>
                              )}
                              <span className="truncate">{p.nameZh}</span>
                              {p.league === 'cubal' && <SourceBadge sourceTag={p.sourceTag} compact />}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate flex items-center gap-1">
                              {p.flag && <span>{p.flag}</span>}
                              <span>{p.teamNameZh}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-300 font-medium">
                        {p.position || '—'}
                      </td>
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
                      {columns.map((col) => (
                        <td
                          key={col.label}
                          className="py-2.5 px-2.5 text-center tabular-nums whitespace-nowrap"
                        >
                          {col.render(p)}
                        </td>
                      ))}
                      <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          disabled={!p.stats}
                          onClick={() => onToggleCompare(p)}
                          className={`p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-30 disabled:cursor-default ${
                            inCompare
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-slate-900/70 text-slate-400 border-slate-700 hover:text-white'
                          }`}
                          title={!p.stats ? '暂无可比数据' : inCompare ? '移出对比' : '加入球员对比'}
                        >
                          <Shuffle size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="p-12 text-center text-sm text-slate-400">
              未找到匹配的球员，请尝试调整搜索或筛选条件
            </div>
          )}
        </div>
      ) : (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {visible.map((p) => {
            const inCompare = compareIds.includes(p.id);
            return (
              <div
                key={p.id}
                onClick={() => onSelectPlayer(p)}
                className="glass-card glass-card-hover rounded-2xl overflow-hidden cursor-pointer flex flex-col"
              >
                <div
                  className="h-1.5 w-full"
                  style={{ backgroundColor: p.teamColor }}
                />
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar
                        headshot={p.headshot}
                        name={p.nameZh}
                        jerseyNumber={p.jerseyNumber}
                        teamColor={p.teamColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white truncate">
                          {p.nameZh}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {p.teamNameZh}
                          {p.league === 'cubal' && p.stats?.games != null && ` · ${p.stats.games} 场`}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1">
                          <span>
                            {p.jerseyNumber ? `#${p.jerseyNumber} · ` : ''}
                            {p.position || '—'}
                            {p.heightCm ? ` · ${p.heightCm}cm` : ''}
                            {p.age != null ? ` · ${p.age}岁` : ''}
                          </span>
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
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCompare(p);
                      }}
                      className={`p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-30 disabled:cursor-default shrink-0 ${
                        inCompare
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-slate-900/70 text-slate-400 border-slate-700 hover:text-white'
                      }`}
                      disabled={!p.stats}
                      title={!p.stats ? '暂无可比数据' : inCompare ? '移出对比' : '加入球员对比'}
                    >
                      <Shuffle size={15} />
                    </button>
                  </div>

                  {statsMode === 'advanced' ? (
                    <div className="grid grid-cols-3 gap-1.5 text-center bg-slate-900/65 rounded-xl py-2 border border-slate-800/80">
                      <StatTooltip statKey="tsPct" className="flex-col justify-center cursor-help">
                        <div className="text-sm font-black text-amber-400 tabular-nums">
                          {fmtPct(p.stats?.tsPct)}
                        </div>
                        <div className="text-[10px] text-slate-500 border-b border-dotted border-slate-600">TS%</div>
                      </StatTooltip>
                      <StatTooltip statKey="usgPct" className="flex-col justify-center cursor-help">
                        <div className="text-sm font-black text-indigo-300 tabular-nums">
                          {fmtPct(p.stats?.usgPct)}
                        </div>
                        <div className="text-[10px] text-slate-500 border-b border-dotted border-slate-600">USG%</div>
                      </StatTooltip>
                      <StatTooltip statKey="gmSc" className="flex-col justify-center cursor-help">
                        <div className="text-sm font-black text-rose-300 tabular-nums">
                          {fmtStat(p.stats?.gmSc)}
                        </div>
                        <div className="text-[10px] text-slate-500 border-b border-dotted border-slate-600">GmSc</div>
                      </StatTooltip>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5 text-center bg-slate-900/65 rounded-xl py-2 border border-slate-800/80">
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
                  )}

                  <div className="mt-auto flex items-center justify-between text-[11px]">
                    <SourceBadge sourceTag={p.sourceTag} compact />
                    {statsMode === 'full' ? (
                      <span className="text-slate-400 tabular-nums">
                        失误 {fmtStat(p.stats?.tpg)} · {fmtSigned(p.stats?.plusMinus)}
                      </span>
                    ) : statsMode === 'advanced' ? (
                      <StatTooltip statKey="ptsPer40" className="cursor-help">
                        <span className="text-amber-300/90 tabular-nums border-b border-dotted border-amber-500/40">
                          得分/40 {fmtStat(p.stats?.ptsPer40)}
                        </span>
                      </StatTooltip>
                    ) : (
                      <span className="text-slate-400 tabular-nums">
                        FG {fmtPct(p.stats?.fgPct)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {visible.length < filtered.length && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + 100)}
          className="glass-card w-full rounded-xl py-3 text-sm font-semibold text-indigo-300 cursor-pointer"
        >
          加载更多 · 已显示 {visible.length} / {filtered.length} 人
        </button>
      )}
    </div>
  );
}
