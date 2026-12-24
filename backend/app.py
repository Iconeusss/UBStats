from contextlib import asynccontextmanager
import ipaddress
import os
from typing import Literal
from zoneinfo import ZoneInfo

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.gzip import GZipMiddleware
from pydantic import BaseModel, ConfigDict, Field, model_validator

from . import db, jobs

scheduler = BackgroundScheduler(timezone=ZoneInfo("Asia/Shanghai"))
port = int(os.getenv("UBSTATS_PORT", "2000"))
lan = ipaddress.ip_interface(os.environ.get("UBSTATS_LAN", "127.0.0.1/32"))
local_host = f"127.0.0.1:{port}"


@asynccontextmanager
async def lifespan(_app):
    db.bootstrap()
    if os.environ.get("UBSTATS_NO_SCHEDULE") != "1":
        scheduler.add_job(jobs.start, "cron", id="aubl", args=["aubl"], hour=8, minute=15,
                          coalesce=True, misfire_grace_time=7200)
        scheduler.add_job(jobs.start, "cron", id="cubal", args=["cubal"], day_of_week="mon",
                          hour=9, minute=15, coalesce=True, misfire_grace_time=7200)
        scheduler.start()
    yield
    if scheduler.running:
        scheduler.shutdown(wait=False)


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=4)


@app.middleware("http")
async def access(request: Request, call_next):
    host = request.headers.get("host", "")
    peer = ipaddress.ip_address(request.client.host)
    admin = (peer.is_loopback and host == local_host and request.scope["server"][0] == "127.0.0.1")
    if not admin and (host != f"{lan.ip}:{port}" or peer not in lan.network or
                      request.scope["server"][0] != str(lan.ip)):
        return Response(status_code=403)
    request.state.admin = admin
    if request.method not in ("GET", "HEAD"):
        if (not admin or request.headers.get("origin") != "http://" + local_host
                or request.headers.get("x-ubstats-admin") != "1"
                or not request.headers.get("content-type", "").startswith("application/json")):
            return Response(status_code=403)
        if not request.headers.get("content-length", "").isdigit() or int(request.headers["content-length"]) > 2_000_000:
            return Response(status_code=413)
    result = await call_next(request)
    result.headers["X-Content-Type-Options"] = "nosniff"
    result.headers["X-Frame-Options"] = "DENY"
    if request.url.path.startswith("/api/"):
        result.headers["Cache-Control"] = "no-store"
    return result


@app.get("/api/v1/status")
def status(request: Request):
    result = db.status()
    result["admin"] = request.state.admin
    result["busy"] = jobs.lock.locked()
    result["next"] = {j.id: j.next_run_time.isoformat() for j in scheduler.get_jobs()} if scheduler.running else {}
    return result


@app.get("/api/v1/snapshot")
def snapshot():
    with db.engine.connect() as c:
        # One read transaction so the revision and data always agree.
        c.exec_driver_sql("BEGIN")
        versions = db.metadata(c)
        payloads = db.execute(c, "SELECT name, payload FROM snapshots").all()
        body = ",".join(db.encode(row.name) + ":" + row.payload for row in payloads)
        return Response('{"versions":' + db.encode(versions) + ',' + body + '}', media_type="application/json")


@app.get("/api/v1/players")
def search(league: Literal["aubl", "cubal"], season: str, q: str = ""):
    with db.engine.connect() as c:
        rows = db.execute(c, """SELECT p.team,p.player,p.name,t.name AS school FROM players p
            JOIN teams t ON p.league=t.league AND p.team=t.team
            WHERE p.league=:league AND p.season=:season AND (instr(p.name,:q)>0 OR instr(t.name,:q)>0)
            ORDER BY t.name,p.name LIMIT 100""", league=league, season=season, q=q.strip())
        return [dict(row) for row in rows.mappings()]


@app.get("/api/v1/games")
def games(league: Literal["aubl", "cubal"], season: str, team: str, player: str):
    with db.engine.connect() as c:
        rows = db.execute(c, """SELECT stats FROM games WHERE league=:league AND season=:season
            AND team=:team AND player=:player ORDER BY played DESC""",
                          league=league, season=season, team=team, player=player)
        return Response("[" + ",".join(row.stats for row in rows) + "]", media_type="application/json")


class Player(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, str_max_length=300,
                              allow_inf_nan=False, strict=True)
    teamName: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=80)
    division: str | None = None
    position: str | None = None
    jerseyNumber: str | None = None
    heightCm: float | None = Field(None, gt=0, le=300)
    weightKg: float | None = Field(None, gt=0, le=300)
    age: int | None = Field(None, gt=0, le=100)
    dob: str | None = Field(None, pattern=r"^\d{4}(-\d{2}(-\d{2})?)?$")
    classYear: str | None = None
    games: int | None = Field(None, ge=0, le=500)
    ppg: float | None = Field(None, ge=0, le=300)
    rpg: float | None = Field(None, ge=0, le=300)
    apg: float | None = Field(None, ge=0, le=300)
    spg: float | None = Field(None, ge=0, le=300)
    bpg: float | None = Field(None, ge=0, le=300)
    fgPct: float | None = Field(None, ge=0, le=100)
    threePct: float | None = Field(None, ge=0, le=100)
    ftPct: float | None = Field(None, ge=0, le=100)
    roleTag: str | None = None
    verifiedHighlight: str | None = None


class Change(BaseModel):
    version: str
    rows: list[Player] = Field(max_length=2500)

    @model_validator(mode="after")
    def unique(self):
        if len({(p.teamName, p.name) for p in self.rows}) != len(self.rows):
            raise ValueError("同一学校下有重复姓名")
        return self


@app.put("/api/v1/shared")
def replace(change: Change):
    with db.engine.connect() as c:
        c.exec_driver_sql("BEGIN IMMEDIATE")
        if change.version != db.metadata(c)["shared"]:
            raise HTTPException(409, "共享数据已变更，请先刷新再试")
        previous = db.data(c, "shared")
        if previous:
            backup = db.HOME / "backups"
            backup.mkdir(exist_ok=True)
            (backup / (change.version + ".json")).write_text(db.encode(previous), encoding="utf-8")
        db.snapshot(c, "shared", [p.model_dump(exclude_none=True) for p in change.rows])
        c.commit()
    return {"saved": len(change.rows)}


@app.post("/api/v1/sync/{league}", status_code=202)
def sync(league: Literal["aubl", "cubal"]):
    if not jobs.start(league):
        raise HTTPException(409, "已有任务在运行，请稍后再试")
    return {"accepted": True}


@app.get("/UBStats/")
@app.get("/UBStats")
def legacy(request: Request):
    return RedirectResponse("/" + (("?" + request.url.query) if request.url.query else ""))


app.mount("/", StaticFiles(directory=os.environ.get("UBSTATS_DIST", str(db.FRONTEND / "dist")), html=True), name="site")
