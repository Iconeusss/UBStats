import './scouting.css';
import { ScoutBoard } from './components/ScoutBoard';
import { careerIndex } from './services/scouting';
import { useScoutBook } from './services/useScoutBook';
import type { DetailTab } from './components/PlayerDetailModal';
import { useEffect, useMemo, useState } from 'react';
import { Refresh } from './components/Icons';
import type {
  CubalImportRow,
  LeagueId,
  NavTab,
  UnifiedPlayer,
  UnifiedTeam,
} from './types/basketball';
import {
  buildAublView,
  buildCubalView,
  clearCustomCubalRows,
  getCustomCubalRows,
  refreshLiveAublSeason,
  saveCustomCubalRows,
} from './services/dataService';
import { useDashboardData } from './services/useDashboardData';
import { Layout } from './components/Layout';
import { OverviewPage } from './components/OverviewPage';
import { TeamsPage } from './components/TeamsPage';
import { PlayersPage } from './components/PlayersPage';
import { ComparePage } from './components/ComparePage';
import { DataCenterPage } from './components/DataCenterPage';
import { TeamDetailModal } from './components/TeamDetailModal';
import { PlayerDetailModal } from './components/PlayerDetailModal';

const STORAGE_THEME_KEY = 'ubstats_theme';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const { aublData, setAublData, cubalData, shared, loading, loadError, service, refresh } = useDashboardData();
  const [customCubalRows, setCustomCubalRows] = useState<CubalImportRow[]>(getCustomCubalRows);

  const [league, setLeague] = useState<LeagueId>(() =>
    new URLSearchParams(window.location.search).get('league') === 'cubal' ? 'cubal' : 'aubl'
  );
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    return tab === 'datacenter' || tab === 'scouting' ? tab : 'overview';
  });
  const [detailTab, setDetailTab] = useState<DetailTab>('赛季数据');
  const book = useScoutBook();
  const [aublSeasonKey, setAublSeasonKey] = useState<string>('2026-27');
  const [globalSearch, setGlobalSearch] = useState('');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [teamChoice, setSelectedTeam] = useState<UnifiedTeam | null>(null);
  const [playerChoice, setSelectedPlayer] = useState<UnifiedPlayer | null>(null);
  const [compareIds, setCompareIds] = useState<[string, string]>(['', '']);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0b1120' : '#f4f6fa');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (aublData && !aublData.seasonData[aublSeasonKey] && aublData.seasons.length) {
      setAublSeasonKey(aublData.seasons[0].key);
    }
  }, [aublData, aublSeasonKey]);

  const seasons = useMemo(() => {
    const views = new Map<string, ReturnType<typeof buildAublView>>();
    for (const season of aublData?.seasons ?? []) {
      if (aublData) views.set(season.key, buildAublView(aublData, season.key));
    }
    return views;
  }, [aublData]);
  const aublView = seasons.get(aublSeasonKey) ?? { teams: [], players: [], standings: [] };

  const cubalView = useMemo(() => {
    if (!aublData || !cubalData) return { teams: [], players: [] };
    return buildCubalView(cubalData, aublData, customCubalRows, shared);
  }, [cubalData, aublData, customCubalRows, shared]);

  const activeTeams = league === 'aubl' ? aublView.teams : cubalView.teams;
  const activePlayers = league === 'aubl' ? aublView.players : cubalView.players;

  const selectedTeam = teamChoice && activeTeams.find(t => t.id === teamChoice.id);
  const history = useMemo(() => {
    const all = [...seasons.values()].flatMap(view => view.players);
    const schools = new Map<string,string>();
    for (const t of cubalView.teams) if (t.aublTeamId) schools.set(t.id, t.aublTeamId);
    return careerIndex(all, cubalView.players, schools);
  }, [seasons, cubalView]);
  const career = playerChoice && history.byRow.get(playerChoice.id);
  const selectedPlayer = career?.rows.find(p => p.id === playerChoice?.id);
  const allComparablePlayers = useMemo(() => {
    const priority = (p: UnifiedPlayer) => p.league !== league ? 0
      : p.league === 'cubal' || p.seasonKey === aublSeasonKey ? 2 : 1;
    return history.careers.flatMap(c => c.rows)
      .filter(p => p.stats)
      .sort((a,b) => priority(b) - priority(a) || (b.stats?.ppg ?? -1) - (a.stats?.ppg ?? -1));
  }, [league, aublSeasonKey, history]);

  function openPlayer(p: UnifiedPlayer, tab: DetailTab = '赛季数据') {
    setDetailTab(tab);
    setSelectedPlayer(p);
  }

  const activeCompareList = compareIds.filter(Boolean);

  const handleToggleCompare = (player: UnifiedPlayer) => {
    setCompareIds((prev) => {
      if (prev[0] === player.id) return ['', prev[1]];
      if (prev[1] === player.id) return [prev[0], ''];
      if (!prev[0]) return [player.id, prev[1]];
      if (!prev[1]) return [prev[0], player.id];
      return [prev[1], player.id];
    });
  };

  const handleRefreshAubl = async () => {
    if (!aublData) return;
    const updated = await refreshLiveAublSeason(aublData, aublSeasonKey);
    setAublData(updated);
  };

  const handleImportCubal = (rows: CubalImportRow[]) => {
    saveCustomCubalRows(rows);
    setCustomCubalRows(rows);
    setLeague('cubal');
  };

  const handleClearCubalImport = () => {
    clearCustomCubalRows();
    setCustomCubalRows([]);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-slate-300">
        <Refresh size={30} className="animate-spin text-amber-400" />
        <div className="text-sm font-medium">正在加载 UBStats 数据中心...</div>
      </div>
    );
  }

  if (loadError || !aublData || !cubalData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center text-slate-200">
        <div className="text-lg font-bold text-rose-400">加载失败</div>
        <div className="text-sm text-slate-400">{loadError || '无法读取本地数据文件'}</div>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-full bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
        >
          重试
        </button>
      </div>
    );
  }

  const currentSeasonMeta = aublData.seasons.find((s) => s.key === aublSeasonKey);

  return (
    <Layout
      league={league}
      onLeagueChange={(next) => {
        if (next !== league) setGlobalSearch('');
        setLeague(next);
        setSelectedTeam(null);
      }}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      aublSeasons={aublData.seasons}
      aublSeasonKey={aublSeasonKey}
      onAublSeasonChange={setAublSeasonKey}
      cubalSeasonLabel={cubalData.season}
      globalSearch={globalSearch}
      onGlobalSearchChange={(query) => {
        setGlobalSearch(query);
        if (query.trim() && activeTab === 'overview') setActiveTab('players');
      }}
      compareCount={activeCompareList.length}
      isOnline={isOnline}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
    >
      {activeTab === 'overview' && (
        <OverviewPage
          key={league === 'aubl' ? aublSeasonKey : league}
          league={league}
          seasonLabel={league === 'aubl' ? currentSeasonMeta?.label || aublSeasonKey : cubalData.season}
          syncedAt={league === 'aubl' ? aublData.syncedAt : cubalData.updatedAt}
          teams={activeTeams}
          players={activePlayers}
          standings={league === 'aubl' ? aublView.standings : []}
          cubalData={cubalData}
          onSelectPlayer={openPlayer}
          onSelectTeam={setSelectedTeam}
          onGoToPlayers={() => setActiveTab('players')}
          onGoToTeams={() => setActiveTab('teams')}
        />
      )}

      {activeTab === 'teams' && (
        <TeamsPage
          key={league === 'aubl' ? aublSeasonKey : league}
          league={league}
          teams={activeTeams}
          globalSearch={globalSearch}
          onSelectTeam={setSelectedTeam}
        />
      )}

      {activeTab === 'players' && (
        <PlayersPage
          key={league === 'aubl' ? aublSeasonKey : league}
          league={league}
          teams={activeTeams}
          players={activePlayers}
          globalSearch={globalSearch}
          compareIds={activeCompareList}
          onToggleCompare={handleToggleCompare}
          onSelectPlayer={openPlayer}
        />
      )}

      {activeTab === 'compare' && (
        <ComparePage
          allComparablePlayers={allComparablePlayers}
          selectedIds={compareIds}
          onChangeSelected={(idx, id) =>
            setCompareIds((prev) => (idx === 0 ? [id, prev[1]] : [prev[0], id]))
          }
          onSelectPlayer={openPlayer}
        />
      )}

      {activeTab === 'scouting' && (
        <ScoutBoard
          key={league === 'aubl' ? aublSeasonKey : league}
          careers={history.careers}
          active={activePlayers}
          query={globalSearch}
          book={book}
          onOpen={openPlayer}
        />
      )}

      {activeTab === 'datacenter' && (
        <DataCenterPage
          service={service}
          shared={shared}
          refresh={refresh}
          aublData={aublData}
          cubalData={cubalData}
          currentAublSeasonKey={aublSeasonKey}
          customCubalRows={customCubalRows}
          isOnline={isOnline}
          onRefreshAubl={handleRefreshAubl}
          onImportCubal={handleImportCubal}
          onClearCubalImport={handleClearCubalImport}
        />
      )}

      {selectedTeam && (
        <TeamDetailModal
          key={selectedTeam.id}
          team={selectedTeam}
          players={activePlayers}
          isTopLayer={!selectedPlayer}
          onClose={() => setSelectedTeam(null)}
          onSelectPlayer={openPlayer}
        />
      )}

      {selectedPlayer && career && (
        <PlayerDetailModal
          key={selectedPlayer.id}
          player={selectedPlayer}
          allPlayersPool={selectedPlayer.league === 'cubal' ? cubalView.players
            : seasons.get(selectedPlayer.seasonKey ?? '')?.players ?? []}
          career={career}
          book={book}
          initialTab={detailTab}
          onOpenSeason={p => openPlayer(p)}
          onComparePeer={other => {
            setCompareIds([selectedPlayer.id, other.id]);
            setSelectedTeam(null);
            setSelectedPlayer(null);
            setActiveTab('compare');
          }}
          inCompare={activeCompareList.includes(selectedPlayer.id)}
          onToggleCompare={handleToggleCompare}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </Layout>
  );
}
