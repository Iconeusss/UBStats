"""Run with python -m unittest backend.test_local. No network or production database writes."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import asyncio
import json

from sqlalchemy import create_engine, URL
from starlette.requests import Request
from starlette.responses import Response
from fastapi import HTTPException

from . import db
from .app import access, games, local_host, replace, Change


class LocalTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.path = Path(cls.temp.name)
        cls.engine = create_engine(URL.create("sqlite", database=str(cls.path / "test.sqlite3")))
        cls.scope = patch.multiple(db, HOME=cls.path, engine=cls.engine)
        cls.scope.start()
        db.bootstrap()

    @classmethod
    def tearDownClass(cls):
        cls.engine.dispose()
        cls.scope.stop()
        cls.temp.cleanup()

    def test_season_isolation(self):
        with db.engine.connect() as c:
            aubl = db.data(c, "aubl")
            for key in ("2025", "2026", "2026-27"):
                p = next(p for p in aubl["seasonData"][key]["playerStats"] if p["nameNative"] == "汪志鹏")
                logs = json.loads(games("aubl", key, p["teamId"], p["playerId"]).body)
                if key == "2026-27":
                    self.assertGreaterEqual(len(logs), 3)
                else:
                    self.assertFalse(any(row["fixtureDate"] >= "2026-11" for row in logs))

    def test_failed_refresh_rolls_back(self):
        with db.engine.connect() as c:
            old = db.metadata(c)
            snap = db.data(c, "cubal")
        snap["teams"].pop()
        with self.assertRaises(ValueError):
            db.publish("cubal", snap)
        with db.engine.connect() as c:
            self.assertEqual(db.metadata(c), old)

    def test_shared_edits(self):
        version = db.status()["versions"]["shared"]
        change = Change(version=version, rows=[{"name":"样例", "teamName":"示例大学", "ppg":12.1}])
        replace(change)
        with self.assertRaises(HTTPException) as error:
            replace(change)
        self.assertEqual(error.exception.status_code, 409)
        with self.assertRaises(ValueError):
            Change(version=version, rows=[{"name":"样例", "teamName":"示例大学", "ftPct":101}])
        new = db.status()["versions"]["shared"]
        replace(Change(version=new, rows=[]))
        self.assertEqual(db.read(self.path / "backups" / (new + ".json"))[0]["name"], "样例")

    def test_writes_require_local_origin(self):
        async def success(req):
            return Response(status_code=200)
        for ip, origin, result in [
            ("127.0.0.1", "http://" + local_host, 200),
            ("127.0.0.1", "http://example.invalid", 403),
            ("192.168.40.99", "http://" + local_host, 403),
        ]:
            headers = {"host":local_host, "origin":origin, "x-ubstats-admin":"1",
                       "content-length":"2", "content-type":"application/json"}
            scope = {"type":"http", "client":(ip, 4000), "server":("127.0.0.1", 2000),
                     "method":"PUT", "path":"/api/v1/shared", "scheme":"http", "query_string":b"",
                     "headers":[(k.encode(),v.encode()) for k,v in headers.items()]}
            self.assertEqual(asyncio.run(access(Request(scope), success)).status_code, result)
