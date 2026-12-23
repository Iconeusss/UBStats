import { useRef, useState } from 'react';
import {
  Article,
  CheckCircle,
  Code,
  Database,
  Delete,
  Download,
  ErrorFilled,
  LibraryAdd,
  Refresh,
} from './Icons';
import type { AublDataset, CubalDataset, CubalImportRow } from '../types/basketball';
import {
  CUBAL_IMPORT_TEMPLATE_CSV,
  CUBAL_IMPORT_TEMPLATE_JSON,
  formatShortDate,
  parseCsvOrJsonImport,
} from '../services/dataService';

interface DataCenterPageProps {
  aublData: AublDataset;
  cubalData: CubalDataset;
  currentAublSeasonKey: string;
  customCubalRows: CubalImportRow[];
  isOnline: boolean;
  onRefreshAubl: () => Promise<void>;
  onImportCubal: (rows: CubalImportRow[]) => void;
  onClearCubalImport: () => void;
}

export function DataCenterPage({
  aublData,
  cubalData,
  currentAublSeasonKey,
  customCubalRows,
  isOnline,
  onRefreshAubl,
  onImportCubal,
  onClearCubalImport,
}: DataCenterPageProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    setFeedback(null);
    try {
      await onRefreshAubl();
      setFeedback({ type: 'ok', msg: `已成功从 AUBL 官方接口刷新 ${currentAublSeasonKey} 赛季数据！` });
    } catch (e: any) {
      setFeedback({
        type: 'err',
        msg: e?.message || '刷新失败：当前可能处于离线环境，已保留本地缓存数据。',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    try {
      const text = await file.text();
      const rows = parseCsvOrJsonImport(text, file.name);
      if (rows.length === 0) {
        setFeedback({ type: 'err', msg: '未解析到有效的球员记录，请检查字段名称是否与模板一致。' });
        return;
      }
      onImportCubal(rows);
      setFeedback({ type: 'ok', msg: `成功导入 ${rows.length} 条 CUBAL 球员数据（已持久化到本地浏览器）。` });
    } catch (err: any) {
      setFeedback({ type: 'err', msg: `解析失败：${err?.message || '文件格式错误'}` });
    } finally {
      e.target.value = '';
    }
  };

  const downloadText = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-black text-white flex items-center gap-2">
          <Database size={20} className="text-amber-400" />
          <span>数据中心与同步管理</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          管理 AUBL 官方 API 在线刷新、PWA 离线缓存状态，以及 CUBAL 自定义数据导入/导出
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs flex items-center gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/30 text-rose-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle size={17} className="shrink-0" />
          ) : (
            <ErrorFilled size={17} className="shrink-0" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* AUBL Official API Status */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span>AUBL 官方数据源（Sportradar）</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              接口地址：<code className="text-indigo-300">https://api.aubl.com/api/v1/</code>（本地通过 Vite 代理绕过 CORS）
            </p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing || !isOnline}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shrink-0"
          >
            <Refresh size={15} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? '正在同步...' : `刷新 ${currentAublSeasonKey} 赛季`}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
            <div className="text-slate-500">上次同步</div>
            <div className="font-bold text-slate-100 mt-1 tabular-nums">
              {formatShortDate(aublData.syncedAt)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
            <div className="text-slate-500">覆盖赛季</div>
            <div className="font-bold text-slate-100 mt-1">{aublData.seasons.length} 个赛季</div>
          </div>
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
            <div className="text-slate-500">去重球队</div>
            <div className="font-bold text-slate-100 mt-1 tabular-nums">{aublData.teams.length} 支</div>
          </div>
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
            <div className="text-slate-500">注册球员档案</div>
            <div className="font-bold text-slate-100 mt-1 tabular-nums">
              {Object.keys(aublData.profiles).length} 名
            </div>
          </div>
        </div>
      </section>

      {/* CUBAL Data Transparency & Custom Importer */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span>CUBAL 数据来源说明与自定义导入</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            {cubalData.season} · 男篮 {cubalData.teams.length} 校 · 全国赛 {cubalData.matchCount} 场 · {cubalData.updatedAt} 本地快照
          </p>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            {cubalData.dataDisclaimer}
          </p>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            身高、位置和出生日期等资料取自已有档案，部分由同校同名的 AUBL 档案补充。两项联赛分别计算比赛统计。
          </p>
          <p className="flex flex-wrap gap-4 mt-2 text-xs font-medium text-indigo-300">
            <a className="hover:underline" href="https://www.sports.edu.cn/b/a/c/content_3355.shtml" target="_blank" rel="noreferrer">
              学体联参赛公示 ↗
            </a>
            <a className="hover:underline" href="https://news.zhibo8.com/nba/2026-05-22/6a0faf738caf8native.htm" target="_blank" rel="noreferrer">
              直播吧全国赛报道 ↗
            </a>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
          >
            <LibraryAdd size={16} />
            <span>导入 JSON / CSV</span>
          </button>

          <button
            onClick={() =>
              downloadText('cubal-template.json', CUBAL_IMPORT_TEMPLATE_JSON, 'application/json')
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition cursor-pointer"
          >
            <Code size={16} className="text-amber-400" />
            <span>下载 JSON 模板</span>
          </button>

          <button
            onClick={() =>
              downloadText('cubal-template.csv', '\uFEFF' + CUBAL_IMPORT_TEMPLATE_CSV, 'text/csv;charset=utf-8')
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition cursor-pointer"
          >
            <Article size={16} className="text-emerald-400" />
            <span>下载 CSV 模板</span>
          </button>

          {customCubalRows.length > 0 && (
            <button
              onClick={() => {
                onClearCubalImport();
                setFeedback({ type: 'ok', msg: '已清除本地自定义导入数据，恢复默认数据集。' });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-medium transition cursor-pointer"
            >
              <Delete size={16} />
              <span>清除自定义 ({customCubalRows.length} 条)</span>
            </button>
          )}
        </div>

        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 text-xs text-slate-400 space-y-1.5">
          <div className="font-bold text-slate-200">CLI 更新 AUBL 离线快照方法</div>
          <p>
            在项目目录下运行以下命令即可拉取官网最新赛季全量数据并更新{' '}
            <code className="text-amber-300">public/data/aubl-data.json</code>：
          </p>
          <pre className="mt-2 p-2.5 rounded-lg bg-slate-950 text-emerald-300 overflow-x-auto text-[11px]">
            npm run sync:aubl
          </pre>
        </div>
      </section>

      {/* PWA Offline Info */}
      <section className="glass-card rounded-2xl p-5 flex items-start gap-3">
        <Download size={20} className="text-sky-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 space-y-1 leading-relaxed">
          <div className="font-bold text-white text-sm">PWA 离线安装与缓存说明</div>
          <p>
            本应用已内置 Service Worker（自动更新）与完整 Web App Manifest。打开网页后，静态资源、
            <code className="text-indigo-300">aubl-data.json</code> 与{' '}
            <code className="text-amber-300">cubal-data.json</code> 将自动预缓存，Sportradar
            队徽与头像支持本地 CacheFirst 缓存，断网状态下仍可完整浏览球队、球员与雷达图。
          </p>
        </div>
      </section>
    </div>
  );
}
