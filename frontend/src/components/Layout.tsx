import type { ReactNode } from 'react';
import {
  Close,
  Cloud,
  CloudOffline,
  DarkMode,
  Database,
  Download,
  Library,
  LibraryFilled,
  LightMode,
  Person,
  PersonFilled,
  Search,
  Shuffle,
  Star,
  StarFilled,
  Trophy,
  TrophyFilled,
  type YoinSymbolComponent,
} from './Icons';
import type { LeagueId, NavTab, SeasonMeta } from '../types/basketball';
import { PwaBanner, usePwaInstall } from './PwaBanner';
import { BrandLogo } from './BrandLogo';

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
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  children: ReactNode;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: YoinSymbolComponent;
  activeIcon: YoinSymbolComponent;
}[] = [
  { id: 'overview', label: '总览榜单', icon: Trophy, activeIcon: TrophyFilled },
  { id: 'teams', label: '球队', icon: Library, activeIcon: LibraryFilled },
  { id: 'players', label: '球员库', icon: Person, activeIcon: PersonFilled },
  { id: 'compare', label: '对比', icon: Shuffle, activeIcon: Shuffle },
  { id: 'scouting', label: '球探', icon: Star, activeIcon: StarFilled },
  { id: 'datacenter', label: '数据中心', icon: Database, activeIcon: Database },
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
  theme,
  onToggleTheme,
  children,
}: LayoutProps) {
  const { canInstall, install } = usePwaInstall();

  return (
    <div className="min-h-screen flex flex-col">
      <PwaBanner isOnline={isOnline} />

      {/* Sticky Luminous Header */}
      <header className="sticky top-0 z-30 luminous-header">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-3">
            {/* Brand */}
            <button
              onClick={() => onTabChange('overview')}
              className="flex items-center gap-2.5 shrink-0 text-left cursor-pointer group"
            >
              <BrandLogo
                size={38}
                className="rounded-[12px] shadow-md shadow-indigo-950/35 group-hover:scale-105 transition duration-200"
              />
              <div className="leading-tight hidden sm:block">
                <div className="text-[15px] font-black tracking-tight text-white flex items-center">
                  <span>UB</span>
                  <span className="text-amber-400">Stats</span>
                </div>
                <div className="text-[10.5px] text-slate-400 font-medium tracking-wide">
                  CUBAL · AUBL 数据中心
                </div>
              </div>
            </button>

            {/* League Switcher (Expressive Pill) */}
            <div className="flex items-center p-1 rounded-full luminous-control shrink-0">
              <button
                onClick={() => onLeagueChange('aubl')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  league === 'aubl'
                    ? 'bg-indigo-600 text-white shadow-sm keep-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                AUBL <span className="hidden md:inline font-normal opacity-90">亚洲联赛</span>
              </button>
              <button
                onClick={() => onLeagueChange('cubal')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  league === 'cubal'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                CUBAL <span className="hidden md:inline font-normal opacity-80">中国联赛</span>
              </button>
            </div>

            {/* Desktop Search */}
            <div className="hidden lg:flex items-center relative flex-1 max-w-xs">
              <Search size={17} className="text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="搜球员、学校、球衣号..."
                className="w-full pl-9 pr-8 py-1.5 rounded-full luminous-input text-xs transition"
              />
              {globalSearch && (
                <button
                  onClick={() => onGlobalSearchChange('')}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label="清除搜索"
                >
                  <Close size={15} />
                </button>
              )}
            </div>

            {/* Season, Status & Theme Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {league === 'aubl' ? (
                <select
                  value={aublSeasonKey}
                  onChange={(e) => onAublSeasonChange(e.target.value)}
                  className="luminous-control text-xs rounded-full px-3 py-1.5 focus:outline-none cursor-pointer"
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
                <span className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full bg-amber-500/12 border border-amber-500/30 text-[11px] font-medium text-amber-300 whitespace-nowrap">
                  {cubalSeasonLabel}
                </span>
              )}

              <span
                className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                  isOnline
                    ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/12 text-amber-300 border-amber-500/30'
                }`}
                title={isOnline ? '网络在线' : '离线模式（使用本地缓存）'}
              >
                {isOnline ? <Cloud size={15} /> : <CloudOffline size={15} />}
                <span>{isOnline ? '在线' : '离线'}</span>
              </span>

              <button
                onClick={onToggleTheme}
                className="p-2 rounded-full luminous-control hover:border-amber-500/50 transition cursor-pointer"
                title={theme === 'dark' ? '切换浅色主题' : '切换深色主题'}
                aria-label={theme === 'dark' ? '切换浅色主题' : '切换深色主题'}
              >
                {theme === 'dark' ? (
                  <LightMode size={17} className="text-amber-400" />
                ) : (
                  <DarkMode size={17} className="text-indigo-500" />
                )}
              </button>

              {canInstall && (
                <button
                  onClick={install}
                  className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                >
                  <Download size={15} />
                  <span>安装</span>
                </button>
              )}
            </div>
          </div>

          {/* Desktop Navigation Tabs (Expressive Outline -> Filled Pills) */}
          <nav className="hidden md:flex items-center gap-1.5 pb-2.5 -mt-0.5">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              const Icon = active ? item.activeIcon : item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`relative flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'luminous-pill-active border border-amber-500/35'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
                  }`}
                >
                  <Icon size={17} strokeWidth={active ? 1.65 : 1.5} />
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
              <Search size={16} className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="搜球员、学校、位置、球衣号..."
                className="w-full pl-9 pr-8 py-1.5 rounded-full luminous-input text-xs"
              />
              {globalSearch && (
                <button
                  onClick={() => onGlobalSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  aria-label="清除搜索"
                >
                  <Close size={15} />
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
      <footer className="hidden md:block border-t border-theme py-4 text-center text-[11px] text-slate-500">
        UBStats · AUBL 数据源自官方接口 api.aubl.com（Sportradar）· CUBAL 名单来自中国学生体育联合会 · 全国赛统计来自直播吧 · 图标源自 yoin-symbols (MIT)
      </footer>

      {/* Mobile Bottom Tab Bar (M3 Expressive Indicator Pill + Dual-State Icons) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 luminous-header border-t border-b-0"
        style={{ paddingBottom: 'var(--safe-bottom)' }}
      >
        <div className="grid grid-cols-6 h-16">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const Icon = active ? item.activeIcon : item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition ${
                  active ? 'text-amber-400' : 'text-slate-400'
                }`}
              >
                <span
                  className={`px-2.5 py-1 rounded-full transition ${
                    active ? 'luminous-pill-active' : ''
                  }`}
                >
                  <Icon size={20} strokeWidth={active ? 1.65 : 1.5} />
                </span>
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
