"""
Chaos proxy: thin aiohttp reverse proxy that injects failures based on chaos_state.json.

Reads state on every request so phase changes take effect within ~1 second.
Failure modes (controlled by chaos_state.json):
  upstream_failures: True  — random 503/504/timeout on upstream-bound routes
  slow_degradation:  True  — random delay added to every forwarded request
  error_rate:        float — probability of failure per upstream request (default 0.07)
  max_delay:         float — max seconds added when slow_degradation is active (default 2.5)
"""

import asyncio
import json
import logging
import os
import random
from pathlib import Path

import aiohttp
from aiohttp import web

TARGET = os.getenv("TARGET_URL", "http://localhost:8000")
STATE_FILE = Path(os.getenv("STATE_FILE", "chaos_state.json"))
PORT = int(os.getenv("PROXY_PORT", "8001"))

UPSTREAM_PREFIXES = (
    "/api/prices",
    "/api/grid-signal",
    "/api/grid-intensity",
    "/api/consumption",
    "/api/carbon",
)

log = logging.getLogger("chaos_proxy")


def _read_state() -> dict:
    try:
        return json.loads(STATE_FILE.read_text())
    except Exception:
        return {}


async def handle(request: web.Request) -> web.Response:
    path = str(request.rel_url)
    state = _read_state()

    if state.get("upstream_failures") and path.startswith(UPSTREAM_PREFIXES):
        if random.random() < state.get("error_rate", 0.07):
            mode = random.choices(["503", "504", "timeout"], weights=[4, 3, 3])[0]
            log.info("injecting %s on %s", mode, path)
            if mode == "timeout":
                await asyncio.sleep(31)
            code = 504 if mode == "timeout" else int(mode)
            return web.Response(status=code, text="Upstream service unavailable (simulated)")

    if state.get("slow_degradation"):
        delay = random.uniform(0.1, state.get("max_delay", 2.5))
        await asyncio.sleep(delay)

    headers = {k: v for k, v in request.headers.items()
               if k.lower() not in ("host", "content-length")}
    body = await request.read()

    try:
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=30)) as session:
            async with session.request(
                request.method, TARGET + path, headers=headers, data=body
            ) as resp:
                resp_body = await resp.read()
                safe_headers = {k: v for k, v in resp.headers.items()
                                if k.lower() not in ("content-encoding", "transfer-encoding")}
                return web.Response(status=resp.status, headers=safe_headers, body=resp_body)
    except asyncio.TimeoutError:
        log.warning("backend timeout on %s", path)
        return web.Response(status=504, text="Gateway Timeout")
    except Exception as exc:
        log.error("proxy error on %s: %s", path, exc)
        return web.Response(status=502, text="Bad Gateway")


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s  chaos_proxy  %(levelname)s  %(message)s",
    )
    log.info("starting  target=%s  state=%s  port=%d", TARGET, STATE_FILE, PORT)
    app = web.Application()
    app.router.add_route("*", "/{path_info:.*}", handle)
    web.run_app(app, host="0.0.0.0", port=PORT, access_log=None)


if __name__ == "__main__":
    main()
