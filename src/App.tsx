import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  AublDataset,
  CubalDataset,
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
  loadInitialDatasets,
  refreshLiveAublSeason,
  saveCustomCubalRows,
} from './services/dataService';
import { Layout } from './components/Layout';
import { OverviewPage } from './components/OverviewPage';
import { TeamsPage } from './components/TeamsPage';
import { PlayersPage } from './components/PlayersPage';
import { ComparePage } from './components/ComparePage';
import { DataCenterPage } from './components/DataCenterPage';
import { TeamDetailModal } from './components/TeamDetailModal';
import { PlayerDetailModal } from './components/PlayerDetailModal';

export default function App() {
  const [aublData, setAublData] = useState<AublDataset | null>(null);
  const [cubalData, setCubalData] = useState<CubalDataset | null>(null);
  const [customCubalRows, setCustomCubalRows] = useState<CubalImportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [league, setLeague] = useState<LeagueId>('aubl');
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [aublSeasonKey, setAublSeasonKey] = useState<string>('2026-27');
  const [globalSearch, setGlobalSearch] = useState('');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [selectedTeam, setSelectedTeam] = useState<UnifiedTeam | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<UnifiedPlayer | null>(null);
  const [compareIds, setCompareIds] = useState<[string, string]>(['', '']);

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
    setCustomCubalRows(getCustomCubalRows());
    loadInitialDatasets()
      .then(({ aubl, cubal }) => {
        setAublData(aubl);
        setCubalData(cubal);
        if (aubl.seasons.length > 0) {
          setAublSeasonKey(aubl.seasons[0].key);
        }
      })
      .catch((err) => setLoadError(err?.message || '数据加载失败'))
      .finally(() => setLoading(false));
  }, []);

  const aublView = useMemo(() => {
    if (!aublData) return { teams: [], players: [], standings: [] };
    return buildAublView(aublData, aublSeasonKey);
  }, [aublData, aublSeasonKey]);

  const cubalView = useMemo(() => {
    if (!aublData || !cubalData) return { teams: [], players: [] };
    return buildCubalView(cubalData, aublData, customCubalRows);
  }, [cubalData, aublData, customCubalRows]);

  const activeTeams = league === 'aubl' ? aublView.teams : cubalView.teams;
  const activePlayers = league === 'aubl' ? aublView.players : cubalView.players;

  // All comparable players across both leagues (current AUBL season + CUBAL linked/imported)
  const allComparablePlayers = useMemo(() => {
    const map = new Map<string, UnifiedPlayer>();
    for (const p of aublView.players) map.set(p.id, p);
    for (const p of cubalView.players) map.set(p.id, p);
    return Array.from(map.values()).sort((a, b) => (b.stats?.ppg ?? -1) - (a.stats?.ppg ?? -1));
  }, [aublView.players, cubalView.players]);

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
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-slate-300 bg-[#0b1120]">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
        <div className="text-sm font-medium">正在加载 CUBAL & AUBL 数据中心...</div>
      </div>
    );
  }

  if (loadError || !aublData || !cubalData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#0b1120] text-slate-200">
        <div className="text-lg font-bold text-rose-400">加载失败</div>
        <div className="text-sm text-slate-400">{loadError || '无法读取本地数据文件'}</div>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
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
      onGlobalSearchChange={setGlobalSearch}
      compareCount={activeCompareList.length}
      isOnline={isOnline}
    >
      {activeTab === 'overview' && (
        <OverviewPage
          league={league}
          seasonLabel={league === 'aubl' ? currentSeasonMeta?.label || aublSeasonKey : cubalData.season}
          syncedAt={league === 'aubl' ? aublData.syncedAt : cubalData.updatedAt}
          teams={activeTeams}
          players={activePlayers}
          standings={league === 'aubl' ? aublView.standings : []}
          cubalData={cubalData}
          onSelectPlayer={setSelectedPlayer}
          onSelectTeam={setSelectedTeam}
          onGoToPlayers={() => setActiveTab('players')}
          onGoToTeams={() => setActiveTab('teams')}
        />
      )}

      {activeTab === 'teams' && (
        <TeamsPage
          league={league}
          teams={activeTeams}
          globalSearch={globalSearch}
          onSelectTeam={setSelectedTeam}
        />
      )}

      {activeTab === 'players' && (
        <PlayersPage
          league={league}
          teams={activeTeams}
          players={activePlayers}
          globalSearch={globalSearch}
          compareIds={activeCompareList}
          onToggleCompare={handleToggleCompare}
          onSelectPlayer={setSelectedPlayer}
        />
      )}

      {activeTab === 'compare' && (
        <ComparePage
          allComparablePlayers={allComparablePlayers}
          selectedIds={compareIds}
          onChangeSelected={(idx, id) =>
            setCompareIds((prev) => (idx === 0 ? [id, prev[1]] : [prev[0], id]))
          }
          onSelectPlayer={setSelectedPlayer}
        />
      )}

      {activeTab === 'datacenter' && (
        <DataCenterPage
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
          team={selectedTeam}
          players={activePlayers}
          onClose={() => setSelectedTeam(null)}
          onSelectPlayer={(p) => setSelectedPlayer(p)}
        />
      )}

      {selectedPlayer && (
        <PlayerDetailModal
          player={selectedPlayer}
          allPlayersPool={activePlayers.length > 0 ? activePlayers : allComparablePlayers}
          aublData={aublData}
          inCompare={activeCompareList.includes(selectedPlayer.id)}
          onToggleCompare={handleToggleCompare}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </Layout>
  );
}
