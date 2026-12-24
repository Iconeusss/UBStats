import fs from 'node:fs';
import { scopeLogs } from './scope-aubl.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outputDir = process.env.UBSTATS_OUTPUT || path.join(rootDir, 'frontend', 'public', 'data');
fs.mkdirSync(outputDir, { recursive: true });
const outPath = path.join(outputDir, 'aubl-data.json');
const matchesOutPath = path.join(outputDir, 'aubl-matches.json');

const API_BASE = 'https://api.aubl.com/api/v1';

const SEASONS = [
  { key: '2026-27', label: '2026–27 赛季', id: 'a8afef92-cc42-11f1-9e3d-c5ff2d1d3b2e', status: 'ongoing' },
  { key: '2026', label: '2026 赛季', id: '24e55929-8003-11f1-b3d2-d518432a8fff', status: 'completed' },
  { key: '2025', label: '2025 赛季', id: 'f06c7986-80f7-11f1-9be0-c1dba61d8502', status: 'completed' },
];

// Explicit Chinese university names, codes, and regions (overrides upstream name reversals & dirty nationalities)
const TEAM_META = {
  '46389215-80f6-11f1-a5f6-db059f83807f': { nameZh: '清华大学', code: 'THU', region: '中国内地', regionCode: 'CN', flag: '🇨🇳', cubalDual: true, color: '#6b21a8' },
  '462e8827-80f6-11f1-9bc3-db059f83807f': { nameZh: '北京大学', code: 'PKU', region: '中国内地', regionCode: 'CN', flag: '🇨🇳', cubalDual: true, color: '#991b1b' },
  '45ec6300-80f6-11f1-a1b0-db059f83807f': { nameZh: '上海交通大学', code: 'SJTU', region: '中国内地', regionCode: 'CN', flag: '🇨🇳', cubalDual: true, color: '#b91c1c' },
  '461e5cf2-80f6-11f1-8232-db059f83807f': { nameZh: '太原理工大学', code: 'TYUT', region: '中国内地', regionCode: 'CN', flag: '🇨🇳', cubalDual: true, color: '#1d4ed8' },
  '4613dab7-80f6-11f1-adf9-db059f83807f': { nameZh: '浙江大学', code: 'ZJU', region: '中国内地', regionCode: 'CN', flag: '🇨🇳', cubalDual: true, color: '#1e40af' },
  '466ffaf8-80f6-11f1-98ef-db059f83807f': { nameZh: '国立政治大学', code: 'NCCU', region: '中国台湾', regionCode: 'TW', flag: '🇹🇼', color: '#0369a1' },
  '464189c0-80f6-11f1-a6ed-db059f83807f': { nameZh: '香港大学', code: 'HKU', region: '中国香港', regionCode: 'HK', flag: '🇭🇰', color: '#0f766e' },
  '82276d4c-8021-11f1-a8e3-59aa3dd474a0': { nameZh: '香港中文大学', code: 'CUHK', region: '中国香港', regionCode: 'HK', flag: '🇭🇰', color: '#6d28d9' },
  '465303fc-80f6-11f1-98f9-db059f83807f': { nameZh: '延世大学', code: 'YON', region: '韩国', regionCode: 'KR', flag: '🇰🇷', color: '#1e3a8a' },
  '82ee2ec5-801f-11f1-baf5-ad693ca137a5': { nameZh: '高丽大学', code: 'KU', region: '韩国', regionCode: 'KR', flag: '🇰🇷', color: '#881337' },
  '464af800-80f6-11f1-b446-db059f83807f': { nameZh: '建国大学', code: 'KONU', region: '韩国', regionCode: 'KR', flag: '🇰🇷', color: '#15803d' },
  '465ea4b6-80f6-11f1-a1d0-db059f83807f': { nameZh: '白鸥大学', code: 'HAK', region: '日本', regionCode: 'JP', flag: '🇯🇵', color: '#0284c7' },
  'd0751b47-8020-11f1-be25-631728bf12a8': { nameZh: '早稻田大学', code: 'WAS', region: '日本', regionCode: 'JP', flag: '🇯🇵', color: '#8c0024' },
  '4667bb5a-80f6-11f1-a84f-db059f83807f': { nameZh: '日本体育大学', code: 'NSSU', region: '日本', regionCode: 'JP', flag: '🇯🇵', color: '#1d4ed8' },
  '9b1d6cfb-e0bc-11f1-8d24-4b5e87b1ebeb': { nameZh: '日本大学', code: 'NU', region: '日本', regionCode: 'JP', flag: '🇯🇵', color: '#dc2626' },
  '781488e2-8020-11f1-9d45-c97ea74d33c7': { nameZh: '菲律宾大学', code: 'UP', region: '菲律宾', regionCode: 'PH', flag: '🇵🇭', color: '#7f1d1d' },
  'a666ba0b-8020-11f1-97b6-915fec6d7d61': { nameZh: '悉尼大学', code: 'USYD', region: '澳大利亚', regionCode: 'AU', flag: '🇦🇺', color: '#b45309' },
  '4045b1eb-8020-11f1-8512-d3a6daa5319f': { nameZh: '蒙古国立大学', code: 'NUM', region: '蒙古', regionCode: 'MN', flag: '🇲🇳', color: '#1e40af' },
  '4679646c-80f6-11f1-ab11-db059f83807f': { nameZh: '额图根大学', code: 'ETU', region: '蒙古', regionCode: 'MN', flag: '🇲🇳', color: '#0e7490' },
  '9b1b9372-e0bc-11f1-b98c-b5ff2d539c8d': { nameZh: '蒙古财经大学', code: 'UFE', region: '蒙古', regionCode: 'MN', flag: '🇲🇳', color: '#0f766e' },
};

