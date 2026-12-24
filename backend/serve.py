"""Serve management on loopback and read-only data on one LAN interface."""
import asyncio
import os
import socket
from pathlib import Path

import uvicorn

from .app import app, lan, port


async def main():
    sockets = []
    addresses = ["127.0.0.1"]
    if not lan.ip.is_loopback:
        if not lan.ip.is_private or lan.version != 4 or lan.network.prefixlen < 8:
            raise SystemExit("Use a private IPv4 LAN address and subnet prefix")
        addresses.append(str(lan.ip))
    for addr in addresses:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        sock.bind((addr, port))
        sockets.append(sock)
    server = uvicorn.Server(uvicorn.Config(app, proxy_headers=False, access_log=False,
                                           ws="none", server_header=False, timeout_keep_alive=5))
    if "UBSTATS_STOP" in os.environ:
        stop = Path(os.environ["UBSTATS_STOP"])
        stop.unlink(missing_ok=True)

        async def monitor():
            while not stop.exists():
                await asyncio.sleep(.5)
            stop.unlink(missing_ok=True)
            server.should_exit = True

        watcher = asyncio.create_task(monitor())
    print(f"Local admin: http://127.0.0.1:{port}/?tab=datacenter", flush=True)
    await server.serve(sockets=sockets)
    if "UBSTATS_STOP" in os.environ:
        watcher.cancel()
    if not server.started:
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())
