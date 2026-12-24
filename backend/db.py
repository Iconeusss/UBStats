"""Transactional snapshots, season-specific roster and game indexes, and shared edits."""
import json
import os
from pathlib import Path
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import create_engine, text, event, URL

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "frontend"
HOME = Path(os.environ.get("UBSTATS_HOME", Path.home() / "UBStats-Local"))
HOME.mkdir(exist_ok=True, parents=True)
DATA = FRONTEND / "public" / "data"
engine = create_engine(URL.create("sqlite", database=str(HOME / "ubstats.sqlite3")),
                       connect_args={"timeout": 12})


@event.listens_for(engine, "connect")
def connect(db, _):
    db.execute("PRAGMA busy_timeout=12000")
    db.execute("PRAGMA foreign_keys=ON")


def utc():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def encode(data):
    return json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":"))


def read(path):
    return json.loads(path.read_bytes())


def execute(c, sql, **args):
    return c.execute(text(sql), args)


def metadata(c):
    return {r.name: r.version for r in execute(c, "SELECT name,version FROM snapshots")}


def data(c, name):
    result = execute(c, "SELECT payload FROM snapshots WHERE name=:name", name=name).scalar()
    return json.loads(result) if result is not None else None


def snapshot(c, name, obj):
    execute(c, """INSERT OR REPLACE INTO snapshots(name,version,payload,updated)
                   VALUES(:name,:version,:payload,:at)""",
            name=name, version=uuid4().hex, payload=encode(obj), at=utc())


def records(league, obj):
    if league == "aubl":
        for season, season_data in obj["seasonData"].items():
            logs = obj["matchLogsBySeason"].get(season, {})
            for p in season_data["playerStats"]:
                yield (season, p["teamId"], p["playerId"], p["nameNative"] or p["nameEn"],
                       p.get("stats"), logs.get(p["playerId"], []))
    else:
        for t in obj["teams"]:
            for p in t["players"]:
                yield ("2025-26", t["id"], p["name"], p["name"], p["stats"], p.get("matchLogs", []))


def publish(league, obj):
    if league not in ("aubl", "cubal") or not obj.get("teams"):
        raise ValueError("空数据集")
    teams = [(league, t["id"], t["nameZh"]) for t in obj["teams"]]
    players, lines = [], []
    for season, tid, pid, name, stats, logs in records(league, obj):
        key = (league, season, tid, pid)
        if not pid or not name or not tid:
            raise ValueError("缺少球员或球队标识")
        if league == "cubal" and (stats or {}).get("games", 0) != len(logs):
            raise ValueError("球员场次与明细不符")
        players.append((*key, name, encode(stats)))
        for g in logs:
            lines.append((*key, g["fixtureId"], g["fixtureDate"], encode(g)))
    if not players or not lines:
        raise ValueError("缺少逐场数据，已保留上个版本")
    if league == "cubal" and len({x[4] for x in lines}) != obj["matchCount"]:
        raise ValueError("比赛总数与明细不符")
    with engine.begin() as c:
        old = data(c, league)
        if old:
            old_ids = {(s, t, p) for s, t, p, *_ in records(league, old)}
            if not old_ids.issubset({row[1:4] for row in players}):
                raise ValueError("球员名单缩减，请先核实数据源")
            old_fixtures = set(execute(c, "SELECT DISTINCT season,fixture FROM games WHERE league=:l", l=league))
            if not old_fixtures.issubset({(row[1], row[4]) for row in lines}):
                raise ValueError("逐场记录不完整，已保留原数据")
        for table in ("games", "players", "teams"):
            execute(c, f"DELETE FROM {table} WHERE league=:l", l=league)
        c.exec_driver_sql("INSERT INTO teams VALUES(?,?,?)", teams)
        c.exec_driver_sql("INSERT INTO players VALUES(?,?,?,?,?,?)", players)
        c.exec_driver_sql("INSERT INTO games VALUES(?,?,?,?,?,?,?)", lines)
        snapshot(c, league, obj)


def bootstrap():
    with engine.begin() as c:
        c.exec_driver_sql("PRAGMA journal_mode=WAL")
        for query in (
            """CREATE TABLE IF NOT EXISTS snapshots(
                name TEXT PRIMARY KEY, version TEXT, payload TEXT NOT NULL, updated TEXT)""",
            """CREATE TABLE IF NOT EXISTS teams(
                league TEXT, team TEXT, name TEXT, PRIMARY KEY(league,team))""",
            """CREATE TABLE IF NOT EXISTS players(
                league TEXT,season TEXT,team TEXT,player TEXT,name TEXT,stats TEXT,
                PRIMARY KEY(league,season,team,player),
                FOREIGN KEY(league,team) REFERENCES teams(league,team))""",
            """CREATE TABLE IF NOT EXISTS games(
                league TEXT,season TEXT,team TEXT,player TEXT,fixture TEXT,played TEXT,stats TEXT,
                PRIMARY KEY(league,season,team,player,fixture),
                FOREIGN KEY(league,season,team,player) REFERENCES players(league,season,team,player))""",
            """CREATE TABLE IF NOT EXISTS history(
                id INTEGER PRIMARY KEY, league TEXT, started TEXT, finished TEXT, result TEXT, message TEXT)""",
        ):
            c.exec_driver_sql(query)
        execute(c, """UPDATE history SET result='error',message='上次同步被中断',finished=:at
                       WHERE result='running'""", at=utc())
        present = metadata(c)
        if "shared" not in present:
            snapshot(c, "shared", [])
    if "aubl" not in present:
        a = read(DATA / "aubl-data.json")
        a["matchLogsBySeason"] = read(DATA / "aubl-matches.json")["bySeason"]
        publish("aubl", a)
    if "cubal" not in present:
        publish("cubal", read(DATA / "cubal-data.json"))


def status():
    with engine.connect() as c:
        versions = metadata(c)
        runs = execute(c, "SELECT * FROM history ORDER BY id DESC LIMIT 6").mappings()
        coverage = execute(c, """SELECT league,season,count(DISTINCT team) AS teams,count(*) AS players,
            (SELECT count(DISTINCT fixture) FROM games g WHERE g.league=p.league AND g.season=p.season)
            AS fixtures FROM players p GROUP BY league,season ORDER BY league,season DESC""").mappings()
        return {"versions": versions, "history": [dict(r) for r in runs],
                "coverage": [dict(r) for r in coverage], "sharedCount": len(data(c, "shared"))}
