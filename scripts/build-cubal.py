"""Build the local 2025–26 CUBAL men's snapshot from the roster PDF and saved box scores.

Requires pdfplumber. Run python scripts/build-cubal.py <source-directory> with
CUBAL-2025-26-men.pdf, CUBAL-2025-26-sources.json and boxscores/<match_id>.json.
"""
from collections import Counter, defaultdict
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
import argparse
import json
import pdfplumber


ROOT = Path(__file__).resolve().parents[1]
COLORS = {'东北赛区': '#4338ca', '东南赛区': '#0369a1', '西南赛区': '#047857', '西北赛区': '#9f1239'}
ALIASES = {
    ('清华大学', '乔文杜'): '欧祈洛乔文杜',
    ('北京大学', '昂萨尔'): '昂萨尔·木合亚提',
    ('北京体育大学', '祖力布哈尔'): '祖力布哈尔·地力木拉提',
}


def load(path):
    return json.loads(path.read_bytes())


def read_roster(path):
    schools = {}
    division = team = None
    with pdfplumber.open(path) as pdf:
        for number, page in enumerate(pdf.pages, 1):
            for line in page.extract_text().splitlines():
                if line in COLORS:
                    division, team = line, None
                elif line.startswith('院校：'):
                    school = line[3:].strip()
                    if not division or school in schools:
                        raise ValueError(line)
                    team = schools[school] = dict(division=division, page=number, names=[])
                elif team:
                    # Two long-name cells wrap on pages 11–12. Join within table columns.
                    names = team['names']
                    if line == '克' and school == '新疆大学':
                        names[-5] += '克'
                    elif line == '本 西' and school == '新疆大学':
                        names[-5] += '本'
                        names[-4] += '西'
                    elif line == '拜' and school == '郑州大学':
                        names[-3] += '拜'
                    else:
                        names.extend(line.split())
    if len(schools) != 80 or sum(len(t['names']) for t in schools.values()) != 1183:
        raise ValueError('Incomplete roster')
    for school, team in schools.items():
        names = team['names']
        if not 1 <= len(names) <= 15 or len(set(names)) != len(names):
            raise ValueError(f'Check roster for {school}')
    return schools


def shooting(pair):
    made, attempted = map(int, pair.split('-'))
    if not 0 <= made <= attempted:
        raise ValueError(pair)
    return made, attempted


def counts(row):
    fg, fga = shooting(row['field'])
    three, tpa = shooting(row['three'])
    ft, fta = shooting(row['free'])
    result = Counter(points=int(row['points']), fgm=fg, fga=fga, threePm=three,
                     threePa=tpa, ftm=ft, fta=fta, rebounds=int(row['off+def']),
                     oreb=int(row['off']), dreb=int(row['def']), assists=int(row['ass']),
                     steals=int(row['ste']), blocks=int(row['blo']),
                     turnovers=int(row['turn']), fouls=int(row['fouls']))
    if (result['points'] != 2 * fg + three + ft or three > fg or tpa > fga
            or fg - three > fga - tpa or result['rebounds'] != result['oreb'] + result['dreb']):
        raise ValueError(f'Inconsistent scoring or rebounds: {result}')
    return result


def per_game(total, games):
    return float((Decimal(total) / games).quantize(Decimal('0.1'), rounding=ROUND_HALF_UP))


def pct(made, attempts):
    return per_game(100 * made, attempts) if attempts else None


def averages(total, games):
    result = {k: per_game(total[v], games) for k, v in dict(
        ppg='points', rpg='rebounds', apg='assists', spg='steals',
        bpg='blocks', tpg='turnovers', fpg='fouls').items()}
    result.update(games=games, fgPct=pct(total['fgm'], total['fga']),
                  threePct=pct(total['threePm'], total['threePa']),
                  ftPct=pct(total['ftm'], total['fta']),
                  efgPct=pct(total['fgm'] + 0.5 * total['threePm'], total['fga']))
    return result


def efficiency(t):
    positives = sum(t[k] for k in ('points', 'rebounds', 'assists', 'steals', 'blocks'))
    return positives - (t['fga'] - t['fgm']) - (t['fta'] - t['ftm']) - t['turnovers']


