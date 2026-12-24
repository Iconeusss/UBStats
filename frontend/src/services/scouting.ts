import type { UnifiedPlayer as Player } from '../types/basketball';
import { normalizePosGroup } from './dataService';

export const draftSource = 'https://resource.ttplus.cn/publish/app/data/2026/07/28/606077/share1.html';
export interface Pick { year: number; number: number; team: string }
const draft = new Map<string, Pick>();
const results: [number, string, string, string][] = [
  [1, '国立政治大学', '宋昕澔', '广州龙狮'],
  [2, '太原理工大学', '曹芷豪', '江苏肯帝亚'],
  [3, '厦门大学', '郑博文', '宁波富邦'],
  [4, '东南大学', '郑博轩', '南京同曦'],
  [6, '清华大学', '许熙桐', '吉林男篮'],
  [8, '湖南工业大学', '柳锐', '北控男篮'],
  [9, '北京化工大学', '张恒硕', '四川男篮'],
  [10, '华侨大学', '胡俊杰', '宁波富邦'],
  [16, '内蒙古大学', '林绍阳', '广州龙狮'],
  [21, '西北工业大学', '任天祥', '四川男篮'],
  [30, '华东师范大学', '丁超', '宁波富邦'],
];
for (const [number, school, name, team] of results) {
  draft.set(school + '/' + name, { year: 2026, number, team });
}

// These AUBL rows list only a romanized name. Require a matching school and jersey too.
const aliases: Record<string, string> = {
  '太原理工大学/CAO ZIHAO/23': '曹芷豪',
  '太原理工大学/MENG FANSEN/11': '孟凡森',
  '太原理工大学/ZHAO SHUAIGE/13': '赵帅戈',
  '太原理工大学/YANG HAOTIAN/21': '杨皓天',
  '上海交通大学/WU SHANGYU/8': '吴尚谕',
  '浙江大学/DING XIAOFENG/16': '丁小峰',
  '浙江大学/LIU KAIBO/8': '刘凯博',
  '浙江大学/SHAO PENGYU/6': '邵鹏宇',
  '浙江大学/YUAN HAIYANG/25': '袁海洋',
  '浙江大学/LIU QIUSHI/2': '刘秋实',
  '浙江大学/ZHANG XUANRUI/34': '张烜睿',
  '浙江大学/NIU YANBO/15': '牛彦博',
  '浙江大学/XU ZIMING/11': '徐梓铭',
  '浙江大学/WANG XIN/22': '王鑫',
};

export interface Career {
  id: string;
  rows: Player[];
  pick?: Pick;
  linkedByJersey?: boolean;
}

export function seasonName(p: Player) {
  return [p.league.toUpperCase(), p.seasonKey || (p.sourceTag === 'shared' ? '共享' : '导入')].join(' ');
}

