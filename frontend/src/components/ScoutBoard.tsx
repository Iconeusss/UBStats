import { useState } from 'react';
import type { UnifiedPlayer as Player } from '../types/basketball';
import type { Book } from '../services/useScoutBook';
import { hasNotes } from '../services/useScoutBook';
import { draftSource, position, seasonName, type Career } from '../services/scouting';
import { fmtStat } from '../services/dataService';
import { ClassYearBadge } from './ClassYearBadge';
import { PlayerAvatar } from './PlayerAvatar';
import { Star, StarFilled } from './Icons';

export function WatchButton({ career, book }: { career: Career; book: Book }) {
  const selected = !!book.entries.get(career.id)?.watched;
  const Icon = selected ? StarFilled : Star;
  const label = selected ? '取消关注' : '加入观察名单';
  return (
    <button type="button" className="watch-button" title={label} aria-label={label}
      aria-pressed={selected} onClick={() => book.update(career, {watched: !selected})}>
      <Icon size={19} />
    </button>
  );
}

const tabs = ['球员池', '新生', '观察名单', '有笔记', 'CBA 选秀'] as const;
type Tab = typeof tabs[number];
interface Props {
  careers: Career[];
  active: Player[];
  query: string;
  book: Book;
  onOpen: (p: Player, tab: '生涯' | '球探笔记') => void;
}