function normalizeColor(raw, fallback = '#334155') {
  if (!raw || typeof raw !== 'string') return fallback;
  const clean = raw.replace(/[^0-9a-fA-F]/g, '');
  if (clean.length === 6) return `#${clean.toLowerCase()}`;
  return fallback;
}

function toNum(v, digits = 2) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Number(n.toFixed(digits));
}

function parseIsoDuration(str) {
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

function normalizeTeamName(teamObj) {
  const tid = teamObj.teamId || teamObj.id;
  const meta = TEAM_META[tid];
  // NOTE: In api.aubl.com, nameFullLocal is English uppercase, nameFullLatin is native script
  const nameEn = teamObj.nameFullLocal || teamObj.name || meta?.nameZh || 'Unknown Team';
  const nameNative = teamObj.nameFullLatin || nameEn;
  const nameZh = meta?.nameZh || nameNative || nameEn;
  const shortCode = meta?.code || teamObj.codeLocal || nameEn.slice(0, 4).toUpperCase();
  const primaryColor = meta?.color || normalizeColor(teamObj.primaryColor, '#334155');
  const secondaryColor = normalizeColor(teamObj.secondaryColor, '#64748b');

  return {
    id: tid,
    nameZh,
    nameNative,
    nameEn,
    shortCode,
    region: meta?.region || '亚洲',
    regionCode: meta?.regionCode || 'AS',
    flag: meta?.flag || '🏀',
    cubalDual: Boolean(meta?.cubalDual),
    primaryColor,
    secondaryColor,
    logo: teamObj.logo || null,
  };
}

function normalizePlayerProfile(p) {
  // NOTE: Upstream swaps Local (English uppercase) and Latin (native script)
  const nameEn = (p.nameFullLocal || '').trim() || (p.nameFullLatin || '').trim() || 'Unknown';
  const nameNative = (p.nameFullLatin || '').trim() || nameEn;
  return {
    id: p.playerId,
    nameNative,
    nameEn,
    nameAbbreviated: p.nameAbbreviated || null,
    headshot: p.headshot || null,
    jerseyNumber: p.jerseyNumber != null && p.jerseyNumber !== '' ? String(p.jerseyNumber) : null,
    position: p.position || null,
    heightCm: toNum(p.heightInCm, 0),
    weightKg: toNum(p.weightInKg, 0),
    dob: p.dob || null,
    status: p.status || null,
    instagram: p.instagram_username || null,
  };
}

function normalizePlayerStats(st) {
  const dur = parseIsoDuration(st.minutesPerGame);
  const totalDur = parseIsoDuration(st.minutes);
  const games = toNum(st.games, 0) ?? 0;
  const effTotal = toNum(st.efficiency, 0);
  const effPerGame = games > 0 && effTotal !== null ? toNum(effTotal / games, 1) : toNum(st.pir, 1);

  return {
    games,
    gamesStarted: toNum(st.gamesStarted, 0) ?? 0,
    mpg: dur.minutes,
    mpgText: dur.formatted,
    minutesTotal: totalDur.minutes,
    minutesTotalText: totalDur.formatted,
    points: toNum(st.points, 0) ?? 0,
    ppg: toNum(st.pointsPerGame, 1) ?? 0,
    rebounds: toNum(st.rebounds, 0) ?? 0,
    rpg: toNum(st.reboundsPerGame, 1) ?? 0,
    oreb: toNum(st.reboundsOffensive, 0) ?? 0,
    dreb: toNum(st.reboundsDefensive, 0) ?? 0,
    assists: toNum(st.assists, 0) ?? 0,
    apg: toNum(st.assistsPerGame, 1) ?? 0,
    steals: toNum(st.steals, 0) ?? 0,
    spg: toNum(st.stealsPerGame, 1) ?? 0,
    blocks: toNum(st.blocks, 0) ?? 0,
    bpg: toNum(st.blocksPerGame, 1) ?? 0,
    turnovers: toNum(st.turnovers, 0) ?? 0,
    tpg: toNum(st.turnoversPerGame, 1) ?? 0,
    fouls: toNum(st.foulsPersonal, 0) ?? 0,
    fpg: toNum(st.foulsPersonalPerGame, 1) ?? 0,
    fgm: toNum(st.fieldGoalsMade, 0) ?? 0,
    fga: toNum(st.fieldGoalsAttempted, 0) ?? 0,
    fgPct: toNum(st.fieldGoalsPercentage, 1),
    efgPct: toNum(st.fieldGoalsEffectivePercentage, 1),
    twoPm: toNum(st.pointsTwoMade, 0) ?? 0,
    twoPa: toNum(st.pointsTwoAttempted, 0) ?? 0,
    twoPct: toNum(st.pointsTwoPercentage, 1),
    threePm: toNum(st.pointsThreeMade, 0) ?? 0,
    threePa: toNum(st.pointsThreeAttempted, 0) ?? 0,
    threePct: toNum(st.pointsThreePercentage, 1),
    ftm: toNum(st.freeThrowsMade, 0) ?? 0,
    fta: toNum(st.freeThrowsAttempted, 0) ?? 0,
    ftPct: toNum(st.freeThrowsPercentage, 1),
    eff: effTotal,
    effPerGame,
    pir: toNum(st.pir, 1),
    plusMinus: toNum(st.plusMinus, 0),
    doubleDouble: toNum(st.doubleDouble, 0) ?? 0,
    dunks: toNum(st.dunks, 0) ?? 0,
    astToRatio: toNum(st.assistsTurnoverRatio, 2),
    maxPoints: toNum(st.maxPoints, 0),
    maxRebounds: toNum(st.maxRebounds, 0),
    maxAssists: toNum(st.maxAssists, 0),
    maxSteals: toNum(st.maxSteals, 0),
    wins: toNum(st.wins, 0) ?? 0,
    losses: toNum(st.losses, 0) ?? 0,
  };
}

function normalizeTeamStats(st) {
  return {
    games: toNum(st.games, 0) ?? 0,
    wins: toNum(st.wins, 0) ?? 0,
    losses: toNum(st.losses, 0) ?? 0,
    ppg: toNum(st.pointsPerGame, 1) ?? 0,
    oppPpg: toNum(st.pointsAgainstPerGame, 1) ?? 0,
    rpg: toNum(st.reboundsPerGame, 1) ?? 0,
    apg: toNum(st.assistsPerGame, 1) ?? 0,
    spg: toNum(st.stealsPerGame, 1) ?? 0,
    bpg: toNum(st.blocksPerGame, 1) ?? 0,
    tpg: toNum(st.turnoversPerGame, 1) ?? 0,
    fgPct: toNum(st.fieldGoalsPercentage, 1),
    efgPct: toNum(st.fieldGoalsEffectivePercentage, 1),
    threePct: toNum(st.pointsThreePercentage, 1),
    ftPct: toNum(st.freeThrowsPercentage, 1),
    pointsInThePaint: toNum(st.pointsInThePaint, 0),
    pointsFastBreak: toNum(st.pointsFastBreak, 0),
    biggestLead: toNum(st.biggestLead, 0),
    efficiency: toNum(st.efficiency, 0),
  };
}

async function fetchJson(endpoint) {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(18000), headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

const TEAM_PAGE_SLUGS = [
  'city-university-of-macau',
  'etugen-university',
  'hakuoh-university',
  'konkuk-university',
  'korea-university',
  'national-university-of-mongolia',
  'nccu',
  'nihon-university',
  'nippon-sport-science-university',
  'peking-university',
  'perbanas-institute',
  'shanghai-jiao-tong-university',
  'taiyuan-university-of-technology',
  'the-chinese-university-of-hong-kong',
  'tsinghua-university',
  'university-of-finance-and-economics',
  'university-of-hong-kong',
  'university-of-sydney',
  'university-of-the-philippines',
  'waseda-university',
  'yonsei-university',
  'zhejiang-university',
];

function normNameKey(str) {
  return String(str || '').replace(/\s+/g, '').toLowerCase();
}

async function fetchWebflowHeadshots() {
  const byPlayerId = new Map();
  const byTeamAndName = new Map();
  let cursor = 0;
  let pagesOk = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= TEAM_PAGE_SLUGS.length) return;
      const slug = TEAM_PAGE_SLUGS[idx];
      try {
        const res = await fetch(`https://www.aubl.com/zh/teams/${slug}`, {
          headers: { Accept: 'text/html' },
        });
        if (!res.ok) continue;
        const html = await res.text();
        pagesOk++;

        // Each player card wrapper carries data-player-id and data-team right before <a ...><img src="..."><h3 ...>Name</h3></a>
        const blockRe =
          /<div[^>]*data-player-id="([^"]+)"[^>]*data-team="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
        let m;
        while ((m = blockRe.exec(html)) !== null) {
          const pid = m[1].trim();
          const tid = m[2].trim();
          const inner = m[3];
          const imgMatch = inner.match(/<img[^>]+src="(https:\/\/cdn\.prod\.website-files\.com\/[^"]+)"/i);
          if (!imgMatch) continue;
          const imgUrl = imgMatch[1].trim();
          if (/placeholder/i.test(imgUrl)) continue;
          if (pid && !byPlayerId.has(pid)) {
            byPlayerId.set(pid, imgUrl);
          }
          const nameMatch = inner.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
          if (tid && nameMatch) {
            const cleanName = normNameKey(nameMatch[1].replace(/<[^>]+>/g, ''));
            if (cleanName && !byTeamAndName.has(`${tid}::${cleanName}`)) {
              byTeamAndName.set(`${tid}::${cleanName}`, imgUrl);
            }
          }
        }
      } catch {
        // Non-fatal fallback scraper
      }
    }
  }

  await Promise.all(Array.from({ length: 6 }, () => worker()));
  console.log(
    `  Webflow headshot fallback: fetched ${pagesOk}/${TEAM_PAGE_SLUGS.length} team pages -> ${byPlayerId.size} playerId hits, ${byTeamAndName.size} name hits`
  );
  return { byPlayerId, byTeamAndName };
}