def mmss(seconds):
    m, s = divmod(round(seconds), 60)
    return f'{m}:{s:02}'


def player_stats(entries):
    if not entries:
        return None
    n = len(entries)
    total = Counter()
    for _, line in entries:
        total.update(line)
    categories = ('points', 'rebounds', 'assists', 'steals', 'blocks')
    wins = sum(log['result'] == 'W' for log, _ in entries)
    stats = dict(total, wins=wins, losses=n - wins,
                 doubleDouble=sum(sum(row[k] >= 10 for k in categories) >= 2 for _, row in entries))
    seconds = stats.pop('seconds')
    stats.update(averages(total, n))
    stats.update(twoPm=total['fgm'] - total['threePm'], twoPa=total['fga'] - total['threePa'],
                 gamesStarted=sum(log['starter'] for log, _ in entries),
                 eff=efficiency(total), effPerGame=per_game(efficiency(total), n),
                 maxPoints=max(row['points'] for _, row in entries),
                 maxRebounds=max(row['rebounds'] for _, row in entries),
                 maxAssists=max(row['assists'] for _, row in entries))
    stats['twoPct'] = pct(stats['twoPm'], stats['twoPa'])
    margins = [log['plusMinus'] for log, _ in entries]
    stats['plusMinus'] = None if None in margins else sum(margins)
    if any(log['timeUncertain'] for log, _ in entries):
        stats['note'] = '部分比赛的球队总出场时间异常，暂不计算平均时间、球权使用率和每 40 分钟数据。'
    else:
        stats.update(minutesTotal=seconds / 60, minutesTotalText=mmss(seconds),
                     mpg=seconds / 60 / n, mpgText=mmss(seconds / n))
    return stats


def collect_games(src, index, schools):
    games, entries, shirts = defaultdict(list), defaultdict(list), defaultdict(list)
    totals = defaultdict(Counter)
    seen = set()
    for game in sorted(index['games'], key=lambda g: g['date']):
        mid, date = game['match_id'], game['date']
        if not mid.isdigit() or mid in seen:
            raise ValueError(f'Invalid or repeated match {mid}')
        seen.add(mid)
        box = load(src / 'boxscores' / (mid + '.json'))
        if str(box['id']) != mid:
            raise ValueError(mid)
        for i, side in enumerate(('host', 'guest')):
            team, opp = game['teams'][i], game['teams'][1-i]
            points, against = game['score'][i], game['score'][1-i]
            raw = box['data'][side]
            school = raw['team_name_cn']
            if team != ('北京体育大学' if school == '北体大' else school):
                raise ValueError(f'{mid}: {school} vs {team}')
            rows = raw['on'] + raw['off']
            if sum(p['position'] == '首发' for p in rows) != 5:
                raise ValueError(f'{mid}: check starters for {team}')
            clock = [int(p['minutes'].split(':')[0]) * 60 + int(p['minutes'].split(':')[1]) for p in rows]
            # Five players, 40 minutes of regulation, plus 5 minutes per overtime.
            seconds = sum(clock)
            expected = 12000 + max(0, round((seconds - 12000) / 1500)) * 1500
            suspect = abs(expected - seconds) > 30
            fixture = dict(fixtureId=mid, fixtureDate=date, opponentName=opp,
                           result='W' if points > against else 'L', scoreText=f'{points}-{against}',
                           timeUncertain=suspect)
            games[team].append(fixture)
            check = Counter()
            played = set()
            for p, elapsed in zip(rows, clock):
                name = p['player_name_cn'].strip().replace('•', '·')
                key = (team, ALIASES.get((team, name), name))
                if key[1] not in schools[team]['names'] or key in played:
                    raise ValueError(f'{mid}: check {key}')
                played.add(key)
                if p['shirt_number'].isdigit():
                    shirts[key].append(p['shirt_number'])
                line = counts(p)
                if elapsed == 0:
                    if any(line.values()):
                        raise ValueError(f'Stats without time: {mid}, {key}')
                    continue
                check.update(line)
                line['seconds'] = elapsed
                log = dict(fixture, opponentCode='', minutesText=p['minutes'],
                           starter=p['position'] == '首发', fgText=p['field'].replace('-', '/'),
                           threeText=p['three'].replace('-', '/'), ftText=p['free'].replace('-', '/'),
                           plusMinus=None if p['plusMinus'] == '-' else int(p['plusMinus']),
                           efficiency=efficiency(line))
                for k in ('points', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers',
                          'oreb', 'dreb', 'fouls'):
                    log[k] = line[k]
                entries[key].append((log, line))
            team_total = counts(raw['total'])
            if team_total['points'] != points or check != team_total:
                raise ValueError(f'{mid}: totals do not match for {team}')
            totals[team].update(team_total)
            totals[team].update(seconds=expected, against=against, wins=int(points > against))
    coverage = index['coverage']
    if (len(games) != coverage['teams'] or len(seen) != coverage['matches']
            or sum(map(len, entries.values())) != coverage['positive_minutes']):
        raise ValueError('Box scores do not match the source index')
    return games, entries, shirts, totals


