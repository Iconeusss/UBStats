import { useState } from 'react';
import type { CubalImportRow, LeagueId } from '../types/basketball';
import { parseCsvOrJsonImport } from '../services/dataService';
import { manage, type ServiceStatus } from '../services/useDashboardData';

type Draft = {file: string; rows: CubalImportRow[]; version: string};
const time = (value?: string | null) => value
  ? new Date(value).toLocaleString('zh-CN', {month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'})
  : '未安排';

const button = 'px-3 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-50 cursor-pointer';

export function SharedDataPanel({service, shared, refresh}: {
  service: ServiceStatus | null; shared: CubalImportRow[]; refresh: () => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);
  if (!service) return (
    <section className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3">
      <p className="text-sm text-slate-300">当前展示本机快照，共享更新暂不可用。</p>
      <button className={button} onClick={refresh}>重新连接</button>
    </section>
  );

  const submit = async (action: LeagueId | 'shared') => {
    if (action === 'shared' && !draft) return;
    setPending(true);
    setNotice('');
    try {
      if (action === 'shared' && draft) {
        await manage('shared', {rows: draft.rows, version: draft.version});
        setNotice(`已更新共享资料，共 ${draft.rows.length} 条。`);
        setDraft(null);
      } else {
        await manage('sync/' + action);
        setNotice('已提交同步，进度和结果见下方记录。');
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : '操作失败');
    } finally {
      setPending(false);
      refresh();
    }
  };
  const preview = async (file: File, version: string) => {
    setNotice('');
    setDraft(null);
    try {
      if (file.size > 2_000_000) throw Error('文件过大，请控制在 2 MB 内');
      const rows = parseCsvOrJsonImport(await file.text(), file.name);
      if (!rows.length || rows.some(r => Object.values(r).some(v => typeof v === 'number' && !Number.isFinite(v)))) {
        throw Error('没有可用记录或存在无效数字');
      }
      setDraft({file: file.name, rows, version});
    } catch (err) {
      setNotice(err instanceof Error ? err.message : '无法解析文件');
    }
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(shared, null, 2)], {type: 'application/json'}));
    a.download = 'ubstats-shared.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <h2 className="font-bold text-white">{service.admin ? '本机管理台' : '局域网数据'} · {service.admin ? '可管理' : '只读'}</h2>
        <button className={button} onClick={refresh}>刷新状态</button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {(['aubl','cubal'] as const).map(league => (
          <div key={league} className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-4 space-y-2">
            <div className="flex justify-between items-center">
              <b className="text-slate-100">{league.toUpperCase()}</b>
              {service.admin && <button className={button} disabled={pending || service.busy} onClick={() => submit(league)}>
                {league === 'cubal' ? '核对全国赛' : '同步赛季'}
              </button>}
            </div>
            {service.coverage.filter(c => c.league === league).map(c => (
              <div key={c.season} className="text-xs flex justify-between gap-1 text-slate-300 tabular-nums">
                <span>{c.season}</span><span>{c.players} 人 · {c.fixtures ? `${c.fixtures} 场明细` : '仅赛季汇总'}</span>
              </div>
            ))}
            <p className="text-xs text-slate-400">下次检查 {time(service.next[league])}</p>
          </div>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-slate-400">
        服务运行期间，AUBL 每日同步。CUBAL 每周复核第 28 届已知比赛日，新增比赛须通过学校、比分和报名名单校验。同步失败会保留上一次可用数据。
      </p>
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-200">最近同步</h3>
        {!service.history.length && <span className="text-xs text-slate-400">已从内置快照初始化，尚无同步记录。</span>}
        {service.history.slice(0, 4).map(run => (
          <div key={run.id} className="flex flex-wrap text-xs gap-2 text-slate-400">
            <time>{time(run.finished || run.started)}</time>
            <b>{run.league.toUpperCase()}</b>
            <span className={run.result === 'error' ? 'text-rose-400' : 'text-emerald-400'}>
              {{ok:'完成',running:'进行中',error:'未更新'}[run.result]}
            </span>
            <span>{run.message}</span>
          </div>
        ))}
      </div>
      <div className="space-y-2 pt-3 border-t border-slate-700/60">
        <h3 className="font-bold text-sm text-slate-200">CUBAL 共享补充资料 · {shared.length} 条</h3>
        <p className="text-xs leading-relaxed text-slate-400">
          共享内容对局域网设备可见，约 20 秒自动更新。已有同校同名球员只补充个人档案，保留比赛统计。新球员单列来源，不计入全国赛榜单。
        </p>
        <div className="flex items-center flex-wrap gap-2">
          {shared.length > 0 && <button className={button} onClick={download}>导出共享 JSON</button>}
          {service.admin && <>
            <label className={button}>
              预览共享导入
              <input type="file" className="sr-only" accept=".json,.csv" onChange={e => {
                const file = e.target.files?.[0];
                if (file) void preview(file, service.versions.shared);
                e.target.value = '';
              }} />
            </label>
            {shared.length > 0 && <button className={button} onClick={() => setDraft({file:'清空共享资料', rows:[], version:service.versions.shared})}>清空共享资料</button>}
          </>}
        </div>
        {service.admin && draft && <div className="rounded-xl bg-slate-900/60 p-3 space-y-3 text-xs text-slate-200">
          <p className="break-all">{draft.file} · 将替换现有 {shared.length} 条，替换后共 {draft.rows.length} 条。旧版会在主机备份。</p>
          {draft.rows.length > 0 && <ul className="max-h-36 overflow-y-auto space-y-1">{draft.rows.map((p,i) =>
            <li key={i}>{p.teamName} · {p.name} {p.position} {p.heightCm ? `${p.heightCm} cm` : ''}</li>)}</ul>}
          <div className="flex gap-2">
            <button disabled={pending} onClick={() => submit('shared')} className="rounded-xl px-3 py-2 bg-amber-400 font-bold text-slate-950 cursor-pointer">
              {draft.rows.length ? '确认发布到局域网' : '确认清空'}
            </button>
            <button className={button} onClick={() => setDraft(null)}>取消</button>
          </div>
        </div>}
      </div>
      {notice && <div role="status" className="text-xs text-amber-300">{notice}</div>}
    </section>
  );
}