export function careerIndex(aubl: Player[], cubal: Player[], schools: Map<string, string>) {
  const groups = new Map<string, Career>();
  const byRow = new Map<string, Career>();
  const candidates = new Map<string, Set<string>>();
  const key = (team: string, name: string) => team + '/' + name.replace(/\s/g, '');
  function add(p: Player, id: string) {
    const career: Career = groups.get(id) ?? { id, rows: [] };
    career.rows.push(p);
    if (p.sourceTag !== 'shared' && p.sourceTag !== 'user-imported') {
      career.pick ??= draft.get(p.teamNameZh + '/' + p.nameZh);
    }
    groups.set(id, career);
    byRow.set(p.id, career);
    return career;
  }
  for (const p of aubl) {
    const id = 'aubl/' + p.aublPlayerId;
    add(p, id);
    const alias = aliases[`${p.teamNameZh}/${p.nameNative}/${p.jerseyNumber}`];
    const index = key(p.teamId, alias || p.nameNative);
    const ids = candidates.get(index) ?? new Set<string>();
    ids.add(id);
    candidates.set(index, ids);
  }

  const occurrences = new Map<string, number>();
  for (const p of cubal) {
    if (p.sourceTag === 'shared' || p.sourceTag === 'user-imported') {
      const slug = JSON.stringify([p.sourceTag, p.teamId, p.nameZh]);
      const count = occurrences.get(slug) ?? 0;
      occurrences.set(slug, count + 1);
      add(p, slug + count);
      continue;
    }
    const school = schools.get(p.teamId);
    const ids = school && candidates.get(key(school, p.nameNative));
    const candidate = ids && ids.size === 1 ? groups.get([...ids][0]) : undefined;
    const matches = candidate?.rows.some(row =>
      row.teamId === school && (key(school, row.nameNative) === key(school, p.nameNative) ||
        (row.jerseyNumber === p.jerseyNumber &&
          aliases[`${row.teamNameZh}/${row.nameNative}/${row.jerseyNumber}`] === p.nameNative)));
    const conflict = candidate?.rows.some(row => row.league === 'cubal' ||
      (p.dob && row.dob && !p.dob.startsWith(row.dob) && !row.dob.startsWith(p.dob)));
    if (candidate && matches && !conflict) {
      candidate.linkedByJersey = !candidate.rows.some(r => r.nameNative === p.nameNative);
      add(p, candidate.id);
    } else {
      add(p, p.id);
    }
  }
  for (const career of groups.values()) {
    // The 28th CUBAL finals were played before the August AUBL 2026 tournament.
    career.rows.sort((a, b) => (a.seasonKey ?? '').localeCompare(b.seasonKey ?? ''));
  }
  return { byRow, careers: [...groups.values()] };
}

export const scores = {ppg: '得分', rpg: '篮板', apg: '助攻', spg: '抢断', bpg: '盖帽', effPerGame: '效率值'};
export type Score = keyof typeof scores;

export function careerHighs(rows: Player[]) {
  const columns = [
    ['得分', 'maxPoints', 'points'], ['篮板', 'maxRebounds', 'rebounds'], ['助攻', 'maxAssists', 'assists'],
  ] as const;
  return columns.map(([label, key, field]) => {
    let winner: Player | undefined;
    let value: number | null = null;
    for (const row of rows) {
      const st = row.stats;
      if (!st?.games) continue;
      const reported = st[key];
      const values = (row.matchLogs ?? []).map(log => log[field]);
      // A historical aggregate may use zero to stand in for an unavailable maximum.
      if (reported != null && (reported > 0 || st[field] === 0)) values.push(reported);
      if (values.length && (value === null || Math.max(...values) > value)) {
        value = Math.max(...values);
        winner = row;
      }
    }
    return {label, value, winner};
  });
}

export const metrics = [
  ['heightCm','身高',' cm'], ['weightKg','体重',' kg'], ['ppg','得分',''], ['rpg','篮板',''],
  ['apg','助攻',''], ['spg','抢断',''], ['bpg','盖帽',''], ['effPerGame','场均效率',''],
  ['tsPct','真实命中率','%'], ['efgPct','有效命中率','%'], ['ptsPer40','得分 / 40 分钟',''],
] as const;
export type Metric = typeof metrics[number][0];
export function metric(p: Player, key: Metric) {
  return key === 'heightCm' || key === 'weightKg' ? p[key] : p.stats?.[key];
}

export function percentile(p: Player, peers: Player[], key: Metric) {
  const val = metric(p, key);
  const pool = peers.filter(row => row.id !== p.id).map(row => metric(row, key))
    .filter((x): x is number => x != null && Number.isFinite(x));
  const count = pool.length;
  if (val == null || count < 2) return { count, rank: null };
  const below = pool.filter(v => v < val).length;
  const ties = pool.filter(v => v === val).length;
  return {count, rank: Math.round(100 * (below + ties / 2) / count)};
}

export function position(p: Player) {
  const group = normalizePosGroup(p.position);
  return group.split(' ')[0];
}