def build(src, output=None):
    seed = load(ROOT / 'scripts/cubal-profiles.json')
    index = load(src / 'CUBAL-2025-26-sources.json')
    schools = read_roster(src / 'CUBAL-2025-26-men.pdf')
    games, entries, shirts, totals = collect_games(src, index, schools)
    teams = []
    meta = {t['nameZh']: t for t in seed['teams']}
    bracket = {t['name']: t for g in seed['brackets32'] for t in g['teams']}
    for school, info in schools.items():
        old = meta.get(school, {})
        group = info['division']
        fixtures = games[school]
        n = len(fixtures)
        players = []
        for name in info['names']:
            key = (school, name)
            profile = old.get('players', {}).get(name, {})
            player = dict(profile, name=name, stats=player_stats(entries[key]))
            if shirts[key]:
                player['jerseyNumber'] = shirts[key][-1]
            if entries[key]:
                player['matchLogs'] = [log for log, _ in reversed(entries[key])]
            players.append(player)
        team = dict(old, nameZh=school, division=group, players=players, rosterPage=info['page'],
                    rank28=bracket.get(school, {}).get('rankTag', '分区赛'),
                    rankOrder=old.get('rankOrder', 32) if school in bracket else 80,
                    fixtures=fixtures[::-1])
        team.setdefault('id', 'cubal-' + school)
        team.setdefault('shortCode', school[:2])
        team.setdefault('primaryColor', COLORS[group])
        team.setdefault('secondaryColor', '#0f172a')
        if n:
            t = totals[school]
            team['stats'] = dict(averages(t, n), wins=t['wins'], losses=n - t['wins'],
                                 oppPpg=per_game(t['against'], n), pointsInThePaint=None,
                                 pointsFastBreak=None, biggestLead=None, efficiency=None)
            team['possessions'] = dict(minutesTotal=t['seconds'] / 60, fga=t['fga'],
                                       fta=t['fta'], turnovers=t['turnovers'])
        teams.append(team)
    teams.sort(key=lambda t: t['rankOrder'])
    if set(bracket) != {t['nameZh'] for t in teams if t.get('stats')}:
        raise ValueError('National tournament team coverage changed')
    result = dict(season='第28届 (2025–26)', updatedAt=index['checked_on'],
                  source='中国学生体育联合会参赛公示 · 直播吧逐场技术统计',
                  dataDisclaimer='名单来自学体联公示。数据按直播吧已收录的全国赛场次汇总，只计实际出场。各队场次不同，不能代表完整赛季。部分年级按出生年月估算，缺失资料显示为 —。',
                  matchCount=len(index['games']), brackets32=seed['brackets32'], teams=teams)
    output = output or ROOT / 'frontend/public/data/cubal-data.json'
    tmp = output.with_suffix('.tmp')
    tmp.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + '\n', encoding='utf8')
    tmp.replace(output)
    print(f'{len(teams)} teams, {sum(len(t["players"]) for t in teams)} registered, '
          f'{sum(bool(v) for v in entries.values())} with stats, {sum(map(len,entries.values()))} appearances')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source_directory', type=Path)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    build(args.source_directory, args.output)
