export type LeagueId = 'aubl' | 'cubal';
export type NavTab = 'overview' | 'teams' | 'players' | 'compare' | 'scouting' | 'datacenter';
export type StatsViewMode = 'basic' | 'full' | 'advanced';
export type AublSeasonKey = '2026-27' | '2026' | '2025';
export type DataSourceTag = 'aubl-official' | 'cubal-box' | 'cubal-roster' | 'shared' | 'user-imported';

export interface SeasonMeta {
  key: string;
  label: string;
  id: string;
  status: 'ongoing' | 'completed';
}

export interface PlayerSeasonStats {
  games: number | null;
  gamesStarted?: number | null;
  mpg?: number | null;
  mpgText?: string | null;
  minutesTotal?: number | null;
  minutesTotalText?: string | null;
  points?: number | null;
  ppg: number | null;
  rebounds?: number | null;
  rpg: number | null;
  oreb?: number | null;
  orebPg?: number | null;
  dreb?: number | null;
  drebPg?: number | null;
  assists?: number | null;
  apg: number | null;
  steals?: number | null;
  spg: number | null;
  blocks?: number | null;
  bpg: number | null;
  turnovers?: number | null;
  tpg?: number | null;
  fouls?: number | null;
  fpg?: number | null;
  fgm?: number | null;
  fga?: number | null;
  fgPct: number | null;
  efgPct?: number | null;
  tsPct?: number | null;
  usgPct?: number | null;
  tovPct?: number | null;
  threePar?: number | null;
  ftr?: number | null;
  gmSc?: number | null;
  ptsPer40?: number | null;
  rebPer40?: number | null;
  astPer40?: number | null;
  defPer40?: number | null;
  twoPm?: number | null;
  twoPa?: number | null;
  twoPct?: number | null;
  threePm?: number | null;
  threePa?: number | null;
  threePct: number | null;
  ftm?: number | null;
  fta?: number | null;
  ftPct: number | null;
  eff?: number | null;
  effPerGame?: number | null;
  pir?: number | null;
  plusMinus?: number | null;
  doubleDouble?: number | null;
  dunks?: number | null;
  astToRatio?: number | null;
  maxPoints?: number | null;
  maxRebounds?: number | null;
  maxAssists?: number | null;
  maxSteals?: number | null;
  wins?: number | null;
  losses?: number | null;
  note?: string;
}

export interface TeamSeasonStats {
  games: number;
  wins: number;
  losses: number;
  ppg: number;
  oppPpg: number;
  rpg: number;
  apg: number;
  spg: number;
  bpg: number;
  tpg: number;
  fgPct: number | null;
  efgPct: number | null;
  threePct: number | null;
  ftPct: number | null;
  pointsInThePaint: number | null;
  pointsFastBreak: number | null;
  biggestLead: number | null;
  efficiency: number | null;
}

export interface StandingMatch {
  result: string;
  scoreFor: number | null;
  scoreAgainst: number | null;
  date: string | null;
  opponentName: string;
  opponentId: string | null;
}

export interface TeamStanding {
  id: string;
  position: number;
  teamId: string;
  conference: string;
  pool: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  winPct: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDiff: number;
  homeRecord: string;
  awayRecord: string;
  lastFive: StandingMatch[];
}

export interface AublRawTeam {
  id: string;
  nameZh: string;
  nameNative: string;
  nameEn: string;
  shortCode: string;
  region: string;
  regionCode: string;
  flag: string;
  cubalDual: boolean;
  primaryColor: string;
  secondaryColor: string;
  logo: string | null;
}

export interface AublRawPlayerRow {
  playerId: string;
  teamId: string;
  nameNative: string;
  nameEn: string;
  headshot: string | null;
  jerseyNumber: string | null;
  position: string | null;
  heightCm: number | null;
  weightKg: number | null;
  dob: string | null;
  stats: PlayerSeasonStats;
}

export interface AublDataset {
  matchLogsBySeason?: Record<string, Record<string, MatchBoxScore[]>>;
  source: string;
  apiBase: string;
  syncedAt: string;
  seasons: SeasonMeta[];
  teams: AublRawTeam[];
  profiles: Record<
    string,
    {
      id: string;
      nameNative: string;
      nameEn: string;
      nameAbbreviated: string | null;
      headshot: string | null;
      jerseyNumber: string | null;
      position: string | null;
      heightCm: number | null;
      weightKg: number | null;
      dob: string | null;
      status: string | null;
      instagram: string | null;
    }
  >;
  seasonData: Record<
    string,
    {
      meta: SeasonMeta;
      teamIds: string[];
      teamStats: { teamId: string; stats: TeamSeasonStats }[];
      playerStats: AublRawPlayerRow[];
      standings: TeamStanding[];
    }
  >;
}

