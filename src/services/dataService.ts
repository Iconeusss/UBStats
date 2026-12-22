import type {
  AublDataset,
  CubalDataset,
  CubalImportRow,
  MatchBoxScore,
  PlayerSeasonStats,
  TeamSeasonStats,
  TeamStanding,
  UnifiedPlayer,
  UnifiedTeam,
} from '../types/basketball';

const STORAGE_CUBAL_IMPORT_KEY = 'cubal_aubl_custom_cubal_rows_v1';
const STORAGE_AUBL_LIVE_CACHE_KEY = 'cubal_aubl_live_season_cache_v1';

const matchLogCache = new Map<string, MatchBoxScore[]>();
let staticMatchLogsPromise: Promise<Record<string, MatchBoxScore[]> | null> | null = null;

async function loadStaticMatchLogs(): Promise<Record<string, MatchBoxScore[]> | null> {
  if (!staticMatchLogsPromise) {
    staticMatchLogsPromise = fetch(`${import.meta.env.BASE_URL}data/aubl-matches.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === 'object' && data.matchesByPlayer) {
          return data.matchesByPlayer as Record<string, MatchBoxScore[]>;
        }
        return null;
      })
      .catch(() => null);
  }
  return staticMatchLogsPromise;
}

export function parseIsoDuration(str?: string | null): {
  seconds: number;
  minutes: number;
  formatted: string;
} {
  if (!str || typeof str !== 'string') return { seconds: 0, minutes: 0, formatted: '0:00' };
  const m = str.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?/i);
  if (!m) return { seconds: 0, minutes: 0, formatted: '0:00' };
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const sec = Math.round(Number(m[3] || 0));
  const totalSec = h * 3600 + min * 60 + sec;
  const totalMin = Math.floor(totalSec / 60);
  const remSec = totalSec % 60;
  return {
    seconds: totalSec,
    minutes: Number((totalSec / 60).toFixed(2)),
    formatted: `${totalMin}:${String(remSec).padStart(2, '0')}`,
  };
}

export function fmtStat(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

export function fmtPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

export function normalizePosGroup(pos?: string | null): string {
  if (!pos) return '未知';
  const p = pos.toUpperCase().trim();
  if (p === 'PG' || p === 'SG' || p === 'G') return '后卫 (G)';
  if (p === 'SF' || p === 'PF' || p === 'F') return '前锋 (F)';
  if (p === 'C') return '中锋 (C)';
  return pos;
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  } catch {
    return iso.slice(0, 10);
  }
}

export function calcAgeNumber(dob?: string | null): number | null {
  if (!dob) return null;
  const trimmed = dob.trim();
  const fullMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const ymMatch = trimmed.match(/^(\d{4})-(\d{1,2})$/);
  const yMatch = trimmed.match(/^(\d{4})$/);
  const now = new Date();

  if (fullMatch) {
    const y = Number(fullMatch[1]);
    const m = Number(fullMatch[2]);
    const d = Number(fullMatch[3]);
    let age = now.getFullYear() - y;
    const cm = now.getMonth() + 1;
    const cd = now.getDate();
    if (cm < m || (cm === m && cd < d)) age--;
    return age >= 12 && age <= 45 ? age : null;
  }

  if (ymMatch) {
    const y = Number(ymMatch[1]);
    const m = Number(ymMatch[2]);
    let age = now.getFullYear() - y;
    if (now.getMonth() + 1 < m) age--;
    return age >= 12 && age <= 45 ? age : null;
  }

  if (yMatch) {
    const age = now.getFullYear() - Number(yMatch[1]);
    return age >= 12 && age <= 45 ? age : null;
  }

  return null;
}

export function calcAge(dob?: string | null): string {
  const n = calcAgeNumber(dob);
  return n != null ? `${n} 岁` : '—';
}

function getClassYearRankFromText(text: string): number | null {
  if (text.includes('大一')) return 1;
  if (text.includes('大二')) return 2;
  if (text.includes('大三')) return 3;
  if (text.includes('大四')) return 4;
  if (text.includes('大五') || text.includes('研') || text.includes('高年级')) return 5;
  if (text.includes('毕业') || text.includes('职业') || text.includes('校友')) return 6;
  return null;
}

function getAcademicStartYear(seasonKey?: string): number {
  if (seasonKey === '2026-27') return 2026;
  if (seasonKey === '2026') return 2025;
  if (seasonKey === '2025') return 2024;
  return 2025; // Default CUBAL 28th (2025-26)
}

export function resolveClassYear(
  explicitClassYear?: string | null,
  dob?: string | null,
  seasonKey?: string
): { classYear: string | null; classYearEstimated: boolean; classYearRank: number | null } {
  if (explicitClassYear && explicitClassYear.trim()) {
    const txt = explicitClassYear.trim();
    return {
      classYear: txt,
      classYearEstimated: false,
      classYearRank: getClassYearRankFromText(txt),
    };
  }

  if (!dob) {
    return { classYear: null, classYearEstimated: false, classYearRank: null };
  }

  const m = dob.trim().match(/^(\d{4})(?:-(\d{1,2}))?/);
  if (!m) return { classYear: null, classYearEstimated: false, classYearRank: null };

  const birthYear = Number(m[1]);
  const birthMonth = m[2] ? Number(m[2]) : 5; // Unknown month defaults to before Sept cutoff
  const cohortYear = birthMonth >= 9 ? birthYear + 1 : birthYear;
  const academicStartYear = getAcademicStartYear(seasonKey);
  const grade = academicStartYear - 18 - cohortYear + 1;

  if (grade <= 1) return { classYear: '大一', classYearEstimated: true, classYearRank: 1 };
  if (grade === 2) return { classYear: '大二', classYearEstimated: true, classYearRank: 2 };
  if (grade === 3) return { classYear: '大三', classYearEstimated: true, classYearRank: 3 };
  if (grade === 4) return { classYear: '大四', classYearEstimated: true, classYearRank: 4 };
  return { classYear: '高年级/研', classYearEstimated: true, classYearRank: 5 };
}

function calcAvgAge(players: UnifiedPlayer[]): number | null {
  const ages = players.map((p) => p.age).filter((a): a is number => a != null && Number.isFinite(a));
  if (ages.length === 0) return null;
  const sum = ages.reduce((acc, v) => acc + v, 0);
  return Number((sum / ages.length).toFixed(1));
}

interface TeamTotals {
  minutesTotal: number;
  fga: number;
  fta: number;
  turnovers: number;
}

function roundTo(n: number, digits = 1): number | null {
  if (!Number.isFinite(n)) return null;
  return Number(n.toFixed(digits));
}

function computeTeamTotalsMap(
  rows: AublDataset['seasonData'][string]['playerStats']
): Map<string, TeamTotals> {
  const map = new Map<string, TeamTotals>();
  for (const row of rows) {
    const st = row.stats;
    const prev = map.get(row.teamId) || { minutesTotal: 0, fga: 0, fta: 0, turnovers: 0 };
    prev.minutesTotal += st.minutesTotal ?? 0;
    prev.fga += st.fga ?? 0;
    prev.fta += st.fta ?? 0;
    prev.turnovers += st.turnovers ?? 0;
    map.set(row.teamId, prev);
  }
  return map;
}

export function enrichPlayerStats(
  st: PlayerSeasonStats,
  teamTotals?: TeamTotals
): PlayerSeasonStats {
  const games = st.games ?? 0;
  const minTotal = st.minutesTotal ?? 0;
  const pts = st.points ?? null;
  const fgm = st.fgm ?? null;
  const fga = st.fga ?? null;
  const threePm = st.threePm ?? null;
  const threePa = st.threePa ?? null;
  const ftm = st.ftm ?? null;
  const fta = st.fta ?? null;
  const oreb = st.oreb ?? null;
  const dreb = st.dreb ?? null;
  const reb = st.rebounds ?? null;
  const ast = st.assists ?? null;
  const stl = st.steals ?? null;
  const blk = st.blocks ?? null;
  const tov = st.turnovers ?? null;
  const pf = st.fouls ?? null;

  const orebPg = games > 0 && oreb != null ? roundTo(oreb / games, 1) : null;
  const drebPg = games > 0 && dreb != null ? roundTo(dreb / games, 1) : null;

  const tsa = fga != null && fta != null ? fga + 0.44 * fta : null;
  const tsPct = pts != null && tsa != null && tsa > 0 ? roundTo((pts / (2 * tsa)) * 100, 1) : null;

  const efgPct =
    st.efgPct != null
      ? st.efgPct
      : fgm != null && fga != null && fga > 0
        ? roundTo(((fgm + 0.5 * (threePm ?? 0)) / fga) * 100, 1)
        : null;

  let usgPct: number | null = null;
  if (
    teamTotals &&
    minTotal >= 3 &&
    fga != null &&
    fta != null &&
    tov != null &&
    teamTotals.minutesTotal > 0
  ) {
    const playerPoss = fga + 0.44 * fta + tov;
    const teamPoss = teamTotals.fga + 0.44 * teamTotals.fta + teamTotals.turnovers;
    const denom = minTotal * teamPoss;
    if (denom > 0) {
      usgPct = roundTo((100 * (playerPoss * (teamTotals.minutesTotal / 5))) / denom, 1);
    }
  }

  const possWithTov =
    fga != null && fta != null && tov != null ? fga + 0.44 * fta + tov : null;
  const tovPct =
    tov != null && possWithTov != null && possWithTov > 0
      ? roundTo((tov / possWithTov) * 100, 1)
      : null;

  const astToRatio =
    st.astToRatio != null
      ? st.astToRatio
      : ast != null && tov != null && tov > 0
        ? roundTo(ast / tov, 2)
        : null;

  const threePar =
    fga != null && fga > 0 && threePa != null ? roundTo((threePa / fga) * 100, 1) : null;

  const ftr =
    fga != null && fga > 0 && fta != null ? roundTo((fta / fga) * 100, 1) : null;

  const gmSc =
    games > 0 &&
    pts != null &&
    fgm != null &&
    fga != null &&
    ftm != null &&
    fta != null &&
    oreb != null &&
    dreb != null &&
    stl != null &&
    ast != null &&
    blk != null &&
    pf != null &&
    tov != null
      ? roundTo(
          (pts +
            0.4 * fgm -
            0.7 * fga -
            0.4 * (fta - ftm) +
            0.7 * oreb +
            0.3 * dreb +
            stl +
            0.7 * ast +
            0.7 * blk -
            0.4 * pf -
            tov) /
            games,
          1
        )
      : null;

  const canPer40 = minTotal >= 5;
  const ptsPer40 = canPer40 && pts != null ? roundTo((pts / minTotal) * 40, 1) : null;
  const rebPer40 = canPer40 && reb != null ? roundTo((reb / minTotal) * 40, 1) : null;
  const astPer40 = canPer40 && ast != null ? roundTo((ast / minTotal) * 40, 1) : null;
  const defPer40 =
    canPer40 && (stl != null || blk != null)
      ? roundTo((((stl ?? 0) + (blk ?? 0)) / minTotal) * 40, 1)
      : null;

  return {
    ...st,
    orebPg,
    drebPg,
    efgPct,
    tsPct,
    usgPct,
    tovPct,
    astToRatio,
    threePar,
    ftr,
    gmSc,
    ptsPer40,
    rebPer40,
    astPer40,
    defPer40,
  };
}

export async function loadInitialDatasets(): Promise<{
  aubl: AublDataset;
  cubal: CubalDataset;
}> {
  const [aublRes, cubalRes] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}data/aubl-data.json`),
    fetch(`${import.meta.env.BASE_URL}data/cubal-data.json`),
  ]);
  if (!aublRes.ok) throw new Error('无法加载 AUBL 官方快照数据');
  if (!cubalRes.ok) throw new Error('无法加载 CUBAL 数据集');
  const aubl: AublDataset = await aublRes.json();
  const cubal: CubalDataset = await cubalRes.json();

  // Apply any locally cached live AUBL refresh
  try {
    const cachedRaw = localStorage.getItem(STORAGE_AUBL_LIVE_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw) as {
        seasonKey: string;
        syncedAt: string;
        playerStats: AublDataset['seasonData'][string]['playerStats'];
        teamStats: AublDataset['seasonData'][string]['teamStats'];
        standings: TeamStanding[];
      };
      if (cached?.seasonKey && aubl.seasonData[cached.seasonKey] && cached.syncedAt > aubl.syncedAt) {
        aubl.seasonData[cached.seasonKey] = {
          ...aubl.seasonData[cached.seasonKey],
          playerStats: cached.playerStats,
          teamStats: cached.teamStats,
          standings: cached.standings,
        };
        aubl.syncedAt = cached.syncedAt;
      }
    }
  } catch {
    // Ignore malformed local cache
  }

  return { aubl, cubal };
}

