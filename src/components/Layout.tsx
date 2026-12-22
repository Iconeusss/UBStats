import type { ReactNode } from 'react';
import {
  BarChart3,
  Database,
  Download,
  GitCompareArrows,
  Search,
  Shield,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { LeagueId, NavTab, SeasonMeta } from '../types/basketball';
import { PwaBanner, usePwaInstall } from './PwaBanner';

interface LayoutProps {
  league: LeagueId;
  onLeagueChange: (league: LeagueId) => void;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  aublSeasons: SeasonMeta[];
  aublSeasonKey: string;
  onAublSeasonChange: (key: string) => void;
  cubalSeasonLabel: string;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  compareCount: number;
  isOnline: boolean;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: '总览榜单', icon: BarChart3 },
  { id: 'teams', label: '球队', icon: Shield },
  { id: 'players', label: '球员库', icon: Users },
  { id: 'compare', label: '对比', icon: GitCompareArrows },
  { id: 'datacenter', label: '数据中心', icon: Database },
];

export function Layout({
  league,
  onLeagueChange,
  activeTab,
  onTabChange,
  aublSeasons,
  aublSeasonKey,
  onAublSeasonChange,
  cubalSeasonLabel,
  globalSearch,
  onGlobalSearchChange,
  compareCount,
  isOnline,
  children,
}: LayoutProps) {
  const { canInstall, install } = usePwaInstall();

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      <PwaBanner isOnline={isOnline} />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-[#0b1120]/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-3">
            {/* Brand */}
            <button
              onClick={() => onTabChange('overview')}
              className="flex items-center gap-2.5 shrink-0 text-left cursor-pointer group"
            >
              <img
                src={`${import.meta.env.BASE_URL}favicon.svg`}
                alt="Logo"
                className="w-9 h-9 rounded-xl shadow-lg shadow-indigo-950/50 group-hover:scale-105 transition"
              />
              <div className="leading-tight hidden sm:block">
                <div className="text-sm font-black tracking-wide text-white flex items-center gap-1">
                  <span>UB</span>
                  <span className="text-amber-400">Stats</span>
                </div>
                <div className="text-[11px] text-slate-400 font-medium">CUBAL × AUBL 校园篮球数据</div>
              </div>
            </button>

            {/* League Switcher */}
            <div className="flex items-center p-1 rounded-xl bg-slate-900/90 border border-slate-700/70 shrink-0">
              <button
                onClick={() => onLeagueChange('aubl')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  league === 'aubl'
                    ? 'bg-gradient-to-r from-indigo-600 to-sky-500 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                AUBL <span className="hidden md:inline font-normal opacity-90">亚洲联赛</span>
              </button>
              <button
                onClick={() => onLeagueChange('cubal')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  league === 'cubal'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                CUBAL <span className="hidden md:inline font-normal opacity-80">中国联赛</span>
              </button>
            </div>

            {/* Desktop Search */}
            <div className="hidden lg:flex items-center relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="搜球员、学校、球衣号..."
                className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/60 transition"
              />
              {globalSearch && (
                <button
                  onClick={() => onGlobalSearchChange('')}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Season & Status Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {league === 'aubl' ? (
                <select
                  value={aublSeasonKey}
                  onChange={(e) => onAublSeasonChange(e.target.value)}
                  className="bg-slate-900/90 border border-slate-700/70 text-xs text-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  aria-label="选择 AUBL 赛季"
                >
                  {aublSeasons.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                      {s.status === 'ongoing' ? ' (进行中)' : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] font-medium text-amber-300 whitespace-nowrap">
                  {cubalSeasonLabel}
                </span>
              )}

              <span
                className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium border ${
                  isOnline
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }`}
                title={isOnline ? '网络在线' : '离线模式（使用本地缓存）'}
              >
                {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                <span>{isOnline ? '在线' : '离线'}</span>
              </span>

              {canInstall && (
                <button
                  onClick={install}
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>安装</span>
                </button>
              )}
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 pb-2 -mt-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-slate-800/90 text-amber-400 border border-slate-700/80'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.id === 'compare' && compareCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black leading-4">
                      {compareCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Mobile Search Bar */}
          <div className="lg:hidden pb-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="搜球员、学校、位置、球衣号..."
                className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/60"
              />
              {globalSearch && (
                <button
                  onClick={() => onGlobalSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 mobile-bottom-pad">
        {children}
      </main>

      {/* Footer */}
      <footer className="hidden md:block border-t border-slate-800/70 py-4 text-center text-[11px] text-slate-500">
        AUBL 数据源自官方公开接口 api.aubl.com（Sportradar）· CUBAL 结合官方双栖球队联动与公开战报整理 · 支持 PWA 离线安装浏览
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0b1120]/95 backdrop-blur-xl border-t border-slate-800/90"
        style={{ paddingBottom: 'var(--safe-bottom)' }}
      >
        <div className="grid grid-cols-5 h-15">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition ${
                  active ? 'text-amber-400' : 'text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.id === 'compare' && compareCount > 0 && (
                  <span className="absolute top-1.5 right-4 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black flex items-center justify-center">
                    {compareCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
