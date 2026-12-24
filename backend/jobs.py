"""Refresh candidates are built in temporary folders. Only validated data reaches SQLite."""
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Lock, Thread
import json
import logging
import os
import shutil
import subprocess
import sys
import urllib.request

from . import db

SOURCES = Path(os.environ.get("UBSTATS_SOURCES", db.HOME / "CUBAL-sources"))
INDEX = "CUBAL-2025-26-sources.json"
PDF = "CUBAL-2025-26-men.pdf"
lock = Lock()


def run(args, output):
    result = subprocess.run(args, cwd=db.ROOT, timeout=480, encoding="utf-8", errors="replace",
                            capture_output=True, env=dict(os.environ, UBSTATS_OUTPUT=str(output),
                                                         UBSTATS_ACTIVE_ONLY="1", PYTHONUTF8="1"))
    if result.returncode:
        logging.error("Update failed: %s", result.stderr[-1500:])
        raise ValueError("生成失败，请检查数据源、网络和后台日志")


def update_aubl(tmp):
    run(["node", "scripts/sync-aubl.mjs"], tmp)
    obj = db.read(tmp / "aubl-data.json")
    fresh = db.read(tmp / "aubl-matches.json")["bySeason"]
    with db.engine.connect() as c:
        previous = db.data(c, "aubl")
    for key, past in previous["seasonData"].items():
        season = obj["seasonData"][key]
        if len(season["standings"]) < len(past["standings"]) or len(season["teamStats"]) < len(past["teamStats"]):
            raise ValueError("AUBL 排名或球队统计不完整")
        old_logs = previous["matchLogsBySeason"].get(key, {})
        new_logs = fresh.setdefault(key, {})
        for pid, logs in old_logs.items():
            games = {g["fixtureId"]: g for g in logs}
            games.update({g["fixtureId"]: g for g in new_logs.get(pid, [])})
            new_logs[pid] = sorted(games.values(), key=lambda g: g["fixtureDate"], reverse=True)
        for player in season["playerStats"]:
            if season["meta"]["status"] != "ongoing":
                continue
            stats = player["stats"]
            rows = new_logs.get(player["playerId"], [])
            if len(rows) != stats["games"] or sum(g["points"] for g in rows) != stats["points"]:
                raise ValueError("AUBL 逐场得分或场数与赛季汇总不一致，等待来源补全")
    obj["matchLogsBySeason"] = fresh
    db.publish("aubl", obj)
    return f'{len(obj["seasons"])} 个赛季 · {sum(len(g) for s in fresh.values() for g in s.values())} 条逐场记录'


def fetch(url):
    with urllib.request.urlopen(url, timeout=12) as response:
        return json.loads(response.read(8_000_000))


def school(name):
    return "北京体育大学" if name == "北体大" else name


def update_cubal(tmp):
    if not (SOURCES / INDEX).exists():
        raise ValueError("缺少本机 CUBAL 赛程索引")
    idx = db.read(SOURCES / INDEX)
    shutil.copyfile(SOURCES / PDF, tmp / PDF)
    boxes = tmp / "boxscores"
    boxes.mkdir()
    games = {g["match_id"]: g for g in idx["games"]}
    if len(games) != len(idx["games"]):
        raise ValueError("索引中的比赛编号重复")
    ids, schools = set(), set()
    days = {g["date"] for g in games.values()}
    with db.engine.connect() as c:
        old = db.data(c, "cubal")
    schools.update(t["nameZh"] for t in old["teams"] if t["fixtures"])
    for mid, game in games.items():
        if not mid.isdigit() or not "2026-05-26" <= date.fromisoformat(game["date"]).isoformat() <= "2026-07-12":
            raise ValueError("比赛日期或编号不属于第 28 届全国赛索引")
        local = SOURCES / "boxscores" / (mid + ".json")
        if not local.exists():
            continue
        box = db.read(local)
        for side in ("host", "guest"):
            ids.add(str(box["data"][side]["team_id"]))
        shutil.copyfile(local, boxes / local.name)
    # The scoreboard's code field is not a league ID. Verify any candidate using
    # the competition ID, both schools and the official roster before inclusion.
    found = set()
    for day in sorted(days):
        board = fetch(f"https://bifen.qiumibao.com/json/{day}/v2/list.htm")
        for row in board["list"]:
            mid = str(row["id"])
            if not mid.isdigit() or str(row["state"]) != "3":
                continue
            if mid not in games and not all(str(row.get(k, {}).get("id")) in ids for k in ("left", "right")):
                continue
            score = [int(row[k]["score"]) for k in ("left", "right")]
            if mid not in games:
                meta = fetch(f"https://s.qiumibao.com/json/match/{mid}.htm")
                teams = [school(meta[k]) for k in ("home_team", "visit_team")]
                if (str(meta["league"]["id"]) != "2580" or meta["match_date"] != day
                        or str(meta["match_id"]) != mid or not set(teams) <= schools):
                    continue
                games[mid] = dict(date=day, match_id=mid, teams=teams, score=score)
            if games[mid]["date"] != day or games[mid]["score"] != score:
                raise ValueError("比分或日期与已核对记录不符，等待复核")
            path = boxes / (mid + ".json")
            if not path.exists():
                box = fetch(f"https://dc4pc.qiumibao.com/dc/matchs/data/{day}/player_{mid}.htm")
                path.write_text(db.encode(box), encoding="utf-8")
            found.add(mid)
    if found != set(games):
        raise ValueError("比分源缺少已收录的比赛")
    count = 0
    for mid in games:
        box = db.read(boxes / (mid + ".json"))
        for key in ("host", "guest"):
            side = box["data"][key]
            count += sum(any(map(int, p["minutes"].split(":"))) for p in side["on"] + side["off"])
    idx["games"] = list(games.values())
    idx["coverage"].update(matches=len(games), positive_minutes=count)
    idx["checked_on"] = date.today().isoformat()
    (tmp / INDEX).write_text(db.encode(idx), encoding="utf-8")
    run([sys.executable, "scripts/build-cubal.py", str(tmp), "--output", str(tmp / "cubal.json")], tmp)
    obj = db.read(tmp / "cubal.json")
    db.publish("cubal", obj)
    return f'{len(days)} 个比赛日 · {len(games)} 场 · {count} 人次'


def work(league):
    try:
        with db.engine.begin() as c:
            job = db.execute(c, """INSERT INTO history(league,started,result,message)
                                   VALUES(:l,:now,'running','正在校验数据')""",
                             l=league, now=db.utc()).lastrowid
        try:
            with TemporaryDirectory(dir=db.HOME) as folder:
                msg = (update_aubl if league == "aubl" else update_cubal)(Path(folder))
            result = "ok"
        except Exception as exc:
            logging.exception("Failed to update %s", league)
            result = "error"
            msg = str(exc) if type(exc) is ValueError else "同步未完成，请检查网络、来源文件和后台日志"
        with db.engine.begin() as c:
            db.execute(c, "UPDATE history SET finished=:at,result=:result,message=:msg WHERE id=:job",
                       at=db.utc(), result=result, msg=msg, job=job)
    finally:
        lock.release()


def start(league):
    if not lock.acquire(blocking=False):
        return False
    Thread(target=work, args=(league,), daemon=True).start()
    return True