export interface CubalFixture {
  fixtureId: string;
  fixtureDate: string;
  opponentName: string;
  result: 'W' | 'L';
  scoreText: string;
  timeUncertain: boolean;
}

export interface CubalRawPlayer {
  name: string;
  position?: string | null;
  jerseyNumber?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  dob?: string | null;
  classYear?: string | null;
  roleTag?: string | null;
  verifiedHighlight?: string | null;
  stats: PlayerSeasonStats | null;
  matchLogs?: MatchBoxScore[];
}

export interface CubalRawTeam {
  id: string;
  nameZh: string;
  nameEn?: string;
  shortCode: string;
  division: string;
  city?: string;
  primaryColor: string;
  secondaryColor: string;
  rank28: string;
  rankOrder: number;
  honors?: string[];
  aublTeamId?: string | null;
  summary?: string;
  rosterPage: number;
  stats?: TeamSeasonStats;
  possessions?: { minutesTotal: number; fga: number; fta: number; turnovers: number };
  fixtures: CubalFixture[];
  players: CubalRawPlayer[];
}

export interface CubalBracketGroup {
  division: string;
  teams: { name: string; rankTag: string; tier: 'champion' | 'finalist' | 'top4' | 'top8' | 'top32' }[];
}

export interface CubalDataset {
  season: string;
  updatedAt: string;
  source: string;
  dataDisclaimer: string;
  matchCount: number;
  brackets32: CubalBracketGroup[];
  teams: CubalRawTeam[];
}

export interface UnifiedTeam {
  id: string;
  league: LeagueId;
  nameZh: string;
  nameNative: string;
  nameEn: string;
  shortCode: string;
  groupLabel: string; // region for AUBL, division for CUBAL
  flag?: string;
  city?: string;
  primaryColor: string;
  secondaryColor: string;
  logo: string | null;
  cubalDual: boolean;
  aublTeamId?: string | null;
  rankBadge?: string;
  rankOrder?: number;
  honors?: string[];
  summary?: string;
  stats: TeamSeasonStats | null;
  standing: TeamStanding | null;
  fixtures?: CubalFixture[];
  rosterPage?: number;
  rosterCount: number;
  avgAge: number | null;
  knownAges?: number;
}

export interface UnifiedPlayer {
  id: string;
  aublPlayerId?: string;
  league: LeagueId;
  teamId: string;
  teamNameZh: string;
  teamShortCode: string;
  teamColor: string;
  teamLogo: string | null;
  groupLabel: string;
  flag?: string;
  nameZh: string;
  nameNative: string;
  nameEn: string;
  headshot: string | null;
  jerseyNumber: string | null;
  position: string | null;
  heightCm: number | null;
  weightKg: number | null;
  dob: string | null;
  age: number | null;
  classYear: string | null;
  classYearEstimated: boolean;
  classYearRank: number | null;
  sourceTag: DataSourceTag;
  roleTag?: string | null;
  verifiedHighlight?: string | null;
  stats: PlayerSeasonStats | null;
  statsLabel?: string;
  matchLogs?: MatchBoxScore[];
  seasonKey?: string;
}

export interface MatchBoxScore {
  timeUncertain?: boolean;
  starter?: boolean;
  oreb?: number;
  dreb?: number;
  fouls?: number;
  fixtureId: string;
  fixtureDate: string | null;
  opponentName: string;
  opponentCode: string;
  result: 'W' | 'L' | '';
  scoreText: string;
  minutesText: string;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  fgText: string;
  threeText: string;
  ftText: string;
  plusMinus: number | null;
  efficiency: number | null;
}

export interface CubalImportRow {
  teamName: string;
  division?: string;
  name: string;
  position?: string;
  jerseyNumber?: string;
  heightCm?: number | null;
  weightKg?: number | null;
  dob?: string;
  age?: number | null;
  classYear?: string;
  games?: number | null;
  ppg?: number | null;
  rpg?: number | null;
  apg?: number | null;
  spg?: number | null;
  bpg?: number | null;
  fgPct?: number | null;
  threePct?: number | null;
  ftPct?: number | null;
  roleTag?: string;
  verifiedHighlight?: string;
}
