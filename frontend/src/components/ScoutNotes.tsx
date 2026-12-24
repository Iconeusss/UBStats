import { useState } from 'react';
import type { UnifiedPlayer as Player } from '../types/basketball';
import { fmtStat, fmtPct } from '../services/dataService';
import { careerHighs, draftSource, seasonName, type Career } from '../services/scouting';
import { hasNotes, noteFields, type Book, type Entry, type NoteField } from '../services/useScoutBook';

const fields = Object.keys(noteFields) as NoteField[];
function report(player: Player, career: Career, note: Entry) {
  const {pick,rows} = career;
  const profile = [
    player.teamNameZh, player.position, player.age && `${player.age} 岁`,
    player.classYear && player.classYear + (player.classYearEstimated ? '（估）' : ''),
    player.heightCm && `${player.heightCm} cm`,
    player.weightKg && `${player.weightKg} kg`,
  ].filter(Boolean).join(' · ');
  const highs = careerHighs(rows).map(h =>
    h.winner ? `${h.label} ${h.value}（${seasonName(h.winner)}）` : `${h.label} —`);
  return [
    `UBStats   /   ${player.nameZh}   /   球探报告`,
    `${seasonName(player)}    ${new Date().toLocaleDateString('zh-CN')}`,
    profile,
    ...(pick ? [`${pick.year} CBA · 总第 ${pick.number} 顺位 · ${pick.team}`] : []),
    '', '赛季表现',
    ...rows.map(p => {
      const s = p.stats;
      return `${seasonName(p)} · ${p.teamNameZh}` + (s
        ? `   ${s.games ?? '—'} 场   场均 ${fmtStat(s.ppg)} 分 / ${fmtStat(s.rpg)} 篮板 / ${fmtStat(s.apg)} 助攻   TS ${fmtPct(s.tsPct)}   EFF ${fmtStat(s.effPerGame)}`
        : '   仅名单');
    }),
    '', '已收录单场最高', ...highs,
    ...fields.flatMap(k => ['',noteFields[k],note[k]?.trim() || '—']),
    '', '数据范围',
    ...[...new Set(rows.map(p => p.sourceTag === 'shared' || p.sourceTag === 'user-imported'
      ? '用户补充资料' : p.league === 'cubal' ? 'CUBAL 第 28 届 · 学体联公示名单及直播吧已收录全国赛' : 'AUBL 官方赛季数据'))],
    ...(pick ? ['选秀来源 · ' + draftSource] : []),
  ].join('\n');
}

export function ScoutNotes({player,career,book}:{player:Player;career:Career;book:Book}) {
  const [preview,setPreview] = useState(false);
  const note = book.entries.get(career.id) ?? {};
  const text = report(player,career,note);
  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\uFEFF',text], {type:'text/plain;charset=utf-8'}));
    link.download = `UBStats-${player.nameZh}-球探报告.txt`.replace(/[\\/:*?"<>|]/g, '-');
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <section className="space-y-3">
      <div className="flex justify-between flex-wrap gap-2 items-center">
        <h3 className="font-bold text-sm">{preview ? '球探报告' : '个人观察'}</h3>
        <div className="flex gap-4 items-center">
          <button className="scout-link text-xs" onClick={() => setPreview(!preview)}>{preview ? '返回编辑' : '预览报告'}</button>
          <button className="scout-action" onClick={download}>导出报告</button>
        </div>
      </div>
      {preview ? <pre className="scout-surface whitespace-pre-wrap break-words p-4 text-sm leading-7 font-sans">{text}</pre> :
        <div className="grid sm:grid-cols-2 gap-3">
          {fields.map(k => <label key={k} className="text-sm font-bold space-y-1.5">
            <span>{noteFields[k]}</span>
            <textarea className="scout-text" rows={4} value={note[k] ?? ''}
              onChange={e => book.update(career, {[k]: e.target.value, edited: new Date().toISOString()})} />
          </label>)}
        </div>}
      <p className="text-xs text-slate-400" role="status">{book.unsaved.has(career.id)
        ? '保存失败，请先导出报告。'
        : hasNotes(note) && note.edited ? '已保存至此浏览器 · ' + new Date(note.edited).toLocaleString('zh-CN')
          : '同一球员的各赛季共用笔记，输入后自动保存在当前浏览器。'}</p>
    </section>
  );
}