export function ScoutBoard({ careers, active, query, book, onOpen }: Props) {
  const [tab, setTab] = useState<Tab>('球员池');
  const [age, setAge] = useState('');
  const [grade, setGrade] = useState('');
  const [pos, setPos] = useState('');
  const [limit, setLimit] = useState(36);
  const [sort, setSort] = useState<'ppg' | 'effPerGame' | 'games'>('ppg');
  const current = new Set(active.map(p => p.id));
  const leagueOnly = tab === '球员池' || tab === '新生';
  const picks = tab === 'CBA 选秀';
  const players = careers.flatMap(career => {
    const note = book.entries.get(career.id) ?? {};
    const row = career.rows.find(p => current.has(p.id));
    if (leagueOnly && !row) return [];
    if (tab === '新生' && row?.classYearRank !== 1) return [];
    if (picks && !career.pick) return [];
    if (tab === '观察名单' && !note.watched) return [];
    if (tab === '有笔记' && !hasNotes(note)) return [];
    const latest = career.rows[career.rows.length - 1];
    const chosen = picks ? career.rows.find(p => p.league === 'cubal') ?? latest : row ?? latest;
    return [{career, p: chosen, note}];
  });
  const ages = [...new Set(players.map(({p}) => p.age).filter((n): n is number => n != null))].sort((a,b) => a-b);
  const positions = [...new Set(players.map(({p}) => position(p)))].sort();
  const keyword = query.trim().toLowerCase();
  const filtered = players.filter(({career, p}) => {
    if (!picks && ((age && String(p.age) !== age) || (pos && position(p) !== pos) ||
        (grade && String(p.classYearRank) !== grade))) return false;
    return !keyword || career.rows.some(r => [r.nameZh,r.nameEn,r.teamNameZh,r.jerseyNumber,r.position,career.pick?.team]
      .some(v => v?.toLowerCase().includes(keyword)));
  }).sort((a,b) => {
    if (picks) return (a.career.pick?.number ?? 0) - (b.career.pick?.number ?? 0);
    if (tab === '有笔记') return (b.note.edited || '').localeCompare(a.note.edited || '');
    return (b.p.stats?.[sort] ?? -1) - (a.p.stats?.[sort] ?? -1);
  });

  function reset() {
    setAge('');
    setPos('');
    setGrade('');
    setLimit(36);
  }

  return (
    <main className="space-y-4">
      <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h1 className="text-lg font-black">球探工作台</h1>
          <span className="text-xs text-slate-400">{leagueOnly ? (active.length ? seasonName(active[0]) : '当前赛季') : '全部联赛 · 按球员归档'} · {filtered.length} 人</span>
        </div>
        <div className="scout-switch flex flex-wrap gap-1">
          {tabs.map(label => <button key={label} type="button" aria-pressed={tab === label}
            onClick={() => { reset(); setTab(label); }}>{label}</button>)}
        </div>
        {picks ? (
          <p className="text-xs text-slate-400">2026 年已匹配的选中球员，按总顺位排列。<a className="scout-link" href={draftSource} target="_blank" rel="noreferrer">体坛周报 · 选秀结果 ↗</a></p>
        ) : (
          <div className="scout-filters">
            <select aria-label="年龄" value={age} onChange={e => setAge(e.target.value)}>
              <option value="">全年龄</option>{ages.map(n => <option key={n} value={n}>{n} 岁</option>)}
            </select>
            {tab !== '新生' && <select aria-label="年级" value={grade} onChange={e => setGrade(e.target.value)}>
              <option value="">全年级</option>
              {['大一','大二','大三','大四','高年级 / 研','已毕业'].map((v,i) => <option value={i+1} key={v}>{v}</option>)}
            </select>}
            <select aria-label="位置" value={pos} onChange={e => setPos(e.target.value)}>
              <option value="">全位置</option>{positions.map(v => <option key={v}>{v}</option>)}
            </select>
            {tab !== '有笔记' && <select aria-label="排序" value={sort} onChange={e => setSort(e.target.value as typeof sort)}>
              <option value="ppg">场均得分 ↓</option><option value="effPerGame">场均效率 ↓</option><option value="games">出场次数 ↓</option>
            </select>}
            {(age || grade || pos) && <button className="scout-link" onClick={reset}>清除筛选</button>}
          </div>
        )}
        {tab === '新生' && <p className="text-xs text-slate-400">按所选赛季的大一记录筛选，带“估”的年级由出生年月推算。</p>}
        {(tab === '观察名单' || tab === '有笔记') && <p className="text-xs text-slate-400">关注和笔记保存在当前浏览器。优先展示所选赛季，其余展示最近一季。</p>}
        {!!book.unsaved.size && <p role="alert" className="text-rose-400 text-xs">浏览器保存失败，请在离开前导出报告。</p>}
      </div>
      {!filtered.length && <div className="glass-card rounded-xl p-8 text-center text-sm text-slate-400">
        {players.length || leagueOnly || picks ? '当前条件下暂无球员，请调整搜索或筛选。'
          : tab === '观察名单' ? '在球员卡或详情页点亮星标，即可持续关注。' : '在球员详情的“球探笔记”中写下观察，记录会显示在这里。'}
      </div>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.slice(0,limit).map(({p,career,note}) => (
          <article className="glass-card glass-card-hover rounded-2xl p-4 space-y-3" key={career.id}>
            <div className="flex items-center gap-2">
              <button className="flex items-center flex-1 gap-3 min-w-0 text-left cursor-pointer" onClick={() => onOpen(p,'生涯')}>
                <PlayerAvatar name={p.nameZh} headshot={p.headshot} jerseyNumber={p.jerseyNumber} teamColor={p.teamColor} size="md" />
                <div className="min-w-0">
                  <div className="font-bold truncate">{p.nameZh}</div>
                  <div className="text-xs truncate text-slate-400">{p.teamNameZh} · {p.position || '位置未标'}</div>
                </div>
              </button>
              <WatchButton career={career} book={book} />
            </div>
            <div className="flex gap-2 items-center flex-wrap text-xs text-slate-400">
              <span>{seasonName(p)}</span>
              <span>{p.stats?.games != null ? `${p.stats.games} 场` : '名单'}</span>
              {p.age != null && <span>{p.age} 岁</span>}
              {p.classYear && <ClassYearBadge classYear={p.classYear} estimated={p.classYearEstimated} compact />}
            </div>
            {career.pick && <div className="scout-highlight text-xs font-bold">{career.pick.year} CBA · 第 {career.pick.number} 顺位 · {career.pick.team}</div>}
            {p.stats && <div className="grid grid-cols-4 gap-1 rounded-xl py-2 bg-slate-900/60 text-center">
              {[['得分',p.stats.ppg],['篮板',p.stats.rpg],['助攻',p.stats.apg],['效率',p.stats.effPerGame]].map(([k,v]) =>
                <div key={k}><div className="text-base font-bold tabular-nums">{fmtStat(v as number)}</div><div className="text-[11px] text-slate-400">{k}</div></div>)}
            </div>}
            {tab === '有笔记' && <p className="text-sm line-clamp-2 break-all">{note.verdict || note.style || note.strengths || note.questions}</p>}
            <div className="flex items-center justify-between text-xs">
              <button className="scout-link" onClick={() => onOpen(p,'生涯')}>生涯档案 · {career.rows.length} 条</button>
              <button className="scout-link" onClick={() => onOpen(p,'球探笔记')}>{hasNotes(note) ? '查看笔记' : '写笔记'}</button>
            </div>
          </article>
        ))}
      </div>
      {filtered.length > limit && <button className="glass-card w-full rounded-xl p-3 text-sm cursor-pointer" onClick={() => setLimit(limit+36)}>加载更多 · {limit} / {filtered.length}</button>}
    </main>
  );
}