export function getCustomCubalRows(): CubalImportRow[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUBAL_IMPORT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomCubalRows(rows: CubalImportRow[]): void {
  localStorage.setItem(STORAGE_CUBAL_IMPORT_KEY, JSON.stringify(rows));
}

export function clearCustomCubalRows(): void {
  localStorage.removeItem(STORAGE_CUBAL_IMPORT_KEY);
}

export function buildAublView(
  aubl: AublDataset,
  seasonKey: string
): {
  teams: UnifiedTeam[];
  players: UnifiedPlayer[];
  standings: TeamStanding[];
} {
  const season = aubl.seasonData[seasonKey];
  if (!season) return { teams: [], players: [], standings: [] };

  const teamStatsMap = new Map<string, TeamSeasonStats>();
  for (const ts of season.teamStats) {
    teamStatsMap.set(ts.teamId, ts.stats);
  }

  const standingMap = new Map<string, TeamStanding>();
  for (const st of season.standings) {
    standingMap.set(st.teamId, st);
  }

  const rosterCountMap = new Map<string, number>();
  for (const row of season.playerStats) {
    rosterCountMap.set(row.teamId, (rosterCountMap.get(row.teamId) || 0) + 1);
  }

  const teamMap = new Map<string, AublDataset['teams'][number]>();
  for (const t of aubl.teams) teamMap.set(t.id, t);

  const teams: UnifiedTeam[] = season.teamIds
    .map((tid) => {
      const t = teamMap.get(tid);
      if (!t) return null;
      const st = standingMap.get(tid) || null;
      const tStats = teamStatsMap.get(tid) || null;
      const team: UnifiedTeam = {
        id: tid,
        league: 'aubl',
        nameZh: t.nameZh,
        nameNative: t.nameNative,
        nameEn: t.nameEn,
        shortCode: t.shortCode,
        groupLabel: t.region,
        flag: t.flag,
        primaryColor: t.primaryColor,
        secondaryColor: t.secondaryColor,
        logo: t.logo,
        cubalDual: t.cubalDual,
        aublTeamId: tid,
        rankBadge: st ? `${st.conference.replace(' Conference', '')} #${st.position}` : undefined,
        rankOrder: st?.position ?? 99,
        stats: tStats,
        standing: st,
        rosterCount: rosterCountMap.get(tid) || 0,
        avgAge: null,
      };
      return team;
    })
    .filter((x): x is UnifiedTeam => x !== null)
    .sort((a, b) => (a.standing?.position ?? 99) - (b.standing?.position ?? 99) || (b.stats?.ppg ?? 0) - (a.stats?.ppg ?? 0));

  const unifiedTeamLookup = new Map<string, UnifiedTeam>();
  for (const t of teams) unifiedTeamLookup.set(t.id, t);

  const teamTotalsMap = computeTeamTotalsMap(season.playerStats);

  const players: UnifiedPlayer[] = season.playerStats.map((row) => {
    const t = unifiedTeamLookup.get(row.teamId);
    const hasCjk = /[\u4e00-\u9fff]/.test(row.nameNative);
    const age = calcAgeNumber(row.dob);
    const cy = resolveClassYear(null, row.dob, seasonKey);
    return {
      id: `aubl:${seasonKey}:${row.playerId}`,
      aublPlayerId: row.playerId,
      league: 'aubl',
      teamId: row.teamId,
      teamNameZh: t?.nameZh || row.teamId,
      teamShortCode: t?.shortCode || '',
      teamColor: t?.primaryColor || '#334155',
      teamLogo: t?.logo || null,
      groupLabel: t?.groupLabel || '亚洲',
      flag: t?.flag,
      nameZh: hasCjk ? row.nameNative : row.nameNative || row.nameEn,
      nameNative: row.nameNative,
      nameEn: row.nameEn,
      headshot: row.headshot,
      jerseyNumber: row.jerseyNumber,
      position: row.position,
      heightCm: row.heightCm,
      weightKg: row.weightKg,
      dob: row.dob,
      age,
      classYear: cy.classYear,
      classYearEstimated: cy.classYearEstimated,
      classYearRank: cy.classYearRank,
      sourceTag: 'aubl-official',
      stats: enrichPlayerStats(row.stats, teamTotalsMap.get(row.teamId)),
      statsLabel: `${season.meta.label} 官方数据`,
      seasonKey,
    };
  });

  for (const t of teams) {
    t.avgAge = calcAvgAge(players.filter((p) => p.teamId === t.id));
  }

  return { teams, players, standings: season.standings };
}

function getLatestAublRowForPlayer(aubl: AublDataset, teamId: string, nameKey: string) {
  for (const s of aubl.seasons) {
    const sd = aubl.seasonData[s.key];
    if (!sd) continue;
    const hit = sd.playerStats.find(
      (p) =>
        p.teamId === teamId &&
        (p.nameNative.replace(/\s+/g, '') === nameKey.replace(/\s+/g, '') ||
          p.nameNative.includes(nameKey) ||
          nameKey.includes(p.nameNative))
    );
    if (hit) return { row: hit, seasonLabel: s.label, seasonKey: s.key };
  }
  return null;
}

function getLatestAublRosterForTeam(aubl: AublDataset, teamId: string) {
  const seen = new Map<string, { row: AublDataset['seasonData'][string]['playerStats'][number]; seasonLabel: string; seasonKey: string }>();
  for (const s of aubl.seasons) {
    const sd = aubl.seasonData[s.key];
    if (!sd) continue;
    for (const p of sd.playerStats) {
      if (p.teamId === teamId && !seen.has(p.playerId)) {
        seen.set(p.playerId, { row: p, seasonLabel: s.label, seasonKey: s.key });
      }
    }
  }
  return Array.from(seen.values());
}

export function buildCubalView(
  cubal: CubalDataset,
  aubl: AublDataset,
  customRows: CubalImportRow[]
): {
  teams: UnifiedTeam[];
  players: UnifiedPlayer[];
} {
  const aublTeamMap = new Map<string, AublDataset['teams'][number]>();
  for (const t of aubl.teams) aublTeamMap.set(t.id, t);

  const aublSeasonTotalsMap = new Map<string, Map<string, TeamTotals>>();
  for (const s of aubl.seasons) {
    const sd = aubl.seasonData[s.key];
    if (sd) aublSeasonTotalsMap.set(s.key, computeTeamTotalsMap(sd.playerStats));
  }

  const teamsMap = new Map<string, UnifiedTeam>();
  const players: UnifiedPlayer[] = [];
  const usedPlayerKeys = new Set<string>();

  for (const ct of cubal.teams) {
    const aublTeam = ct.aublTeamId ? aublTeamMap.get(ct.aublTeamId) : undefined;
    const team: UnifiedTeam = {
      id: ct.id,
      league: 'cubal',
      nameZh: ct.nameZh,
      nameNative: ct.nameZh,
      nameEn: ct.nameEn,
      shortCode: ct.shortCode,
      groupLabel: ct.division,
      city: ct.city,
      primaryColor: aublTeam?.primaryColor || ct.primaryColor,
      secondaryColor: aublTeam?.secondaryColor || ct.secondaryColor,
      logo: aublTeam?.logo || null,
      cubalDual: Boolean(ct.aublTeamId),
      aublTeamId: ct.aublTeamId,
      rankBadge: ct.rank28,
      rankOrder: ct.rankOrder,
      honors: ct.honors,
      summary: ct.summary,
      stats: null,
      standing: null,
      rosterCount: 0,
      avgAge: null,
    };
    teamsMap.set(ct.id, team);

    // 1) Curated CUBAL players (enhanced with AUBL official profile/stats if matched)
    for (const cp of ct.players) {
      const matchedAubl = ct.aublTeamId ? getLatestAublRowForPlayer(aubl, ct.aublTeamId, cp.name) : null;
      const mergedStats: PlayerSeasonStats | null = matchedAubl
        ? enrichPlayerStats(
            matchedAubl.row.stats,
            aublSeasonTotalsMap.get(matchedAubl.seasonKey)?.get(matchedAubl.row.teamId)
          )
        : cp.stats
          ? {
              games: cp.stats.games ?? null,
              ppg: cp.stats.ppg ?? null,
              rpg: cp.stats.rpg ?? null,
              apg: cp.stats.apg ?? null,
              spg: cp.stats.spg ?? null,
              bpg: cp.stats.bpg ?? null,
              fgPct: cp.stats.fgPct ?? null,
              threePct: cp.stats.threePct ?? null,
              ftPct: cp.stats.ftPct ?? null,
              note: cp.stats.note,
            }
          : null;

      const dedupKey = `${ct.id}::${cp.name.replace(/\s+/g, '')}`;
      usedPlayerKeys.add(dedupKey);
      if (matchedAubl) {
        usedPlayerKeys.add(`${ct.id}::${matchedAubl.row.nameNative.replace(/\s+/g, '')}`);
      }

      const resolvedDob = cp.dob || matchedAubl?.row.dob || null;
      const age = calcAgeNumber(resolvedDob);
      const cy = resolveClassYear(cp.classYear, resolvedDob, matchedAubl?.seasonKey);

      players.push({
        id: matchedAubl ? `cubal-linked:${ct.id}:${matchedAubl.row.playerId}` : `cubal:${ct.id}:${cp.name}`,
        aublPlayerId: matchedAubl?.row.playerId,
        league: 'cubal',
        teamId: ct.id,
        teamNameZh: ct.nameZh,
        teamShortCode: ct.shortCode,
        teamColor: team.primaryColor,
        teamLogo: team.logo,
        groupLabel: ct.division,
        nameZh: cp.name,
        nameNative: matchedAubl?.row.nameNative || cp.name,
        nameEn: matchedAubl?.row.nameEn || cp.name,
        headshot: matchedAubl?.row.headshot || null,
        jerseyNumber: cp.jerseyNumber || matchedAubl?.row.jerseyNumber || null,
        position: cp.position || matchedAubl?.row.position || null,
        heightCm: cp.heightCm || matchedAubl?.row.heightCm || null,
        weightKg: cp.weightKg || matchedAubl?.row.weightKg || null,
        dob: resolvedDob,
        age,
        classYear: cy.classYear,
        classYearEstimated: cy.classYearEstimated,
        classYearRank: cy.classYearRank,
        sourceTag: matchedAubl ? 'dual-linked' : 'cubal-report',
        roleTag: cp.roleTag || null,
        verifiedHighlight: cp.verifiedHighlight || null,
        stats: mergedStats,
        statsLabel: matchedAubl
          ? `AUBL 官方联动（${matchedAubl.seasonLabel}）`
          : cp.stats?.note || '公开战报整理',
        seasonKey: matchedAubl?.seasonKey,
      });
    }

    // 2) Additional real roster members from AUBL official API for dual-league teams
    if (ct.aublTeamId) {
      const roster = getLatestAublRosterForTeam(aubl, ct.aublTeamId);
      for (const { row, seasonLabel, seasonKey } of roster) {
        const key = `${ct.id}::${row.nameNative.replace(/\s+/g, '')}`;
        if (usedPlayerKeys.has(key)) continue;
        usedPlayerKeys.add(key);

        const age = calcAgeNumber(row.dob);
        const cy = resolveClassYear(null, row.dob, seasonKey);

        players.push({
          id: `cubal-linked:${ct.id}:${row.playerId}`,
          aublPlayerId: row.playerId,
          league: 'cubal',
          teamId: ct.id,
          teamNameZh: ct.nameZh,
          teamShortCode: ct.shortCode,
          teamColor: team.primaryColor,
          teamLogo: team.logo,
          groupLabel: ct.division,
          nameZh: row.nameNative,
          nameNative: row.nameNative,
          nameEn: row.nameEn,
          headshot: row.headshot,
          jerseyNumber: row.jerseyNumber,
          position: row.position,
          heightCm: row.heightCm,
          weightKg: row.weightKg,
          dob: row.dob,
          age,
          classYear: cy.classYear,
          classYearEstimated: cy.classYearEstimated,
          classYearRank: cy.classYearRank,
          sourceTag: 'dual-linked',
          roleTag: 'AUBL×CUBAL 双栖',
          verifiedHighlight: `来自 AUBL 官方档案联动（${seasonLabel} 实测数据）`,
          stats: enrichPlayerStats(row.stats, aublSeasonTotalsMap.get(seasonKey)?.get(row.teamId)),
          statsLabel: `AUBL 官方联动（${seasonLabel}）`,
          seasonKey,
        });
      }
    }
  }

  // 3) Merge user-imported custom CUBAL rows from localStorage
  for (const row of customRows) {
    if (!row.teamName || !row.name) continue;
    let team = Array.from(teamsMap.values()).find((t) => t.nameZh === row.teamName);
    if (!team) {
      const newId = `cubal-custom-${row.teamName}`;
      team = {
        id: newId,
        league: 'cubal',
        nameZh: row.teamName,
        nameNative: row.teamName,
        nameEn: row.teamName,
        shortCode: row.teamName.slice(0, 4),
        groupLabel: row.division || '用户导入',
        primaryColor: '#4f46e5',
        secondaryColor: '#818cf8',
        logo: null,
        cubalDual: false,
        rankBadge: '自定义导入',
        rankOrder: 50,
        honors: [],
        summary: '用户自定义导入球队数据',
        stats: null,
        standing: null,
        rosterCount: 0,
        avgAge: null,
      };
      teamsMap.set(newId, team);
    }

    const importDob = row.dob || null;
    const importAge = row.age != null ? row.age : calcAgeNumber(importDob);
    const cy = resolveClassYear(row.classYear, importDob);

    players.push({
      id: `cubal-import:${team.id}:${row.name}:${players.length}`,
      league: 'cubal',
      teamId: team.id,
      teamNameZh: team.nameZh,
      teamShortCode: team.shortCode,
      teamColor: team.primaryColor,
      teamLogo: team.logo,
      groupLabel: team.groupLabel,
      nameZh: row.name,
      nameNative: row.name,
      nameEn: row.name,
      headshot: null,
      jerseyNumber: row.jerseyNumber || null,
      position: row.position || null,
      heightCm: row.heightCm ?? null,
      weightKg: row.weightKg ?? null,
      dob: importDob,
      age: importAge,
      classYear: cy.classYear,
      classYearEstimated: cy.classYearEstimated,
      classYearRank: cy.classYearRank,
      sourceTag: 'user-imported',
      roleTag: row.roleTag || '用户导入',
      verifiedHighlight: row.verifiedHighlight || '来自用户在数据中心导入的本地表格/JSON',
      stats:
        row.ppg != null || row.rpg != null || row.apg != null
          ? {
              games: row.games ?? null,
              ppg: row.ppg ?? null,
              rpg: row.rpg ?? null,
              apg: row.apg ?? null,
              spg: row.spg ?? null,
              bpg: row.bpg ?? null,
              fgPct: row.fgPct ?? null,
              threePct: row.threePct ?? null,
              ftPct: row.ftPct ?? null,
              note: '用户导入数据',
            }
          : null,
      statsLabel: '用户导入数据',
    });
  }

  // Update roster counts & average ages
  for (const t of teamsMap.values()) {
    const teamPlayers = players.filter((p) => p.teamId === t.id);
    t.rosterCount = teamPlayers.length;
    t.avgAge = calcAvgAge(teamPlayers);
  }

  const teams = Array.from(teamsMap.values()).sort((a, b) => (a.rankOrder ?? 99) - (b.rankOrder ?? 99));
  return { teams, players };
}

export function getPlayerAllAublSeasons(
  aubl: AublDataset,
  aublPlayerId: string
): { seasonKey: string; label: string; teamNameZh: string; stats: PlayerSeasonStats }[] {
  const teamMap = new Map<string, string>();
  for (const t of aubl.teams) teamMap.set(t.id, t.nameZh);
  const res: { seasonKey: string; label: string; teamNameZh: string; stats: PlayerSeasonStats }[] = [];
  for (const s of aubl.seasons) {
    const sd = aubl.seasonData[s.key];
    const row = sd?.playerStats.find((p) => p.playerId === aublPlayerId);
    if (row && sd) {
      const totalsMap = computeTeamTotalsMap(sd.playerStats);
      res.push({
        seasonKey: s.key,
        label: s.label,
        teamNameZh: teamMap.get(row.teamId) || '',
        stats: enrichPlayerStats(row.stats, totalsMap.get(row.teamId)),
      });
    }
  }
  return res;
}

export async function fetchPlayerMatchLogs(playerId: string): Promise<MatchBoxScore[]> {
  if (matchLogCache.has(playerId)) return matchLogCache.get(playerId)!;

  // 1) Prefer bundled/cached static match log snapshot (works on GitHub Pages & offline PWA)
  const staticMap = await loadStaticMatchLogs();
  if (staticMap && staticMap[playerId]) {
    matchLogCache.set(playerId, staticMap[playerId]);
    return staticMap[playerId];
  }

  // 2) Only fall back to local Vite proxy when running on localhost
  const isLocal =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  if (!isLocal) {
    return [];
  }

  const res = await fetch(`/api/aubl/players/${encodeURIComponent(playerId)}/stats/?type=matches`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const raw = await res.json();
  const list = Array.isArray(raw) ? raw : raw?.data || [];

  const logs: MatchBoxScore[] = list
    .map((item: any) => {
      const m = item.match || {};
      const dateStr = item.fixtureDate || m.fixtureDate || m.startTimeUTC || null;
      const oppName =
        item.opponent?.nameFullLatin ||
        item.opponent?.nameFullLocal ||
        m.opponent?.name ||
        item.matchName ||
        '对手';
      const oppCode = item.opponent?.codeLocal || '';
      const dur = parseIsoDuration(item.minutes);
      const fgm = Number(item.fieldGoalsMade ?? 0);
      const fga = Number(item.fieldGoalsAttempted ?? 0);
      const tpm = Number(item.pointsThreeMade ?? 0);
      const tpa = Number(item.pointsThreeAttempted ?? 0);
      const ftm = Number(item.freeThrowsMade ?? 0);
      const fta = Number(item.freeThrowsAttempted ?? 0);
      const isWin = item.wins === 1 || item.win === true || item.result === 'W';
      const isLoss = item.losses === 1 || item.loss === true || item.result === 'L';
      let result: 'W' | 'L' | '' = isWin ? 'W' : isLoss ? 'L' : '';
      let scoreText = m.homeScore != null && m.awayScore != null ? `${m.homeScore}-${m.awayScore}` : '—';

      if (Array.isArray(item.results) && item.results.length === 2) {
        const oppId = item.opponent?.teamId;
        const ownRow = item.results.find((r: any) => r.entityId && r.entityId !== oppId);
        const oppRow = item.results.find((r: any) => r.entityId === oppId);
        if (ownRow && oppRow && ownRow.score != null && oppRow.score != null) {
          scoreText = `${ownRow.score}-${oppRow.score}`;
          const os = Number(ownRow.score);
          const xs = Number(oppRow.score);
          if (Number.isFinite(os) && Number.isFinite(xs)) {
            result = os > xs ? 'W' : os < xs ? 'L' : '';
          }
        }
      }

      return {
        fixtureId: String(item.fixtureId || m.fixtureId || dateStr || Math.random()),
        fixtureDate: dateStr,
        opponentName: oppName,
        opponentCode: oppCode,
        result,
        scoreText,
        minutesText: dur.formatted,
        points: Number(item.points ?? 0),
        rebounds: Number(item.rebounds ?? 0),
        assists: Number(item.assists ?? 0),
        steals: Number(item.steals ?? 0),
        blocks: Number(item.blocks ?? 0),
        turnovers: Number(item.turnovers ?? 0),
        fgText: `${fgm}/${fga}`,
        threeText: `${tpm}/${tpa}`,
        ftText: `${ftm}/${fta}`,
        plusMinus: item.plusMinus != null ? Number(item.plusMinus) : null,
        efficiency: item.efficiency != null ? Number(item.efficiency) : null,
      };
    })
    .sort((a: MatchBoxScore, b: MatchBoxScore) => {
      const ta = a.fixtureDate ? new Date(a.fixtureDate).getTime() : 0;
      const tb = b.fixtureDate ? new Date(b.fixtureDate).getTime() : 0;
      return tb - ta;
    });

  matchLogCache.set(playerId, logs);
  return logs;
}

export async function refreshLiveAublSeason(
  aubl: AublDataset,
  seasonKey: string
): Promise<AublDataset> {
  const seasonMeta = aubl.seasons.find((s) => s.key === seasonKey);
  if (!seasonMeta) throw new Error('未知赛季');

  const [pRes, tRes, sRes] = await Promise.all([
    fetch(`/api/aubl/players/stats/?seasonId=${seasonMeta.id}`),
    fetch(`/api/aubl/teams/stats/?seasonId=${seasonMeta.id}`),
    fetch(`/api/aubl/standings?seasonId=${seasonMeta.id}`),
  ]);

  if (!pRes.ok || !tRes.ok) {
    throw new Error('实时代理接口不可用（当前可能处于离线或纯静态托管环境）');
  }

  const [pRaw, tRaw, sRaw] = await Promise.all([
    pRes.json(),
    tRes.json(),
    sRes.ok ? sRes.json() : Promise.resolve([]),
  ]);

  const toN = (v: any, d = 2): number | null => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? Number(n.toFixed(d)) : null;
  };

  const playerStats: AublDataset['seasonData'][string]['playerStats'] = pRaw
    .filter((row: any) => row?.player?.playerId && row?.team?.teamId)
    .map((row: any) => {
      const pid = row.player.playerId;
      const profile = aubl.profiles[pid];
      const st = row.statistics || {};
      const dur = parseIsoDuration(st.minutesPerGame);
      const tDur = parseIsoDuration(st.minutes);
      const games = toN(st.games, 0) ?? 0;
      const eff = toN(st.efficiency, 0);
      return {
        playerId: pid,
        teamId: row.team.teamId,
        nameNative: profile?.nameNative || row.player.nameFullLatin || row.player.nameFullLocal || 'Unknown',
        nameEn: profile?.nameEn || row.player.nameFullLocal || 'Unknown',
        headshot: row.player.headshot || profile?.headshot || null,
        jerseyNumber: row.player.jerseyNumber != null ? String(row.player.jerseyNumber) : profile?.jerseyNumber || null,
        position: row.player.position || profile?.position || null,
        heightCm: profile?.heightCm ?? null,
        weightKg: profile?.weightKg ?? null,
        dob: profile?.dob ?? null,
        stats: {
          games,
          gamesStarted: toN(st.gamesStarted, 0) ?? 0,
          mpg: dur.minutes,
          mpgText: dur.formatted,
          minutesTotal: tDur.minutes,
          minutesTotalText: tDur.formatted,
          points: toN(st.points, 0) ?? 0,
          ppg: toN(st.pointsPerGame, 1) ?? 0,
          rebounds: toN(st.rebounds, 0) ?? 0,
          rpg: toN(st.reboundsPerGame, 1) ?? 0,
          oreb: toN(st.reboundsOffensive, 0) ?? 0,
          dreb: toN(st.reboundsDefensive, 0) ?? 0,
          assists: toN(st.assists, 0) ?? 0,
          apg: toN(st.assistsPerGame, 1) ?? 0,
          steals: toN(st.steals, 0) ?? 0,
          spg: toN(st.stealsPerGame, 1) ?? 0,
          blocks: toN(st.blocks, 0) ?? 0,
          bpg: toN(st.blocksPerGame, 1) ?? 0,
          turnovers: toN(st.turnovers, 0) ?? 0,
          tpg: toN(st.turnoversPerGame, 1) ?? 0,
          fouls: toN(st.foulsPersonal, 0) ?? 0,
          fpg: toN(st.foulsPersonalPerGame, 1) ?? 0,
          fgm: toN(st.fieldGoalsMade, 0) ?? 0,
          fga: toN(st.fieldGoalsAttempted, 0) ?? 0,
          fgPct: toN(st.fieldGoalsPercentage, 1),
          efgPct: toN(st.fieldGoalsEffectivePercentage, 1),
          twoPm: toN(st.pointsTwoMade, 0) ?? 0,
          twoPa: toN(st.pointsTwoAttempted, 0) ?? 0,
          twoPct: toN(st.pointsTwoPercentage, 1),
          threePm: toN(st.pointsThreeMade, 0) ?? 0,
          threePa: toN(st.pointsThreeAttempted, 0) ?? 0,
          threePct: toN(st.pointsThreePercentage, 1),
          ftm: toN(st.freeThrowsMade, 0) ?? 0,
          fta: toN(st.freeThrowsAttempted, 0) ?? 0,
          ftPct: toN(st.freeThrowsPercentage, 1),
          eff,
          effPerGame: games > 0 && eff != null ? toN(eff / games, 1) : toN(st.pir, 1),
          pir: toN(st.pir, 1),
          plusMinus: toN(st.plusMinus, 0),
          doubleDouble: toN(st.doubleDouble, 0) ?? 0,
          dunks: toN(st.dunks, 0) ?? 0,
          astToRatio: toN(st.assistsTurnoverRatio, 2),
          maxPoints: toN(st.maxPoints, 0),
          maxRebounds: toN(st.maxRebounds, 0),
          maxAssists: toN(st.maxAssists, 0),
          maxSteals: toN(st.maxSteals, 0),
          wins: toN(st.wins, 0) ?? 0,
          losses: toN(st.losses, 0) ?? 0,
        },
      };
    })
    .sort((a: any, b: any) => (b.stats.ppg ?? 0) - (a.stats.ppg ?? 0));

  const teamStats = tRaw
    .filter((row: any) => row?.team?.teamId)
    .map((row: any) => {
      const st = row.statistics || {};
      return {
        teamId: row.team.teamId,
        stats: {
          games: toN(st.games, 0) ?? 0,
          wins: toN(st.wins, 0) ?? 0,
          losses: toN(st.losses, 0) ?? 0,
          ppg: toN(st.pointsPerGame, 1) ?? 0,
          oppPpg: toN(st.pointsAgainstPerGame, 1) ?? 0,
          rpg: toN(st.reboundsPerGame, 1) ?? 0,
          apg: toN(st.assistsPerGame, 1) ?? 0,
          spg: toN(st.stealsPerGame, 1) ?? 0,
          bpg: toN(st.blocksPerGame, 1) ?? 0,
          tpg: toN(st.turnoversPerGame, 1) ?? 0,
          fgPct: toN(st.fieldGoalsPercentage, 1),
          efgPct: toN(st.fieldGoalsEffectivePercentage, 1),
          threePct: toN(st.pointsThreePercentage, 1),
          ftPct: toN(st.freeThrowsPercentage, 1),
          pointsInThePaint: toN(st.pointsInThePaint, 0),
          pointsFastBreak: toN(st.pointsFastBreak, 0),
          biggestLead: toN(st.biggestLead, 0),
          efficiency: toN(st.efficiency, 0),
        },
      };
    });

  const standings: TeamStanding[] = Array.isArray(sRaw)
    ? sRaw
        .map((row: any) => {
          const st = row.stats || {};
          return {
            id: row.id || `${seasonKey}-${row.team?.id}`,
            position: toN(row.position, 0) ?? 0,
            teamId: row.team?.id || row.team?.teamId,
            conference: row.conference?.name || row.stage?.name || 'Regular',
            pool: row.pool?.name || '',
            gamesPlayed: toN(st.gamePlayed, 0) ?? 0,
            wins: toN(st.wins, 0) ?? 0,
            losses: toN(st.losses, 0) ?? 0,
            winPct: toN((st.winPercentage ?? 0) * 100, 1) ?? 0,
            pointsFor: toN(st.pointsFor, 0) ?? 0,
            pointsAgainst: toN(st.pointsAgainst, 0) ?? 0,
            pointDiff: toN(st.pointDifference, 0) ?? 0,
            homeRecord: `${st.winsHome ?? 0}-${st.lossesHome ?? 0}`,
            awayRecord: `${st.winsAway ?? 0}-${st.lossesAway ?? 0}`,
            lastFive: Array.isArray(row.lastFiveMatches)
              ? row.lastFiveMatches.slice(0, 5).map((m: any) => ({
                  result: m.result || '',
                  scoreFor: m.scoreFor != null ? Number(m.scoreFor) : null,
                  scoreAgainst: m.scoreAgainst != null ? Number(m.scoreAgainst) : null,
                  date: m.startTimeUTC || null,
                  opponentName: m.opponent?.name || '',
                  opponentId: m.opponent?.id || null,
                }))
              : [],
          };
        })
        .sort((a, b) => a.conference.localeCompare(b.conference) || a.pool.localeCompare(b.pool) || a.position - b.position)
    : aubl.seasonData[seasonKey].standings;

  const syncedAt = new Date().toISOString();
  const nextAubl: AublDataset = {
    ...aubl,
    syncedAt,
    seasonData: {
      ...aubl.seasonData,
      [seasonKey]: {
        ...aubl.seasonData[seasonKey],
        playerStats,
        teamStats,
        standings,
      },
    },
  };

  try {
    localStorage.setItem(
      STORAGE_AUBL_LIVE_CACHE_KEY,
      JSON.stringify({ seasonKey, syncedAt, playerStats, teamStats, standings })
    );
  } catch {
    // Ignore storage quota issues
  }

  return nextAubl;
}

export function computeRadarAxes(
  player: UnifiedPlayer,
  pool: UnifiedPlayer[]
): { label: string; value: number; rawLabel: string }[] {
  const st = player.stats;
  if (!st) {
    return [
      { label: '得分', value: 0, rawLabel: '—' },
      { label: '篮板', value: 0, rawLabel: '—' },
      { label: '组织', value: 0, rawLabel: '—' },
      { label: '防守', value: 0, rawLabel: '—' },
      { label: '命中率', value: 0, rawLabel: '—' },
      { label: '效率', value: 0, rawLabel: '—' },
    ];
  }

  const maxOf = (fn: (p: UnifiedPlayer) => number) => {
    const vals = pool.map(fn).filter((v) => Number.isFinite(v) && v > 0);
    return vals.length ? Math.max(...vals) : 1;
  };

  const maxPpg = Math.max(15, maxOf((p) => p.stats?.ppg ?? 0));
  const maxRpg = Math.max(8, maxOf((p) => p.stats?.rpg ?? 0));
  const maxApg = Math.max(5, maxOf((p) => p.stats?.apg ?? 0));
  const maxDef = Math.max(2.5, maxOf((p) => (p.stats?.spg ?? 0) + (p.stats?.bpg ?? 0)));
  const maxEff = Math.max(15, maxOf((p) => p.stats?.effPerGame ?? p.stats?.ppg ?? 0));

  const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const defVal = (st.spg ?? 0) + (st.bpg ?? 0);
  const fgVal = st.efgPct ?? st.fgPct ?? 0;
  const effVal = st.effPerGame ?? (st.ppg ?? 0) + (st.rpg ?? 0) * 0.8 + (st.apg ?? 0) * 0.9;

  return [
    { label: '得分', value: clamp100(((st.ppg ?? 0) / maxPpg) * 100), rawLabel: fmtStat(st.ppg) },
    { label: '篮板', value: clamp100(((st.rpg ?? 0) / maxRpg) * 100), rawLabel: fmtStat(st.rpg) },
    { label: '组织', value: clamp100(((st.apg ?? 0) / maxApg) * 100), rawLabel: fmtStat(st.apg) },
    { label: '防守', value: clamp100((defVal / maxDef) * 100), rawLabel: defVal > 0 ? defVal.toFixed(1) : '—' },
    { label: '命中率', value: clamp100(fgVal > 0 ? ((fgVal - 20) / 55) * 100 : 0), rawLabel: fmtPct(fgVal || null) },
    { label: '效率', value: clamp100((effVal / maxEff) * 100), rawLabel: fmtStat(st.effPerGame ?? null) },
  ];
}

export function parseCsvOrJsonImport(text: string, filename: string): CubalImportRow[] {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('文件内容为空');

  if (filename.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : parsed.players || parsed.rows || [];
    if (!Array.isArray(arr)) throw new Error('JSON 必须是数组或包含 players 字段');
    return arr
      .filter((r: any) => r && (r.teamName || r.team) && (r.name || r.playerName))
      .map((r: any) => ({
        teamName: String(r.teamName || r.team).trim(),
        division: r.division ? String(r.division).trim() : '自定义导入',
        name: String(r.name || r.playerName).trim(),
        position: r.position ? String(r.position).trim() : undefined,
        jerseyNumber: r.jerseyNumber != null ? String(r.jerseyNumber).trim() : undefined,
        heightCm: r.heightCm != null && r.heightCm !== '' ? Number(r.heightCm) : null,
        weightKg: r.weightKg != null && r.weightKg !== '' ? Number(r.weightKg) : null,
        dob: r.dob ? String(r.dob).trim() : undefined,
        age: r.age != null && r.age !== '' ? Number(r.age) : null,
        classYear: r.classYear ? String(r.classYear).trim() : undefined,
        games: r.games != null && r.games !== '' ? Number(r.games) : null,
        ppg: r.ppg != null && r.ppg !== '' ? Number(r.ppg) : null,
        rpg: r.rpg != null && r.rpg !== '' ? Number(r.rpg) : null,
        apg: r.apg != null && r.apg !== '' ? Number(r.apg) : null,
        spg: r.spg != null && r.spg !== '' ? Number(r.spg) : null,
        bpg: r.bpg != null && r.bpg !== '' ? Number(r.bpg) : null,
        fgPct: r.fgPct != null && r.fgPct !== '' ? Number(r.fgPct) : null,
        threePct: r.threePct != null && r.threePct !== '' ? Number(r.threePct) : null,
        ftPct: r.ftPct != null && r.ftPct !== '' ? Number(r.ftPct) : null,
        roleTag: r.roleTag ? String(r.roleTag).trim() : undefined,
        verifiedHighlight: r.verifiedHighlight ? String(r.verifiedHighlight).trim() : undefined,
      }));
  }

  // Parse CSV
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) throw new Error('CSV 至少需要表头和一行数据');
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const toOptNum = (val?: string) => {
    if (!val || val.trim() === '') return null;
    const n = Number(val.trim());
    return Number.isFinite(n) ? n : null;
  };

  const rows: CubalImportRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = cols[idx] ?? '';
    });
    const teamName = rec.teamName || rec['球队'] || rec.team || '';
    const name = rec.name || rec['姓名'] || rec.playerName || '';
    if (!teamName || !name) continue;
    rows.push({
      teamName,
      division: rec.division || rec['分区'] || '自定义导入',
      name,
      position: rec.position || rec['位置'] || undefined,
      jerseyNumber: rec.jerseyNumber || rec['球衣号'] || undefined,
      heightCm: toOptNum(rec.heightCm || rec['身高cm']),
      weightKg: toOptNum(rec.weightKg || rec['体重kg']),
      dob: rec.dob || rec['出生日期'] || undefined,
      age: toOptNum(rec.age || rec['年龄']),
      classYear: rec.classYear || rec['年级'] || undefined,
      games: toOptNum(rec.games || rec['场次']),
      ppg: toOptNum(rec.ppg || rec['场均得分']),
      rpg: toOptNum(rec.rpg || rec['场均篮板']),
      apg: toOptNum(rec.apg || rec['场均助攻']),
      spg: toOptNum(rec.spg || rec['场均抢断']),
      bpg: toOptNum(rec.bpg || rec['场均盖帽']),
      fgPct: toOptNum(rec.fgPct || rec['投篮命中率']),
      threePct: toOptNum(rec.threePct || rec['三分命中率']),
      ftPct: toOptNum(rec.ftPct || rec['罚球命中率']),
      roleTag: rec.roleTag || rec['标签'] || undefined,
      verifiedHighlight: rec.verifiedHighlight || rec['备注高光'] || undefined,
    });
  }
  return rows;
}