async function main() {
  console.log('Syncing official AUBL data from', API_BASE);
  const [rawTeams, rawPlayers, webflowHeads] = await Promise.all([
    fetchJson('/teams'),
    fetchJson('/players'),
    fetchWebflowHeadshots(),
  ]);

  const resolveHeadshot = (existing, pid, tid, nameNative, nameEn) => {
    if (existing && !/placeholder/i.test(existing)) return { url: existing, filled: false };
    const byId = pid ? webflowHeads.byPlayerId.get(pid) : null;
    if (byId) return { url: byId, filled: true };
    if (tid) {
      const k1 = `${tid}::${normNameKey(nameNative)}`;
      const k2 = `${tid}::${normNameKey(nameEn)}`;
      const byName = webflowHeads.byTeamAndName.get(k1) || webflowHeads.byTeamAndName.get(k2);
      if (byName) return { url: byName, filled: true };
    }
    return { url: null, filled: false };
  };

  let headshotsFilledFromWebflow = 0;

  const teamsMap = new Map();
  for (const t of rawTeams) {
    const norm = normalizeTeamName(t);
    teamsMap.set(norm.id, norm);
  }

  const profilesMap = new Map();
  for (const p of rawPlayers) {
    const norm = normalizePlayerProfile(p);
    const res = resolveHeadshot(norm.headshot, norm.id, null, norm.nameNative, norm.nameEn);
    if (res.filled) headshotsFilledFromWebflow++;
    norm.headshot = res.url;
    profilesMap.set(norm.id, norm);
  }

  const seasonsData = {};

  for (const season of SEASONS) {
    console.log(`  Fetching season ${season.key} (${season.id})...`);
    const [playerStatsRaw, teamStatsRaw, standingsRaw] = await Promise.all([
      fetchJson(`/players/stats/?seasonId=${season.id}`),
      fetchJson(`/teams/stats/?seasonId=${season.id}`),
      fetchJson(`/standings?seasonId=${season.id}`).catch(() => []),
    ]);

    const playerStats = [];
    const seasonTeamIds = new Set();

    for (const row of playerStatsRaw) {
      if (!row?.player?.playerId || !row?.team?.teamId) continue;
      const tid = row.team.teamId;
      seasonTeamIds.add(tid);

      if (!teamsMap.has(tid)) {
        teamsMap.set(tid, normalizeTeamName(row.team));
      } else {
        const existing = teamsMap.get(tid);
        if (!existing.logo && row.team.logo) existing.logo = row.team.logo;
      }

      const pid = row.player.playerId;
      const profile = profilesMap.get(pid);
      const nameEn = profile?.nameEn || row.player.nameFullLocal || row.player.nameFullLatin || 'Unknown';
      const nameNative = profile?.nameNative || row.player.nameFullLatin || nameEn;

      if (!profile) {
        profilesMap.set(pid, {
          id: pid,
          nameNative,
          nameEn,
          nameAbbreviated: row.player.nameAbbreviated || null,
          headshot: row.player.headshot || null,
          jerseyNumber: row.player.jerseyNumber != null ? String(row.player.jerseyNumber) : null,
          position: row.player.position || null,
          heightCm: null,
          weightKg: null,
          dob: null,
          status: 'ACTIVE',
          instagram: null,
        });
      }

      const mergedProfile = profilesMap.get(pid);
      const hRes = resolveHeadshot(
        row.player.headshot || mergedProfile.headshot,
        pid,
        tid,
        mergedProfile.nameNative,
        mergedProfile.nameEn
      );
      if (hRes.url && !mergedProfile.headshot) {
        mergedProfile.headshot = hRes.url;
      }
      if (hRes.filled) headshotsFilledFromWebflow++;

      playerStats.push({
        playerId: pid,
        teamId: tid,
        nameNative: mergedProfile.nameNative,
        nameEn: mergedProfile.nameEn,
        headshot: hRes.url,
        jerseyNumber:
          row.player.jerseyNumber != null && row.player.jerseyNumber !== ''
            ? String(row.player.jerseyNumber)
            : mergedProfile.jerseyNumber,
        position: row.player.position || mergedProfile.position || null,
        heightCm: mergedProfile.heightCm,
        weightKg: mergedProfile.weightKg,
        dob: mergedProfile.dob,
        stats: normalizePlayerStats(row.statistics || {}),
      });
    }

    const teamStats = [];
    for (const row of teamStatsRaw) {
      if (!row?.team?.teamId) continue;
      const tid = row.team.teamId;
      seasonTeamIds.add(tid);
      if (!teamsMap.has(tid)) {
        teamsMap.set(tid, normalizeTeamName(row.team));
      }
      teamStats.push({
        teamId: tid,
        stats: normalizeTeamStats(row.statistics || {}),
      });
    }

    const standings = [];
    if (Array.isArray(standingsRaw)) {
      for (const row of standingsRaw) {
        const tid = row?.team?.id || row?.team?.teamId;
        if (!tid) continue;
        seasonTeamIds.add(tid);
        if (!teamsMap.has(tid)) {
          teamsMap.set(tid, normalizeTeamName({ teamId: tid, nameFullLocal: row.team.name, codeLocal: row.team.code, logo: row.team.logo }));
        }
        const st = row.stats || {};
        standings.push({
          id: row.id || `${season.key}-${tid}`,
          position: toNum(row.position, 0) ?? 0,
          teamId: tid,
          conference: row.conference?.name || row.stage?.name || 'Regular',
          pool: row.pool?.name || '',
          gamesPlayed: toNum(st.gamePlayed, 0) ?? 0,
          wins: toNum(st.wins, 0) ?? 0,
          losses: toNum(st.losses, 0) ?? 0,
          winPct: toNum((st.winPercentage ?? 0) * 100, 1) ?? 0,
          pointsFor: toNum(st.pointsFor, 0) ?? 0,
          pointsAgainst: toNum(st.pointsAgainst, 0) ?? 0,
          pointDiff: toNum(st.pointDifference, 0) ?? 0,
          homeRecord: `${st.winsHome ?? 0}-${st.lossesHome ?? 0}`,
          awayRecord: `${st.winsAway ?? 0}-${st.lossesAway ?? 0}`,
          lastFive: Array.isArray(row.lastFiveMatches)
            ? row.lastFiveMatches.slice(0, 5).map((m) => ({
                result: m.result || '',
                scoreFor: m.scoreFor != null ? Number(m.scoreFor) : null,
                scoreAgainst: m.scoreAgainst != null ? Number(m.scoreAgainst) : null,
                date: m.startTimeUTC || null,
                opponentName: m.opponent?.name || '',
                opponentId: m.opponent?.id || null,
              }))
            : [],
        });
      }
      standings.sort((a, b) => a.conference.localeCompare(b.conference) || a.pool.localeCompare(b.pool) || a.position - b.position);
    }

    seasonsData[season.key] = {
      meta: season,
      teamIds: Array.from(seasonTeamIds),
      teamStats,
      playerStats: playerStats.sort((a, b) => b.stats.ppg - a.stats.ppg),
      standings,
    };

    console.log(
      `    -> ${seasonTeamIds.size} teams, ${playerStats.length} player rows, ${standings.length} standings rows`
    );
  }

  const output = {
    source: 'AUBL Official API (Sportradar)',
    apiBase: API_BASE,
    syncedAt: new Date().toISOString(),
    seasons: SEASONS,
    teams: Array.from(teamsMap.values()).sort((a, b) => a.region.localeCompare(b.region) || a.nameZh.localeCompare(b.nameZh)),
    profiles: Object.fromEntries(profilesMap.entries()),
    seasonData: seasonsData,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf8');

  const sizeKB = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`\nSaved ${outPath} (${sizeKB} KB)`);
  console.log(`Total unique teams: ${output.teams.length}`);
  console.log(`Total unique player profiles: ${Object.keys(output.profiles).length}`);
  console.log(`Headshots filled from AUBL website (Webflow): ${headshotsFilledFromWebflow}`);

  // Collect all unique playerIds across all seasons to pre-sync per-game Box Scores
  const uniquePlayerIds = new Set();
  for (const sk of Object.keys(seasonsData)) {
    if (process.env.UBSTATS_ACTIVE_ONLY && seasonsData[sk].meta.status !== 'ongoing') continue;
    for (const row of seasonsData[sk].playerStats) {
      if (row.playerId) uniquePlayerIds.add(row.playerId);
    }
  }
  const pidList = Array.from(uniquePlayerIds);
  console.log(`\nSyncing match logs for ${pidList.length} players (concurrency 8)...`);

  const matchesByPlayer = {};
  let failedCount = 0;

  let cursor = 0;

  const normalizeMatchRow = (item) => {
    const oppId = item.opponent?.teamId || item.opponent?.id || null;
    const mappedTeam = oppId ? teamsMap.get(oppId) : null;
    const oppName =
      mappedTeam?.nameZh ||
      item.opponent?.nameFullLatin ||
      item.opponent?.nameFullLocal ||
      '对手';
    const oppCode = mappedTeam?.shortCode || item.opponent?.codeLocal || '';
    const dur = parseIsoDuration(item.minutes);
    const fgm = Number(item.fieldGoalsMade ?? 0);
    const fga = Number(item.fieldGoalsAttempted ?? 0);
    const tpm = Number(item.pointsThreeMade ?? 0);
    const tpa = Number(item.pointsThreeAttempted ?? 0);
    const ftm = Number(item.freeThrowsMade ?? 0);
    const fta = Number(item.freeThrowsAttempted ?? 0);

    let result = '';
    let scoreText = '—';
    if (Array.isArray(item.results) && item.results.length === 2) {
      const ownRow = item.results.find((r) => r.entityId && r.entityId !== oppId);
      const oppRow = item.results.find((r) => r.entityId === oppId);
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
      fixtureId: String(item.fixtureId || item.fixtureDate || ''),
      fixtureDate: item.fixtureDate || null,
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
  };

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= pidList.length) return;
      const pid = pidList[idx];
      let raw = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          raw = await fetchJson(`/players/${encodeURIComponent(pid)}/stats/?type=matches`);
          break;
        } catch {
          if (attempt === 1) failedCount++;
        }
      }
      if (!raw) continue;
      const list = Array.isArray(raw) ? raw : raw?.data || [];
      const logs = list
        .map(normalizeMatchRow)
        .sort((a, b) => {
          const ta = a.fixtureDate ? new Date(a.fixtureDate).getTime() : 0;
          const tb = b.fixtureDate ? new Date(b.fixtureDate).getTime() : 0;
          return tb - ta;
        });
      if (logs.length > 0) {
        matchesByPlayer[pid] = logs;
      }
    }
  }

  await Promise.all(Array.from({ length: 8 }, () => worker()));

  const matchesOutput = scopeLogs(output, matchesByPlayer);
  if (!matchesOutput.totalMatches) throw new Error('No verified season match rows returned');
  fs.writeFileSync(matchesOutPath, JSON.stringify(matchesOutput), 'utf8');
  const mSizeKB = (fs.statSync(matchesOutPath).size / 1024).toFixed(1);
  console.log(
    `Saved ${matchesOutPath} (${mSizeKB} KB) — ${matchesOutput.totalPlayers} players, ${matchesOutput.totalMatches} match rows, ${failedCount} failed`
  );
}

main().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