export const CUBAL_IMPORT_TEMPLATE_JSON = JSON.stringify(
  [
    {
      teamName: '湖南工业大学',
      division: '西南赛区',
      name: '示例球员',
      position: 'PG',
      jerseyNumber: '7',
      heightCm: 186,
      weightKg: 80,
      dob: '2005-04-12',
      age: 21,
      classYear: '大二',
      games: 10,
      ppg: 15.4,
      rpg: 4.2,
      apg: 5.8,
      spg: 1.9,
      bpg: 0.3,
      fgPct: 47.5,
      threePct: 38.2,
      ftPct: 84.0,
      roleTag: '核心控卫',
      verifiedHighlight: '请替换为从官方小程序/个人整理获得的真实数据',
    },
  ],
  null,
  2
);

export const CUBAL_IMPORT_TEMPLATE_CSV = [
  'teamName,division,name,position,jerseyNumber,heightCm,weightKg,dob,age,classYear,games,ppg,rpg,apg,spg,bpg,fgPct,threePct,ftPct,roleTag,verifiedHighlight',
  '湖南工业大学,西南赛区,示例球员,PG,7,186,80,2005-04-12,21,大二,10,15.4,4.2,5.8,1.9,0.3,47.5,38.2,84.0,核心控卫,请替换为真实数据',
].join('\n');
